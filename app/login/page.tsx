"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // ✅ Standard form submission
    
    if (!email || !password) {
      setError("Please enter email & password ❗");
      return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$]).{8,}$/;
    if (!passwordRegex.test(password)) {
      alert("⚠️ INVALID PASSWORD\n\nPlease check requirements:\n- Minimum 8 characters\n- Includes A-Z, a-z, 0-9 and Special Character (@, #, $)");
      setError("Invalid password format ❌");
      return;
    }

    try {
      setLoading(true);
      setError("");
      console.log("Attempting login for:", email);

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password, action: "login" }),
      });

      const data = await res.json();
      console.log("Login response:", data);

      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("loginTime", Date.now().toString());
        alert("Login success ✅");
        router.push("/");
        router.refresh(); // ✅ Ensure navbar updates
      } else {
        setError(data.message || "Invalid credentials ❌");
      }
    } catch (error) {
      console.error("Login error:", error);
      setError("Something went wrong. Please try again later. ❌");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 flex flex-col items-center">
      <div className="w-full max-w-sm border p-6 rounded shadow bg-white">
        <h1 className="text-3xl font-black text-center mb-6 text-gray-900">Login 🔐</h1>

        {error && (
          <div className="bg-red-100 text-red-600 p-2 mb-4 rounded text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <input
            placeholder="Email"
            type="email"
            value={email}
            className="border-2 border-gray-300 p-3 w-full mt-2 rounded-xl text-gray-900 font-bold placeholder-gray-500 focus:border-red-500 outline-none transition-all"
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            placeholder="Password"
            type="password"
            value={password}
            className="border-2 border-gray-300 p-3 w-full mt-2 rounded-xl text-gray-900 font-bold placeholder-gray-500 focus:border-red-500 outline-none transition-all"
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className={`mt-4 w-full text-white px-4 py-2 rounded transition ${
              loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600"
            }`}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        
        <p className="mt-6 text-center text-sm font-bold text-gray-700">
          Don't have an account?{" "}
          <span 
            onClick={() => router.push("/signup")} 
            className="text-red-600 cursor-pointer hover:underline font-black"
          >
            Sign up here
          </span>
        </p>
      </div>
    </div>
  );
}