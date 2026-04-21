"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { getSocket } from "@/lib/socket";

function PaymentContent() {
  const params = useSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    setUser(storedUser);
  }, []);

  const movieId = params.get("movieId");
  const movieTitle = params.get("movieTitle") || "Movie";
  const movieImage = params.get("movieImage") || "";
  const theatre = params.get("theatre");
  const time = params.get("time");
  const seats = params.get("seats");
  const totalAmount = params.get("total") ? parseInt(params.get("total")!) : 0;

  const handlePayment = async () => {
    if (!user) {
      alert("Please login to complete booking ❗");
      router.push("/login");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId,
          movieTitle,
          movieImage,
          userId: user._id,
          seats: seats?.split(","),
          theatreName: theatre,
          showTime: time,
          totalAmount: totalAmount, // This is just the ticket total initially
        }),
      });

      const data = await res.json();

      if (data.success) {
        const socket = getSocket();
        if (socket) {
          socket.emit("seatBooked", { movieId, theatre, time, seats: seats?.split(",") });
        }
        alert("Seats Reserved Successfully! ✅ You can now add snacks and parking from your bookings page.");
        router.push("/bookings");
      } else {
        alert(data.message || "Booking failed ❌");
      }
    } catch (error) {
      console.error("Payment error:", error);
      alert("Something went wrong ❌");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-gray-50">
        <div className="bg-gray-900 p-10 text-white relative">
          <div className="absolute top-0 right-0 p-8 opacity-10 text-4xl">🔐</div>
          <h1 className="text-3xl font-black tracking-tight">Final Step</h1>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2">Secure Ticket Payment</p>
        </div>

        <div className="p-10">
          <div className="flex gap-6 mb-10 pb-8 border-b border-gray-100">
             {movieImage && <img src={movieImage} className="w-20 h-28 object-cover rounded-2xl shadow-xl" alt="Poster" />}
             <div className="flex flex-col justify-center">
                <h2 className="font-black text-xl text-gray-900 leading-tight">{movieTitle}</h2>
                <div className="flex flex-col gap-1 mt-2">
                   <p className="text-gray-400 font-black text-[10px] uppercase tracking-widest">Show Details</p>
                   <p className="text-gray-900 font-bold text-sm">{theatre}</p>
                   <p className="text-red-600 font-black text-sm">{time}</p>
                </div>
             </div>
          </div>

          <div className="space-y-6 mb-10">
            <div className="flex justify-between items-center">
               <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Seats</span>
               <span className="font-black text-gray-900 bg-gray-50 px-4 py-2 rounded-xl text-xs">{seats}</span>
            </div>
            <div className="flex justify-between items-end pt-8 border-t border-dashed border-gray-200">
               <span className="text-gray-900 font-black text-lg">Total Due</span>
               <span className="text-4xl font-black text-red-600 tracking-tighter">₹{totalAmount}</span>
            </div>
          </div>

          <button
            onClick={handlePayment}
            disabled={loading}
            className={`w-full py-6 rounded-[2rem] text-white font-black text-xl shadow-2xl shadow-red-200 transition-all transform active:scale-95 flex items-center justify-center gap-3 ${
              loading ? "bg-gray-400 cursor-not-allowed" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {loading ? "Processing..." : "PAY & BOOK SEATS"}
          </button>
          <p className="text-center text-[10px] text-gray-400 font-bold mt-6 uppercase tracking-widest italic">Optional snacks and parking can be added after booking</p>
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-100 flex items-center justify-center font-black animate-pulse text-gray-400">LOADING PAYMENT...</div>}>
      <PaymentContent />
    </Suspense>
  );
}