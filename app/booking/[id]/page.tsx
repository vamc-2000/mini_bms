"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket";

export default function BookingPage() {
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTheatre, setSelectedTheatre] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [movie, setMovie] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  // Generate next 7 days list
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }

  useEffect(() => {
    if (dates.length > 0 && !selectedDate) setSelectedDate(dates[0]);
  }, []);

  // 📡 Socket setup
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on("seatBookedUpdate", (data: any) => {
      if (data.movieId === id && data.theatre === selectedTheatre && data.time === selectedTime && data.date === selectedDate) {
        setBookedSeats((prev) => [...new Set([...prev, ...data.seats])]);
      }
    });

    socket.on("seatLockedUpdate", (data: any) => {
      if (data.movieId === id && data.theatre === selectedTheatre && data.time === selectedTime && data.date === selectedDate) {
        setBookedSeats((prev) => [...new Set([...prev, ...data.seats])]);
      }
    });

    return () => {
      socket.off("seatBookedUpdate");
      socket.off("seatLockedUpdate");
    };
  }, [id, selectedTheatre, selectedTime, selectedDate]);

  useEffect(() => {
    if (id) {
      fetch(`/api/movies`)
        .then((res) => res.json())
        .then((data) => {
          const found = data.movies?.find((m: any) => String(m._id) === String(id));
          setMovie(found);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  // Fetch already booked seats when theatre/time/date selection changes
  // useEffect(() => {
  //   if (id && selectedTheatre && selectedTime && selectedDate) {
  //     fetch(`/api/bookings/status?movieId=${id}&theatre=${selectedTheatre}&time=${selectedTime}&date=${selectedDate}`)
  //       .then(res => res.json())
  //       .then(data => {
  //          setBookedSeats(data.bookedSeats || []);
  //       });
  //   }
  // }, [id, selectedTheatre, selectedTime, selectedDate]);
  useEffect(() => {
  if (!id || !selectedTheatre || !selectedTime || !selectedDate) return;

  const fetchBookedSeats = async () => {
    try {
      const res = await fetch(
        `/api/bookings/seats?movieId=${id}&theatre=${selectedTheatre}&time=${selectedTime}&date=${selectedDate}`
      );

      if (!res.ok) {
        console.log("Seat API error:", res.status);
        return;
      }

      const data = await res.json();

      console.log("BOOKED SEATS:", data);

      setBookedSeats(data.bookedSeats || []);
    } catch (err) {
      console.log("Fetch error:", err);
    }
  };

  fetchBookedSeats();
}, [id, selectedTheatre, selectedTime, selectedDate]);

  const getSeatInfo = (seat: string) => {
    const row = seat.charAt(0);
    if (["A", "B", "C"].includes(row)) return { tier: "VIP", price: 300, color: "border-amber-400 text-amber-700 bg-amber-50" };
    if (["D", "E", "F", "G"].includes(row)) return { tier: "BALCONY", price: 200, color: "border-blue-400 text-blue-700 bg-blue-50" };
    return { tier: "BENCH", price: 100, color: "border-gray-300 text-gray-500 bg-gray-100" }; // Darker gray for bench
  };

  const calculateTotal = () => {
    return selectedSeats.reduce((acc, seat) => acc + getSeatInfo(seat).price, 0);
  };

  const handleSecureBooking = async () => {
    if (selectedSeats.length === 0) return;
    
    setLoading(true);
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    
    try {
      // 1. Attempt to LOCK seats in DB
      const res = await fetch("/api/lock-seats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId: id,
          theatreName: selectedTheatre,
          showTime: selectedTime,
          showDate: selectedDate,
          seats: selectedSeats,
          userId: user.email,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Could not lock seats ❌ They might have just been taken.");
        // Refresh seats
        window.location.reload();
        return;
      }

      // 2. Broadcast Lock via Socket
      const socket = getSocket();
      if (socket) {
        socket.emit("seatLocked", {
          movieId: id,
          theatre: selectedTheatre,
          time: selectedTime,
          date: selectedDate,
          seats: selectedSeats,
        });
      }

      // 3. Redirect to Payment
      const total = calculateTotal();
      router.push(`/payment?movieId=${id}&movieTitle=${encodeURIComponent(movie.title)}&movieImage=${encodeURIComponent(movie.image)}&theatre=${selectedTheatre}&date=${selectedDate}&time=${selectedTime}&seats=${selectedSeats.join(",")}&total=${total}`);
    } catch (err) {
      console.error(err);
      alert("Something went wrong ❌");
    } finally {
      setLoading(false);
    }
  };

  const toggleSeat = (seat: string) => {
    if (bookedSeats.includes(seat)) return;
    if (selectedSeats.includes(seat)) {
      setSelectedSeats(selectedSeats.filter((s) => s !== seat));
    } else {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  const isExpired = (dateStr: string, timeStr: string) => {
    const now = new Date();
    const [year, month, day] = dateStr.split("-").map(Number);
    const [time, modifier] = timeStr.split(" ");
    let [hours, minutes] = time.split(":").map(Number);
    if (modifier === "PM" && hours < 12) hours += 12;
    if (modifier === "AM" && hours === 12) hours = 0;
    
    const showDateTime = new Date(year, month - 1, day, hours, minutes);
    const expireTime = new Date(showDateTime.getTime() + 5 * 60000);
    return now > expireTime;
  };

  const formatDisplayDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    return { dayName: days[d.getDay()], dayNum: d.getDate(), month: months[d.getMonth()] };
  };

  if (loading && !movie) return <div className="p-20 text-center font-black animate-pulse text-gray-400">LOADING EXPERIENCE...</div>;

  return (
    <div className="bg-gray-50 min-h-screen p-6 pb-32">
      <div className="max-w-5xl mx-auto">
        {/* 🍿 DATE SELECTOR */}
        <div className="flex gap-4 overflow-x-auto pb-6 no-scrollbar mb-8">
           {dates.map((date) => {
             const { dayName, dayNum, month } = formatDisplayDate(date);
             const isSelected = selectedDate === date;
             return (
               <button
                  key={date}
                  onClick={() => { setSelectedDate(date); setSelectedTheatre(""); setSelectedTime(""); setSelectedSeats([]); }}
                  className={`flex-shrink-0 w-20 h-24 rounded-3xl flex flex-col items-center justify-center transition-all ${
                    isSelected ? "bg-red-600 text-white shadow-2xl shadow-red-200 scale-110" : "bg-white text-gray-600 hover:bg-gray-100"
                  }`}
               >
                  <p className={`text-[9px] font-black tracking-widest ${isSelected ? "text-red-100" : "text-gray-400"}`}>{month}</p>
                  <p className="text-2xl font-black">{dayNum}</p>
                  <p className="text-[10px] font-bold">{dayName}</p>
               </button>
             );
           })}
        </div>

        {/* 🎬 MOVIE INFO */}
        {movie && (
          <div className="flex items-center gap-8 bg-white p-8 rounded-[3rem] shadow-xl border border-gray-100 mb-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-12 opacity-5 text-8xl font-black group-hover:scale-110 transition-transform">PASS</div>
            <img src={movie.image} alt={movie.title} className="w-32 h-44 object-cover rounded-[2rem] shadow-2xl relative z-10" />
            <div className="relative z-10">
              <span className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">{movie.industry}</span>
              <h1 className="text-4xl font-black text-gray-900 leading-tight mt-3">{movie.title}</h1>
              <p className="text-gray-400 mt-2 font-bold max-w-lg line-clamp-2">{movie.description}</p>
            </div>
          </div>
        )}

        {/* 🏢 THEATRE & TIME SELECTION */}
        <div className="bg-white p-10 rounded-[3rem] shadow-lg border border-gray-100 mb-8">
           <h2 className="text-xl font-black mb-10 text-gray-900 border-b pb-6">1. SELECT THEATRE & SLOT</h2>
           
           {movie?.theatres?.map((t: any) => {
             const availableShows = t.shows?.filter((s: any) => s.date === selectedDate && !isExpired(s.date, s.time)) || [];
             if (availableShows.length === 0) return null;
             
             return (
               <div key={t.name} className="mb-10 last:mb-0">
                  <div className="flex justify-between items-center mb-6">
                    <p className="text-gray-900 font-black tracking-tight flex items-center gap-2">🏢 {t.name}</p>
                    <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Active Screen</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                     {availableShows.map((s: any) => (
                       <button
                          key={s.time}
                          onClick={() => { setSelectedTheatre(t.name); setSelectedTime(s.time); setSelectedSeats([]); }}
                          className={`px-8 py-3 rounded-2xl border-2 font-black transition-all transform active:scale-95 ${
                            selectedTheatre === t.name && selectedTime === s.time 
                            ? "bg-red-600 text-white border-red-600 shadow-2xl shadow-red-200 scale-110" 
                            : "bg-gray-50 text-gray-400 border-transparent hover:border-red-200 hover:text-red-600 hover:bg-white"
                          }`}
                       >
                          {s.time}
                       </button>
                     ))}
                  </div>
               </div>
             )
           })}

           {(!movie?.theatres || movie.theatres.every((t: any) => (t.shows?.filter((s: any) => s.date === selectedDate && !isExpired(s.date, s.time)) || []).length === 0)) && (
             <div className="p-10 text-center bg-gray-50 rounded-[2rem] border-2 border-dashed">
                <p className="text-gray-400 font-black text-sm uppercase">NO SHOWS AVAILABLE FOR THIS DATE</p>
             </div>
           )}
        </div>

        {/* 🪑 SEAT SELECTION */}
        {selectedTime && (
          <div className="bg-white p-12 rounded-[4rem] shadow-2xl border border-gray-100 mb-6 animate-in zoom-in duration-500">
              <div className="flex justify-between items-center mb-16">
                 <div>
                   <h2 className="text-3xl font-black text-gray-900 tracking-tighter uppercase">Select Seats</h2>
                   <p className="text-[10px] text-gray-400 font-black tracking-widest mt-1 uppercase underline decoration-red-400 decoration-4 underline-offset-4">{selectedTheatre} • {selectedTime}</p>
                 </div>
                 <div className="flex gap-4">
                    <div className="bg-amber-50 text-amber-600 px-6 py-4 rounded-3xl text-[10px] font-black shadow-xl border border-amber-200">VIP ₹300</div>
                    <div className="bg-blue-50 text-blue-600 px-6 py-4 rounded-3xl text-[10px] font-black shadow-xl border border-blue-200">BALCONY ₹200</div>
                    <div className="bg-gray-50 text-gray-600 px-6 py-4 rounded-3xl text-[10px] font-black shadow-xl border border-gray-200">BENCH ₹100</div>
                 </div>
              </div>

             <div className="relative mb-24">
                <div className="w-[90%] mx-auto h-2 bg-red-600 rounded-[50%_50%_0_0] shadow-[0_15px_60px_-5px_rgba(239,68,68,0.5)]"></div>
                <p className="text-[11px] text-gray-300 mt-10 text-center uppercase tracking-[1em] font-black">All eyes on stage</p>
             </div>

              <div className="relative flex justify-center items-center gap-10">
                 {/* 🚪 LEFT DOOR */}
                 <div className="flex flex-col items-center gap-2 opacity-20">
                    <div className="w-10 h-64 bg-gray-900 rounded-lg flex items-center justify-center [writing-mode:vertical-lr] text-[10px] font-black text-white tracking-widest uppercase">ENTRY</div>
                    <div className="w-2 h-2 bg-red-600 rounded-full animate-ping mt-4"></div>
                 </div>

                 <div className="grid grid-cols-10 gap-x-3 gap-y-1 justify-center w-max">
                    {Array.from({ length: 100 }, (_, i) => {
                      const rowIdx = Math.floor(i / 10);
                      const colIdx = (i % 10) + 1;
                      const seat = `${String.fromCharCode(65 + rowIdx)}${colIdx}`;
                      const isBooked = bookedSeats.includes(seat);
                      const isSelected = selectedSeats.includes(seat);
                      const { color } = getSeatInfo(seat);

                      // Add Spacing (Aisle) between tiers: After Row C and Row G
                      const isLastRowOfTier = rowIdx === 2 || rowIdx === 6;

                      return (
                        <button
                          key={seat}
                          onClick={() => toggleSeat(seat)}
                          disabled={isBooked}
                          style={{ marginBottom: isLastRowOfTier ? '3rem' : '0.25rem' }}
                          className={`w-10 h-10 rounded-xl text-[10px] font-black transition-all active:scale-90 ${
                            isBooked ? "bg-gray-50 text-gray-200 cursor-not-allowed border-none shadow-none" :
                            isSelected ? "bg-red-600 text-white border-red-600 shadow-2xl shadow-red-200 scale-125 z-10" :
                            `border-2 hover:scale-110 ${color}`
                          }`}
                        >
                          {seat}
                        </button>
                      );
                    })}
                 </div>

                 {/* 🚪 RIGHT DOOR */}
                 <div className="flex flex-col items-center gap-2 opacity-20">
                    <div className="w-10 h-64 bg-gray-900 rounded-lg flex items-center justify-center [writing-mode:vertical-lr] text-[10px] font-black text-white tracking-widest uppercase text-center">EXIT</div>
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-ping mt-4"></div>
                 </div>
              </div>

             <div className="flex justify-center gap-16 text-[10px] font-black uppercase tracking-widest text-gray-400">
                <div className="flex items-center gap-3"><div className="w-6 h-6 bg-white border-2 border-gray-100 rounded-xl"></div> Available</div>
                <div className="flex items-center gap-3"><div className="w-6 h-6 bg-red-600 rounded-xl shadow-xl shadow-red-100"></div> Selection</div>
                <div className="flex items-center gap-3"><div className="w-6 h-6 bg-gray-50 rounded-xl"></div> Sold Out</div>
             </div>
          </div>
        )}

        {/* 💳 STICKY FOOTER */}
        {selectedSeats.length > 0 && (
          <div className="fixed bottom-0 left-0 w-full p-8 flex justify-center z-50 pointer-events-none">
             <div className="max-w-4xl w-full flex justify-between items-center bg-gray-900/95 backdrop-blur-3xl text-white p-6 rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/5 pointer-events-auto animate-in slide-in-from-bottom-8">
                 <div className="pl-8">
                   <p className="text-[12px] text-red-500 font-black uppercase tracking-widest mb-1">
                     {selectedSeats.length} SEATS ({Array.from(new Set(selectedSeats.map(s => getSeatInfo(s).tier))).join(" + ")})
                   </p>
                   <p className="text-4xl font-black tracking-tighter">₹{calculateTotal()}</p>
                 </div>
                 <button
                   onClick={handleSecureBooking}
                   disabled={loading}
                   className="bg-red-600 px-14 py-6 rounded-[2.5rem] font-black text-xl hover:bg-red-500 transition-all shadow-2xl shadow-red-600/20 active:scale-95 group flex items-center gap-4 disabled:bg-gray-700"
                 >
                   {loading ? "CHECKING SLOTS..." : "SECURE BOOKING"} <span className="group-hover:translate-x-2 transition-transform">→</span>
                 </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}