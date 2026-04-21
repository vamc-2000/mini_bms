import { connectDB } from "@/lib/db";
import { SeatLock } from "@/models/seatLock";

export async function POST(req: Request) {
  try {
    await connectDB();

    const body = await req.json();
    const { movieId, seats, theatreName, showTime, showDate, userId } = body;

    // remove expired locks (manual cleanup fallback)
    await SeatLock.deleteMany({
      expiresAt: { $lt: new Date() },
    });

    // check if seats already locked for this SPECIFIC show
    const existing = await SeatLock.find({
      movieId,
      theatreName,
      showTime,
      showDate,
      seats: { $in: seats },
    });

    if (existing.length > 0) {
      return Response.json({
        success: false,
        message: "Seats already locked ❌",
      }, { status: 409 }); // 409 Conflict
    }

    // lock for 5 minutes
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await SeatLock.create({
      movieId,
      seats,
      theatreName,
      showTime,
      showDate, // ✅ ADDED
      userId,
      expiresAt,
    });

    return Response.json({ success: true }, { status: 201 });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}