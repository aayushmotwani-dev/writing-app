"use client";

import { useAuth } from "@/context/AuthContext";

const STATES = {
  syncing: ["bg-amber-500 animate-pulse", "Syncing..."],
  saved: ["bg-emerald-500", "Cloud Saved"],
  idle: ["bg-muted", "Cloud Ready"],
  error: ["bg-red-500", "Sync Error"],
  unconfigured: ["bg-amber-500", "Saved on this device"],
} as const;

/** A small lamp that says where the books are saved. */
export default function SyncStatus() {
  const { syncStatus, user } = useAuth();
  // Without an account nothing leaves this browser
  const [lamp, text] = STATES[syncStatus === "idle" && !user ? "unconfigured" : syncStatus];
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
      <span className={`h-2 w-2 shrink-0 rounded-full shadow-[0_0_8px_currentColor] ${lamp}`} />
      <span className="truncate">{text}</span>
    </span>
  );
}
