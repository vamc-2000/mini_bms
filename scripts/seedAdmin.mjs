import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env") });

const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  role: {
    type: String,
    default: "user",
  },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

async function seed() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not defined in .env");

    await mongoose.connect(uri);
    console.log("Connected to MongoDB Atlas ✅");

    const email = "admin@gmail.com";
    const password = "password";
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update or Create Admin
    const admin = await User.findOneAndUpdate(
      { email },
      { password: hashedPassword, role: "admin" },
      { upsert: true, new: true }
    );

    console.log(`🔥 Admin User Ready!`);
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Password: ${password}`);
    process.exit();
  } catch (error) {
    console.log("Error Seeding Admin:", error);
    process.exit(1);
  }
}

seed();
