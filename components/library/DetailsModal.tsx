"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import CoverArt from "./CoverArt";
import { CLOTHS, PATTERNS, getCover, makeCover } from "@/lib/covers";
import { useAppStore, type Book } from "@/store/useAppStore";

const GENRES = ["Fantasy", "Sci-Fi", "Thriller", "Romance", "Mystery", "Horror", "Literary Fiction", "Historical"];

/** Title, genre, synopsis and cover of a book. */
export default function DetailsModal({ book, onClose }: { book: Book; onClose: () => void }) {
  const updateBookDetails = useAppStore((s) => s.updateBookDetails);
  const current = getCover(book);
  const [title, setTitle] = useState(book.title);
  const [subtitle, setSubtitle] = useState(book.subtitle ?? "");
  const [genre, setGenre] = useState(book.genre);
  const [synopsis, setSynopsis] = useState(book.synopsis);
  const [cloth, setCloth] = useState(current.cloth);
  const [pattern, setPattern] = useState(current.pattern);
  const changed = cloth !== current.cloth || pattern !== current.pattern;
  // A cover made elsewhere keeps its own colours until another cloth is chosen
  const background = cloth >= 0 ? makeCover(cloth, pattern) : current.background;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    updateBookDetails(book.id, {
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      genre: genre.trim() || "Unspecified",
      synopsis: synopsis.trim(),
      ...(changed ? { coverGradient: makeCover(Math.max(0, cloth), pattern) } : {}),
    });
    onClose();
  };

  return (
    <Modal title="Book details" onClose={onClose} wide>
      <form onSubmit={save} className="grid gap-7 sm:grid-cols-[11rem_1fr]">
        <div className="max-sm:order-2">
          <div className="cloth relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-[2px_5px_5px_2px] shadow-xl" style={{ background }}>
            <p className="absolute inset-x-0 top-0 line-clamp-3 p-4 pl-6 font-serif text-lg leading-tight text-[#fbf3e2]">{title || "Untitled"}</p>
            <CoverArt pattern={pattern} className="foil absolute inset-x-3 bottom-3 ml-2" />
          </div>
          <fieldset className="mt-5">
            <legend className="label">Cloth</legend>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-4">
              {CLOTHS.map(([name, light, dark], i) => (
                <button key={name} type="button" title={name} aria-label={`Cloth: ${name}`} aria-pressed={cloth === i} onClick={() => setCloth(i)}
                  className="h-8 cursor-pointer rounded-md border-2 border-transparent bg-clip-padding ring-accent aria-pressed:ring-2" style={{ background: `linear-gradient(140deg, ${light}, ${dark})` }} />
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-4">
            <legend className="label">Pattern</legend>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-4">
              {PATTERNS.map((name, i) => (
                <button key={name} type="button" title={name} aria-label={`Pattern: ${name}`} aria-pressed={pattern === i} onClick={() => setPattern(i)}
                  className="cursor-pointer rounded-md bg-[#26252a] p-1 text-[#e9c98a] ring-accent aria-pressed:ring-2">
                  <CoverArt pattern={i} />
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="space-y-4">
          <label className="block"><span className="label">Title</span><input className="field" required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="block"><span className="label">Subtitle</span><input className="field" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></label>
          <label className="block"><span className="label">Genre</span><input className="field" list="genres" value={genre} onChange={(e) => setGenre(e.target.value)} /></label>
          <datalist id="genres">{GENRES.map((g) => <option key={g} value={g} />)}</datalist>
          <label className="block"><span className="label">Synopsis</span><textarea className="field font-prose resize-none" rows={5} value={synopsis} onChange={(e) => setSynopsis(e.target.value)} placeholder="What is this story about?" /></label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-quiet">Cancel</button>
            <button type="submit" className="btn btn-main">Save</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
