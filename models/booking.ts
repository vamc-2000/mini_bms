import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  movieId: String,
  movieTitle: String,
  movieImage: String,
  theatreName: String,
  showTime: String,
  showDate: String,          // ✅ ADDED: "YYYY-MM-DD"
  seats: [String],
  userId: String,
  
  // 🍿 SNACKS (Optional Add-on)
  snacks: {
    type: [String],
    default: []
  },
  snacksPaid: {
    type: Boolean,
    default: false
  },

  // 🚗 PARKING (Optional Add-on)
  parking: {
    vehicleType: { type: String, default: "" }, // Cycle, Bike, Car, Auto
    price: { type: Number, default: 0 },
    paid: { type: Boolean, default: false }
  },

  totalAmount: {
    type: Number,
    default: 0
  },
  createdAt: { type: Date, default: Date.now }
});

export const Booking =
  mongoose.models.Booking || mongoose.model("Booking", bookingSchema);