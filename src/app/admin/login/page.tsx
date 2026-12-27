"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const supabase = createClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        setError("Invalid email or password.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Could not connect to authentication service.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/assets/images/kadar-logo.png"
            alt="Kadar Fragrances"
            className="w-14 h-14 rounded-full mx-auto shadow-md object-cover"
          />
          <h1 className="font-serif-luxury text-3xl tracking-[0.14em] text-[#141414]">
            KADAR ADMIN
          </h1>
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A7F58]">
            Store Owner Sign In
          </p>
        </div>

        <div className="bg-white rounded-[2rem] p-6 sm:p-8 border border-[#141414]/8 shadow-[0_20px_50px_-20px_rgba(20,20,20,0.12)] space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-[0.16em] text-[#5C5852] block">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9A7F58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-[0.16em] text-[#5C5852] block">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9A7F58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-50"
            >
              {busy ? "Signing In…" : "Sign In"}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#141414]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
