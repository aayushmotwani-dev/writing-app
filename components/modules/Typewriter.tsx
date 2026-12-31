"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { Underline } from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Focus } from "@tiptap/extension-focus";
import { Heading } from "@tiptap/extension-heading";
import { Highlight } from "@tiptap/extension-highlight";
import { Link } from "@tiptap/extension-link";
import { TextAlign } from "@tiptap/extension-text-align";
import { useAppStore } from "@/store/useAppStore";
import Icon, { type IconName } from "@/components/ui/Icon";
import { getParagraphs } from "@/lib/analysis";
import { play } from "@/lib/sound";
import { fileName, saveFile, toMarkdown } from "@/lib/text";
import Codex from "./typewriter/Codex";

const TEXT_COLORS = [
  ["Amber", "#F59E0B"],
  ["Green", "#10B981"],
  ["Blue", "#3B82F6"],
  ["Red", "#EF4444"],
] as const;

/* Manuscripts without HTML, such as the examples, need one <p> per paragraph.
   Otherwise the editor joins the whole text into a single paragraph. */
function toEditorHtml(text: string): string {
  if (!text || /<[a-z][^>]*>/i.test(text)) return text;
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped.split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${p}</p>`).join("");
}

export default function Typewriter() {
  const book = useAppStore((s) => s.getActiveBook());
  const updateTypewriterText = useAppStore((s) => s.updateTypewriterText);
  const focusMode = useAppStore((s) => s.focusMode);
  const toggleFocusMode = useAppStore((s) => s.toggleFocusMode);
  const codexOpen = useAppStore((s) => s.codexOpen);
  const toggleCodex = useAppStore((s) => s.toggleCodex);
  const editorSettings = useAppStore((s) => s.editorSettings);
  const sessionStart = useAppStore((s) => s.sessionStart);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  // The change that is not saved yet, and the text this editor saved or loaded last
  const pendingRef = useRef<{ bookId: string; editor: Editor } | null>(null);
  const lastTextRef = useRef(book?.manuscript);

  const bookId = book?.id;

  const saveNow = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    const html = pending.editor.getHTML();
    lastTextRef.current = html;
    updateTypewriterText(pending.bookId, html);
    setIsSaving(false);
  }, [updateTypewriterText]);

  // Save the last words when leaving the page, switching module or switching apps
  useEffect(() => {
    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    document.addEventListener("visibilitychange", saveWhenHidden, true);
    window.addEventListener("pagehide", saveNow);
    return () => {
      document.removeEventListener("visibilitychange", saveWhenHidden, true);
      window.removeEventListener("pagehide", saveNow);
      saveNow();
    };
  }, [saveNow]);

  const handleUpdate = useCallback(({ editor }: { editor: Editor }) => {
    if (!bookId) return;
    pendingRef.current = { bookId, editor };
    setIsSaving(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(saveNow, 1000);
  }, [bookId, saveNow]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // These three are configured below
        heading: false,
        link: false,
        underline: false,
      }),
      Heading.configure({ levels: [1, 2] }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Focus.configure({ className: 'has-focus', mode: 'all' })
    ],
    content: toEditorHtml(book?.manuscript || ""),
    onUpdate: handleUpdate,
    editorProps: {
      attributes: {
        class: `w-full bg-transparent outline-none ${editorSettings.lineSpacing}`,
        style: `min-height: 60vh;`,
        "aria-label": "Manuscript",
      },
      handleDOMEvents: {
        // On a busy page a key can arrive before ProseMirror has noticed a click or the End key.
        // The text then lands at the old cursor, so read the cursor first.
        keydown: (view) => {
          if (!view.composing) (view as unknown as { domObserver: { flush(): void } }).domObserver.flush();
          return false;
        },
      },
      handleKeyDown: (_view, e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        const { soundOn } = useAppStore.getState();
        if (e.key === "Enter") play("return", soundOn);
        else if (e.key === "Backspace") play("back", soundOn);
        else if (e.key === " ") play("space", soundOn);
        else if (e.key.length === 1) play("key", soundOn);
        return false;
      },
    }
  });

  // Floating menu state
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [linkUrl, setLinkUrl] = useState<string | null>(null); // the link field, null while it is closed
  const linkOpen = useRef(false);
  const linkInput = useRef<HTMLInputElement>(null);
  const isLinkOpen = linkUrl !== null;
  useEffect(() => {
    // The order matters: updateMenu must know about the field before the text loses the focus
    linkOpen.current = isLinkOpen;
    if (isLinkOpen) linkInput.current?.focus();
  }, [isLinkOpen]);

  useEffect(() => {
    if (!editor) return;
    const updateMenu = () => {
      // Typing an address takes the focus out of the text, but the menu has to stay
      if (linkOpen.current && !editor.isFocused) return;
      if (editor.state.selection.empty || !editor.isFocused) {
        setMenuStyle(null);
        setLinkUrl(null);
        return;
      }
      // Touch screens show their own copy/paste menu at the selection, so dock ours at the
      // bottom of the visible area, right above the keyboard
      if (window.matchMedia("(pointer: coarse), (max-width: 767px)").matches) {
        const view = window.visualViewport;
        const visibleBottom = view ? view.offsetTop + view.height : window.innerHeight;
        setMenuStyle({ left: 8, right: 8, bottom: Math.max(0, window.innerHeight - visibleBottom) + 12 });
        return;
      }
      // Float above the selection, but never outside the window
      const { from } = editor.state.selection;
      const coords = editor.view.coordsAtPos(from);
      const menuWidth = 640;
      setMenuStyle({
        top: coords.top - 50 < 8 ? coords.bottom + 10 : coords.top - 50,
        left: Math.max(8, Math.min(coords.left, window.innerWidth - menuWidth - 8)),
      });
    };

    const handleBlur = ({ event }: { event: FocusEvent }) => {
      if (!menuRef.current?.contains(event.relatedTarget as globalThis.Node | null)) setMenuStyle(null);
    };
    const viewport = window.visualViewport;
    editor.on('transaction', updateMenu);
    editor.on('blur', handleBlur);
    viewport?.addEventListener('resize', updateMenu);
    viewport?.addEventListener('scroll', updateMenu);
    return () => {
      editor.off('transaction', updateMenu);
      editor.off('blur', handleBlur);
      viewport?.removeEventListener('resize', updateMenu);
      viewport?.removeEventListener('scroll', updateMenu);
    };
  }, [editor]);

  // Load the text again only if it changed outside this editor, for example by cloud sync
  const manuscript = book?.manuscript;
  useEffect(() => {
    if (!editor || manuscript === undefined || pendingRef.current) return;
    if (manuscript === lastTextRef.current) return;
    lastTextRef.current = manuscript;
    editor.commands.setContent(toEditorHtml(manuscript), { emitUpdate: false });
  }, [manuscript, editor]);

  // Decoupled word counter
  const [wordCount, setWordCount] = useState(0);
  const counterTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!editor) return;
    
    const compute = () => {
      const text = editor.getText();
      setWordCount(text.split(/\s+/).filter(Boolean).length);
    };
    compute();

    const handleUpdate = () => {
      if (counterTimeoutRef.current) clearTimeout(counterTimeoutRef.current);
      counterTimeoutRef.current = setTimeout(compute, 500);
    };

    editor.on('update', handleUpdate);
    return () => {
      editor.off('update', handleUpdate);
      if (counterTimeoutRef.current) clearTimeout(counterTimeoutRef.current);
    };
  }, [editor]);

  // Typewriter Scroll Mode
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editor || !editorSettings.typewriterScroll) return;
    
    const handleSelection = () => {
      if (scrollContainerRef.current) {
        const { head } = editor.state.selection;
        try {
          const coords = editor.view.coordsAtPos(head);
          const containerRect = scrollContainerRef.current.getBoundingClientRect();
          
          // Target scroll to put caret in the middle
          const targetY = scrollContainerRef.current.scrollTop + (coords.top - containerRect.top) - (containerRect.height / 2);
          
          scrollContainerRef.current.scrollTo({ top: targetY, behavior: 'smooth' });
        } catch {
          // ignore coords error if view isn't fully ready
        }
      }
    };
    
    editor.on('selectionUpdate', handleSelection);
    return () => {
      editor.off('selectionUpdate', handleSelection);
    };
  }, [editor, editorSettings.typewriterScroll]);

  // Handle Escape key to exit focus mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusMode) {
        toggleFocusMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusMode, toggleFocusMode]);

  const saveLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor || linkUrl === null) return;
    const url = linkUrl.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    // "example.com" without https:// would open a page inside this app
    if (url) chain.setLink({ href: /^([a-z][a-z\d+.-]*:|\/|#)/i.test(url) ? url : `https://${url}` }).run();
    else chain.unsetLink().run();
    setLinkUrl(null);
  };

  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!exportOpen) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !exportRef.current?.contains(e.target as globalThis.Node)) setExportOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [exportOpen]);

  const exportAs = (kind: "txt" | "md" | "print") => {
    setExportOpen(false);
    if (!editor || !book) return;
    const html = editor.getHTML();
    if (kind === "print") window.print();
    else if (kind === "md") saveFile(`${fileName(book.title)}.md`, toMarkdown(book.title, html), "text/markdown");
    else saveFile(`${fileName(book.title)}.txt`, `${book.title}\n\n${getParagraphs(html).join("\n\n")}\n`);
  };

  // Reading Time
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  if (!book) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        No active book selected.
      </div>
    );
  }

  const written = sessionStart?.bookId === book.id ? Math.max(0, wordCount - sessionStart.words) : 0;
  const goal = editorSettings.sessionGoal;

  const tool = (label: string, icon: IconName | string, active: boolean, run: () => void) => (
    <button key={label} type="button" onClick={run} title={label} aria-label={label} aria-pressed={active} data-down={active} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10">
      {icon.length === 2 ? <span className="text-xs font-bold">{icon}</span> : <Icon name={icon as IconName} size={17} />}
    </button>
  );
  const divider = <span className="mx-1 h-5 w-px bg-border-color" />;

  return (
    <div
      className="relative flex h-full overflow-hidden"
      style={{ "--focus-intensity": (1 - editorSettings.focusIntensity / 100).toString() } as React.CSSProperties}
    >
      {/* Main writing area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Toolbar, hidden in Focus Mode */}
        <div inert={focusMode} className={`z-10 flex shrink-0 items-center justify-between gap-2 whitespace-nowrap border-b border-border-color bg-sidebar px-2 py-2 transition-[margin,opacity] duration-500 sm:px-4 print:hidden ${focusMode ? "-mt-15 opacity-0" : ""}`}>
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={toggleFocusMode} className="btn btn-quiet max-sm:px-2.5"><Icon name="eye" size={17} /> Focus</button>
            <button onClick={toggleCodex} aria-pressed={codexOpen} className={`btn max-sm:px-2.5 ${codexOpen ? "" : "btn-quiet"}`}><Icon name="book" size={17} /> Codex</button>
            <div ref={exportRef} className="relative">
              <button onClick={() => setExportOpen(!exportOpen)} aria-expanded={exportOpen} aria-haspopup="menu" className="btn btn-quiet max-sm:px-2.5"><Icon name="down" size={17} /><span className="max-sm:sr-only">Export</span></button>
              {exportOpen && (
                <div role="menu" className="panel absolute left-0 top-full z-30 mt-2 w-56 p-1.5 shadow-2xl!">
                  {([["txt", "Plain text (.txt)", "typewriter"], ["md", "Markdown (.md)", "code"], ["print", "Print or save as PDF", "print"]] as const).map(([kind, label, icon]) => (
                    <button key={kind} role="menuitem" onClick={() => exportAs(kind)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-foreground/8">
                      <Icon name={icon} size={16} /> {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 text-[0.82rem] text-muted sm:gap-4">
            {editorSettings.showAutoSave && (
              <span role="status" className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${isSaving ? "animate-pulse bg-amber-500" : "bg-emerald-500"}`} />
                <span className="max-[430px]:sr-only">{isSaving ? "Saving..." : "Saved"}</span>
              </span>
            )}
            <span className="tabular-nums"><strong className="font-semibold text-foreground">{wordCount.toLocaleString("en-US")}</strong> words</span>
            {goal > 0 && (
              <span className="flex items-center gap-2 tabular-nums max-xl:hidden" title="Words of this session and your goal">
                <span className="h-1.5 w-20 overflow-hidden rounded-full bg-foreground/15"><span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.min(100, (written / goal) * 100)}%` }} /></span>
                {written.toLocaleString("en-US")} / {goal.toLocaleString("en-US")} this session
              </span>
            )}
            <span className="tabular-nums max-lg:hidden">{readingTime} min read</span>
          </div>
        </div>

        {/* Manuscript Editor */}
        <div ref={scrollContainerRef} className={`min-h-0 flex-1 overflow-y-auto px-2 py-4 sm:px-6 md:py-10 ${focusMode ? "focus-mode" : ""} ${editorSettings.fontFamily}`}>
          <div className={`sheet-paper mx-auto box-content rounded-[2px] px-5 pb-40 pt-6 sm:px-12 md:px-16 max-[80rem]:box-border ${editorSettings.fontSize} ${editorSettings.editorWidth}`}>
            {/* The scale of the machine with its two margin stops */}
            <div aria-hidden="true" className="relative mb-10 print:hidden">
              <div className="ticks h-2.5 opacity-60" />
              <span className="absolute -left-1 top-0 h-3.5 w-2 rounded-b-sm bg-accent" />
              <span className="absolute -right-1 top-0 h-3.5 w-2 rounded-b-sm bg-accent" />
            </div>

            <AnimatePresence>
              {editor && menuStyle && !editor.state.selection.empty && (
                <motion.div
                  ref={menuRef}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  role="toolbar"
                  aria-label="Text formatting"
                  className="panel scroll-row pointer-events-auto fixed z-50 flex items-center gap-0.5 p-1.5 font-sans text-base shadow-2xl! *:shrink-0"
                  style={menuStyle}
                  onMouseDown={(e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}
                >
                  {linkUrl !== null ? (
                    <form
                      onSubmit={saveLink}
                      onBlur={(e) => {
                        // Stay open while you copy the address in another window
                        if (!document.hasFocus() || e.currentTarget.contains(e.relatedTarget) || editor.isFocused) return;
                        setLinkUrl(null);
                        setMenuStyle(null);
                      }}
                      className="flex w-full items-center gap-1.5"
                    >
                      <input
                        ref={linkInput}
                        aria-label="Address of the link"
                        placeholder="example.com"
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setLinkUrl(null); editor.commands.focus(); } }}
                        className="field w-72! max-w-[50vw] py-1.5!"
                      />
                      <button type="submit" className="btn btn-main min-h-9">{linkUrl.trim() || !editor.isActive("link") ? "Set link" : "Remove link"}</button>
                      <button type="button" onClick={() => { setLinkUrl(null); editor.commands.focus(); }} className="icon-btn" aria-label="Cancel"><Icon name="close" size={16} /></button>
                    </form>
                  ) : (
                    <>
                      {tool("Heading 1", "H1", editor.isActive("heading", { level: 1 }), () => editor.chain().focus().toggleHeading({ level: 1 }).run())}
                      {tool("Heading 2", "H2", editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
                      {divider}
                      {tool("Bold", "bold", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run())}
                      {tool("Italic", "italic", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run())}
                      {tool("Underline", "underline", editor.isActive("underline"), () => editor.chain().focus().toggleUnderline().run())}
                      {tool("Strikethrough", "strike", editor.isActive("strike"), () => editor.chain().focus().toggleStrike().run())}
                      {tool("Code", "code", editor.isActive("code"), () => editor.chain().focus().toggleCode().run())}
                      {divider}
                      {tool("Quote", "quote", editor.isActive("blockquote"), () => editor.chain().focus().toggleBlockquote().run())}
                      {tool("List", "list", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run())}
                      {divider}
                      {tool("Highlight", "marker", editor.isActive("highlight"), () => (editor.isActive("highlight") ? editor.chain().focus().unsetHighlight() : editor.chain().focus().toggleHighlight()).run())}
                      {tool("Link", "link", editor.isActive("link"), () => setLinkUrl(editor.getAttributes("link").href ?? ""))}
                      {divider}
                      {(["left", "center", "right"] as const).map((side) => tool(`Align ${side}`, side, editor.isActive({ textAlign: side }), () => editor.chain().focus().setTextAlign(side).run()))}
                      {divider}
                      {TEXT_COLORS.map(([name, color]) => {
                        const active = editor.isActive("textStyle", { color });
                        return (
                          <button key={color} type="button" title={name} aria-label={`${name} text`} aria-pressed={active} onClick={() => editor.chain().focus().setColor(color).run()}
                            className="mx-0.5 h-5 w-5 cursor-pointer rounded-full ring-foreground ring-offset-2 ring-offset-surface transition-transform hover:scale-110 aria-pressed:ring-2 pointer-coarse:h-7 pointer-coarse:w-7" style={{ backgroundColor: color }} />
                        );
                      })}
                      <button type="button" title="Reset Color" aria-label="Reset Color" onClick={() => editor.chain().focus().unsetColor().run()} className="icon-btn"><Icon name="close" size={14} /></button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <h1 className="mb-10 hidden font-serif text-4xl font-medium text-black print:block">{book.title}</h1>
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      {/* The way out of Focus Mode */}
      <AnimatePresence>
        {focusMode && (
          <motion.button
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            onClick={toggleFocusMode}
            title="Exit Focus Mode (Esc)"
            className="btn absolute right-4 top-4 z-50 print:hidden md:right-6 md:top-6"
          >
            <Icon name="close" size={15} /> Exit Focus Mode <kbd className="font-sans text-xs text-muted max-lg:hidden">Esc</kbd>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>{codexOpen && !focusMode && <Codex book={book} onClose={toggleCodex} />}</AnimatePresence>
    </div>
  );
}
