 import { connectDB } from "@/lib/db";
import { Booking } from "@/models/booking";
import { SeatLock } from "@/models/seatLock";

export async function GET(req: Request) {
  await connectDB();

  const { searchParams } = new URL(req.url);
  const movieId = searchParams.get("movieId");
  const theatreName = searchParams.get("theatreName");
  const showTime = searchParams.get("showTime");

  // booked seats
  const bookings = await Booking.find({
    movieId,
    theatreName,
    showTime,
  });

  const bookedSeats = bookings.flatMap((b) => b.seats);

  // locked seats
  const locks = await SeatLock.find({
    movieId,
    theatreName,
    showTime,
  });

  const lockedSeats = locks.flatMap((l) => l.seats);

  return Response.json({
    bookedSeats,
    lockedSeats,
  });
}