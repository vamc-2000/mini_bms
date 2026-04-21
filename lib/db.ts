import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

export const connectDB = async () => {
  // If already connected, don't reconnect
  if (mongoose.connection.readyState >= 1) return;

  try {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI is not defined in environment variables");
    }

    await mongoose.connect(MONGODB_URI, {
      bufferCommands: false, // Prevents "buffering timed out" by failing fast if connection is down
      connectTimeoutMS: 20000, // 20s timeout for cloud connection
    });

    console.log("MongoDB Connected ✅");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error);
    // This will help you see the IP whitelist issue clearly in Vercel logs
    throw error; 
  }
};