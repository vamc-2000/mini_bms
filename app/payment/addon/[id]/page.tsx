"use client";

import { useSearchParams, useRouter, useParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";

function AddonPaymentContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const bookingId = params?.id;

  const type = searchParams.get("type"); // "snacks" or "parking"
  const selection = searchParams.get("items")?.split(",") || [];
  const vehicle = searchParams.get("vehicle");
  const price = parseInt(searchParams.get("price") || "0");

  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSkip, setShowSkip] = useState(false);

  useEffect(() => {
    if (bookingId) {
      console.log("Validating booking ID:", bookingId);
      
      const timer = setTimeout(() => {
        setShowSkip(true);
      }, 5000);

      fetch(`/api/bookings/status/${bookingId}`)
        .then(async res => {
          const data = await res.json();
          if (data.success) {
            setBooking(data.data);
          } else {
            setError(data.message || "Booking verification failed");
          }
        })
        .catch(err => {
          console.error("Fetch error:", err);
          setError("Connection error during validation");
        })
        .finally(() => clearTimeout(timer));

      return () => clearTimeout(timer);
    }
  }, [bookingId]);

  const handlePayment = async () => {
    setLoading(true);
    try {
      const patchData: any = {};
      if (type === "snacks") {
        patchData.snacks = selection;
        patchData.snacksPaid = true;
      } else {
        patchData.parking = { vehicleType: vehicle, price: price, paid: true };
      }
      
      patchData.totalAmount = (booking?.totalAmount || 0) + price;

      const res = await fetch(`/api/bookings/status/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchData)
      });

      const responseData = await res.json();
      if (responseData.success) {
        alert("Payment Successful! ✅ Addon confirmed.");
        router.push("/bookings");
      } else {
        throw new Error(responseData.message || "Payment failed");
      }
    } catch (error: any) {
      console.error(error);
      alert(`Payment failed: ${error.message} ❌`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-gray-100 flex flex-col relative min-h-[600px]">
        
        {/* 🍿 LOADING OVERLAY */}
        {!booking && !error && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-10 text-center">
               <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-8"></div>
               <h2 className="text-2xl font-black text-gray-900 mb-2">Validating Booking</h2>
               <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Securing your session...</p>
            </div>
        )}

        {/* 💳 MAIN UI (Visible even if backup needed) */}
        <div className="bg-gray-900 p-10 text-white relative h-48 flex flex-col justify-end">
           <div className="absolute top-0 right-0 p-8 opacity-10 text-6xl">✨</div>
           <h1 className="text-3xl font-black tracking-tight">{type === "snacks" ? "Snack Checkout" : "Parking Pass"}</h1>
           <p className="text-red-500 font-black text-[10px] uppercase tracking-widest mt-2 underline decoration-red-500 decoration-4">Add-on Service</p>
        </div>

        <div className="p-10 flex-grow flex flex-col">
          <div className="mb-8 pb-8 border-b border-gray-100">
             <p className="text-[10px] text-gray-300 font-black uppercase mb-4 tracking-widest">Order Summary</p>
             <div className="flex justify-between items-center mb-2">
                <span className="font-black text-gray-900">{type === "snacks" ? selection.join(", ") : vehicle}</span>
                <span className="font-black text-red-600 text-2xl">₹{price}</span>
             </div>
             <p className="text-[10px] text-gray-400 font-bold italic mt-2">Reserved for Booking: {bookingId?.toString().slice(-8)}</p>
          </div>

          <div className="bg-gray-50 p-8 rounded-[2.5rem] mb-10 border border-gray-100">
             <div className="flex justify-between items-center text-gray-900 font-black text-xl">
                <span>Payable Amount</span>
                <span className="text-4xl text-gray-900 tracking-tighter">₹{price}</span>
             </div>
             <p className="text-[9px] text-gray-400 mt-2 font-bold uppercase tracking-widest">Transaction Secure via Payment Gateway</p>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 p-4 rounded-2xl border border-red-100 text-center">
              <p className="text-red-600 font-black text-[10px] uppercase mb-2">Notice: {error}</p>
              <p className="text-gray-400 text-[10px] font-bold">You can still proceed if you have a valid confirmation ID.</p>
            </div>
          )}

          <div className="mt-auto">
             <button
                onClick={handlePayment}
                disabled={loading}
                className={`w-full py-7 rounded-[2.5rem] text-white font-black text-xl shadow-2xl shadow-red-100 transition-all transform active:scale-95 flex items-center justify-center gap-3 ${
                  loading ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-red-600 hover:bg-black"
                }`}
             >
                {loading ? "AUTHORIZING..." : "PAY & CONFIRM"}
             </button>
             
             <button 
               onClick={() => router.push("/bookings")} 
               className="w-full mt-4 py-3 rounded-2xl text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-gray-900 transition-all underline decoration-gray-200"
             >
               CANCEL & GO BACK
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AddonPaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center font-black animate-pulse text-gray-400">LOADING CHECKOUT...</div>}>
      <AddonPaymentContent />
    </Suspense>
  );
}
