"use client";

import { useState } from "react";
import { useAppStore, type BeatCard } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import ModuleHeader from "@/components/ui/ModuleHeader";
import { STATUS, StatusStamp, TagEditor } from "./BeatParts";

function BeatDialog({ beat, bookId, onClose }: { beat: BeatCard; bookId: string; onClose: () => void }) {
  const updateBeatCard = useAppStore((s) => s.updateBeatCard);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const setJumpTo = useAppStore((s) => s.setJumpTo);
  const [title, setTitle] = useState(beat.title);
  const [description, setDescription] = useState(beat.description);
  const [status, setStatus] = useState(beat.status);
  const [tags, setTags] = useState(beat.tags);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    updateBeatCard(bookId, beat.id, { title, description, status, tags });
    onClose();
  };

  return (
    <Modal title="Edit Timeline Beat" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <label className="block"><span className="label">Title</span><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="field" /></label>
        <label className="block"><span className="label">Description</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="field resize-none" /></label>
        <div className="slip flex items-center justify-between gap-3 px-3 py-2.5">
          <TagEditor tags={tags} onChange={setTags} />
          <StatusStamp status={status} onChange={setStatus} />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button type="button" onClick={() => { onClose(); setJumpTo(beat.id); setActiveModule("blueprint"); }} className="btn btn-quiet mr-auto px-2!"><Icon name="blueprint" size={16} /> Open in Blueprint</button>
          <button type="button" onClick={onClose} className="btn btn-quiet">Cancel</button>
          <button type="submit" className="btn btn-main">Save Changes</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Timeline() {
  const book = useAppStore((s) => s.getActiveBook());
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const [editing, setEditing] = useState<string | null>(null);

  if (!book) return <div className="flex h-full items-center justify-center text-muted">No active book selected.</div>;

  const editingBeat = book.beats.find((b) => b.id === editing);
  const acts = book.acts.map((act) => ({ act, beats: book.beats.filter((b) => b.actId === act.id) })).filter(({ beats }) => beats.length > 0);
  const total = acts.reduce((sum, { beats }) => sum + beats.length, 0);
  // Running number of the first beat of every act
  const firstOf = acts.map((_, i) => acts.slice(0, i).reduce((sum, { beats }) => sum + beats.length, 0));

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="shrink-0 px-5 pt-7 md:px-9 md:pt-9">
        <ModuleHeader title="Timeline" subtitle="Chronological narrative overview">
          <ul className="flex gap-4 text-sm text-muted">
            {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((status) => (
              <li key={status} className="flex items-center gap-2 capitalize">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[status].lamp }} />{status} {book.beats.filter((b) => (b.status || "draft") === status).length}
              </li>
            ))}
          </ul>
        </ModuleHeader>
      </div>

      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="font-serif text-2xl">No beats added yet.</p>
          <button onClick={() => setActiveModule("blueprint")} className="btn mt-5"><Icon name="blueprint" size={16} /> Go to Blueprint to add beats</button>
        </div>
      ) : (
        <div className="scroll-slim flex flex-1 overflow-auto" tabIndex={0} role="region" aria-label="Timeline of all beats">
          <div className="relative my-auto flex min-h-[34rem] min-w-full items-stretch px-5 md:h-[min(100%,46rem)] md:px-9">
            {/* The steel rule in the middle */}
            <div aria-hidden="true" className="rule absolute inset-x-0 top-1/2 h-9 -translate-y-1/2"><div className="ticks absolute inset-x-0 top-0 h-3" /></div>

            {acts.map(({ act, beats }, a) => (
              <section key={act.id} aria-label={act.title} className="relative flex shrink-0 items-stretch pr-6">
                <h2 className="z-10 mr-3 self-center whitespace-nowrap rounded-[4px] bg-accent px-3 py-2 font-serif text-lg leading-none text-accent-ink shadow-lg">{act.title}</h2>
                {beats.map((beat, i) => {
                  const isTop = (firstOf[a] + i) % 2 === 0;
                  const { lamp } = STATUS[beat.status || "draft"];
                  return (
                    // Two equal halves, so the rule always runs through the lamp. Neighbours overlap a little.
                    <div key={beat.id} className="relative -mr-20 grid w-60 grid-rows-2 last:mr-0">
                      <span aria-hidden="true" className={`absolute left-1/2 w-px -translate-x-1/2 bg-muted ${isTop ? "bottom-1/2 h-12" : "top-1/2 h-12"}`} />
                      <span aria-hidden="true" className="absolute left-1/2 top-1/2 z-10 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-background" style={{ background: lamp, boxShadow: `0 0 12px ${lamp}` }} />
                      <button onClick={() => setEditing(beat.id)}
                        className={`slip z-10 w-60 cursor-pointer p-3.5 text-left transition-transform duration-200 hover:z-20 ${isTop ? "row-start-1 mb-12 self-end hover:-translate-y-1.5" : "row-start-2 mt-12 self-start hover:translate-y-1.5"}`}>
                        <span className="muted block font-mono text-sm tabular-nums">{String(firstOf[a] + i + 1).padStart(2, "0")}</span>
                        <span className="line-clamp-2 font-semibold leading-snug">{beat.title || "Untitled Beat"}</span>
                        <span className="muted mt-1 line-clamp-4 text-[0.84rem] leading-snug">{beat.description || "No description..."}</span>
                        {beat.tags && beat.tags.length > 0 && <span className="mt-2 block truncate text-[0.8rem] font-medium">{beat.tags.join(", ")}</span>}
                      </button>
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        </div>
      )}

      {editingBeat && <BeatDialog key={editingBeat.id} beat={editingBeat} bookId={book.id} onClose={() => setEditing(null)} />}
    </div>
  );
}
