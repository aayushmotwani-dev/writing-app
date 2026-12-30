"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/useAppStore";
import type { ModuleType } from "@/store/useAppStore";
import { useAuth } from "@/context/AuthContext";
import { useMounted } from "@/lib/hooks/useMounted";
import { countWords } from "@/lib/text";
import { play } from "@/lib/sound";
import Counter from "@/components/ui/Counter";
import Icon from "@/components/ui/Icon";
import SyncStatus from "@/components/ui/SyncStatus";
import AmbientPlayer from "./AmbientPlayer";
import SpotifyWidget from "./SpotifyWidget";
import SettingsModal from "./SettingsModal";
import { NAV_ITEMS } from "./nav";

export default function Sidebar() {
  const activeModule = useAppStore((s) => s.activeModule);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const activeBook = useAppStore((s) => s.getActiveBook());
  const toggleSettings = useAppStore((s) => s.toggleSettings);
  const setJumpTo = useAppStore((s) => s.setJumpTo);
  const soundOn = useAppStore((s) => s.soundOn);
  const toggleSound = useAppStore((s) => s.toggleSound);
  const focusMode = useAppStore((s) => s.focusMode);
  const sessionStart = useAppStore((s) => s.sessionStart);
  const startSession = useAppStore((s) => s.startSession);
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  // Below the lg breakpoint the sidebar is a drawer that slides in over the page
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user, signOut } = useAuth();

  const activeItem = NAV_ITEMS.find((item) => item.key === activeModule);
  const writing = focusMode && activeModule === "typewriter";
  const words = useMemo(() => countWords(activeBook?.manuscript), [activeBook?.manuscript]);
  const bookId = activeBook?.id;

  // A session starts when a book is opened
  useEffect(() => {
    if (bookId && sessionStart?.bookId !== bookId) startSession(bookId, words);
  }, [bookId, words, sessionStart, startSession]);
  const written = sessionStart?.bookId === bookId ? Math.max(0, words - (sessionStart?.words ?? 0)) : 0;

  const openModule = (module: ModuleType) => {
    if (module !== activeModule) play("click", soundOn);
    setActiveModule(module);
    setDrawerOpen(false);
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [drawerOpen]);

  // Global Keyboard Shortcuts for Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        const num = parseInt(e.key);
        if (!isNaN(num) && num >= 1 && num <= NAV_ITEMS.length) {
          e.preventDefault();
          setActiveModule(NAV_ITEMS[num - 1].key);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setActiveModule]);

  return (
    <>
      {/* Phone and tablet: top bar */}
      <header className={`h-14 shrink-0 select-none items-center gap-2 border-b border-border-color bg-sidebar px-2 lg:hidden print:hidden ${writing ? "hidden" : "flex"}`}>
        <button onClick={() => setDrawerOpen(true)} aria-label="Open menu" aria-expanded={drawerOpen} className="icon-btn h-11 w-11">
          <Icon name="menu" size={20} />
        </button>
        <span className="min-w-0 flex-1 truncate font-serif text-lg">{activeBook?.title}</span>
        {activeItem && (
          <span className="flex shrink-0 items-center gap-2 pr-2 text-sm text-muted">
            <Icon name={activeItem.key} size={17} className="text-accent" />
            {activeItem.label}
          </span>
        )}
      </header>

      {/* Phone and tablet: dark layer behind the drawer */}
      <div
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-[60] bg-black/55 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <aside
        inert={writing}
        className={`flex h-dvh w-[17rem] shrink-0 select-none flex-col border-r border-border-color bg-sidebar print:hidden
                    lg:transition-[margin] lg:duration-500 ${writing ? "lg:-ml-[17rem]" : ""}
                    max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-[70] max-lg:w-72 max-lg:max-w-[85vw]
                    max-lg:transition-[translate,visibility] max-lg:duration-300 max-lg:ease-out
                    ${drawerOpen ? "max-lg:shadow-2xl" : "max-lg:invisible max-lg:-translate-x-full"}`}
      >
        <div className="relative px-5 pb-4 pt-5">
          <button onClick={() => setDrawerOpen(false)} aria-label="Close menu" className="icon-btn absolute right-2 top-2 h-11 w-11 lg:hidden">
            <Icon name="close" />
          </button>
          <Link href="/" className="-my-2 inline-flex items-center gap-2 py-2 text-sm text-muted transition-colors hover:text-foreground">
            <Icon name="back" size={16} /> Back to Library
          </Link>
          {activeBook && <h2 className="mt-3 line-clamp-2 font-serif text-xl font-medium leading-tight" title={activeBook.title}>{activeBook.title}</h2>}
        </div>

        <nav aria-label="Modules" className="scroll-slim flex-1 overflow-y-auto px-3 pb-4 pt-1">
          {NAV_ITEMS.map(({ key, label }, i) => {
            const isActive = activeModule === key;
            return (
              <button key={key} onClick={() => openModule(key)} aria-current={isActive ? "page" : undefined} title={`Ctrl+${i + 1}`}
                className={`group flex w-full cursor-pointer items-center gap-3 rounded-full py-1 pl-1.5 pr-3 text-left text-[0.92rem] transition-colors ${isActive ? "font-semibold text-foreground" : "text-muted hover:text-foreground"}`}>
                <span className="key" data-down={isActive}><Icon name={key} size={17} /></span>
                <span className="flex-1">{label}</span>
                {/* Lamp of the module that is on. The number is its shortcut. */}
                {isActive
                  ? <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_9px_var(--accent)]" />
                  : <span aria-hidden="true" className="text-xs tabular-nums opacity-0 transition-opacity group-hover:opacity-100">{i + 1}</span>}
              </button>
            );
          })}

          {activeBook && activeBook.acts.length > 0 && (
            <div className="mt-6 px-2">
              <h3 className="mb-2 text-[0.8rem] font-semibold text-foreground">Story Outline</h3>
              {activeBook.acts.map((act) => (
                <details key={act.id} open className="group/act mb-1.5">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 py-1 text-[0.8rem] font-medium text-foreground/85 [&::-webkit-details-marker]:hidden">
                    <Icon name="chevron" size={13} className="shrink-0 text-muted transition-transform group-open/act:rotate-90" />
                    <span className="truncate">{act.title}</span>
                  </summary>
                  <div className="ml-1.5 border-l border-border-color">
                    {activeBook.beats.filter((b) => b.actId === act.id).map((beat) => (
                      <button key={beat.id} onClick={() => { setJumpTo(beat.id); openModule("blueprint"); }} title={beat.title}
                        className="block w-full cursor-pointer truncate py-1 pl-3.5 text-left text-[0.8rem] text-muted transition-colors hover:text-accent">
                        {beat.title}
                      </button>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          )}
        </nav>

        <div className="space-y-3 border-t border-border-color px-4 py-4">
          {activeBook && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8rem] leading-tight text-muted">Session<br />{words.toLocaleString("en-US")} words in total</span>
              <span className="text-[0.95rem]"><Counter value={written} label="Words in this session" /></span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label="Toggle theme" title={mounted && resolvedTheme === "dark" ? "Light mode" : "Dark mode"} className="key">
              {mounted && <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} size={17} />}
            </button>
            <button onClick={() => { toggleSound(); play("click", !soundOn); }} aria-pressed={soundOn} aria-label="Typing sounds" title={soundOn ? "Sounds are on" : "Sounds are off"} className="key" data-down={!soundOn}>
              <Icon name={soundOn ? "sound" : "mute"} size={17} />
            </button>
            <AmbientPlayer />
            <button onClick={() => { setDrawerOpen(false); toggleSettings(); }} aria-label="Settings" title="Settings" className="key">
              <Icon name="settings" size={17} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <SyncStatus />
            {user ? (
              <button onClick={() => signOut()} title={`Signed in as ${user.email}`} className="-my-2 shrink-0 cursor-pointer py-2 text-sm font-semibold text-muted hover:text-foreground">Sign Out</button>
            ) : (
              <Link href="/login" className="-my-2 shrink-0 py-2 text-sm font-semibold text-accent hover:underline">Sign In</Link>
            )}
          </div>
        </div>

        {mounted && createPortal(<><SpotifyWidget /><SettingsModal /></>, document.body)}
      </aside>
    </>
  );
}
