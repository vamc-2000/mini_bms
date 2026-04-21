import { connectDB } from "@/lib/db";
import { User } from "@/models/user";
import bcrypt from "bcryptjs";

// ✅ SIGNUP / LOGIN DISPATCHER
// Standardizing on POST for both operations, using an 'action' field or separate endpoints is better,
// but for now we'll stick to POST for Signup and separate the Login logic.

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const { email, password, action } = body;

    if (action === "login") {
      const user = await User.findOne({ email });
      if (!user) {
        return Response.json({ success: false, message: "Invalid credentials" }, { status: 401 });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return Response.json({ success: false, message: "Invalid credentials" }, { status: 401 });
      }

      return Response.json({ success: true, user });
    }

    // SIGNUP logic
    if (!email || !password) {
      return Response.json({ success: false, message: "Missing email or password" }, { status: 400 });
    }

    // 🔥 Strict Password Validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$]).{8,}$/;
    if (!passwordRegex.test(password)) {
      return Response.json({
        success: false,
        message: "Password must be at least 8 characters long and include an uppercase letter, lowercase letter, number, and special character (@, #, $)."
      }, { status: 400 });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return Response.json({ success: false, message: "User already exists" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      email,
      password: hashedPassword,
    });

    return Response.json({ success: true, user }, { status: 201 });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}

// Keep PUT for backward compatibility during transition if needed, 
// but it's better to update frontend and remove it.
export async function PUT(req: Request) {
  return POST(req); // Redirect to new POST logic
}