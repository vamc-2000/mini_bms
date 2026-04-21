"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  const [movies, setMovies] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filteredMovies, setFilteredMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/movies")
      .then((res) => res.json())
      .then((data) => {
        setMovies(data.movies || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const filtered = movies.filter((m) =>
        m.title.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredMovies(filtered);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, movies]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        {/* 🔍 SEARCH AND HERO */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <h2 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Recommended <span className="text-red-600">Movies</span>
          </h2>
          <div className="relative w-full md:w-96">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-900 font-bold">🔍</span>
            <input
              placeholder="Search for movies, events, plays..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-300 shadow-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all outline-none text-gray-900 font-extrabold placeholder-gray-600"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* 🎬 MOVIE GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-8">
          {(search ? filteredMovies : movies).map((movie) => (
            <div
              key={movie._id}
              className="group bg-white rounded-2xl shadow-sm hover:shadow-2xl transition-all duration-300 border border-gray-100 overflow-hidden flex flex-col h-full transform hover:-translate-y-2"
            >
              {/* 🎬 IMAGE CONTAINER */}
              <div className="relative aspect-[2/3] overflow-hidden">
                <img
                  src={movie.image}
                  alt={movie.title}
                  className="w-full h-full object-cover transition duration-500 group-hover:scale-110"
                  onError={(e: any) => { e.target.src = "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=400&auto=format&fit=crop"; }}
                />
                <div className="absolute top-3 left-3 bg-gray-900/80 backdrop-blur-md text-white px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest">
                  {movie.industry || "Must Watch"}
                </div>
              </div>

              {/* 🎯 DETAILS */}
              <div className="p-4 flex flex-col flex-grow">
                <h3 className="font-bold text-gray-900 text-lg line-clamp-1 mb-1 group-hover:text-red-600 transition-colors">
                  {movie.title}
                </h3>
                <p className="text-xs text-gray-500 line-clamp-2 mb-4 flex-grow">
                  {movie.description || "Experience the magic of cinema. Join us for a journey like no other."}
                </p>

                <button
                  onClick={() => router.push(`/booking/${movie._id}`)}
                  className="w-full bg-red-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-red-200 hover:bg-red-700 active:scale-95 transition-all text-sm uppercase tracking-wider"
                >
                  Book Tickets
                </button>
              </div>
            </div>
          ))}
        </div>

        {!(search ? filteredMovies : movies).length && (
          <div className="text-center py-20">
            <p className="text-2xl text-gray-400 font-medium">No movies match your search 🎬</p>
          </div>
        )}
      </div>
    </div>
  );
}