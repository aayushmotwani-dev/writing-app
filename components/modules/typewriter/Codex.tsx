"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAppStore, type Book, type Character } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";

const ROLES = ["Protagonist", "Deuteragonist", "Antagonist", "Supporting"];

const initials = (name: string) => name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function CharacterForm({ character, onSave, onDelete, onCancel }: { character: Character; onSave: (updates: Partial<Character>) => void; onDelete: () => void; onCancel: () => void }) {
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    onSave({
      name: text("name") || character.name,
      role: text("role") || "Supporting",
      motivation: text("motivation"),
      backstory: text("backstory"),
      arc: text("arc"),
      traits: [...new Set(text("traits").split(",").map((t) => t.trim()).filter(Boolean))],
    });
  };

  return (
    <form onSubmit={submit} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }} className="space-y-2.5 text-sm">
      <label className="block"><span className="muted">Name</span><input name="name" autoFocus required defaultValue={character.name} onFocus={(e) => e.target.select()} /></label>
      <label className="block"><span className="muted">Role</span><input name="role" list="roles" defaultValue={character.role} /></label>
      <datalist id="roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist>
      <label className="block"><span className="muted">Motivation</span><textarea name="motivation" rows={2} defaultValue={character.motivation} /></label>
      <label className="block"><span className="muted">Backstory</span><textarea name="backstory" rows={3} defaultValue={character.backstory} /></label>
      <label className="block"><span className="muted">Arc</span><textarea name="arc" rows={2} defaultValue={character.arc} /></label>
      <label className="block"><span className="muted">Traits, separated by commas</span><input name="traits" defaultValue={character.traits.join(", ")} /></label>
      <div className="flex items-center gap-2 pt-1">
        <button type="submit" className="btn btn-main min-h-9">Save</button>
        <button type="button" onClick={onCancel} className="cursor-pointer px-2 font-medium">Cancel</button>
        <button type="button" onClick={onDelete} className="icon-btn ml-auto" aria-label={`Delete ${character.name}`} title="Delete"><Icon name="trash" size={16} /></button>
      </div>
    </form>
  );
}

/** Everyone in the book, next to the page you are writing. */
export default function Codex({ book, onClose }: { book: Book; onClose: () => void }) {
  const addCharacter = useAppStore((s) => s.addCharacter);
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const deleteCharacter = useAppStore((s) => s.deleteCharacter);
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <motion.aside
      initial={{ x: 80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 80, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="flex h-full w-80 max-w-[88vw] shrink-0 flex-col border-l border-border-color bg-sidebar max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-[60] max-md:shadow-2xl print:hidden"
    >
      <div className="flex items-center justify-between py-2.5 pl-5 pr-2">
        <h2 className="font-serif text-lg font-medium">Character Codex</h2>
        <button onClick={onClose} aria-label="Close codex" className="icon-btn pointer-coarse:h-11 pointer-coarse:w-11"><Icon name="close" size={16} /></button>
      </div>
      <div className="scroll-slim flex-1 space-y-3 overflow-y-auto px-4 pb-6">
        {book.characters.map((c) => (
          <article key={c.id} className="slip p-3.5">
            {editing === c.id ? (
              <CharacterForm
                character={c}
                onSave={(updates) => { updateCharacter(book.id, c.id, updates); setEditing(null); }}
                onDelete={() => { deleteCharacter(book.id, c.id); setEditing(null); }}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white shadow-inner [text-shadow:0_1px_2px_rgba(0,0,0,.6)]" style={{ backgroundColor: `color-mix(in srgb, ${c.imageColor} 78%, black)` }}>{initials(c.name)}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold" title={c.name}>{c.name}</h3>
                    <p className="muted text-sm">{c.role}</p>
                  </div>
                  <button onClick={() => setEditing(c.id)} className="icon-btn self-start pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Edit ${c.name}`} title="Edit"><Icon name="pen" size={15} /></button>
                </div>
                {c.traits.length > 0 && <p className="mt-2.5 font-serif text-[0.95rem] italic">{c.traits.join(", ")}</p>}
                {(c.motivation || c.backstory || c.arc) && (
                  <details className="group/more mt-2 text-sm">
                    <summary className="muted flex cursor-pointer list-none items-center gap-1 font-medium [&::-webkit-details-marker]:hidden">
                      <Icon name="chevron" size={13} className="transition-transform group-open/more:rotate-90" /> Story
                    </summary>
                    <dl className="mt-1.5 space-y-2 leading-snug">
                      {([["Motivation", c.motivation], ["Backstory", c.backstory], ["Arc", c.arc]] as const).map(([label, text]) => text && <div key={label}><dt className="muted">{label}</dt><dd>{text}</dd></div>)}
                    </dl>
                  </details>
                )}
              </>
            )}
          </article>
        ))}
        {book.characters.length === 0 && <p className="py-4 text-sm text-muted">No characters in this book.</p>}
        <button onClick={() => setEditing(addCharacter(book.id))} className="btn w-full"><Icon name="plus" size={16} /> Add Character</button>
      </div>
    </motion.aside>
  );
}
