"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      setError("Please enter all fields ❗");
      return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$]).{8,}$/;
    if (!passwordRegex.test(password)) {
      alert("⚠️ INVALID PASSWORD\n\nMust include:\n- Minimum 8 characters\n- One Capital Letter (A-Z)\n- One Small Letter (a-z)\n- One Number (0-9)\n- One Special Character (@, #, $)");
      setError("Password doesn't meet security requirements ❌");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }), // Default action is signup in the API
      });

      const data = await res.json();

      if (data.success) {
        alert("Signup success ✅ Please login.");
        router.push("/login");
      } else {
        setError(data.message || "Signup failed ❌");
      }
    } catch (error) {
      console.error("Signup error:", error);
      setError("Something went wrong ❌");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 flex flex-col items-center">
      <div className="w-full max-w-sm border p-6 rounded shadow bg-white">
        <h1 className="text-xl font-bold text-center mb-4">Signup 👤</h1>

        {error && (
          <div className="bg-red-100 text-red-600 p-2 mb-4 rounded text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSignup}>
          <input
            placeholder="Email"
            type="email"
            className="border p-2 w-full mt-2 rounded"
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            placeholder="Password"
            type="password"
            className="border p-2 w-full mt-2 rounded"
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className={`mt-4 w-full text-white px-4 py-2 rounded transition ${
              loading ? "bg-gray-400 cursor-not-allowed" : "bg-green-500 hover:bg-green-600"
            }`}
          >
            {loading ? "Signing up..." : "Signup"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <span 
            onClick={() => router.push("/login")} 
            className="text-blue-500 cursor-pointer hover:underline"
          >
            Login here
          </span>
        </p>
      </div>
    </div>
  );
}