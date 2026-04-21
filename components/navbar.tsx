"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // ✅ Function to load user
  const loadUser = () => {
    if (typeof window !== "undefined") {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      setUser(storedUser);
    }
  };

  // ✅ Load on mount and when pathname changes
  useEffect(() => {
    loadUser();
  }, [pathname]);

  // ✅ Listen for storage changes (for multiple tabs)
  useEffect(() => {
    window.addEventListener("storage", loadUser);
    return () => window.removeEventListener("storage", loadUser);
  }, []);

  // ✅ Close dropdown on click outside
  useEffect(() => {
    const handleClick = () => setOpen(false);
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    setUser(null);
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex justify-between items-center px-8 py-4 bg-gray-900 text-white shadow-2xl sticky top-0 z-[100]">
      {/* 🎬 LOGO */}
      <div 
        onClick={() => router.push("/")}
        className="flex items-center gap-2 cursor-pointer transition transform hover:scale-105 active:scale-95"
      >
        <div className="bg-red-600 p-1.5 rounded-lg shadow-lg">
          <span className="text-xl font-black">🎬</span>
        </div>
        <h1 className="text-2xl font-extrabold bg-gradient-to-r from-red-500 to-red-300 bg-clip-text text-transparent">
          MoviePass
        </h1>
      </div>

      {/* 🔗 LINKS */}
      <div className="flex items-center gap-8 font-medium">
        <Link href="/" className={`transition-colors ${pathname === "/" ? "text-red-500" : "hover:text-red-400"}`}>
          Movies
        </Link>
        <Link href="/bookings" className={`transition-colors ${pathname === "/bookings" ? "text-red-500" : "hover:text-red-400"}`}>
          My Bookings
        </Link>

        {/* 👤 USER SECTION */}
        {user ? (
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            {/* 🔥 AVATAR */}
            <div
              onClick={() => setOpen(!open)}
              className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 rounded-full flex items-center justify-center cursor-pointer shadow-lg border-2 border-white/20 transition-all hover:ring-2 hover:ring-red-400"
            >
              <span className="font-bold text-lg">
                {user.email?.charAt(0).toUpperCase()}
              </span>
            </div>

            {/* 🔽 DROPDOWN */}
            {open && (
              <div className="absolute right-0 mt-3 w-56 bg-white text-gray-900 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.2)] overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
                <div className="p-4 bg-gray-50 border-b">
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Signed in as</p>
                  <p className="font-bold truncate text-sm">{user.email}</p>
                </div>

                <div className="py-2">
                  <button
                    onClick={() => { router.push("/bookings"); setOpen(false); }}
                    className="flex items-center gap-3 w-full text-left px-4 py-3 hover:bg-red-50 text-sm font-medium transition-colors"
                  >
                    <span>🎟</span> My Bookings
                  </button>
                  
                  {user.role === "admin" && (
                    <button
                      onClick={() => { router.push("/admin"); setOpen(false); }}
                      className="flex items-center gap-3 w-full text-left px-4 py-3 hover:bg-gray-50 text-sm font-black text-gray-900 transition-colors border-t border-gray-50"
                    >
                      <span>🛠️</span> Admin Dashboard
                    </button>
                  )}
                  
                  <div className="h-px bg-gray-100 my-1"></div>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full text-left px-4 py-3 hover:bg-red-50 text-red-600 text-sm font-bold transition-colors"
                  >
                    <span>🚪</span> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Link 
              href="/login" 
              className="px-4 py-2 hover:text-red-400 transition-colors"
            >
              Log In
            </Link>
            <Link 
              href="/signup" 
              className="bg-red-600 px-5 py-2 rounded-full font-bold shadow-lg hover:bg-red-700 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}