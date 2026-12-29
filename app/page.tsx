"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import { manuscriptWords } from "@/lib/analysis";
import BookCard from "@/components/library/BookCard";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useMounted } from "@/lib/hooks/useMounted";

export default function LibraryPage() {
  const books = useAppStore((s) => s.books);
  const addBook = useAppStore((s) => s.addBook);
  const loadExampleBooks = useAppStore((s) => s.loadExampleBooks);
  const router = useRouter();

  const handleNewBook = () => {
    const newBookId = addBook();
    router.push(`/workspace/${newBookId}`);
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<"edited" | "alphabetical">("edited");
  const [genreFilter, setGenreFilter] = useState<string | null>(null);
  const mounted = useMounted();

  const genres = useMemo(() => Array.from(new Set(books.map(b => b.genre).filter(Boolean))), [books]);

  const latest = useMemo(() => books.reduce<typeof books[number] | undefined>(
    (current, book) => !current || Date.parse(book.lastEdited) > Date.parse(current.lastEdited) ? book : current,
    undefined
  ), [books]);
  const counts = useMemo(() => new Map(books.map(book => [book.id, manuscriptWords(book.manuscript || "")])), [books]);
  const query = searchQuery.trim().toLowerCase();
  const filtering = query || genreFilter;

  const filteredBooks = useMemo(() => {
    return books
      .filter(b => [b.title, b.genre].some(field => field?.toLowerCase().includes(query)))
      .filter(b => genreFilter ? b.genre === genreFilter : true)
      .sort((a, b) => {
        if (sortOption === "edited") {
          return new Date(b.lastEdited).getTime() - new Date(a.lastEdited).getTime();
        } else {
          return a.title.localeCompare(b.title);
        }
      });
  }, [books, query, genreFilter, sortOption]);

  const { user, signOut, syncStatus, isConfigured } = useAuth();

  return (
    <div className="min-h-dvh bg-background">
      {/* ── Header ──────────────────────────────────────────────── */}
      <header className="relative overflow-hidden border-b border-border-color">
        <div aria-hidden="true" className="stage-light absolute inset-0 pointer-events-none" />
        {/* Top Account & Cloud Sync Status Bar */}
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-5 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2">
            {isConfigured ? (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface/80 border border-border-color text-xs text-muted">
                {syncStatus === 'syncing' && (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <span>Syncing to Supabase...</span>
                  </>
                )}
                {syncStatus === 'saved' && (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-foreground/80 font-medium">Cloud Saved</span>
                  </>
                )}
                {syncStatus === 'idle' && (
                  <>
                    <span className="w-2 h-2 rounded-full bg-muted/60" />
                    <span>Cloud Ready</span>
                  </>
                )}
                {syncStatus === 'error' && (
                  <>
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-red-500">Sync Error</span>
                  </>
                )}
              </div>
            ) : (
              <span className="text-xs text-muted flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface/50 border border-border-color/60">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500/70" />
                Local Mode (Connect Supabase)
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/40 text-accent font-medium text-xs flex items-center justify-center uppercase">
                    {(user.user_metadata?.full_name?.[0] || user.email?.[0] || "A")}
                  </div>
                  <span className="text-xs font-medium text-foreground/80 hidden sm:inline">
                    {user.user_metadata?.full_name || user.email}
                  </span>
                </div>
                <button
                  onClick={() => signOut()}
                  className="text-xs text-muted hover:text-foreground transition-colors px-2.5 py-1 rounded-md hover:bg-surface border border-transparent hover:border-border-color cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="text-xs font-medium text-foreground bg-surface hover:bg-surface/80 border border-border-color px-3.5 py-1.5 rounded-lg transition-all shadow-sm hover:border-accent/40"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-7 sm:py-10 flex flex-wrap gap-5 items-center justify-between">
          <div>
            <p className="text-[10px] tracking-[0.24em] uppercase text-muted mb-1">Writing studio</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight">Manuscripta</h1>
          </div>
          {/* New Book button */}
          <motion.button
            onClick={handleNewBook}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-accent text-white font-sans font-medium text-sm transition-colors hover:opacity-90 cursor-pointer shadow-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Book
          </motion.button>
        </div>
      </header>



      {mounted && latest && !filtering && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-7">
          <Link
            href={`/workspace/${latest.id}`}
            onNavigate={() => useAppStore.getState().setActiveModule("typewriter")}
            className="group flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-color border-l-4 border-l-accent bg-gradient-to-r from-accent/10 to-surface px-5 sm:px-7 py-5 hover:shadow-elevated focus-visible:outline-accent"
          >
            <div className="min-w-0">
              <p className="text-xs text-muted mb-1">Last edited · {counts.get(latest.id)?.toLocaleString()} words</p>
              <h2 className="font-serif font-semibold text-2xl truncate">{latest.title}</h2>
            </div>
            <span className="text-sm font-medium text-foreground group-hover:underline underline-offset-4">Continue writing →</span>
          </Link>
        </section>
      )}

      {/* ── Library Toolbar ─────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col md:flex-row gap-4 items-center justify-between">
        <h2 className="font-serif text-2xl self-start md:self-center">Library <span aria-live="polite" className="text-sm font-sans text-muted">{mounted && filteredBooks.length}</span></h2>
        <div className="flex-1 w-full md:max-w-md relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input 
            type="search"
            aria-label="Search by title or genre"
            placeholder="Search by title or genre"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            suppressHydrationWarning
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-border-color rounded-lg text-sm outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 text-foreground transition-all duration-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] placeholder:text-muted/60"
          />
        </div>
        
        <div className="flex items-center justify-between gap-3 md:gap-4 w-full md:w-auto">
          {mounted && genres.length > 0 && (
            <select
              aria-label="Filter by genre"
              value={genreFilter || ""}
              onChange={(e) => setGenreFilter(e.target.value || null)}
              suppressHydrationWarning
              className="min-w-0 px-4 py-2.5 bg-surface border border-border-color rounded-full text-sm outline-none focus:border-accent text-muted cursor-pointer"
            >
              <option value="">All Genres</option>
              {genres.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          )}

          <div className="flex items-center bg-surface border border-border-color rounded-lg p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] shrink-0">
            <button
              aria-pressed={sortOption === "edited"}
              onClick={() => setSortOption("edited")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ${sortOption === 'edited' ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-foreground'}`}
            >
              Recent
            </button>
            <button
              aria-pressed={sortOption === "alphabetical"}
              onClick={() => setSortOption("alphabetical")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ${sortOption === 'alphabetical' ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-foreground'}`}
            >
              A-Z
            </button>
          </div>
        </div>
      </div>

      {/* ── Book Grid ───────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-5 sm:px-8 pb-12">
        {!mounted ? (
          <div className="flex justify-center items-center py-32">
            <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          </div>
        ) : filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-5 gap-y-10 sm:gap-x-8 sm:gap-y-16 items-end pb-8">
            {filteredBooks.map((book, index) => (
              <div key={book.id} className="relative group/shelf">
                <BookCard wordCount={counts.get(book.id) ?? 0} book={book} index={index} />
                {/* Individual shelf line under each book */}
                <div className="absolute -bottom-2 -inset-x-4 h-2 bg-border-color/50 rounded-full blur-[1px] -z-10 opacity-50 dark:opacity-20" />
              </div>
            ))}
          </div>
        ) : (
          /* Empty state */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col items-center justify-center py-32 text-center"
          >
            <div className="w-20 h-28 rounded-lg border-2 border-dashed border-foreground/10 flex items-center justify-center mb-6">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-muted/60"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
              </svg>
            </div>
            <p className="font-serif text-lg text-foreground/70">
              {books.length > 0 ? "No manuscripts found" : "No books yet"}
            </p>
            <p className="mt-1 font-sans text-sm text-muted">
              {books.length > 0 ? "Try another search or genre" : "Create your first manuscript to begin"}
            </p>
            {filtering && (
              <button className="mt-4 text-sm underline underline-offset-4" onClick={() => {
                setSearchQuery("");
                setGenreFilter(null);
              }}>Clear filters</button>
            )}
            {books.length === 0 && <button
              onClick={loadExampleBooks}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface border border-border-color text-sm font-medium text-muted hover:text-foreground hover:border-accent/50 transition-all duration-300 shadow-sm"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"/></svg>
              Load example projects
            </button>}
          </motion.div>
        )}
      </main>

      {/* ── Footer whisper ──────────────────────────────────────── */}
      <footer className="pb-8 text-center">
        <p className="font-sans text-[10px] tracking-[0.3em] uppercase text-muted/70">
          Craft worlds. Tell stories.
        </p>
      </footer>
    </div>
  );
}
