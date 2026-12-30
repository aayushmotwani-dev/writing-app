"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppStore, type Book } from "@/store/useAppStore";
import { getCover } from "@/lib/covers";
import { countWords } from "@/lib/text";
import { play } from "@/lib/sound";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { deleteBookFromCloud } from "@/lib/supabase/syncService";
import Icon, { type IconName } from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import CoverArt from "./CoverArt";
import DetailsModal from "./DetailsModal";

const NOVEL = 50000; // words of a short novel, a full progress line

export default function BookCard({ book }: { book: Book }) {
  const router = useRouter();
  const deleteBook = useAppStore((s) => s.deleteBook);
  const renameBook = useAppStore((s) => s.renameBook);
  const duplicateBook = useAppStore((s) => s.duplicateBook);
  const soundOn = useAppStore((s) => s.soundOn);
  const { user, isConfigured } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<"delete" | "details" | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(book.title);
  const [isOpening, setIsOpening] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener("pointerdown", close);
    menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => document.removeEventListener("pointerdown", close);
  }, [menuOpen]);

  const words = useMemo(() => countWords(book.manuscript), [book.manuscript]);
  const progress = Math.min(100, (words / NOVEL) * 100);
  const cover = getCover(book);
  const thick = 16 + Math.min(30, words / 1600);
  const date = new Date(book.lastEdited).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const open = () => {
    if (isEditing || isOpening) return;
    setIsOpening(true);
    play("book", soundOn);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(`/workspace/${book.id}`), calm ? 0 : 520); // the cover swings open first
  };

  const finishRename = () => {
    if (editTitle.trim() && editTitle.trim() !== book.title) renameBook(book.id, editTitle.trim());
    else setEditTitle(book.title);
    setIsEditing(false);
  };
  const rename = () => { setEditTitle(book.title); setIsEditing(true); };

  const actions: { label: string; icon: IconName; hint: string; run: () => void; danger?: boolean }[] = [
    { label: "Rename", icon: "pen", hint: "R", run: rename },
    { label: "Details and cover", icon: "image", hint: "E", run: () => setDialog("details") },
    { label: "Duplicate", icon: "copy", hint: "D", run: () => duplicateBook(book.id) },
    { label: "Delete", icon: "trash", hint: "Del", run: () => setDialog("delete"), danger: true },
  ];

  // The same letters work while the book or its menu has the focus
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (isEditing || dialog || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && menuOpen) { setMenuOpen(false); linkRef.current?.focus(); return; }
    if (menuOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const items = [...menuRef.current!.querySelectorAll<HTMLElement>("[role=menuitem]")];
      const next = items.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1);
      items[(next + items.length) % items.length].focus();
      return;
    }
    const key = e.key === "Delete" ? "Del" : e.key.toUpperCase();
    const action = actions.find((a) => a.hint === key);
    if (action) { e.preventDefault(); setMenuOpen(false); action.run(); }
  };

  return (
    <div className={`shelf-cell group ${menuOpen ? "z-20" : ""}`} onKeyDown={onKeyDown}>
      <button ref={linkRef} onClick={open} aria-label={`Open ${book.title}`} className="book-link book-scene relative z-10 mx-auto block w-[82%] max-w-[12rem] cursor-pointer pb-[1px] text-left outline-offset-8">
        {/* Shadow on the board */}
        <span aria-hidden="true" className="absolute -bottom-1.5 left-[2%] right-[-6%] h-4 rounded-[50%] bg-black/45 blur-md" />
        <span className="book block" data-open={isOpening} style={{ "--thick": `${thick}px` } as React.CSSProperties}>
          <span className="book-back cloth" style={{ background: cover.background }} />
          <span className="book-first" />
          <span className="book-pages" />
          <span className="book-spine cloth flex items-center justify-center overflow-hidden" style={{ background: cover.background }}>
            <span className="foil truncate font-serif text-[11px] [writing-mode:vertical-rl]">{book.title}</span>
          </span>
          <span className="book-front cloth overflow-hidden" style={{ background: cover.background }}>
            <span className="@container absolute inset-0 block">
              <span className="absolute inset-x-0 top-0 line-clamp-4 break-words pb-0 pl-[14%] pr-[8%] pt-[11%] font-serif text-[clamp(1rem,12.5cqw,1.6rem)] font-medium leading-[1.08] tracking-[-0.01em] text-[#fbf3e2] [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]">
                {book.title}
              </span>
              <CoverArt pattern={cover.pattern} className="foil absolute bottom-[5%] left-[14%] w-[78%]" />
            </span>
          </span>
        </span>
      </button>

      {/* Label holder on the edge of the board */}
      <div className="relative z-10 mt-3 flex h-[3.9rem] items-start gap-1">
        <div className="min-w-0 flex-1 rounded-md border border-black/25 bg-[#f4ecdb] px-2.5 py-1.5 text-[#241d15] shadow-[0_2px_3px_rgba(0,0,0,0.4),inset_0_0_0_1px_rgba(255,255,255,0.6)]">
          {isEditing ? (
            <input
              autoFocus
              aria-label="New title"
              value={editTitle}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={finishRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") finishRename();
                if (e.key === "Escape") { setEditTitle(book.title); setIsEditing(false); }
              }}
              className="w-full rounded-sm bg-white px-1 text-sm font-semibold text-[#241d15] outline-2 outline-[#a8330f]"
            />
          ) : (
            <p className="truncate text-[0.8rem] font-semibold">{book.genre}</p>
          )}
          <p className="truncate text-[0.72rem] text-[#5b4f3f]">{words.toLocaleString("en-US")} words, {date}</p>
          <span role="img" aria-label={`${progress.toFixed(0)} % of ${NOVEL.toLocaleString("en-US")} words`} title={`${progress.toFixed(0)} % of ${NOVEL.toLocaleString("en-US")} words`} className="mt-1 block h-[3px] overflow-hidden rounded-full bg-[#241d15]/15">
            <span className="block h-full rounded-full bg-[#a8330f]" style={{ width: `${progress}%` }} />
          </span>
        </div>

        <div ref={menuRef} className="relative">
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label={`Options for ${book.title}`} aria-expanded={menuOpen} aria-haspopup="menu" className="flex h-11 w-8 cursor-pointer items-center justify-center rounded-md text-[#fbf3e2] hover:bg-black/30">
            <Icon name="more" />
          </button>
          {menuOpen && (
            <div role="menu" className="panel absolute bottom-full right-0 z-30 mb-2 w-52 p-1.5 shadow-2xl max-sm:w-44">
              {actions.map((a) => (
                <button key={a.label} role="menuitem" onClick={() => { setMenuOpen(false); a.run(); }}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-foreground/8 ${a.danger ? "text-red-700 dark:text-red-300" : "text-foreground"}`}>
                  <Icon name={a.icon} size={16} />
                  <span className="flex-1 text-left">{a.label}</span>
                  <kbd className="font-sans text-[0.7rem] text-muted max-lg:hidden">{a.hint}</kbd>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {dialog === "details" && <DetailsModal book={book} onClose={() => setDialog(null)} />}
      {dialog === "delete" && (
        <Modal title={`Delete "${book.title}"?`} onClose={() => setDialog(null)}>
          <p className="text-sm text-muted">The manuscript, its notes, beats and references go with it. You can undo this for a few seconds.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button autoFocus onClick={() => setDialog(null)} className="btn btn-quiet">Cancel</button>
            <button
              onClick={() => {
                deleteBook(book.id);
                if (isConfigured && user) deleteBookFromCloud(supabase, book.id, user.id);
              }}
              className="btn btn-main"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
