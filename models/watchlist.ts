 import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: String,
  movieId: String,
  title: String,
  image: String,
});

export const Watchlist =
  mongoose.models.Watchlist ||
  mongoose.model("Watchlist", schema);