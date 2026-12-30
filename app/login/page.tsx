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
    <div className="desk flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block group">
            <h1 className="font-serif text-5xl font-medium leading-none tracking-[-0.04em]">
              Manuscripta
            </h1>
          </Link>
          <p className="mt-2 text-muted">Cinematic Studio Cloud</p>
        </div>

        {/* Configuration Notice if env vars not provided yet */}
        {!isConfigured && (
          <div className="panel mb-6 p-4 text-sm leading-relaxed">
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
        <div className="panel p-6 sm:p-7">
          {/* Mode Tabs */}
          <div className="segment mb-6 flex">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              aria-pressed={mode === "signin"}
              className="flex-1"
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
              aria-pressed={mode === "signup"}
              className="flex-1"
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-800 dark:text-red-200" role="alert">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 rounded-lg border border-emerald-600/40 bg-emerald-500/10 p-3 text-sm text-emerald-900 dark:text-emerald-200" role="status">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <label className="block">
                <span className="label">Author Name</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Leo Tolstoy"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="field"
                />
              </label>
            )}

            <label className="block">
              <span className="label">Email Address</span>
              <input
                type="email"
                required
                placeholder="author@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
              />
            </label>

            <label className="block">
              <span className="label">Password</span>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field"
              />
              {mode === "signup" && (
                <span className="mt-1.5 block text-sm text-muted">Must be at least 6 characters.</span>
              )}
            </label>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-main mt-2 h-11 w-full"
            >
              {loading && (
                <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              )}
              {mode === "signin" ? "Sign In to Studio" : "Create Studio Account"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="btn btn-quiet"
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
