import type { Book } from '@/data/mockData';

const timeOf = (book: Book) => {
  const t = new Date(book.lastEdited).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/**
 * Combine the books on this device with the books in the cloud without losing work.
 *
 * - A book that was edited here and not uploaded yet wins if it is newer than the cloud copy.
 * - Every other book uses the cloud copy.
 * - A book that only exists here is kept only if it has unsaved changes. Otherwise it was
 *   deleted on another device.
 *
 * `unsyncedIds` is null when this device has never tracked unsaved changes. In that case
 * local books are kept, because we cannot know whether they were uploaded.
 */
export function mergeBooks(
  localBooks: Book[],
  cloudBooks: Book[],
  unsyncedIds: Set<string> | null
): { books: Book[]; toUpload: Set<string> } {
  const cloudIds = new Set(cloudBooks.map((b) => b.id));
  const localById = new Map(localBooks.map((b) => [b.id, b]));
  const isUnsynced = (id: string) => unsyncedIds === null || unsyncedIds.has(id);
  const toUpload = new Set<string>();

  const merged = cloudBooks.map((cloudBook) => {
    const localBook = localById.get(cloudBook.id);
    if (localBook && isUnsynced(localBook.id) && timeOf(localBook) > timeOf(cloudBook)) {
      toUpload.add(localBook.id);
      return localBook;
    }
    return cloudBook;
  });

  const localOnly = localBooks.filter((b) => !cloudIds.has(b.id) && isUnsynced(b.id));
  localOnly.forEach((b) => toUpload.add(b.id));

  return { books: [...localOnly, ...merged], toUpload };
}
