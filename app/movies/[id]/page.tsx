import { connectDB } from "@/lib/db";
import { Movie } from "@/models/movie";
import Link from "next/link";


export async function generateMetadata({ params }: any) {
  return {
    title: `Movie - ${params.id}`,
  };
}
export default async function MovieDetails({ params }: any) {
  const resolvedParams = await params; // ✅ FIX
  const id = resolvedParams.id;

  console.log("PARAM ID:", id);

  if (!id) {
    return <div>Invalid Movie ID ❌</div>;
  }

  await connectDB();

  const movie = await Movie.findById(id);

  console.log("DB MOVIE:", movie);

  if (!movie) {
    return <div>Movie not found (ID: {id})</div>;
  }
  

  return (
    <div className="p-6">
      <img
        src={movie.image}
        alt={movie.title}
        className="w-40 h-40 object-cover rounded"
      />

      <h1 className="text-2xl font-bold mt-4">
        {movie.title}
      </h1>

      <p className="mt-2">{movie.description}</p>

      <Link href={`/booking/${id}?title=${movie.title}&image=${movie.image}`}>
        <button className="mt-4 bg-blue-500 text-white px-4 py-2 rounded">
          Book Tickets
        </button>
      </Link>
    </div>
  );
}