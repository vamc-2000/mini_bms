"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminPage() {
  const router = useRouter();
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Movie Form State (Create/Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [industry, setIndustry] = useState("Bollywood");

  // Show Form State
  const [selectedMovieId, setSelectedMovieId] = useState("");
  const [theatreName, setTheatreName] = useState("");
  const [showTime, setShowTime] = useState("");
  const [showDate, setShowDate] = useState(new Date().toISOString().split("T")[0]);
  const [scheduling, setScheduling] = useState(false);

  const DEFAULT_SHOW_TIMES = ["9:00 AM", "12:00 PM", "3:00 PM", "6:00 PM", "9:00 PM", "12:00 AM"];

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (user?.role !== "admin") {
      router.push("/");
    } else {
      fetchMovies();
    }
  }, []);

  const fetchMovies = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/movies");
      const data = await res.json();
      setMovies(data.movies || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMovie = async () => {
    if (!title || !image) return alert("Title and Image are required");
    
    let theatresToPreserve = [];
    if (editingId) {
      const existingMovie = movies.find(m => m._id === editingId);
      theatresToPreserve = existingMovie?.theatres || [];
    }

    const method = editingId ? "PUT" : "POST";
    const url = editingId ? `/api/movies/${editingId}` : "/api/movies";
    
    // 🔥 FIX: Include theatres to prevent data loss during info updates
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, image, description, industry, theatres: theatresToPreserve }),
    });

    if ((await res.json()).success) {
      alert(`Movie ${editingId ? "updated" : "added"} successfully ✅`);
      resetForm();
      fetchMovies();
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle(""); setImage(""); setDescription(""); setIndustry("Bollywood");
  };

  const handleEditClick = (movie: any) => {
    setEditingId(movie._id);
    setTitle(movie.title);
    setImage(movie.image);
    setDescription(movie.description);
    setIndustry(movie.industry);
    // Auto-scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMovie = async (id: string) => {
    if (!confirm("Are you sure? This will delete all theatres and shows too!")) return;
    await fetch(`/api/movies/${id}`, { method: "DELETE" });
    fetchMovies();
  };

;

  const handleAddShow = async () => {
    if (!selectedMovieId || !theatreName || !showTime || !showDate) return alert("Fill all fields");
    const movie = movies.find(m => m._id === selectedMovieId);
    if (!movie) return;

    // Use map for true immutability
    const updatedTheatres = movie.theatres ? [...movie.theatres] : [];
    const theatreIdx = updatedTheatres.findIndex(t => t.name === theatreName);

    if (theatreIdx > -1) {
       // Deeply clone the theatre and its shows
       const targetTheatre = { ...updatedTheatres[theatreIdx] };
       targetTheatre.shows = [...(targetTheatre.shows || []), { date: showDate, time: showTime }];
       updatedTheatres[theatreIdx] = targetTheatre;
    } else {
       updatedTheatres.push({
         name: theatreName,
         capacity: 100,
         seats: Array.from({ length: 100 }, (_, i) => `${String.fromCharCode(65 + Math.floor(i / 10))}${(i % 10) + 1}`),
         shows: [{ date: showDate, time: showTime }]
       });
    }

    const res = await fetch(`/api/movies/${selectedMovieId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theatres: updatedTheatres }),
    });

    if ((await res.json()).success) {
      alert("Show added successfully ✅");
      setShowTime("");
      fetchMovies();
    }
  };

  const handleAutoSchedule = async () => {
    if (!selectedMovieId || !theatreName || !showDate) return alert("Select Movie, Screen, and Start Date");
    setScheduling(true);
    
    try {
      const movie = movies.find(m => m._id === selectedMovieId);
      if (!movie) return;

      const generatedShows: { date: string; time: string }[] = [];
      const startDate = new Date(showDate);

      // Generate 6 shows per day for 7 days
      for (let i = 0; i < 7; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        const dateStr = d.toISOString().split("T")[0];
        
        DEFAULT_SHOW_TIMES.forEach(time => {
          generatedShows.push({ date: dateStr, time });
        });
      }

      // "App Clear Out" - Filter out the old theatre entry and replace it completely
      const filteredTheatres = (movie.theatres || []).filter((t: any) => t.name !== theatreName);
      
      const newTheatreEntry = {
        name: theatreName,
        capacity: 100,
        seats: Array.from({ length: 100 }, (_, i) => `${String.fromCharCode(65 + Math.floor(i / 10))}${(i % 10) + 1}`),
        shows: generatedShows
      };

      const finalTheatres = [...filteredTheatres, newTheatreEntry];

      const res = await fetch(`/api/movies/${selectedMovieId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theatres: finalTheatres }),
      });

      if ((await res.json()).success) {
        alert(`7-Day Schedule Generated for ${theatreName}! ✅ (42 Total Shows)`);
        fetchMovies();
      }
    } catch (error) {
      console.error(error);
      alert("Scheduling failed ❌");
    } finally {
      setScheduling(false);
    }
  };

  const removeExpiredShows = async () => {
    const now = new Date();
    let count = 0;

    for (const movie of movies) {
      let changed = false;
      const updatedTheatres = movie.theatres.map((t: any) => {
        const filteredShows = t.shows.filter((show: any) => {
          const showDateObj = parseShowDateTime(show.date, show.time);
          const expireTime = new Date(showDateObj.getTime() + 5 * 60000);
          if (now > expireTime) {
            changed = true;
            count++;
            return false;
          }
          return true;
        });
        return { ...t, shows: filteredShows };
      }).filter((t: any) => t.shows.length > 0);

      if (changed) {
        await fetch(`/api/movies/${movie._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theatres: updatedTheatres }),
        });
      }
    }
    if (count > 0) {
      alert(`Removed ${count} expired shows 🧹`);
      fetchMovies();
    } else {
      alert("No expired shows found.");
    }
  };

  const parseShowDateTime = (dateStr: string, timeStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const [time, modifier] = timeStr.split(" ");
    let [hours, minutes] = time.split(":").map(Number);
    if (modifier === "PM" && hours < 12) hours += 12;
    if (modifier === "AM" && hours === 12) hours = 0;
    return new Date(year, month - 1, day, hours, minutes);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* 🚀 STICKY HEADER */}
      <header className="bg-white border-b sticky top-0 z-[100] px-8 py-6 shadow-sm flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
             <span className="p-2 bg-red-600 text-white rounded-xl shadow-lg">🛠️</span>
             Admin <span className="text-red-600">Console</span>
           </h1>
           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Unified Movie & Show Management</p>
        </div>
        <button 
          onClick={removeExpiredShows}
          className="bg-gray-900 text-white px-8 py-3 rounded-2xl font-black text-xs hover:bg-black transition-all shadow-xl flex items-center gap-2"
        >
          🧹 CLEAN UP EXPIRED SHOWS
        </button>
      </header>

      <div className="max-w-7xl mx-auto px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* 🎥 LEFT: MOVIE MANAGEMENT (4 columns) */}
        <div className="lg:col-span-4 space-y-8">
           {/* CREATE / EDIT FORM */}
           <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl border border-gray-100 sticky top-32">
              <h2 className="text-xl font-black mb-8 border-l-4 border-red-600 pl-4">{editingId ? "Edit Movie Info" : "Register New Movie"}</h2>
              <div className="space-y-6">
                 {image && <img src={image} className="w-full h-40 object-cover rounded-2xl shadow-md" alt="Preview" />}
                 <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">Title</label>
                    <input value={title} onChange={e => setTitle(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-bold border-none ring-2 ring-transparent focus:ring-red-500 transition-all" />
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">Poster URL</label>
                    <input value={image} onChange={e => setImage(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-bold border-none ring-2 ring-transparent focus:ring-red-500 transition-all" />
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">Description</label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-bold border-none ring-2 ring-transparent focus:ring-red-500 transition-all h-24" />
                 </div>
                 <div className="flex gap-4">
                    <button onClick={handleSaveMovie} className="flex-grow bg-red-600 text-white py-4 rounded-2xl font-black shadow-xl hover:bg-red-700 transition-all">
                       {editingId ? "UPDATE" : "PUBLISH"}
                    </button>
                    {editingId && (
                       <button onClick={resetForm} className="px-6 bg-gray-100 text-gray-400 rounded-2xl font-black">X</button>
                    )}
                 </div>
              </div>
           </div>
        </div>

        {/* 🎬 MIDDLE: SHOW SCHEDULING (4 columns) */}
        <div className="lg:col-span-4 space-y-8">
           <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl border border-gray-100 sticky top-32">
              <h2 className="text-xl font-black mb-8 border-l-4 border-blue-600 pl-4">Schedule Shows</h2>
              <div className="space-y-6">
                 <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">1. Select Movie</label>
                    <select value={selectedMovieId} onChange={e => setSelectedMovieId(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-black border-none ring-2 ring-transparent focus:ring-blue-500 transition-all">
                       <option value="">Choose Movie...</option>
                       {movies.map(m => <option key={m._id} value={m._id}>{m.title}</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">2. Screen</label>
                    <select value={theatreName} onChange={e => setTheatreName(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-black border-none ring-2 ring-transparent focus:ring-blue-500 transition-all">
                       <option value="">Select Screen...</option>
                       <option>PVR Cinemas - Screen 1</option>
                       <option>PVR Cinemas - Screen 2</option>
                       <option>INOX - Gold Class</option>
                       <option>INOX - Screen 4</option>
                    </select>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">3. Date</label>
                      <input type="date" value={showDate} onChange={e => setShowDate(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-black" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block">4. Time</label>
                      <input placeholder="10:00 AM" value={showTime} onChange={e => setShowTime(e.target.value)} className="w-full p-4 rounded-xl bg-gray-50 font-black" />
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={handleAddShow} 
                      className="w-full bg-white border-2 border-gray-900 text-gray-900 py-4 rounded-2xl font-black text-[10px] hover:bg-gray-50 transition-all uppercase"
                    >
                      Add Single Slot
                    </button>
                    <button 
                      onClick={handleAutoSchedule}
                      disabled={scheduling}
                      className={`w-full text-white py-4 rounded-2xl font-black text-[10px] shadow-xl transition-all uppercase ${
                        scheduling ? "bg-gray-300 animate-pulse" : "bg-red-600 hover:bg-red-700"
                      }`}
                    >
                      {scheduling ? "SCHEDULING..." : "Auto 7-Day Week"}
                    </button>
                 </div>
                 <p className="text-[9px] text-gray-400 font-bold text-center mt-2 italic">Tip: Auto 7-Day generates 6 shows daily (Total 42 slots)</p>
              </div>
           </div>
        </div>

        {/* 📋 RIGHT: LIST & LIVE SCHEDULES (4 columns) */}
        <div className="lg:col-span-4 space-y-6">
           <h2 className="text-xl font-black text-gray-900 flex items-center justify-between">
              Live Movies
              <span className="bg-gray-100 text-gray-400 px-3 py-1 rounded-full text-[10px]">{movies.length} Total</span>
           </h2>
           {movies.map(movie => (
             <div key={movie._id} className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100 group transition-all hover:border-red-200">
                <div className="flex gap-4 mb-4">
                   <img src={movie.image} className="w-16 h-24 object-cover rounded-xl shadow-md" />
                   <div className="flex-grow">
                      <h3 className="font-black text-gray-900">{movie.title}</h3>
                      <p className="text-[9px] text-gray-400 font-bold uppercase">{movie.industry}</p>
                      <div className="flex gap-2 mt-4">
                         <button onClick={() => handleEditClick(movie)} className="text-[10px] font-black text-gray-500 hover:text-gray-900 uppercase">Edit Info</button>
                         <button onClick={() => handleDeleteMovie(movie._id)} className="text-[10px] font-black text-red-400 hover:text-red-600 uppercase">Delete</button>
                      </div>
                   </div>
                </div>
                
                {/* INLINE SHOW MINI-LIST */}
                {movie.theatres?.length > 0 ? (
                  <div className="pt-4 border-t border-gray-50 space-y-2">
                     <p className="text-[8px] font-black text-gray-300 uppercase tracking-widest">Active Theatre Screens</p>
                     {movie.theatres.map((t: any, idx: number) => (
                       <div key={idx} className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 mb-2">
                          <div className="flex justify-between items-center mb-2">
                             <p className="text-[11px] font-black text-gray-900">{t.name}</p>
                             <span className="bg-red-600 text-white text-[8px] px-2 py-0.5 rounded-full font-black">{(t.shows || []).length} SLOTS</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                             {(t.shows || []).slice(0, 8).map((s: any, sIdx: number) => (
                               <span key={sIdx} title={`${s.date} ${s.time}`} className="text-[8px] bg-white border-2 border-gray-100 px-2 py-1 rounded-lg font-bold text-gray-600">{s.time}</span>
                             ))}
                             {(t.shows || []).length > 8 && <span className="text-[8px] text-gray-300 flex items-center h-full italic">+{t.shows.length - 8} more</span>}
                          </div>
                       </div>
                     ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-gray-300 italic text-center py-2">No shows scheduled yet</p>
                )}
             </div>
           ))}
        </div>

      </div>
    </div>
  );
}