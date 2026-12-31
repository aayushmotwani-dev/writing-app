"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { FINISHES, INKS, type FinishId, type Machine } from "@/lib/machine";
import { getParagraphs } from "@/lib/analysis";
import { countWords } from "@/lib/text";
import { play, start as startSound } from "@/lib/sound";
import { useAppStore } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";

const MAX_TITLE = 120;

/** The desk: a typewriter that types the title of the next book. */
export default function Desk() {
  const router = useRouter();
  const books = useAppStore((s) => s.books);
  const addBook = useAppStore((s) => s.addBook);
  const soundOn = useAppStore((s) => s.soundOn);
  const toggleSound = useAppStore((s) => s.toggleSound);
  const finish = useAppStore((s) => s.finish);
  const setFinish = useAppStore((s) => s.setFinish);
  const { resolvedTheme, setTheme } = useTheme();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const machineRef = useRef<Machine | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [title, setTitle] = useState("");
  const [ink, setInk] = useState(0);
  const [leaving, setLeaving] = useState(false);

  const latest = useMemo(() => books.reduce<(typeof books)[number] | null>((a, b) => (!a || new Date(b.lastEdited) > new Date(a.lastEdited) ? b : a), null), [books]);
  const total = useMemo(() => books.reduce((sum, b) => sum + countWords(b.manuscript), 0), [books]);

  // An idle machine still holds the last page you worked on. Two empty lines lift the text above the roller.
  const idlePage = useMemo(() => {
    if (!latest) return ["Type a title", "to begin.", "", ""];
    const text = getParagraphs(latest.manuscript).at(-1) ?? latest.synopsis;
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      if ((lines[lines.length - 1] + word).length >= 33) lines.push("");
      lines[lines.length - 1] += `${word} `;
    }
    return [latest.title.slice(0, 34), "", ...lines.map((l) => l.trim()).slice(-5), "", ""];
  }, [latest]);

  const create = useCallback((name: string) => {
    if (leaving) return;
    setLeaving(true);
    machineRef.current?.pull();
    if (name.trim()) play("bell", soundOn);
    play("return", soundOn);
    const id = addBook(name);
    setTimeout(() => router.push(`/workspace/${id}`), machineRef.current ? 650 : 0);
  }, [addBook, leaving, router, soundOn]);

  const change = (next: string, char: string) => {
    if (leaving || next.length > MAX_TITLE) return;
    const machine = machineRef.current;
    if (!title && next) { machine?.freshSheet(); play("paper", soundOn); }
    play(char === "\b" ? "back" : char === " " ? "space" : "key", soundOn);
    machine?.press(char);
    if (next) machine?.write(next);
    else machine?.show(idlePage);
    setTitle(next);
  };

  // The machine lives longer than one render, so it always asks for the newest functions
  const live = useRef({ change, create, title, latest, theme: resolvedTheme, soundOn, leaving });
  useEffect(() => { live.current = { change, create, title, latest, theme: resolvedTheme, soundOn, leaving }; });

  useEffect(() => {
    let closed = false;
    let machine: Machine | null = null;
    // Starting the graphics can hold up the page, so the books and buttons are drawn first
    const firstPaint = new Promise((done) => setTimeout(done, 60));
    firstPaint.then(() => import("@/lib/machine")).then(async ({ Machine }) => {
      if (closed) return;
      machine = new Machine(canvasRef.current!, {
        onKey: (char) => live.current.change(char === "\b" ? live.current.title.slice(0, -1) : live.current.title + (live.current.title && !live.current.title.endsWith(" ") ? char : char.toUpperCase()), char),
        onReturn: () => live.current.create(live.current.title),
        onLamp: () => { play("click", live.current.soundOn); setTheme(live.current.theme === "dark" ? "light" : "dark"); },
        onInk: () => { play("click", live.current.soundOn); setInk((i) => (i + 1) % INKS.length); },
        onPaper: () => { if (!live.current.title && live.current.latest && !live.current.leaving) router.push(`/workspace/${live.current.latest.id}`); else inputRef.current?.focus(); },
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      await machine.load();
      if (closed) return;
      machineRef.current = machine;
      if (process.env.NODE_ENV !== "production") (window as unknown as { machine: Machine }).machine = machine;
      setState("ready");
    }).catch((error) => {
      // Without WebGL the form still works
      if (!closed) { console.warn("The typewriter could not be shown:", error); setState("failed"); }
    });
    return () => { closed = true; machineRef.current = null; machine?.dispose(); };
  }, [router, setTheme]);

  useEffect(() => { if (state === "ready") machineRef.current?.setLight(resolvedTheme !== "dark"); }, [state, resolvedTheme]);
  useEffect(() => { if (state === "ready") machineRef.current?.setFinish(finish); }, [state, finish]);
  useEffect(() => { if (state === "ready") machineRef.current?.setInk(ink); }, [state, ink]);
  useEffect(() => { if (state === "ready") machineRef.current?.setCounter(total); }, [state, total]);
  useEffect(() => { if (state === "ready" && !live.current.title && !live.current.leaving) machineRef.current?.show(idlePage); }, [state, idlePage]);

  return (
    <section className="mx-auto grid max-w-[96rem] items-center gap-x-4 px-5 pb-10 sm:px-8 lg:grid-cols-[minmax(20rem,26rem)_1fr] lg:pb-14">
      <div className="relative z-10 max-lg:order-2 max-lg:mx-auto max-lg:w-full max-lg:max-w-xl max-lg:text-center">
        <h1 className="font-serif text-[clamp(3rem,6.4vw,5.4rem)] font-medium leading-[0.92] tracking-[-0.045em] text-foreground max-lg:hidden">Manuscripta</h1>
        <p className="mt-4 text-lg text-muted max-lg:hidden">Your Cinematic Writing Studio</p>

        <form onSubmit={(e) => { e.preventDefault(); create(title); }} className="lg:mt-9">
          <label htmlFor="new-title" className="label text-sm max-lg:sr-only">Title of the next book</label>
          <div className="flex gap-2">
            <input
              id="new-title"
              ref={inputRef}
              value={title}
              autoComplete="off"
              spellCheck={false}
              suppressHydrationWarning
              placeholder="Type a title"
              onFocus={() => { if (soundOn) startSound(); }}
              onChange={(e) => {
                const next = e.target.value;
                change(next, next.length < title.length ? "\b" : next.at(-1) ?? " ");
              }}
              className="field h-12 rounded-full px-5 font-mono text-base"
            />
            <button type="submit" disabled={leaving} className="btn btn-main h-12 px-6 text-[0.95rem]">
              <Icon name="plus" /> New Book
            </button>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 max-lg:justify-center">
          <div role="group" aria-label="Colour of the typewriter" className="flex gap-2.5">
            {(Object.keys(FINISHES) as FinishId[]).map((id) => (
              <button key={id} onClick={() => { play("click", soundOn); setFinish(id); }} title={FINISHES[id].name} aria-label={FINISHES[id].name} aria-pressed={finish === id}
                className="h-8 w-8 cursor-pointer rounded-full border-2 border-background shadow-[0_2px_4px_var(--drop)] outline-2 outline-offset-1 outline-transparent aria-pressed:outline-accent"
                style={{ background: `linear-gradient(135deg, #${FINISHES[id].shell.toString(16).padStart(6, "0")} 52%, #${FINISHES[id].accent.toString(16).padStart(6, "0")} 52% 72%, #${FINISHES[id].metal.toString(16).padStart(6, "0")} 72%)` }} />
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => { toggleSound(); play("click", !soundOn); }} className="key" data-down={!soundOn} aria-pressed={soundOn} aria-label="Typing sounds" title={soundOn ? "Sounds are on" : "Sounds are off"}><Icon name={soundOn ? "sound" : "mute"} size={17} /></button>
            <button onClick={() => machineRef.current?.recentre()} className="key" aria-label="Recentre the typewriter" title="Recentre the typewriter"><Icon name="recentre" size={17} /></button>
          </div>
        </div>
      </div>

      <div className="relative h-[min(46vh,24rem)] min-h-[17rem] max-lg:-mx-5 max-lg:order-1 lg:-my-10 lg:h-[clamp(30rem,78vh,48rem)]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="A typewriter. It types the title of the next book, and its keys can be clicked."
          className={`absolute inset-0 h-full w-full [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,#000_9%_91%,transparent),linear-gradient(#000_94%,transparent)] transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
        />
        {state === "loading" && <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">Setting up the desk</div>}
      </div>
    </section>
  );
}
