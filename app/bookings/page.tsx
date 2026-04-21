"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQR, setSelectedQR] = useState<string | null>(null);
  const [activeAddonId, setActiveAddonId] = useState<string | null>(null);
  const [addonType, setAddonType] = useState<"snacks" | "parking" | null>(null);

  const router = useRouter();

  // Addon selection state
  const [selectedSnacks, setSelectedSnacks] = useState<string[]>([]);
  const [selectedParking, setSelectedParking] = useState<string>("");

  const parkingPrices: any = { "Cycle": 10, "Bike": 30, "Car": 100, "Auto": 50 };

  const isExpired = (dateStr: string, timeStr: string) => {
    if (!dateStr || !timeStr) return false;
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

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      const res = await fetch(`/api/bookings?userId=${user._id}`);
      const data = await res.json();
      setBookings(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddonPayment = (booking: any) => {
    let addedPrice = 0;
    let url = `/payment/addon/${booking._id}?type=${addonType}`;

    if (addonType === "snacks") {
      addedPrice = selectedSnacks.reduce((acc, s) => acc + (s === "Popcorn" ? 200 : 50), 0);
      url += `&items=${selectedSnacks.join(",")}&price=${addedPrice}`;
    } else if (addonType === "parking") {
      addedPrice = parkingPrices[selectedParking];
      url += `&vehicle=${selectedParking}&price=${addedPrice}`;
    }

    if (addedPrice === 0) return alert("Please select an item first!");
    
    // Redirect to the dedicated checkout page
    router.push(url);
  };

  const downloadInvoice = async (booking: any) => {
    const doc = new jsPDF();
    const qrData = await QRCode.toDataURL(booking._id);

    // Header
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont("helvetica", "bold");
    doc.text("MOVIEPASS OFFICIAL INVOICE", 105, 25, { align: "center" });

    // Details
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.text(`Booking ID: ${booking._id}`, 20, 50);
    doc.text(`User ID: ${booking.userId}`, 20, 55);
    doc.text(`Date: ${new Date(booking.createdAt || Date.now()).toLocaleDateString()}`, 150, 50);

    doc.setDrawColor(240, 240, 240);
    doc.line(20, 60, 190, 60);

    // Ticket Section
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Ticket Reservation", 20, 75);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Movie: ${booking.movieTitle}`, 20, 85);
    doc.text(`Theatre: ${booking.theatreName}`, 20, 92);
    doc.text(`Seats: ${booking.seats?.join(", ")}`, 20, 99);
    doc.text(`Base Price: Rs. ${booking.seats?.length * 150}`, 150, 99, { align: "right" });

    let currentY = 110;

    // Snacks Section
    if (booking.snacksPaid && booking.snacks?.length > 0) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Refreshments (Interval Snacks)", 20, currentY);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      booking.snacks.forEach((s: string, idx: number) => {
        doc.text(`- ${s}`, 20, currentY + 10 + (idx * 6));
      });
      const snackPrice = booking.snacks.reduce((acc: number, s: string) => acc + (s === "Popcorn" ? 200 : 50), 0);
      doc.text(`Snack Total: Rs. ${snackPrice}`, 150, currentY + 10, { align: "right" });
      currentY += 20 + (booking.snacks.length * 6);
    }

    // Parking Section
    if (booking.parking?.paid) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Parking Authorization", 20, currentY);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Vehicle: ${booking.parking.vehicleType}`, 20, currentY + 10);
      doc.text(`Parking Fee: Rs. ${booking.parking.price}`, 150, currentY + 10, { align: "right" });
      currentY += 25;
    }

    // Total
    doc.setDrawColor(0, 0, 0);
    doc.line(20, currentY, 190, currentY);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("GRANT TOTAL", 20, currentY + 15);
    doc.text(`Rs. ${booking.totalAmount}`, 150, currentY + 15, { align: "right" });

    // QR & Footer
    doc.addImage(qrData, 'PNG', 85, currentY + 30, 40, 40);
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text("This is a computer generated invoice and serves as your entry token.", 105, 280, { align: "center" });

    doc.save(`Invoice_${booking._id}.pdf`);
  };

  if (loading) return <div className="p-20 text-center font-black">Fetching Your Library...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8 flex flex-col items-center">
      <div className="max-w-5xl w-full">
        <h1 className="text-5xl font-black text-gray-900 mb-12 tracking-tighter">My <span className="text-red-600 underline decoration-8 decoration-red-100 underline-offset-8">Experiences</span></h1>

        <div className="space-y-8">
          {bookings.map(booking => (
            <div key={booking._id} className="bg-white rounded-[2.5rem] p-8 shadow-2xl border border-gray-100 flex flex-col lg:flex-row gap-8 relative overflow-hidden">
               {/* Poster Background Blur Effect */}
               <div className="absolute -left-20 -top-20 w-64 h-64 bg-red-500/5 blur-[100px] rounded-full"></div>
               
               <img src={booking.movieImage} className="w-full lg:w-40 h-60 object-cover rounded-3xl shadow-2xl relative z-10" />

               <div className="flex-grow relative z-10">
                  <div className="flex justify-between items-start mb-4">
                     <div>
                        <h2 className="text-3xl font-black text-gray-900 leading-tight">{booking.movieTitle}</h2>
                        <p className="text-gray-400 font-bold tracking-widest uppercase text-[10px] mt-1">{booking.theatreName}</p>
                     </div>
                     <span className="bg-green-50 text-green-600 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-green-100">CONFIRMED</span>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                     <div className="bg-gray-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-gray-300 uppercase mb-1">Time</p>
                        <p className="font-black text-gray-900 text-sm">{booking.showTime}</p>
                     </div>
                     <div className="bg-gray-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-gray-300 uppercase mb-1">Seats</p>
                        <p className="font-black text-gray-900 text-sm">{booking.seats?.join(", ")}</p>
                     </div>
                     <div className="bg-gray-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-gray-300 uppercase mb-1">Snacks</p>
                        <p className={`font-black text-sm ${booking.snacksPaid ? "text-green-600" : "text-gray-400 italic"}`}>
                           {booking.snacksPaid ? "✔ Paid" : "None"}
                        </p>
                     </div>
                     <div className="bg-gray-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-gray-300 uppercase mb-1">Parking</p>
                        <p className={`font-black text-sm ${booking.parking?.paid ? "text-green-600" : "text-gray-400 italic"}`}>
                           {booking.parking?.paid ? `✔ ${booking.parking.vehicleType}` : "None"}
                        </p>
                     </div>
                  </div>

                  <div className="flex flex-wrap gap-3 items-center">
                     <button onClick={() => downloadInvoice(booking)} className="bg-gray-900 text-white px-8 py-3 rounded-2xl font-black text-xs hover:bg-black transition-all shadow-xl">INVOICE</button>
                     <button onClick={() => { 
                        const qrInfo = JSON.stringify({
                          id: booking._id,
                          seats: booking.seats,
                          date: booking.showDate,
                          time: booking.showTime,
                          snacks: booking.snacksPaid ? "YES" : "NO",
                          parking: booking.parking?.paid ? "YES" : "NO"
                        });
                        QRCode.toDataURL(qrInfo).then(url => setSelectedQR(url)); 
                     }} className="border-2 border-gray-900 text-gray-900 px-8 py-3 rounded-2xl font-black text-xs hover:bg-gray-900 hover:text-white transition-all">ENTRY QR</button>
                     
                     {booking.snacksPaid ? (
                        <div className="bg-green-50 text-green-600 px-6 py-3 rounded-2xl font-black text-xs border border-green-200">🥗 SNACKS PAID</div>
                     ) : !isExpired(booking.showDate, booking.showTime) && (
                        <button onClick={() => { setActiveAddonId(booking._id); setAddonType("snacks"); }} className="bg-red-50 text-red-600 px-6 py-3 rounded-2xl font-black text-xs border border-red-200 hover:bg-red-100 transition-all">+ ADD SNACKS</button>
                     )}

                     {booking.parking?.paid ? (
                        <div className="bg-blue-50 text-blue-600 px-6 py-3 rounded-2xl font-black text-xs border border-blue-200">🅿️ PARKING PAID</div>
                     ) : !isExpired(booking.showDate, booking.showTime) && (
                        <button onClick={() => { setActiveAddonId(booking._id); setAddonType("parking"); }} className="bg-blue-50 text-blue-600 px-6 py-3 rounded-2xl font-black text-xs border border-blue-200 hover:bg-blue-100 transition-all">+ ADD PARKING</button>
                     )}
                  </div>
               </div>
            </div>
          ))}
        </div>
      </div>

      {/* ADDON MODAL */}
      {activeAddonId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[500] p-4">
           <div className="bg-white rounded-[3rem] p-10 max-w-lg w-full shadow-2xl relative overflow-hidden animate-in zoom-in duration-300">
              <button onClick={() => { setActiveAddonId(null); setAddonType(null); }} className="absolute top-8 right-8 text-gray-300 hover:text-gray-900 font-bold">CANCEL</button>
              
              <h2 className="text-3xl font-black text-gray-900 mb-2">{addonType === "snacks" ? "Snack Up!" : "Reserve Parking"}</h2>
              <p className="text-gray-400 font-bold text-xs uppercase tracking-widest border-b pb-6 mb-8">Exclusive Online Prices</p>

              {addonType === "snacks" ? (
                <div className="space-y-4 mb-8">
                   <div onClick={() => setSelectedSnacks(prev => prev.includes("Popcorn") ? prev.filter(p => p !== "Popcorn") : [...prev, "Popcorn"])} className={`flex justify-between items-center p-6 rounded-2xl border-4 cursor-pointer transition-all ${selectedSnacks.includes("Popcorn") ? "border-red-500 bg-red-50 scale-[1.02]" : "border-gray-50"}`}>
                      <div className="flex items-center gap-4"><span className="text-3xl">🍿</span> <span className="font-black">Large Popcorn</span></div>
                      <span className="font-black text-red-600 text-lg">₹200</span>
                   </div>
                   <div onClick={() => setSelectedSnacks(prev => prev.includes("Water") ? prev.filter(p => p !== "Water") : [...prev, "Water"])} className={`flex justify-between items-center p-6 rounded-2xl border-4 cursor-pointer transition-all ${selectedSnacks.includes("Water") ? "border-red-500 bg-red-50 scale-[1.02]" : "border-gray-50"}`}>
                      <div className="flex items-center gap-4"><span className="text-3xl">💧</span> <span className="font-black">Botttled Water</span></div>
                      <span className="font-black text-red-600 text-lg">₹50</span>
                   </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 mb-8">
                   {Object.keys(parkingPrices).map(p => (
                     <div key={p} onClick={() => setSelectedParking(p)} className={`p-6 rounded-2xl border-4 cursor-pointer transition-all flex flex-col items-center ${selectedParking === p ? "border-blue-500 bg-blue-50 scale-105" : "border-gray-50"}`}>
                        <span className="text-2xl mb-2">{p === "Cycle" ? "🚲" : p === "Bike" ? "🏍️" : p === "Car" ? "🚗" : "🛺"}</span>
                        <span className="font-black block text-sm">{p}</span>
                        <span className="text-blue-600 font-black text-xs mt-1">₹{parkingPrices[p]}</span>
                     </div>
                   ))}
                </div>
              )}

              <button 
                onClick={() => handleAddonPayment(bookings.find(b => b._id === activeAddonId))}
                className="w-full bg-gray-900 text-white py-6 rounded-[2rem] font-black text-xl hover:bg-black transition-all shadow-2xl active:scale-95"
              >
                PAY & CONFIRM
              </button>
           </div>
        </div>
      )}

      {/* QR MODAL */}
      {selectedQR && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-lg flex flex-col items-center justify-center z-[1000] p-4">
           <div className="max-w-sm w-full bg-white p-10 rounded-[3rem] text-center shadow-2xl">
              <h3 className="text-2xl font-black text-gray-900 mb-8 uppercase tracking-tighter">Your Access Token</h3>
              <img src={selectedQR} className="w-full h-auto border-8 border-gray-50 rounded-3xl p-4 shadow-inner" alt="QR" />
              <p className="text-[10px] font-bold text-gray-400 mt-8 tracking-[0.4em] uppercase">Scan at Entrance</p>
              <button onClick={() => setSelectedQR(null)} className="mt-8 bg-red-600 text-white w-full py-4 rounded-2xl font-black shadow-xl shadow-red-200">CLOSE</button>
           </div>
        </div>
      )}
    </div>
  );
}