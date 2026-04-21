import { connectDB } from "@/lib/db";
import { Booking } from "@/models/booking";

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const movieId = searchParams.get("movieId");
    const theatreName = searchParams.get("theatre");
    const showTime = searchParams.get("time");

    if (!movieId || !theatreName || !showTime) {
      return Response.json({ bookedSeats: [] });
    }

    const bookings = await Booking.find({
      movieId,
      theatreName,
      showTime
    });

    const bookedSeats = bookings.reduce((acc: string[], b: any) => {
      return [...acc, ...(b.seats || [])];
    }, []);

    return Response.json({ bookedSeats });
  } catch (error) {
    console.error("Status fetch error:", error);
    return Response.json({ bookedSeats: [] });
  }
}
