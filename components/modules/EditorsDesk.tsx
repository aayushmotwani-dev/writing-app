"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore, type Book } from "@/store/useAppStore";
import {
  checkOutline,
  countCharacters,
  findRepeatedWords,
  getParagraphs,
  getStats,
  measurePacing,
} from "@/lib/analysis";
import Counter from "@/components/ui/Counter";
import Icon from "@/components/ui/Icon";

type Pane = "draft" | "analysis";
type ActionKey = "stakes" | "subtext" | "pacing";
type Marks = "none" | "adverbs" | "passive";

const ACTIONS: { key: ActionKey; title: string; description: string }[] = [
  { key: "stakes", title: "Interrogate Stakes", description: "Find acts without beats and beats without a description" },
  { key: "subtext", title: "Check Subtext", description: "See which words keep returning and who is on the page" },
  { key: "pacing", title: "Pacing Audit", description: "Compare sentence length across your draft" },
];

// One capture group each. Otherwise split() returns extra parts and the wrong words are marked.
const MARKS: Record<Exclude<Marks, "none">, { regex: RegExp; className: string }> = {
  adverbs: {
    regex: /\b((?!(?:family|reply|supply|apply|belly|bully|rely|ally|fly|july|lily|jelly|assembly|anomaly|butterfly|holy|ugly|silly)\b)\w+ly)\b/gi,
    className: "rounded-[2px] bg-[#ffd34d]/75 px-0.5 text-[#241d15]",
  },
  passive: {
    regex: /\b((?:is|are|was|were|be|been|being)\s+\w+(?:ed|en))\b/gi,
    className: "rounded-[2px] bg-[#ff9d8a]/80 px-0.5 text-[#241d15]",
  },
};

interface ResultProps {
  book: Book;
  paragraphs: string[];
}

function ResultText({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.95rem] leading-relaxed">{children}</p>;
}

function ResultNote({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      <span className={`w-2 h-2 rounded-full shrink-0 ${color}`} />
      {children}
    </div>
  );
}

function StakesResult({ book }: ResultProps) {
  const outline = checkOutline(book.acts, book.beats);

  if (outline.totalBeats === 0) {
    return <ResultText>There are no beats yet. Add them in Blueprint, then check here for gaps.</ResultText>;
  }

  const gaps = outline.emptyActs.length + outline.beatsWithoutDescription.length;
  return (
    <div className="space-y-3">
      <ul className="space-y-1.5">
        {outline.perAct.map((act) => (
          <li key={act.id} className="flex justify-between gap-4 text-[0.95rem]">
            <span>{act.title}</span>
            <span className="tabular-nums text-muted">{act.beats} {act.beats === 1 ? "beat" : "beats"}</span>
          </li>
        ))}
      </ul>
      {outline.emptyActs.length > 0 && (
        <ResultText>No beats in: {outline.emptyActs.join(", ")}. What changes for your characters there?</ResultText>
      )}
      {outline.beatsWithoutDescription.length > 0 && (
        <ResultText>
          Beats without a description: {outline.beatsWithoutDescription.join(", ")}. What is at risk in each one?
        </ResultText>
      )}
      <ResultNote color={gaps ? "bg-amber-500" : "bg-emerald-500"}>
        {gaps ? `${gaps} ${gaps === 1 ? "gap" : "gaps"} in your Blueprint` : "Every act has beats, and every beat has a description"}
      </ResultNote>
    </div>
  );
}

function SubtextResult({ book, paragraphs }: ResultProps) {
  const names = book.characters.map((c) => c.name);
  const words = findRepeatedWords(paragraphs, names);
  const characters = countCharacters(paragraphs, names);

  return (
    <div className="space-y-4">
      {words.length > 0 ? (
        <>
          <ResultText>These words return most often. Are they a motif, or a habit?</ResultText>
          <div className="flex flex-wrap gap-2">
            {words.map(({ word, count }) => (
              <span key={word} className="chip text-foreground!">
                {word} <span className="tabular-nums text-muted">{count}</span>
              </span>
            ))}
          </div>
        </>
      ) : (
        <ResultText>No longer word appears three times or more yet.</ResultText>
      )}
      {characters.length > 0 && (
        <ul className="space-y-1.5">
          {characters.map((c, i) => (
            <li key={`${c.name}-${i}`} className="flex justify-between gap-4 text-[0.95rem]">
              <span>{c.name}</span>
              <span className="text-muted text-right">
                {c.paragraphs > 0 ? `named in ${c.paragraphs} of ${paragraphs.length} paragraphs` : "not clearly named in the draft"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PacingResult({ paragraphs }: ResultProps) {
  const parts = measurePacing(paragraphs);
  if (parts.length === 0) {
    return <ResultText>Write at least 10 sentences to see the rhythm of your draft.</ResultText>;
  }

  const longest = parts.reduce((a, b) => (b.avgSentenceLength > a.avgSentenceLength ? b : a));
  const shortest = parts.reduce((a, b) => (b.avgSentenceLength < a.avgSentenceLength ? b : a));

  return (
    <div className="space-y-4">
      {/* Bar chart */}
      <div className="flex h-36 items-end gap-3 border-b border-border-color pb-1">
        {parts.map((part) => (
          <div key={part.label} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-sm font-semibold tabular-nums">{part.avgSentenceLength.toFixed(1)}</span>
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: (part.avgSentenceLength / longest.avgSentenceLength) * 80 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className={`w-full max-w-16 rounded-t-[3px] ${part === longest || part === shortest ? "bg-accent" : "bg-foreground/35"}`}
            />
            <span className="text-xs text-muted">{part.label}</span>
          </div>
        ))}
      </div>
      <ResultText>
        Average words per sentence, with the draft split into five equal parts. {shortest.label} has the shortest
        sentences and usually reads fastest. {longest.label} has the longest and usually reads slowest.
      </ResultText>
    </div>
  );
}

const results: Record<ActionKey, (props: ResultProps) => React.ReactNode> = {
  stakes: StakesResult,
  subtext: SubtextResult,
  pacing: PacingResult,
};

export default function EditorsDesk() {
  const book = useAppStore((s) => s.getActiveBook());
  const [activeAction, setActiveAction] = useState<ActionKey | null>(null);
  const [marks, setMarks] = useState<Marks>("none");
  const setNotice = useAppStore((s) => s.setNotice);
  const [pane, setPane] = useState<Pane>("draft"); // phones show one pane at a time

  const manuscript = book?.manuscript;
  const paragraphs = useMemo(() => getParagraphs(manuscript ?? ""), [manuscript]);
  const stats = useMemo(() => getStats(paragraphs), [paragraphs]);

  const annotate = (text: string) => {
    if (marks === "none") return text;
    const { regex, className } = MARKS[marks];
    // With a capture group, split() keeps the matches at the odd places
    return text.split(regex).map((part, i) => (i % 2 ? <mark key={i} className={className}>{part}</mark> : part));
  };
  const found = marks === "none" ? 0 : paragraphs.reduce((sum, p) => sum + (p.match(MARKS[marks].regex)?.length ?? 0), 0);

  const handleExport = () => {
    const data = `Analysis for ${book?.title || 'Draft'}\n\nWord Count: ${stats.wordCount}\nSentences: ${stats.sentenceCount}\nAvg Sentence Length: ${stats.avgSentenceLength} words\nReading Time: ${stats.readingTime} min\n`;
    navigator.clipboard.writeText(data)
      .then(() => setNotice({ text: "Stats copied" }))
      .catch(() => setNotice({ text: "Copying is blocked by the browser" }));
  };

  if (!book) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        No active book selected.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      {/* Phone: switch between the two panes */}
      <div className="shrink-0 px-5 pt-4 md:hidden">
        <div className="segment flex">
          {(["draft", "analysis"] as const).map((key) => <button key={key} onClick={() => setPane(key)} aria-pressed={pane === key} className="flex-1">{key === "draft" ? "Draft" : "Analysis"}</button>)}
        </div>
      </div>

      {/* Left pane: draft */}
      <section aria-label="Draft" className={`${pane === "draft" ? "flex" : "hidden"} min-h-0 flex-1 flex-col md:flex md:w-1/2 md:border-r md:border-border-color`}>
        <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 px-5 pb-4 pt-5 md:px-9 md:pt-9">
          <div>
            <h1 className="font-serif text-[2.1rem] font-medium leading-none tracking-[-0.02em]">Draft</h1>
            <p className="mt-2 text-sm text-muted" aria-live="polite">{marks === "none" ? "Read-only manuscript preview" : `${found} ${marks === "adverbs" ? (found === 1 ? "adverb" : "adverbs") : "in passive voice"} marked`}</p>
          </div>
          <div className="segment" role="group" aria-label="Mark in the text">
            <button onClick={() => setMarks("none")} aria-pressed={marks === "none"}>Clean</button>
            <button onClick={() => setMarks("adverbs")} aria-pressed={marks === "adverbs"}>Adverbs</button>
            <button onClick={() => setMarks("passive")} aria-pressed={marks === "passive"}>Passive</button>
          </div>
        </header>
        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-2 pb-10 sm:px-5 md:px-9" tabIndex={0} role="region" aria-label="Text of the draft">
          <div className="sheet-paper mx-auto max-w-2xl rounded-[2px] px-5 py-8 sm:px-10">
            {paragraphs.map((text, i) => <p key={i} className="mb-4 font-prose text-[1.05rem] leading-relaxed">{annotate(text)}</p>)}
            {paragraphs.length === 0 && <p className="py-10 text-center text-muted">Nothing written yet. The page fills as you write in the Typewriter.</p>}
          </div>
        </div>
      </section>

      {/* Right pane: analysis */}
      <section aria-label="Analysis" className={`${pane === "analysis" ? "block" : "hidden"} scroll-slim min-h-0 flex-1 overflow-y-auto bg-sidebar px-5 pb-12 pt-5 md:block md:w-1/2 md:px-9 md:pt-9`}>
        <div className="mx-auto max-w-2xl">
          <header className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-[2.1rem] font-medium leading-none tracking-[-0.02em]">Analysis</h2>
              <p className="mt-2 text-sm text-muted">Calculated from your draft and Blueprint</p>
            </div>
            <button onClick={handleExport} className="btn"><Icon name="copy" size={16} /> Export Stats</button>
          </header>

          {/* Instruments */}
          <dl className="panel mt-6 grid grid-cols-2 gap-px overflow-hidden bg-border-color! xl:grid-cols-4">
            {([["Words", stats.wordCount], ["Sentences", stats.sentenceCount], ["Avg Words/Sent", stats.avgSentenceLength], ["Min Read", stats.readingTime]] as const).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse items-center gap-2 bg-surface px-2 py-4">
                <dt className="text-[0.8rem] text-muted">{label}</dt>
                <dd className="text-xl">{label === "Words" ? <Counter value={Number(value)} digits={5} label="Words" /> : <span className="block font-serif text-3xl leading-9 tabular-nums">{typeof value === "number" ? value.toLocaleString("en-US") : value}</span>}</dd>
              </div>
            ))}
          </dl>

          {/* Each check opens right below its button */}
          <div className="mt-6 space-y-3">
            {ACTIONS.map(({ key, title, description }) => {
              const isActive = activeAction === key;
              const Result = results[key];
              return (
                <div key={key} className="panel overflow-hidden">
                  <button onClick={() => setActiveAction(isActive ? null : key)} aria-expanded={isActive} className="flex w-full cursor-pointer items-center gap-4 p-4 text-left">
                    <span className="key" data-down={isActive}><Icon name="chevron" size={17} className={`transition-transform duration-300 ${isActive ? "rotate-90" : ""}`} /></span>
                    <span>
                      <span className="block font-semibold">{title}</span>
                      <span className="mt-0.5 block text-sm text-muted">{description}</span>
                    </span>
                  </button>
                  {isActive && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="border-t border-border-color p-5">
                      <Result book={book} paragraphs={paragraphs} />
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
