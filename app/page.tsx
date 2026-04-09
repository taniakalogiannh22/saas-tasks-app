"use client";

import { useEffect } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.push("/dashboard");
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">

      {/* Hero */}
      <div className="text-center max-w-2xl">
        <h1 className="text-4xl font-bold mb-4">
          SaaS Tasks Manager
        </h1>

        <p className="text-gray-600 mb-8">
          Manage your tasks in realtime with authentication, filters,
          and a clean dashboard experience.
        </p>

        {/* Buttons */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => router.push("/login")}
            className="bg-black text-white px-6 py-3 rounded-lg"
          >
            Login
          </button>

          <button
            onClick={() => router.push("/register")}
            className="border px-6 py-3 rounded-lg"
          >
            Register
          </button>
        </div>
      </div>

    </main>
  );
}