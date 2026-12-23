"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, type Book } from "@/store/useAppStore";
import {
  checkOutline,
  countCharacters,
  findRepeatedWords,
  getParagraphs,
  getStats,
  measurePacing,
} from "@/lib/analysis";

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */

function ZapIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function BarChartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Action data                                                        */
/* ------------------------------------------------------------------ */

type Pane = "draft" | "analysis";
type ActionKey = "stakes" | "subtext" | "pacing";

interface ActionDef {
  key: ActionKey;
  icon: React.ReactNode;
  title: string;
  description: string;
}

const actions: ActionDef[] = [
  {
    key: "stakes",
    icon: <ZapIcon />,
    title: "Interrogate Stakes",
    description: "Find acts without beats and beats without a description",
  },
  {
    key: "subtext",
    icon: <SearchIcon />,
    title: "Check Subtext",
    description: "See which words keep returning and who is on the page",
  },
  {
    key: "pacing",
    icon: <BarChartIcon />,
    title: "Pacing Audit",
    description: "Compare sentence length across your draft",
  },
];

/* ------------------------------------------------------------------ */
/*  Results                                                            */
/* ------------------------------------------------------------------ */

interface ResultProps {
  book: Book;
  paragraphs: string[];
}

function ResultText({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-foreground/80">{children}</p>;
}

function ResultNote({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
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
          <li key={act.id} className="flex justify-between gap-4 text-sm text-foreground/80">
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
              <span key={word} className="px-2.5 py-1 rounded-full border border-border-color bg-surface text-xs text-foreground">
                {word} <span className="text-muted tabular-nums">{count}</span>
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
            <li key={`${c.name}-${i}`} className="flex justify-between gap-4 text-sm text-foreground/80">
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

const PART_COLORS = ["bg-blue-500", "bg-indigo-500", "bg-violet-500", "bg-amber-500", "bg-rose-500"];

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
      <div className="flex items-end gap-3 h-32">
        {parts.map((part, i) => (
          <div key={part.label} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[10px] text-muted font-medium tabular-nums">{part.avgSentenceLength.toFixed(1)}</span>
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: (part.avgSentenceLength / longest.avgSentenceLength) * 80 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className={`w-full rounded-t-md ${PART_COLORS[i]}`}
            />
            <span className="text-[10px] text-muted">{part.label}</span>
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

/* ------------------------------------------------------------------ */
/*  EditorsDesk                                                        */
/* ------------------------------------------------------------------ */

export default function EditorsDesk() {
  const book = useAppStore((s) => s.getActiveBook());
  const [activeAction, setActiveAction] = useState<ActionKey | null>(null);
  const [annotationMode, setAnnotationMode] = useState<'none' | 'adverbs' | 'passive'>('none');
  const [copied, setCopied] = useState(false);
  const [pane, setPane] = useState<Pane>("draft"); // phones show one pane at a time

  const manuscript = book?.manuscript;
  const paragraphs = useMemo(() => getParagraphs(manuscript ?? ""), [manuscript]);
  const stats = useMemo(() => getStats(paragraphs), [paragraphs]);

  const renderAnnotatedText = (text: string) => {
    if (annotationMode === 'none') return text;
    
    let regex: RegExp;
    let className: string;

    if (annotationMode === 'adverbs') {
      regex = /\b((?!(?:family|reply|supply|apply|belly|bully|rely|ally|fly|july|lily|jelly|assembly|anomaly|butterfly|holy|ugly|silly)\b)\w+ly)\b/gi;
      className = "bg-amber-500/20 text-amber-700 dark:text-amber-200 border-b border-amber-500/40 rounded px-0.5";
    } else {
      // passive voice
      // One capture group only, otherwise split() returns extra parts and the wrong words are marked
      regex = /\b((?:is|are|was|were|be|been|being)\s+\w+(?:ed|en))\b/gi;
      className = "bg-rose-500/20 text-rose-700 dark:text-rose-200 border-b border-rose-500/40 rounded px-0.5";
    }

    const parts = text.split(regex);
    // split with regex containing capture groups keeps the captured parts in the array
    // so odd indices are the matches
    return parts.map((part, i) => {
      if (i % 2 === 1) { // It's a match
        return <span key={i} className={className}>{part}</span>;
      }
      return part;
    });
  };

  const handleExport = () => {
    const data = `Analysis for ${book?.title || 'Draft'}\n\nWord Count: ${stats.wordCount}\nSentences: ${stats.sentenceCount}\nAvg Sentence Length: ${stats.avgSentenceLength} words\nReading Time: ${stats.readingTime} min\n`;
    navigator.clipboard.writeText(data).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => window.alert("Copying is blocked by the browser."));
  };

  const ResultComponent = activeAction ? results[activeAction] : null;

  if (!book) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        No active book selected.
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* Phone: switch between the two panes */}
      <div className="md:hidden px-5 pt-4 pb-3 shrink-0">
        <div className="flex bg-surface border border-border-color rounded-lg p-1 shadow-sm">
          {(["draft", "analysis"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setPane(key)}
              className={`flex-1 px-4 py-1.5 text-sm font-medium rounded-md transition-all duration-300 ${
                pane === key ? "bg-accent text-white shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              {key === "draft" ? "Draft" : "Analysis"}
            </button>
          ))}
        </div>
      </div>

      {/* Left pane — Draft */}
      <div className={`${pane === "draft" ? "block" : "hidden"} md:block flex-1 min-h-0 md:flex-none w-full md:w-1/2 md:border-r border-border-color overflow-y-auto px-5 pb-5 md:p-8 relative`}>
        <div className="max-w-xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-6 md:mb-8 sticky top-0 bg-background/95 backdrop-blur-sm z-10 py-2">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-foreground mb-1">
                Draft
              </h2>
              <p className="text-xs text-muted">
                Read-only manuscript preview
              </p>
            </div>
            <div className="flex bg-surface border border-border-color rounded-full p-1 shadow-sm">
              <button onClick={() => setAnnotationMode('none')} className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-full transition-colors ${annotationMode === 'none' ? 'bg-accent text-white' : 'text-muted hover:text-foreground'}`}>Clean</button>
              <button onClick={() => setAnnotationMode('adverbs')} className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-full transition-colors ${annotationMode === 'adverbs' ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400' : 'text-muted hover:text-foreground'}`}>Adverbs</button>
              <button onClick={() => setAnnotationMode('passive')} className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-full transition-colors ${annotationMode === 'passive' ? 'bg-rose-500/20 text-rose-700 dark:text-rose-400' : 'text-muted hover:text-foreground'}`}>Passive</button>
            </div>
          </div>

          {paragraphs.map((text, i) => (
            <motion.p
              key={`p-${i}-${text.slice(0, 20)}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: Math.min(i * 0.05, 0.5), duration: 0.4 }}
              className="font-serif text-base leading-relaxed mb-4 text-foreground/80"
            >
              {renderAnnotatedText(text)}
            </motion.p>
          ))}
          <div className="h-32" />
        </div>
      </div>

      {/* Right pane — Analysis */}
      <div className={`${pane === "analysis" ? "block" : "hidden"} md:block flex-1 min-h-0 md:flex-none w-full md:w-1/2 overflow-y-auto p-5 md:p-8 bg-surface/30`}>
        <div className="max-w-xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-6 md:mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-accent">
                  <BarChartIcon />
                </span>
                <h2 className="font-serif text-2xl font-semibold text-foreground">
                  Analysis
                </h2>
              </div>
              <p className="text-xs text-muted">
                Calculated from your draft and Blueprint
              </p>
            </div>
            
            <button
              onClick={handleExport}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface border border-border-color text-xs font-medium text-muted hover:text-foreground hover:bg-background transition-colors"
            >
              {copied ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-emerald-500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <span className="text-emerald-500">Copied</span>
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>
                  Export Stats
                </>
              )}
            </button>
          </div>

          {/* Client-Side Stats */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6 md:mb-8">
            <div className="p-3 bg-background border border-border-color rounded-xl flex flex-col justify-center text-center shadow-sm">
              <span className="text-xl font-bold text-foreground font-serif">{stats.wordCount.toLocaleString()}</span>
              <span className="text-[10px] text-muted uppercase tracking-wider mt-1">Words</span>
            </div>
            <div className="p-3 bg-background border border-border-color rounded-xl flex flex-col justify-center text-center shadow-sm">
              <span className="text-xl font-bold text-foreground font-serif">{stats.sentenceCount.toLocaleString()}</span>
              <span className="text-[10px] text-muted uppercase tracking-wider mt-1">Sentences</span>
            </div>
            <div className="p-3 bg-background border border-border-color rounded-xl flex flex-col justify-center text-center shadow-sm">
              <span className="text-xl font-bold text-foreground font-serif">{stats.avgSentenceLength}</span>
              <span className="text-[10px] text-muted uppercase tracking-wider mt-1">Avg Words/Sent</span>
            </div>
            <div className="p-3 bg-background border border-border-color rounded-xl flex flex-col justify-center text-center shadow-sm">
              <span className="text-xl font-bold text-foreground font-serif">{stats.readingTime}</span>
              <span className="text-[10px] text-muted uppercase tracking-wider mt-1">Min Read</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3 mb-8">
            {actions.map((action) => {
              const isActive = activeAction === action.key;
              return (
                <motion.button
                  key={action.key}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() =>
                    setActiveAction(isActive ? null : action.key)
                  }
                  className={`w-full p-4 rounded-xl border text-left group transition-all duration-300 ${
                    isActive
                      ? "border-accent/50 bg-accent/5"
                      : "border-border-color bg-surface hover:border-accent/30 hover:bg-accent/5"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-xl mt-0.5">{action.icon}</span>
                    <div>
                      <p
                        className={`font-medium transition-colors duration-300 ${
                          isActive ? "text-accent" : "text-foreground group-hover:text-accent"
                        }`}
                      >
                        {action.title}
                      </p>
                      <p className="text-sm text-muted mt-0.5">
                        {action.description}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Result */}
          <AnimatePresence mode="wait">
            {activeAction && ResultComponent && (
              <motion.div
                key={activeAction}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35 }}
                className="p-5 rounded-xl border border-border-color bg-background"
              >
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs font-medium uppercase tracking-wider text-accent">
                    Analysis Result
                  </span>
                  <span className="flex-1 h-px bg-border-color" />
                </div>
                <ResultComponent book={book} paragraphs={paragraphs} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
