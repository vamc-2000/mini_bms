import mongoose from "mongoose";

const showSchema = new mongoose.Schema({
  date: String, // "YYYY-MM-DD"
  time: String, // "10:00 AM"
});

const theatreSchema = new mongoose.Schema({
  name: String,
  capacity: Number,
  seats: [String],
  shows: [showSchema], // ✅ REPLACED showTimes: [String]
});

const movieSchema = new mongoose.Schema({
  title: String,
  image: String,
  description: String,
  industry: String,
  trailer: String,
  theatres: [theatreSchema],
});

export const Movie =
  mongoose.models.Movie || mongoose.model("Movie", movieSchema);