import { connectDB } from "@/lib/db";
import { Booking } from "@/models/booking";
import {SeatLock} from "@/models/seatLock";

export async function POST(req: Request) {
  try {
    await connectDB();

    const body = await req.json();
    const { movieId, movieTitle, movieImage, userId, seats, theatreName, showTime, showDate, totalAmount } = body;

    // 🔥 check already booked seats (NOW INCLUDES showDate)
    const existing = await Booking.find({
      movieId,
      theatreName,
      showTime,
      showDate, // Critical fix: separate bookings by day
      seats: { $in: seats },
    });

    if (existing.length > 0) {
      return Response.json({
        success: false,
        message: "Some seats already booked ❌",
      });
    }

    const booking = await Booking.create({
      movieId,
      movieTitle,
      movieImage,
      userId,
      seats,
      theatreName,
      showTime,
      showDate,
      totalAmount,
      paymentStatus: "success", // Automatically success for this implementation
    });

    await SeatLock.deleteMany({
      movieId,
      theatreName,
      showTime,
      showDate, // ✅ ADDED
      seats: { $in: seats },
    });

    return Response.json({
      success: true,
      data: booking,
    });
  } catch (err) {
    console.log(err);
    return Response.json({ success: false });
  }
}

// ✅ GET bookings
export async function GET(req: Request) {
  await connectDB();

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  const bookings = await Booking.find({ userId });

  return Response.json({ data: bookings });
}

// ✅ DELETE booking
export async function DELETE(req: Request) {
  await connectDB();

  const body = await req.json();
  await Booking.findByIdAndDelete(body.id);

  return Response.json({ success: true });
}