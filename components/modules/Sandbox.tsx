"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useDoubleTap } from "@/lib/hooks/useDoubleTap";
import { play } from "@/lib/sound";
import { useAppStore, type Snippet } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";
import ModuleHeader from "@/components/ui/ModuleHeader";

const COLORS = ["#f59e0b", "#8b5cf6", "#10b981", "#ef4444", "#3b82f6", "#ec4899", "#6366f1", "#14b8a6"];

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHr = Math.floor(diffMs / 3_600_000);
  const diffDay = Math.floor(diffMs / 86_400_000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function SnippetCard({ snippet, index, bookId }: { snippet: Snippet; index: number; bookId: string }) {
  const deleteSnippet = useAppStore((s) => s.deleteSnippet);
  const toggleSnippetPin = useAppStore((s) => s.toggleSnippetPin);
  const updateSandboxSnippet = useAppStore((s) => s.updateSandboxSnippet);

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(snippet.content);
  const [editTag, setEditTag] = useState(snippet.tag ?? "");

  const startEditing = () => {
    if (isEditing) return;
    setEditText(snippet.content);
    setEditTag(snippet.tag ?? "");
    setIsEditing(true);
  };
  const handleTap = useDoubleTap(startEditing);

  const handleSave = () => {
    if (editText.trim()) updateSandboxSnippet(bookId, snippet.id, editText, editTag.trim().replace(/^#/, ""));
    setIsEditing(false);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSave(); }
    if (e.key === "Escape") setIsEditing(false);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.4), ease: "easeOut" }}
      className="mb-3 break-inside-avoid pt-2"
      onClick={handleTap}
    >
      <div className="slip relative px-4 pb-3 pt-5">
      {/* A strip of coloured tape holds the slip */}
      <span aria-hidden="true" className="absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 rounded-[1px] opacity-80 shadow-sm" style={{ background: `repeating-linear-gradient(90deg, transparent 0 2px, rgba(255,255,255,.16) 2px 4px), ${snippet.color}`, rotate: `${(index % 5) - 2}deg` }} />

      {isEditing ? (
        <div onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) handleSave(); }} onKeyDown={onKeyDown}>
          <textarea autoFocus aria-label="Snippet" value={editText} onChange={(e) => setEditText(e.target.value)} className="resize-none font-prose leading-relaxed [field-sizing:content]" rows={Math.max(3, editText.split("\n").length)} />
          <input aria-label="Tag" placeholder="# Tag" value={editTag} onChange={(e) => setEditTag(e.target.value)} className="mt-1.5 text-sm" />
        </div>
      ) : (
        <p className="whitespace-pre-wrap break-words font-prose text-[1.02rem] leading-relaxed">{snippet.content}</p>
      )}

      <footer className="mt-2.5 flex items-center gap-1 text-[0.8rem]">
        <span className="muted">{formatRelativeTime(snippet.createdAt)}</span>
        {snippet.tag && !isEditing && <span className="ml-1 truncate font-semibold">#{snippet.tag}</span>}
        <span className="-mr-2 ml-auto flex">
          <button onClick={(e) => { e.stopPropagation(); toggleSnippetPin(bookId, snippet.id); }} aria-pressed={!!snippet.pinned} data-down={!!snippet.pinned} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={snippet.pinned ? "Unpin snippet" : "Pin snippet"} title={snippet.pinned ? "Unpin snippet" : "Pin snippet"}><Icon name="pin" size={15} /></button>
          <button onClick={(e) => { e.stopPropagation(); startEditing(); }} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label="Edit snippet" title="Edit snippet"><Icon name="pen" size={15} /></button>
          <button onClick={(e) => { e.stopPropagation(); deleteSnippet(bookId, snippet.id); }} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label="Delete snippet" title="Delete snippet"><Icon name="trash" size={15} /></button>
        </span>
      </footer>
      </div>
    </motion.article>
  );
}

export default function Sandbox() {
  const book = useAppStore((s) => s.getActiveBook());
  const addSnippet = useAppStore((s) => s.addSnippet);

  const [newText, setNewText] = useState("");
  const [newTag, setNewTag] = useState("");
  const [filterTag, setFilterTag] = useState<string | null>(null);

  if (!book) {
    return <div className="flex h-full items-center justify-center text-muted">No active book selected.</div>;
  }

  const add = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newText.trim()) return;
    addSnippet(book.id, {
      id: `snip-${crypto.randomUUID()}`,
      content: newText.trim(),
      color: COLORS[book.snippets.length % COLORS.length],
      createdAt: new Date().toISOString(),
      tag: newTag.trim().replace(/^#/, "") || undefined,
    });
    play("paper", useAppStore.getState().soundOn);
    setNewText("");
    setNewTag("");
  };
  const onKeyDown = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } };

  const tags = Array.from(new Set(book.snippets.map((s) => s.tag).filter(Boolean))) as string[];
  // The last snippet of a tag can be deleted while the filter is on
  const activeTag = filterTag && tags.includes(filterTag) ? filterTag : null;
  const snippets = book.snippets
    .filter((s) => (activeTag ? s.tag === activeTag : true))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="min-h-full px-5 pb-16 pt-7 md:px-9 md:pt-9">
      <ModuleHeader title="The Sandbox" subtitle="Capture raw ideas, fragments, and sparks" />

      <form onSubmit={add} className="panel mt-7 max-w-3xl overflow-hidden focus-within:border-accent">
        <textarea suppressHydrationWarning aria-label="New snippet" value={newText} onChange={(e) => setNewText(e.target.value)} onKeyDown={onKeyDown} placeholder="Type your raw idea..." rows={3} className="block w-full resize-none bg-transparent px-5 pt-4 font-prose text-lg outline-none placeholder:text-muted" />
        <div className="flex items-center gap-3 p-2.5 pl-5">
          <input type="text" aria-label="Tag" placeholder="# Add a tag (optional)" value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={onKeyDown} className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
          <span className="text-xs text-muted max-sm:hidden">Press Enter ↵</span>
          <button type="submit" disabled={!newText.trim()} className="btn btn-main"><Icon name="plus" size={16} /> Add Snippet</button>
        </div>
      </form>

      {tags.length > 0 && (
        <div role="group" aria-label="Filter by tag" className="mt-6 flex flex-wrap gap-2">
          <button onClick={() => setFilterTag(null)} aria-pressed={activeTag === null} className="chip">All</button>
          {tags.map((tag) => <button key={tag} onClick={() => setFilterTag(tag)} aria-pressed={activeTag === tag} className="chip">#{tag}</button>)}
        </div>
      )}

      {snippets.length > 0 ? (
        <div className="mt-8 columns-1 gap-5 pt-2 sm:columns-2 xl:columns-3 2xl:columns-4">
          {snippets.map((snippet, i) => <SnippetCard key={snippet.id} snippet={snippet} index={i} bookId={book.id} />)}
        </div>
      ) : (
        <p className="py-24 text-center text-muted">No snippets yet. Type your first idea above.</p>
      )}
    </div>
  );
}
