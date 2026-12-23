"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { user, isConfigured } = useAuth();
  const supabase = createClient();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // If already logged in, redirect home
  useEffect(() => {
    if (user) router.replace("/");
  }, [user, router]);
  if (user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isConfigured) {
      setErrorMsg(
        "Supabase is not configured yet. Please add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment variables."
      );
      return;
    }

    setLoading(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          router.push("/");
        } else {
          setSuccessMsg(
            "Account created! Please check your email to confirm your registration."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push("/");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Authentication failed.";
      setErrorMsg(
        /fetch|network|load failed/i.test(message)
          ? "The cloud cannot be reached right now. Your books are safe on this device, so you can keep writing as a guest."
          : message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 bg-background selection:bg-accent/20">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block group">
            <h1 className="font-serif text-4xl font-bold tracking-tight text-foreground transition-opacity group-hover:opacity-90">
              Manuscripta
            </h1>
          </Link>
          <div className="flex items-center justify-center gap-3 mt-3">
            <div className="h-px w-8 bg-gradient-to-r from-transparent to-accent/40" />
            <svg width="10" height="10" viewBox="0 0 12 12" className="text-accent/50">
              <path d="M6 0L7.5 4.5L12 6L7.5 7.5L6 12L4.5 7.5L0 6L4.5 4.5Z" fill="currentColor" />
            </svg>
            <div className="h-px w-8 bg-gradient-to-l from-transparent to-accent/40" />
          </div>
          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-muted font-sans">
            Cinematic Studio Cloud
          </p>
        </div>

        {/* Configuration Notice if env vars not provided yet */}
        {!isConfigured && (
          <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs leading-relaxed">
            <div className="font-semibold mb-1 flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              Supabase Backend Setup Required
            </div>
            Your app is ready for Supabase! To enable live user authentication and cloud syncing, paste your project credentials into <code className="bg-surface px-1 py-0.5 rounded border border-border-color">.env.local</code>.
          </div>
        )}

        {/* Auth Card */}
        <div className="bg-surface/60 backdrop-blur-xl border border-border-color rounded-2xl p-7 shadow-xl shadow-black/5">
          {/* Mode Tabs */}
          <div className="flex items-center bg-background/60 p-1 rounded-xl mb-6 border border-border-color/60">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                mode === "signin"
                  ? "bg-surface text-foreground shadow-sm font-semibold"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                mode === "signup"
                  ? "bg-surface text-foreground shadow-sm font-semibold"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-medium text-foreground/70 mb-1.5">
                  Author Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Leo Tolstoy"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border-color text-sm text-foreground focus:outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-muted/50"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-foreground/70 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="author@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border-color text-sm text-foreground focus:outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-muted/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground/70 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border-color text-sm text-foreground focus:outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-muted/50"
              />
              {mode === "signup" && (
                <p className="mt-1 text-[11px] text-muted">
                  Must be at least 6 characters.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-foreground text-background font-medium text-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50 cursor-pointer shadow-sm flex items-center justify-center gap-2"
            >
              {loading && (
                <div className="w-4 h-4 rounded-full border-2 border-background border-t-transparent animate-spin" />
              )}
              {mode === "signin" ? "Sign In to Studio" : "Create Studio Account"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-border-color/60 text-center">
            <Link
              href="/"
              className="text-xs text-muted hover:text-foreground transition-colors inline-flex items-center gap-1.5"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
              Continue offline in Guest Mode
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
