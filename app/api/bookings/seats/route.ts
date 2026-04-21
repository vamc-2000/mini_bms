import { connectDB } from "@/lib/db";
import { Booking } from "@/models/booking";
import { SeatLock } from "@/models/seatLock";

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    
    const movieId = searchParams.get("movieId");
    const theatreName = searchParams.get("theatre");
    const showTime = searchParams.get("time");
    const showDate = searchParams.get("date");

    if (!movieId || !theatreName || !showTime || !showDate) {
       return Response.json({ success: false, message: "Missing Query Parameters" }, { status: 400 });
    }

    // 🔥 Find all successful bookings
    const bookings = await Booking.find({
      movieId,
      theatreName,
      showTime,
      showDate
    });

    // 🔒 Find all active seat locks
    const locks = await SeatLock.find({
      movieId,
      theatreName,
      showTime,
      showDate,
      expiresAt: { $gt: new Date() }
    });

    // Flatten all seats from both collections
    const bookedSeats = [
        ...bookings.flatMap(b => b.seats),
        ...locks.flatMap(l => l.seats)
    ];

    // Deduplicate
    const uniqueBookedSeats = [...new Set(bookedSeats)];

    return Response.json({ success: true, bookedSeats: uniqueBookedSeats });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}
