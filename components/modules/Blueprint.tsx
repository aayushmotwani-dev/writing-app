"use client";

import { useEffect, useRef, useState } from "react";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import { useDoubleTap } from "@/lib/hooks/useDoubleTap";
import { useMounted } from "@/lib/hooks/useMounted";
import { play } from "@/lib/sound";
import { useAppStore, type BlueprintAct, type BeatCard, type Book } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";
import ModuleHeader from "@/components/ui/ModuleHeader";
import { StatusStamp, TagEditor } from "./BeatParts";

const PRESETS = [["3-act", "3-Act"], ["5-act", "5-Act"], ["custom", "Custom"]] as const;

export default function Blueprint() {
  const book = useAppStore((s) => s.getActiveBook());
  const setStructurePreset = useAppStore((s) => s.setStructurePreset);
  const addCustomAct = useAppStore((s) => s.addCustomAct);
  const reorderBeatCards = useAppStore((s) => s.reorderBeatCards);
  const jumpTo = useAppStore((s) => s.jumpTo);
  const setJumpTo = useAppStore((s) => s.setJumpTo);

  const [isAddingAct, setIsAddingAct] = useState(false);
  const [newActTitle, setNewActTitle] = useState("");
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const isMounted = useMounted();
  const boardRef = useRef<HTMLDivElement>(null);

  // The outline in the sidebar and the timeline can ask for a beat. Its act must be open.
  const wantedAct = jumpTo ? book?.beats.find((b) => b.id === jumpTo)?.actId : undefined;
  if (wantedAct && collapsed.includes(wantedAct)) setCollapsed(collapsed.filter((id) => id !== wantedAct));

  useEffect(() => {
    if (!jumpTo || !isMounted) return;
    const card = boardRef.current?.querySelector<HTMLElement>(`[data-beat="${CSS.escape(jumpTo)}"]`);
    setJumpTo(null);
    if (!card) return;
    card.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    card.querySelector(".slip")?.animate([{ boxShadow: "0 0 0 4px var(--accent)" }, { boxShadow: "0 0 0 4px transparent" }], { duration: 1600, easing: "ease-in" });
  }, [jumpTo, isMounted, setJumpTo]);

  if (!isMounted) return null;
  if (!book) return <div className="flex h-full items-center justify-center text-muted">No active book selected.</div>;

  const handleAddAct = () => {
    if (!newActTitle.trim()) return;
    addCustomAct(book.id, newActTitle.trim());
    setNewActTitle("");
    setIsAddingAct(false);
  };

  const onDragEnd = ({ destination, source, draggableId }: DropResult) => {
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    reorderBeatCards(book.id, source.droppableId, destination.droppableId, source.index, destination.index, draggableId);
    play("paper", useAppStore.getState().soundOn);
  };

  const tags = Array.from(new Set(book.beats.flatMap((b) => b.tags || [])));
  const activeTag = filterTag && tags.includes(filterTag) ? filterTag : null;

  return (
    <div className="film flex h-full flex-col px-5 pt-7 md:px-9 md:pt-9">
      <ModuleHeader title="Blueprint" subtitle={<>Architect your narrative structure. <span className="tabular-nums">{book.acts.length} Acts, {book.beats.length} Beats</span></>}>
        <div className="segment" role="group" aria-label="Structure">
          {PRESETS.map(([preset, label]) => <button key={preset} onClick={() => setStructurePreset(book.id, preset)} aria-pressed={book.activeStructure === preset}>{label}</button>)}
        </div>
        {book.activeStructure === "custom" && (isAddingAct ? (
          <form onSubmit={(e) => { e.preventDefault(); handleAddAct(); }} className="flex items-center gap-2">
            <input autoFocus aria-label="Act title" placeholder="Act Title..." value={newActTitle} onChange={(e) => setNewActTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Escape") setIsAddingAct(false); }} onBlur={() => { if (!newActTitle.trim()) setIsAddingAct(false); }} className="field w-44" />
            <button type="submit" className="btn btn-main">Add</button>
          </form>
        ) : (
          <button onClick={() => setIsAddingAct(true)} className="btn"><Icon name="plus" size={16} /> Add Act</button>
        ))}
      </ModuleHeader>

      {tags.length > 0 && (
        <div role="group" aria-label="Filter by tag" className="scroll-row mt-5 flex shrink-0 gap-2 max-md:-mx-5 max-md:px-5 md:flex-wrap">
          <button onClick={() => setFilterTag(null)} aria-pressed={activeTag === null} className="chip shrink-0">All</button>
          {tags.map((tag) => <button key={tag} onClick={() => setFilterTag(tag)} aria-pressed={activeTag === tag} className="chip shrink-0">{tag}</button>)}
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div ref={boardRef} className="scroll-slim -mx-5 mt-5 flex min-h-[27rem] flex-1 snap-x snap-proximity scroll-px-5 gap-4 overflow-x-auto overflow-y-hidden px-5 pb-5 md:-mx-9 md:scroll-px-9 md:gap-5 md:px-9">
          {book.acts.map((act) => (
            <ActColumn
              key={act.id}
              book={book}
              act={act}
              beats={book.beats.filter((b) => b.actId === act.id)}
              filterTag={activeTag}
              isCollapsed={collapsed.includes(act.id)}
              onToggle={() => setCollapsed((ids) => (ids.includes(act.id) ? ids.filter((id) => id !== act.id) : [...ids, act.id]))}
            />
          ))}
          {book.acts.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-muted">
              <p className="font-serif text-2xl text-foreground">Your canvas is empty.</p>
              <p className="mt-2 text-sm">Click &quot;Add Act&quot; to build your custom structure.</p>
            </div>
          )}
        </div>
      </DragDropContext>
    </div>
  );
}

function ActColumn({ book, act, beats, filterTag, isCollapsed, onToggle }: { book: Book; act: BlueprintAct; beats: BeatCard[]; filterTag: string | null; isCollapsed: boolean; onToggle: () => void }) {
  const [editTitle, setEditTitle] = useState<string | null>(null);
  const renameAct = useAppStore((s) => s.renameAct);
  const deleteAct = useAppStore((s) => s.deleteAct);
  const addBeatCard = useAppStore((s) => s.addBeatCard);
  const setJumpTo = useAppStore((s) => s.setJumpTo);
  const isCustom = book.activeStructure === "custom";
  const [newBeat, setNewBeat] = useState<string | null>(null);

  const startRename = () => { if (isCustom) setEditTitle(act.title); };
  const handleTitleTap = useDoubleTap(startRename);
  const handleRename = () => {
    if (editTitle?.trim() && editTitle.trim() !== act.title) renameAct(book.id, act.id, editTitle.trim());
    setEditTitle(null);
  };

  if (isCollapsed) {
    return (
      <button onClick={onToggle} aria-label={`Expand ${act.title}`} title={`Expand ${act.title}`} className="panel flex w-14 shrink-0 cursor-pointer snap-start flex-col items-center gap-4 py-4 hover:border-accent">
        <Icon name="chevron" size={16} />
        <span className="text-sm font-semibold tabular-nums text-muted">{beats.length}</span>
        <span className="font-serif text-lg [writing-mode:vertical-rl]">{act.title}</span>
      </button>
    );
  }

  return (
    <section aria-label={act.title} className="panel group/col flex w-[82vw] max-w-[21rem] shrink-0 snap-start flex-col">
      <header className="flex items-center gap-1 py-2.5 pl-5 pr-2.5">
        <div className="min-w-0 flex-1" onClick={handleTitleTap}>
          {editTitle !== null ? (
            <input autoFocus aria-label="Act title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} onBlur={handleRename}
              onKeyDown={(e) => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") setEditTitle(null); }} className="field py-1! font-serif text-lg!" />
          ) : (
            <h3 className="truncate font-serif text-xl font-medium" title={act.title}>{act.title}</h3>
          )}
        </div>
        <span className="px-1 text-sm font-semibold tabular-nums text-muted" title={`${beats.length} beats`}>{beats.length}</span>
        {isCustom && editTitle === null && (
          <>
            <button onClick={startRename} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Rename ${act.title}`} title="Rename Act"><Icon name="pen" size={15} /></button>
            <button onClick={() => deleteAct(book.id, act.id)} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Delete ${act.title}`} title="Delete Act"><Icon name="trash" size={15} /></button>
          </>
        )}
        <button onClick={onToggle} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Collapse ${act.title}`} title="Collapse"><Icon name="chevron" size={15} className="rotate-180" /></button>
      </header>

      <Droppable droppableId={act.id}>
        {(provided, snapshot) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className={`scroll-slim min-h-24 flex-1 overflow-y-auto px-3.5 pt-1 transition-colors ${snapshot.isDraggingOver ? "bg-accent/10" : ""}`}>
            {beats.map((beat, index) => (
              <Draggable key={beat.id} draggableId={beat.id} index={index}>
                {(provided, snapshot) => (
                  <div ref={provided.innerRef} {...provided.draggableProps} data-beat={beat.id} className="pb-3.5">
                    <BeatCardItem
                      handle={provided.dragHandleProps}
                      isDragging={snapshot.isDragging}
                      bookId={book.id}
                      beat={beat}
                      isNew={newBeat === beat.id}
                      isFilteredOut={filterTag !== null && !beat.tags?.includes(filterTag)}
                    />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <div className="p-3.5 pt-1.5">
        <button onClick={() => { const id = addBeatCard(book.id, act.id); setNewBeat(id); setJumpTo(id); }} className="btn w-full"><Icon name="plus" size={16} /> Add Beat</button>
      </div>
    </section>
  );
}

function BeatCardItem({ handle, isDragging, bookId, beat, isNew, isFilteredOut }: { handle: React.HTMLAttributes<HTMLElement> | null; isDragging: boolean; bookId: string; beat: BeatCard; isNew: boolean; isFilteredOut: boolean }) {
  const updateBeatCard = useAppStore((s) => s.updateBeatCard);
  const deleteBeatCard = useAppStore((s) => s.deleteBeatCard);

  const [localTitle, setLocalTitle] = useState(beat.title);
  const [localDesc, setLocalDesc] = useState(beat.description);
  const [prevBeat, setPrevBeat] = useState(beat);

  // The beat changed somewhere else, for example in the timeline
  if (beat.title !== prevBeat.title || beat.description !== prevBeat.description) {
    setLocalTitle(beat.title);
    setLocalDesc(beat.description);
    setPrevBeat(beat);
  }

  return (
    <article className={`slip transition-[opacity,rotate,scale] duration-200 ${isDragging ? "rotate-1 scale-[1.03] shadow-2xl!" : ""} ${isFilteredOut && !isDragging ? "opacity-35 hover:opacity-90" : ""}`}>
      <div {...handle} aria-label={`Move ${beat.title}`} className="flex cursor-grab items-center gap-1 rounded-t-[3px] border-b-2 border-[#c0442a]/45 py-1 pl-2 pr-1.5 active:cursor-grabbing">
        <Icon name="grip" size={16} className="muted" />
        <span className="flex-1" />
        <StatusStamp status={beat.status} onChange={(status) => { updateBeatCard(bookId, beat.id, { status }); play("click", useAppStore.getState().soundOn); }} />
        <button onClick={() => deleteBeatCard(bookId, beat.id)} className="icon-btn h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Delete ${beat.title}`} title="Delete Beat"><Icon name="trash" size={14} /></button>
      </div>
      <div className="px-3 pb-2.5 pt-2">
        <textarea
          autoFocus={isNew}
          onFocus={(e) => { if (localTitle === "New Beat") e.target.select(); }}
          rows={1}
          aria-label="Beat title"
          value={localTitle}
          onChange={(e) => setLocalTitle(e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
          onBlur={() => updateBeatCard(bookId, beat.id, { title: localTitle })}
          placeholder="Beat Title"
          className="bare block resize-none font-semibold leading-snug [field-sizing:content]"
        />
        {/* Ruled like an index card */}
        <textarea
          rows={3}
          aria-label="Beat description"
          value={localDesc}
          onChange={(e) => setLocalDesc(e.target.value)}
          onBlur={() => updateBeatCard(bookId, beat.id, { description: localDesc })}
          placeholder="Describe what happens..."
          className="bare ruled mt-1 block min-h-18 resize-none text-sm leading-6 [field-sizing:content]"
        />
        <div className="mt-2"><TagEditor tags={beat.tags} onChange={(tags) => updateBeatCard(bookId, beat.id, { tags })} /></div>
      </div>
    </article>
  );
}
