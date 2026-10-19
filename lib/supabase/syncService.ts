import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/types/database.types';
import type { Book } from '@/data/mockData';

export function bookToDbRow(
  book: Book,
  userId: string
): Database['public']['Tables']['books']['Insert'] {
  return {
    id: book.id,
    user_id: userId,
    title: book.title || 'Untitled Manuscript',
    subtitle: book.subtitle || null,
    genre: book.genre || 'Fiction',
    synopsis: book.synopsis || null,
    cover_gradient: book.coverGradient || 'from-stone-800 to-stone-950',
    active_structure: book.activeStructure || '3-act',
    acts: (book.acts || []) as unknown as Json,
    beats: (book.beats || []) as unknown as Json,
    characters: (book.characters || []) as unknown as Json,
    snippets: (book.snippets || []) as unknown as Json,
    references: (book.references || []) as unknown as Json,
    neural_nodes: (book.neuralNodes || []) as unknown as Json,
    neural_edges: (book.neuralEdges || []) as unknown as Json,
    manuscript: book.manuscript || '',
    last_edited: book.lastEdited || new Date().toISOString(),
  };
}

export function dbRowToBook(row: Database['public']['Tables']['books']['Row']): Book {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || undefined,
    genre: row.genre || 'Fiction',
    synopsis: row.synopsis || '',
    coverGradient: row.cover_gradient || 'from-stone-800 to-stone-950',
    activeStructure: (row.active_structure as Book['activeStructure']) || '3-act',
    acts: Array.isArray(row.acts) ? (row.acts as unknown as Book['acts']) : [],
    beats: Array.isArray(row.beats) ? (row.beats as unknown as Book['beats']) : [],
    characters: Array.isArray(row.characters) ? (row.characters as unknown as Book['characters']) : [],
    snippets: Array.isArray(row.snippets) ? (row.snippets as unknown as Book['snippets']) : [],
    references: Array.isArray(row.references) ? (row.references as unknown as Book['references']) : [],
    neuralNodes: Array.isArray(row.neural_nodes) ? (row.neural_nodes as unknown as Book['neuralNodes']) : [],
    neuralEdges: Array.isArray(row.neural_edges) ? (row.neural_edges as unknown as Book['neuralEdges']) : [],
    manuscript: row.manuscript || '',
    lastEdited: row.last_edited,
  };
}

/**
 * Fetch all books owned by the current user from Supabase.
 */
export async function fetchUserBooks(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{ books: Book[]; error: Error | null }> {
  try {
    const { data, error } = await supabase
      .from('books')
      .select('*')
      .eq('user_id', userId)
      .order('last_edited', { ascending: false });

    if (error) {
      return { books: [], error: new Error(error.message) };
    }

    const books = (data || []).map(dbRowToBook);
    return { books, error: null };
  } catch (err: unknown) {
    return { books: [], error: err instanceof Error ? err : new Error(String(err)) };
  }
}

/**
 * Save or update a single book to Supabase.
 */
export async function saveBookToCloud(
  supabase: SupabaseClient<Database>,
  book: Book,
  userId: string
): Promise<{ success: boolean; error: Error | null }> {
  try {
    const row = bookToDbRow(book, userId);
    const { error } = await supabase
      .from('books')
      .upsert(row, { onConflict: 'id' });

    if (error) {
      return { success: false, error: new Error(error.message) };
    }
    return { success: true, error: null };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err : new Error(String(err)) };
  }
}

/**
 * Delete a book from Supabase.
 */
export async function deleteBookFromCloud(
  supabase: SupabaseClient<Database>,
  bookId: string,
  userId: string
): Promise<{ success: boolean; error: Error | null }> {
  try {
    const { error } = await supabase
      .from('books')
      .delete()
      .eq('id', bookId)
      .eq('user_id', userId);

    if (error) {
      return { success: false, error: new Error(error.message) };
    }
    return { success: true, error: null };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err : new Error(String(err)) };
  }
}
