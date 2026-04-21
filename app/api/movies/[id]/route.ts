import { connectDB } from "@/lib/db";
import { Movie } from "@/models/movie";

// ✅ GET SINGLE MOVIE
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const movie = await Movie.findById(id);
    if (!movie) return Response.json({ success: false, message: "Movie not found" }, { status: 404 });
    return Response.json({ success: true, movie });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}

// ✅ UPDATE MOVIE (Theatres, Shows, Info)
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const movie = await Movie.findByIdAndUpdate(id, body, { new: true });
    
    if (!movie) return Response.json({ success: false, message: "Movie not found" }, { status: 404 });
    
    return Response.json({ success: true, movie });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}

// ✅ DELETE MOVIE
// export async function DELETE(req: Request, { params }: { params: { id: string } }) {
//   try {
//     await connectDB();
//     const movie = await Movie.findByIdAndDelete(params.id);
//     if (!movie) return Response.json({ success: false, message: "Movie not found" }, { status: 404 });
//     return Response.json({ success: true, message: "Movie deleted" });
//   } catch (error: any) {
//     return Response.json({ success: false, message: error.message }, { status: 500 });
//   }
// }


export async function DELETE(req: Request, { params }: any) {
  await connectDB();

  const { id } = await params; // ✅ FIX

  const movie = await Movie.findByIdAndDelete(id);

  if (!movie) {
    return Response.json({ success: false, message: "Movie not found" }, { status: 404 });
  }

  return Response.json({ success: true, message: "Movie deleted" });
}