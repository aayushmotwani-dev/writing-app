"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import type { BeatCard } from "@/store/useAppStore";

type Status = NonNullable<BeatCard["status"]>;
export const STATUS: Record<Status, { ink: string; lamp: string; next: Status }> = {
  draft: { ink: "#7A4B00", lamp: "#E0A030", next: "revised" },
  revised: { ink: "#1C4C78", lamp: "#4E93D0", next: "final" },
  final: { ink: "#1F5C35", lamp: "#4FAE70", next: "draft" },
};

/** A rubber stamp. Each press sets the next status. */
export function StatusStamp({ status = "draft", onChange }: { status?: Status; onChange: (status: Status) => void }) {
  const { ink, next } = STATUS[status];
  return (
    <button type="button" onClick={() => onChange(next)} title={`Mark as ${next}`} aria-label={`Status: ${status}. Mark as ${next}`}
      className="cursor-pointer rounded-[3px] border-[1.5px] px-1.5 font-mono text-[0.8rem] font-bold capitalize leading-5 transition-transform hover:-rotate-2 active:scale-90 pointer-coarse:leading-8"
      style={{ color: ink, borderColor: ink }}>
      {status}
    </button>
  );
}

/** Tags of a beat, with a small field to add one. */
export function TagEditor({ tags = [], onChange }: { tags?: string[]; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState<string | null>(null);
  const add = () => {
    const tag = text?.trim().replace(/^#/, "");
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setText(null);
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[0.78rem]">
      {tags.map((tag) => (
        <span key={tag} className="flex items-center rounded-[3px] bg-[#3c280a]/12 pl-1.5 font-medium">
          {tag}
          <button type="button" onClick={() => onChange(tags.filter((t) => t !== tag))} aria-label={`Remove tag ${tag}`} title="Remove tag" className="flex h-6 w-6 cursor-pointer items-center justify-center opacity-60 hover:opacity-100 pointer-coarse:h-8 pointer-coarse:w-8"><Icon name="close" size={11} /></button>
        </span>
      ))}
      {text === null ? (
        <button type="button" onClick={() => setText("")} className="muted flex h-6 cursor-pointer items-center gap-0.5 rounded-[3px] px-1 font-medium hover:underline pointer-coarse:h-8"><Icon name="plus" size={12} /> Tag</button>
      ) : (
        <input autoFocus aria-label="New tag" value={text} onChange={(e) => setText(e.target.value)} onBlur={add}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } if (e.key === "Escape") { e.stopPropagation(); setText(null); } }}
          className="w-24! px-1.5! py-0.5!" />
      )}
    </div>
  );
}
