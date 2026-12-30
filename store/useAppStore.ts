import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FinishId } from '@/lib/machine';
import {
  mockBooks,
  type Book,
  type Character,
  type Reference,
  type BlueprintAct,
  type BeatCard,
  type NeuralNode,
  type NeuralEdge,
  type Snippet,
  type ModuleType
} from '@/data/mockData';

export type { Book, Character, Reference, BlueprintAct, BeatCard, NeuralNode, NeuralEdge, Snippet, ModuleType };

/** A short message at the bottom. After a delete it can bring the deleted thing back. */
export interface Notice { text: string; undo?: () => void }

interface AppState {
  books: Book[];
  activeBookId: string | null;
  activeModule: ModuleType;
  focusMode: boolean;
  codexOpen: boolean;
  lookbookFlyoutId: string | null;
  isSpotifyOpen: boolean;
  spotifyUrl: string;
  settingsOpen: boolean;
  soundOn: boolean;
  finish: FinishId;
  jumpTo: string | null; // the beat to show after opening Blueprint from the outline
  notice: Notice | null;
  sessionStart: { bookId: string; words: number } | null; // words in the book when it was opened
  editorSettings: {
    fontSize: string;
    lineSpacing: string;
    focusIntensity: number;
    fontFamily: string;
    editorWidth: string;
    showAutoSave: boolean;
    typewriterScroll: boolean;
    sessionGoal: number;
  };

  // Actions
  setActiveBook: (id: string | null) => void;
  setActiveModule: (module: ModuleType) => void;
  toggleFocusMode: () => void;
  toggleCodex: () => void;
  setLookbookFlyout: (id: string | null) => void;
  toggleSpotify: () => void;
  setSpotifyUrl: (url: string) => void;
  toggleSettings: () => void;
  toggleSound: () => void;
  setFinish: (finish: FinishId) => void;
  setJumpTo: (id: string | null) => void;
  setNotice: (notice: Notice | null) => void;
  startSession: (bookId: string, words: number) => void;
  updateEditorSettings: (settings: Partial<AppState['editorSettings']>) => void;
  getActiveBook: () => Book | undefined;
  addSnippet: (bookId: string, snippet: Snippet) => void;
  addNeuralNode: (bookId: string, node: NeuralNode) => void;
  setNeuralNodes: (bookId: string, nodes: NeuralNode[]) => void;
  updateNodeImage: (bookId: string, nodeId: string, imageUrl: string) => void;
  addNeuralEdge: (bookId: string, edge: NeuralEdge) => void;
  updateNeuralEdge: (bookId: string, edgeId: string, source: string, target: string, sourceHandle?: string | null, targetHandle?: string | null) => void;
  updateEdgeControlPoint: (bookId: string, edgeId: string, controlPoint: { x: number; y: number } | null) => void;
  updateEdgeLabel: (bookId: string, edgeId: string, label: string) => void;
  removeFromNet: (bookId: string, nodeIds: string[], edgeIds: string[]) => void;
  addBook: (title?: string) => string;
  updateBookDetails: (bookId: string, details: Partial<Pick<Book, 'title' | 'subtitle' | 'genre' | 'synopsis' | 'coverGradient'>>) => void;
  restoreBooks: (books: Book[]) => number;

  deleteBook: (bookId: string) => void;
  renameBook: (bookId: string, newTitle: string) => void;
  duplicateBook: (bookId: string) => void;

  updateSandboxSnippet: (bookId: string, snippetId: string, text: string, tag: string) => void;
  deleteSnippet: (bookId: string, snippetId: string) => void;
  toggleSnippetPin: (bookId: string, snippetId: string) => void;

  updateNodePosition: (bookId: string, nodeId: string, x: number, y: number) => void;
  renameNode: (bookId: string, nodeId: string, newLabel: string) => void;
  updateNodeColor: (bookId: string, nodeId: string, color: string) => void;
  updateNodeDescription: (bookId: string, nodeId: string, description: string) => void;

  setStructurePreset: (bookId: string, presetType: '3-act' | '5-act' | 'custom') => void;
  addCustomAct: (bookId: string, title: string) => void;
  deleteAct: (bookId: string, actId: string) => void;
  renameAct: (bookId: string, actId: string, newTitle: string) => void;
  addBeatCard: (bookId: string, actId: string) => string;
  updateBeatCard: (bookId: string, beatId: string, updates: Partial<Omit<BeatCard, 'id' | 'actId'>>) => void;
  deleteBeatCard: (bookId: string, beatId: string) => void;
  moveBeatCard: (bookId: string, beatId: string, targetActId: string) => void;
  reorderBeatCards: (bookId: string, sourceActId: string, destinationActId: string, sourceIndex: number, destinationIndex: number, beatId: string) => void;

  updateTypewriterText: (bookId: string, text: string) => void;

  addCharacter: (bookId: string) => string;
  updateCharacter: (bookId: string, characterId: string, updates: Partial<Omit<Character, 'id'>>) => void;
  deleteCharacter: (bookId: string, characterId: string) => void;

  updateReference: (bookId: string, referenceId: string, updates: Partial<Omit<Reference, 'id' | 'type'>>) => void;
  addReference: (bookId: string, reference: Reference) => void;
  deleteReference: (bookId: string, referenceId: string) => void;
  loadExampleBooks: () => void;
}

const updateBook = (state: AppState, bookId: string, updater: (book: Book) => Partial<Book>): Partial<AppState> => ({
  books: state.books.map((b) =>
    b.id === bookId ? { ...b, ...updater(b), lastEdited: new Date().toISOString() } : b
  ),
});

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      /** Changes one book and offers to put the given lists back as they were. */
      const removeWithUndo = (bookId: string, text: string, lists: (keyof Book)[], updater: (book: Book) => Partial<Book>) => {
        const before = get().books.find((b) => b.id === bookId);
        if (!before) return;
        const kept = Object.fromEntries(lists.map((key) => [key, before[key]])) as Partial<Book>;
        set((state) => ({
          ...updateBook(state, bookId, updater),
          notice: { text, undo: () => set((s) => updateBook(s, bookId, () => kept)) },
        }));
      };
      return {
      books: [],
      activeBookId: null,
      activeModule: 'sandbox',
      focusMode: false,
      codexOpen: false,
      lookbookFlyoutId: null,
      isSpotifyOpen: false,
      spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ", // Deep Focus default
  settingsOpen: false,
  soundOn: true,
  finish: 'ivory',
  jumpTo: null,
  notice: null,
  sessionStart: null,
  editorSettings: {
    fontSize: "text-lg",
    lineSpacing: "leading-relaxed",
    focusIntensity: 70, // percentage of dimming
    fontFamily: "font-prose",
    editorWidth: "max-w-[70ch]",
    showAutoSave: true,
    typewriterScroll: false,
    sessionGoal: 500,
  },

  setActiveBook: (id) => set({ activeBookId: id }),
  setActiveModule: (module) => set({ activeModule: module }),
  toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),
  toggleCodex: () => set((s) => ({ codexOpen: !s.codexOpen })),
  setLookbookFlyout: (id) => set({ lookbookFlyoutId: id }),
  toggleSpotify: () => set((s) => ({ isSpotifyOpen: !s.isSpotifyOpen })),
  setSpotifyUrl: (url) => set({ spotifyUrl: url }),
  toggleSettings: () => set((s) => ({ settingsOpen: !s.settingsOpen })),
  toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
  setFinish: (finish) => set({ finish }),
  setJumpTo: (id) => set({ jumpTo: id }),
  setNotice: (notice) => set({ notice }),
  startSession: (bookId, words) => set({ sessionStart: { bookId, words } }),
  updateEditorSettings: (settings) => set((s) => ({ editorSettings: { ...s.editorSettings, ...settings } })),
  
  getActiveBook: () => {
    const state = get();
    const book = state.books.find((b) => b.id === state.activeBookId);
    // Never fall back to another book: edits would be saved in the wrong manuscript
    return book;
  },

  addSnippet: (bookId, snippet) =>
    set((state) => updateBook(state, bookId, (b) => ({ snippets: [snippet, ...b.snippets] }))),

  addNeuralNode: (bookId, node) =>
    set((state) => updateBook(state, bookId, (b) => ({ neuralNodes: [...b.neuralNodes, node] }))),

  addBook: (title) => {
    const newBookId = crypto.randomUUID();
    const newBook: Book = {
      id: newBookId,
      title: title?.trim() || "Untitled Draft",
      genre: "Unspecified",
      synopsis: "",
      lastEdited: new Date().toISOString(),
      coverGradient: "linear-gradient(to bottom right, #4b5563, #000000)",
      activeStructure: 'custom',
      acts: [],
      beats: [],
      characters: [],
      snippets: [],
      references: [],
      neuralNodes: [],
      neuralEdges: [],
      manuscript: "",
    };

    set((state) => ({
      books: [newBook, ...state.books],
    }));

    return newBookId;
  },

  deleteBook: (bookId) =>
    set((state) => {
      const index = state.books.findIndex((b) => b.id === bookId);
      if (index === -1) return state;
      const book = state.books[index];
      const undo = () => set((s) => (s.books.some((b) => b.id === bookId) ? s : { books: s.books.toSpliced(index, 0, { ...book }) }));
      return {
        books: state.books.filter((b) => b.id !== bookId),
        activeBookId: state.activeBookId === bookId ? null : state.activeBookId,
        notice: { text: `"${book.title}" deleted`, undo },
      };
    }),

  updateBookDetails: (bookId, details) => set((state) => updateBook(state, bookId, () => details)),

  // Books from a backup file. A book that is already here is replaced only by a newer copy.
  restoreBooks: (incoming) => {
    const here = new Map(get().books.map((b) => [b.id, b]));
    const wanted = incoming.filter((b) => {
      const own = here.get(b.id);
      return !own || new Date(b.lastEdited).getTime() > new Date(own.lastEdited).getTime();
    });
    const ids = new Set(wanted.map((b) => b.id));
    if (wanted.length) set((state) => ({ books: [...wanted, ...state.books.filter((b) => !ids.has(b.id))] }));
    return wanted.length;
  },

  renameBook: (bookId, newTitle) =>
    set((state) => ({
      books: state.books.map((b) =>
        b.id === bookId ? { ...b, title: newTitle, lastEdited: new Date().toISOString() } : b
      ),
    })),

  duplicateBook: (bookId) => {
    set((state) => {
      const bookToCopy = state.books.find((b) => b.id === bookId);
      if (!bookToCopy) return state;

      // Deep copy with a new ID
      const newBook: Book = JSON.parse(JSON.stringify(bookToCopy));
      newBook.id = crypto.randomUUID();
      newBook.title = `${newBook.title} (Copy)`;
      newBook.lastEdited = new Date().toISOString();

      return {
        books: [newBook, ...state.books],
      };
    });
  },

  updateSandboxSnippet: (bookId, snippetId, text, tag) =>
    set((state) => updateBook(state, bookId, (b) => ({
      snippets: b.snippets.map((s) => s.id === snippetId ? { ...s, content: text, tag: tag || undefined } : s)
    }))),

  deleteSnippet: (bookId, snippetId) =>
    removeWithUndo(bookId, 'Snippet deleted', ['snippets'], (b) => ({
      snippets: b.snippets.filter((s) => s.id !== snippetId)
    })),

  toggleSnippetPin: (bookId, snippetId) =>
    set((state) => updateBook(state, bookId, (b) => ({
      snippets: b.snippets.map((s) => s.id === snippetId ? { ...s, pinned: !s.pinned } : s)
    }))),

  updateNodePosition: (bookId, nodeId, x, y) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralNodes: b.neuralNodes.map((n) => n.id === nodeId ? { ...n, x, y } : n)
    }))),

  setNeuralNodes: (bookId, nodes) =>
    set((state) => updateBook(state, bookId, () => ({ neuralNodes: nodes }))),

  updateNodeImage: (bookId, nodeId, imageUrl) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralNodes: b.neuralNodes.map((n) => n.id === nodeId ? { ...n, imageUrl } : n)
    }))),

  addNeuralEdge: (bookId, edge) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralEdges: [...b.neuralEdges, edge]
    }))),

  updateNeuralEdge: (bookId, edgeId, source, target, sourceHandle, targetHandle) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralEdges: b.neuralEdges.map((e) => e.id === edgeId ? { ...e, source, target, sourceHandle, targetHandle } : e)
    }))),

  updateEdgeControlPoint: (bookId, edgeId, controlPoint) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralEdges: b.neuralEdges.map((e) => e.id === edgeId ? { ...e, controlPoint: controlPoint || undefined } : e)
    }))),

  updateEdgeLabel: (bookId, edgeId, label) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralEdges: b.neuralEdges.map((e) => e.id === edgeId ? { ...e, label } : e)
    }))),

  removeFromNet: (bookId, nodeIds, edgeIds) =>
    removeWithUndo(bookId, nodeIds.length ? (nodeIds.length === 1 ? 'Node deleted' : `${nodeIds.length} nodes deleted`) : 'Connection deleted', ['neuralNodes', 'neuralEdges'], (b) => ({
      neuralNodes: b.neuralNodes.filter((n) => !nodeIds.includes(n.id)),
      neuralEdges: b.neuralEdges.filter((e) => !edgeIds.includes(e.id) && !nodeIds.includes(e.source) && !nodeIds.includes(e.target))
    })),

  renameNode: (bookId, nodeId, newLabel) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralNodes: b.neuralNodes.map((n) => n.id === nodeId ? { ...n, label: newLabel } : n)
    }))),

  updateNodeColor: (bookId, nodeId, color) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralNodes: b.neuralNodes.map((n) => (n.id === nodeId ? { ...n, color } : n))
    }))),

  updateNodeDescription: (bookId, nodeId, description) =>
    set((state) => updateBook(state, bookId, (b) => ({
      neuralNodes: b.neuralNodes.map((n) => (n.id === nodeId ? { ...n, description } : n))
    }))),

  // ACTS & BEATS
  setStructurePreset: (bookId, presetType) =>
    set((state) => updateBook(state, bookId, (b) => {
      if (presetType === b.activeStructure) return {};
      // "Custom" starts from the current acts, so nothing the author wrote is lost
      if (presetType === 'custom') return { activeStructure: presetType };

      const newActs: BlueprintAct[] = presetType === '3-act'
        ? [
            { id: 'act-1', title: 'Act I' },
            { id: 'act-2', title: 'Act II' },
            { id: 'act-3', title: 'Act III' },
          ]
        : [
            { id: 'act-1', title: 'Act I' },
            { id: 'act-2a', title: 'Act IIa' },
            { id: 'act-2b', title: 'Act IIb' },
            { id: 'act-3', title: 'Act III' },
            { id: 'act-4', title: 'Act IV' },
          ];
      const newActIds = new Set(newActs.map((a) => a.id));
      // Beats of an act that no longer exists move to the closest act instead of being deleted
      const closestAct: Record<string, string> = {
        'act-2a': 'act-2',
        'act-2b': 'act-2',
        'act-2': 'act-2a',
        'act-4': 'act-3',
      };
      const placeBeat = (actId: string) => {
        if (newActIds.has(actId)) return actId;
        const closest = closestAct[actId];
        if (closest && newActIds.has(closest)) return closest;
        const oldIndex = Math.max(0, b.acts.findIndex((a) => a.id === actId));
        return newActs[Math.min(oldIndex, newActs.length - 1)].id;
      };
      return {
        activeStructure: presetType,
        acts: newActs,
        beats: b.beats.map((bt) => ({ ...bt, actId: placeBeat(bt.actId) })),
      };
    })),

  addCustomAct: (bookId, title) =>
    set((state) => updateBook(state, bookId, (b) => ({
      acts: [...b.acts, { id: `act-${crypto.randomUUID()}`, title }]
    }))),

  deleteAct: (bookId, actId) =>
    removeWithUndo(bookId, 'Act deleted', ['acts', 'beats'], (b) => ({
      acts: b.acts.filter((a) => a.id !== actId),
      beats: b.beats.filter((bt) => bt.actId !== actId)
    })),

  renameAct: (bookId, actId, newTitle) =>
    set((state) => updateBook(state, bookId, (b) => ({
      acts: b.acts.map((a) => (a.id === actId ? { ...a, title: newTitle } : a))
    }))),

  addBeatCard: (bookId, actId) => {
    const id = `beat-${crypto.randomUUID()}`;
    set((state) => updateBook(state, bookId, (b) => ({
      beats: [...b.beats, { id, actId, title: 'New Beat', description: '' }]
    })));
    return id;
  },

  updateBeatCard: (bookId, beatId, updates) =>
    set((state) => updateBook(state, bookId, (b) => ({
      beats: b.beats.map((bt) => (bt.id === beatId ? { ...bt, ...updates } : bt))
    }))),

  deleteBeatCard: (bookId, beatId) =>
    removeWithUndo(bookId, 'Beat deleted', ['beats'], (b) => ({
      beats: b.beats.filter((bt) => bt.id !== beatId)
    })),

  moveBeatCard: (bookId, beatId, targetActId) =>
    set((state) => updateBook(state, bookId, (b) => ({
      beats: b.beats.map((bt) => (bt.id === beatId ? { ...bt, actId: targetActId } : bt))
    }))),

  reorderBeatCards: (bookId, sourceActId, destinationActId, sourceIndex, destinationIndex, beatId) =>
    set((state) => ({
      books: state.books.map((b) => {
        if (b.id !== bookId) return b;
        const newBeats = [...b.beats];
        const targetBeatIndex = newBeats.findIndex((bt) => bt.id === beatId);
        if (targetBeatIndex === -1) return b;

        const [removed] = newBeats.splice(targetBeatIndex, 1);
        const movedBeat = { ...removed, actId: destinationActId };

        const destBeats = newBeats.filter((bt) => bt.actId === destinationActId);
        if (destinationIndex >= destBeats.length) {
          // append at the very end of the global array
          newBeats.push(movedBeat);
        } else {
          // insert before the item currently at destinationIndex
          const itemAtIndex = destBeats[destinationIndex];
          const globalInsertIndex = newBeats.findIndex((bt) => bt.id === itemAtIndex.id);
          newBeats.splice(globalInsertIndex, 0, movedBeat);
        }

        return { ...b, beats: newBeats, lastEdited: new Date().toISOString() };
      }),
    })),

  updateTypewriterText: (bookId, text) =>
    set((state) => updateBook(state, bookId, () => ({ manuscript: text }))),

  addCharacter: (bookId) => {
    const id = `char-${crypto.randomUUID()}`;
    const colors = ['#8C3B2A', '#2F5D6B', '#6B4E8C', '#4F6B3A', '#8A6320', '#3F4C6B'];
    set((state) => updateBook(state, bookId, (b) => ({
      characters: [...b.characters, { id, name: 'New Character', role: 'Supporting', backstory: '', motivation: '', arc: '', traits: [], imageColor: colors[b.characters.length % colors.length] }]
    })));
    return id;
  },

  updateCharacter: (bookId, characterId, updates) =>
    set((state) => updateBook(state, bookId, (b) => ({
      characters: b.characters.map((c) => (c.id === characterId ? { ...c, ...updates } : c))
    }))),

  deleteCharacter: (bookId, characterId) =>
    removeWithUndo(bookId, 'Character deleted', ['characters'], (b) => ({
      characters: b.characters.filter((c) => c.id !== characterId)
    })),

  updateReference: (bookId, referenceId, updates) =>
    set((state) => updateBook(state, bookId, (b) => ({
      references: b.references.map((r) => r.id === referenceId ? { ...r, ...updates } : r)
    }))),

  addReference: (bookId, reference) =>
    set((state) => updateBook(state, bookId, (b) => ({
      references: [reference, ...b.references]
    }))),

  deleteReference: (bookId, referenceId) => {
    removeWithUndo(bookId, 'Reference deleted', ['references'], (b) => ({
      references: b.references.filter((r) => r.id !== referenceId)
    }));
    set((state) => (state.lookbookFlyoutId === referenceId ? { lookbookFlyoutId: null } : state));
  },

  loadExampleBooks: () => set((state) => {
    // Only add examples that don't already exist
    const existingIds = new Set(state.books.map(b => b.id));
    const newBooks = mockBooks.filter(b => !existingIds.has(b.id));
    return { books: [...state.books, ...newBooks] };
  }),
  };
  },
  {
    name: 'manuscripta-storage',
    // Open dialogs belong to one visit and should not reappear after a reload
    partialize: ({ activeBookId, settingsOpen, lookbookFlyoutId, jumpTo, notice, sessionStart, ...rest }) => {
      void activeBookId; void settingsOpen; void lookbookFlyoutId; void jumpTo; void notice; void sessionStart;
      return rest;
    },
  }
));
