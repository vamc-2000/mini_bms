import { connectDB } from "@/lib/db";
import { Movie } from "@/models/movie";

// ✅ ADD MOVIE
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const movie = await Movie.create(body);
    return Response.json({ success: true, movie }, { status: 201 });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}

// ✅ GET ALL MOVIES
export async function GET() {
  try {
    await connectDB();
    const movies = await Movie.find();
    return Response.json({ success: true, movies });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}