import mongoose from "mongoose";

const seatLockSchema = new mongoose.Schema({
  movieId: String,
  theatreName: String,
  showTime: String,
  showDate: String,
  seats: [String],
  userId: String,
  expiresAt: { type: Date, default: Date.now, index: { expires: 300 } },
});

seatLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const SeatLock =
  mongoose.models.SeatLock || mongoose.model("SeatLock", seatLockSchema);