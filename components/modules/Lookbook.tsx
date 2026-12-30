"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { play } from "@/lib/sound";
import { useAppStore } from "@/store/useAppStore";
import type { Reference } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import ModuleHeader from "@/components/ui/ModuleHeader";
import { TagEditor } from "./BeatParts";

const TYPES = [["all", "All"], ["movie-poster", "Visual"], ["script-pdf", "Scripts"]] as const;

/** The picture of a reference. Its colours stay visible if the picture cannot be loaded. */
function Picture({ reference, className }: { reference: Reference; className: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className={`relative block overflow-hidden ${className}`} style={{ background: reference.imageGradient || "#1a1a1a" }}>
      {reference.imageUrl && failed !== reference.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={reference.imageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(reference.imageUrl!)} />
      )}
    </span>
  );
}

/** The first page of a script, held by two brass fasteners. */
function ScriptPage({ reference, className }: { reference: Reference; className: string }) {
  return (
    <span className={`relative flex flex-col items-center justify-center bg-white/45 px-8 text-center font-mono ${className}`}>
      {["top-[14%]", "bottom-[14%]"].map((side) => <span key={side} aria-hidden="true" className={`absolute left-3 h-3 w-3 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff1c4,#b98d3d_55%,#6d4e18)] shadow ${side}`} />)}
      <span className="line-clamp-3 font-bold uppercase underline underline-offset-4">{reference.title}</span>
      {reference.pageCount && <span className="mt-3 text-sm">{reference.pageCount} pages</span>}
    </span>
  );
}

function ReferenceCard({ reference, index, onClick }: { reference: Reference; index: number; onClick: () => void }) {
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0, rotate: ((index * 7) % 5) * 0.45 - 0.9 }}
      whileHover={{ rotate: 0, y: -4 }}
      transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.35 }}
      onClick={onClick}
      className="slip mb-6 block w-full cursor-pointer break-inside-avoid p-2.5 pb-3.5 text-left"
    >
      {reference.type === "movie-poster" ? <Picture reference={reference} className="aspect-[4/5]" /> : <ScriptPage reference={reference} className="aspect-[4/3]" />}
      <span className="mt-3 block px-1">
        <span className="block font-serif text-lg font-medium leading-tight">{reference.title}</span>
        {reference.notes && <span className="muted mt-1 line-clamp-2 text-sm leading-snug">{reference.notes}</span>}
        {reference.tags.length > 0 && <span className="mt-1.5 block truncate text-[0.8rem] font-medium">{reference.tags.join(", ")}</span>}
      </span>
    </motion.button>
  );
}

function FlyoutPanel({ reference, bookId, onClose }: { reference: Reference; bookId: string; onClose: () => void }) {
  const updateReference = useAppStore((s) => s.updateReference);
  const deleteReference = useAppStore((s) => s.deleteReference);
  const update = (updates: Partial<Reference>) => updateReference(bookId, reference.id, updates);
  const isVisual = reference.type === "movie-poster";

  useEffect(() => {
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <motion.aside
      initial={{ x: 80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 80, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      aria-label="Reference Detail"
      className="flex h-full w-96 max-w-full shrink-0 flex-col border-l border-border-color bg-sidebar max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:z-40 max-lg:shadow-2xl"
    >
      <div className="flex items-center gap-1 py-2.5 pl-5 pr-2">
        <h2 className="mr-auto font-serif text-lg font-medium">Reference Detail</h2>
        <button onClick={() => deleteReference(bookId, reference.id)} className="icon-btn pointer-coarse:h-11 pointer-coarse:w-11" aria-label="Delete reference" title="Delete reference"><Icon name="trash" size={16} /></button>
        <button onClick={onClose} className="icon-btn pointer-coarse:h-11 pointer-coarse:w-11" aria-label="Close"><Icon name="close" size={16} /></button>
      </div>
      <div className="scroll-slim flex-1 space-y-5 overflow-y-auto px-5 pb-8">
        <div className="slip p-2.5">
          {isVisual ? <Picture reference={reference} className="aspect-[4/5]" /> : <ScriptPage reference={reference} className="aspect-[4/3]" />}
          <p className="muted mt-2 px-1 text-sm">{isVisual ? "Visual Reference" : reference.filename || "Script Document"}</p>
        </div>
        <label className="block"><span className="label">Title</span><input className="field" value={reference.title} onChange={(e) => update({ title: e.target.value })} onBlur={(e) => { if (!e.target.value.trim()) update({ title: "Untitled" }); }} /></label>
        {isVisual && <label className="block"><span className="label">Image URL</span><input type="url" className="field" placeholder="https://example.com/image.jpg" value={reference.imageUrl ?? ""} onChange={(e) => update({ imageUrl: e.target.value.trim() || undefined })} /></label>}
        <div><span className="label">Tags</span><div className="slip px-3 py-2"><TagEditor tags={reference.tags} onChange={(tags) => update({ tags })} /></div></div>
        <label className="block"><span className="label">Stylistic Notes</span><textarea className="field h-40 resize-none font-prose text-base!" value={reference.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="Add your thoughts on this reference..." /></label>
      </div>
    </motion.aside>
  );
}

function AddReferenceModal({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const addReference = useAppStore((s) => s.addReference);
  const [type, setType] = useState<Reference["type"]>("movie-poster");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("title")) return;
    const tags = [...new Set(text("tags").split(",").map((t) => t.trim()).filter(Boolean))];
    addReference(bookId, {
      id: crypto.randomUUID(),
      title: text("title"),
      type,
      imageGradient: "linear-gradient(to bottom right, #334155, #0f172a)",
      imageUrl: text("image") || undefined,
      pageCount: parseInt(text("pages")) || undefined,
      notes: text("notes"),
      tags: tags.length ? tags : ["Inspiration"],
    });
    play("paper", useAppStore.getState().soundOn);
    onClose();
  };

  return (
    <Modal title={type === "movie-poster" ? "Add Visual Reference" : "Add Script Reference"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="segment flex" role="group" aria-label="Type">
          <button type="button" onClick={() => setType("movie-poster")} aria-pressed={type === "movie-poster"} className="flex-1">Visual</button>
          <button type="button" onClick={() => setType("script-pdf")} aria-pressed={type === "script-pdf"} className="flex-1">Script</button>
        </div>
        <label className="block"><span className="label">Title</span><input name="title" autoFocus required className="field" placeholder="e.g. Cyberpunk Alleyway" /></label>
        {type === "movie-poster"
          ? <label className="block"><span className="label">Image URL</span><input name="image" type="url" className="field" placeholder="https://example.com/image.jpg" /></label>
          : <label className="block"><span className="label">Pages</span><input name="pages" type="number" min={1} className="field" placeholder="120" /></label>}
        <label className="block"><span className="label">Tags (comma separated)</span><input name="tags" className="field" placeholder="Lighting, Mood, Architecture" /></label>
        <label className="block"><span className="label">Notes</span><textarea name="notes" className="field h-24 resize-none font-prose" placeholder="Why is this important to the story?" /></label>
        <div className="flex justify-end pt-1"><button type="submit" className="btn btn-main">Add to Moodboard</button></div>
      </form>
    </Modal>
  );
}

export default function Lookbook() {
  const book = useAppStore((s) => s.getActiveBook());
  const lookbookFlyoutId = useAppStore((s) => s.lookbookFlyoutId);
  const setLookbookFlyout = useAppStore((s) => s.setLookbookFlyout);

  const [isAddingRef, setIsAddingRef] = useState(false);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<(typeof TYPES)[number][0]>("all");

  if (!book) return <div className="flex h-full items-center justify-center text-muted">No active book selected.</div>;

  const selected = book.references.find((r) => r.id === lookbookFlyoutId);
  const tags = Array.from(new Set(book.references.flatMap((r) => r.tags)));
  const activeTag = filterTag && tags.includes(filterTag) ? filterTag : null;
  const references = book.references.filter((r) => (filterType === "all" || r.type === filterType) && (!activeTag || r.tags.includes(activeTag)));

  return (
    <div className="relative flex h-full">
      <div className="scroll-slim min-w-0 flex-1 overflow-y-auto px-5 pb-14 pt-7 md:px-9 md:pt-9">
        <ModuleHeader title="The Lookbook" subtitle="Visual references and stylistic touchstones">
          <div className="segment" role="group" aria-label="Type">
            {TYPES.map(([type, label]) => <button key={type} onClick={() => setFilterType(type)} aria-pressed={filterType === type}>{label}</button>)}
          </div>
          <button onClick={() => setIsAddingRef(true)} className="btn btn-main"><Icon name="plus" size={16} /> Add Reference</button>
        </ModuleHeader>

        {tags.length > 0 && (
          <div role="group" aria-label="Filter by tag" className="mt-6 flex flex-wrap gap-2">
            <button onClick={() => setFilterTag(null)} aria-pressed={activeTag === null} className="chip">All Tags</button>
            {tags.map((tag) => <button key={tag} onClick={() => setFilterTag(tag)} aria-pressed={activeTag === tag} className="chip">{tag}</button>)}
          </div>
        )}

        {references.length > 0 ? (
          <div className={`mt-8 columns-1 gap-6 min-[480px]:columns-2 ${selected ? "xl:columns-3" : "lg:columns-3 2xl:columns-4"}`}>
            {references.map((ref, i) => <ReferenceCard key={ref.id} reference={ref} index={i} onClick={() => setLookbookFlyout(ref.id)} />)}
          </div>
        ) : (
          <p className="py-24 text-center text-muted">{book.references.length ? "No references match your filters." : "No references yet. Add a picture or a script that shows the mood of your story."}</p>
        )}
      </div>

      <AnimatePresence>
        {selected && <FlyoutPanel key={selected.id} bookId={book.id} reference={selected} onClose={() => setLookbookFlyout(null)} />}
      </AnimatePresence>
      {isAddingRef && <AddReferenceModal bookId={book.id} onClose={() => setIsAddingRef(false)} />}
    </div>
  );
}
