"use client";

import { useRouter } from "next/navigation";

export default function MovieCard({ movie }: any) {
  const router = useRouter();

  return (
    <div
      onClick={() => {
        console.log("MOVIE OBJECT:", movie); // 🔥 DEBUG
        console.log("MOVIE ID:", movie._id); // 🔥 DEBUG

        router.push(`/movies/${movie._id}`);
      }}
      className="border p-3 rounded-xl shadow hover:shadow-lg cursor-pointer"
    >
      <div className="relative group">
  <img
    src={movie.image}
    className="w-full h-60 object-cover rounded group-hover:opacity-0"
  />

  {/* 🎥 VIDEO PREVIEW */}
  <video
    src={movie.trailer}
    autoPlay
    muted
    loop
    className="absolute top-0 left-0 w-full h-60 object-cover rounded opacity-0 group-hover:opacity-100"
  />
</div>
      <h2>{movie.title}</h2>
    </div>
  );
}