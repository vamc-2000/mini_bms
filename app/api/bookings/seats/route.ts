import { connectDB } from "@/lib/db";
import { Booking } from "@/models/booking";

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

    // 🔥 Find all successful bookings for this specific slot
    const bookings = await Booking.find({
      movieId,
      theatreName,
      showTime,
      showDate
    });

    // Flatten all seats from all bookings into a single array
    const bookedSeats = bookings.flatMap(b => b.seats);

    return Response.json({ success: true, bookedSeats });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}
