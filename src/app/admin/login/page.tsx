"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const SAVED_EMAIL_KEY = "kadar_admin_saved_email";
const LOCK_KEY = "kadar_admin_lock_until";
const ATTEMPTS_KEY = "kadar_admin_failed_attempts";
const UNLOCK_FLAG = "kadar_admin_tab_unlocked";
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 60 * 1000;

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_EMAIL_KEY);
      if (saved) setEmail(saved);
    } catch {
      // ignore storage errors
    }

    const tick = () => {
      try {
        const until = Number(localStorage.getItem(LOCK_KEY) || "0");
        const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
        setLockSeconds(remaining);
        if (remaining === 0 && until > 0) {
          localStorage.removeItem(LOCK_KEY);
          localStorage.removeItem(ATTEMPTS_KEY);
        }
      } catch {
        setLockSeconds(0);
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (lockSeconds > 0) return;

    setError(null);
    setBusy(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const supabase = createClient();
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInErr || !data.user) {
        const attempts =
          Number(localStorage.getItem(ATTEMPTS_KEY) || "0") + 1;
        localStorage.setItem(ATTEMPTS_KEY, String(attempts));

        if (attempts >= MAX_ATTEMPTS) {
          localStorage.setItem(
            LOCK_KEY,
            String(Date.now() + LOCK_DURATION_MS)
          );
          setLockSeconds(60);
          setError("Too many failed attempts. Locked for 60 seconds.");
        } else {
          setError(
            `Invalid email or password. (${MAX_ATTEMPTS - attempts} attempts left)`
          );
        }
        return;
      }

      // Reset lockout counters on success
      try {
        localStorage.removeItem(ATTEMPTS_KEY);
        localStorage.removeItem(LOCK_KEY);

        if (rememberEmail) {
          localStorage.setItem(SAVED_EMAIL_KEY, cleanEmail);
        } else {
          localStorage.removeItem(SAVED_EMAIL_KEY);
        }

        // Mark this tab as strictly unlocked after explicit login
        sessionStorage.setItem(UNLOCK_FLAG, "1");
      } catch {
        // ignore storage errors
      }

      // Hint browser password manager (Chrome/Android) to offer 1-tap Save
      try {
        const w = window as unknown as {
          PasswordCredential?: new (init: {
            id: string;
            password: string;
            name: string;
          }) => Credential;
        };
        if (w.PasswordCredential && navigator.credentials?.store) {
          const cred = new w.PasswordCredential({
            id: cleanEmail,
            password,
            name: "Kadar Fragrances Admin",
          });
          void navigator.credentials.store(cred);
        }
      } catch {
        // Safari/iOS uses native AutoFill automatically via autocomplete attrs
      }

      router.replace("/admin");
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
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#9A7F58]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Protected Owner Sign In
          </p>
        </div>

        <div className="bg-white rounded-[2rem] p-6 sm:p-8 border border-[#141414]/8 shadow-[0_20px_50px_-20px_rgba(20,20,20,0.12)] space-y-5">
          <form
            method="post"
            autoComplete="on"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="text-[10px] uppercase tracking-[0.16em] text-[#5C5852] block"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9A7F58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="text-[10px] uppercase tracking-[0.16em] text-[#5C5852] block"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9A7F58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C5852] hover:text-[#141414]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#5C5852] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(e) => setRememberEmail(e.target.checked)}
                className="rounded accent-[#141414]"
              />
              Remember my email on this device
            </label>

            {error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || lockSeconds > 0}
              className="w-full py-3.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-50 active:scale-[0.99]"
            >
              {lockSeconds > 0
                ? `Try again in ${lockSeconds}s`
                : busy
                ? "Verifying…"
                : "Sign In"}
            </button>
          </form>

          <p className="text-[11px] text-[#5C5852] text-center leading-relaxed pt-1 border-t border-[#141414]/6">
            Save your login in Safari / Chrome when prompted for{" "}
            <strong>1-tap Face ID or Fingerprint</strong> sign-in next time.
          </p>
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
