import type { Book } from "@/data/mockData";

const LISTS = ["acts", "beats", "characters", "snippets", "references", "neuralNodes", "neuralEdges"] as const;

/** Reads a backup file. Null if it is something else. A file from disk can contain anything, so every field is checked. */
export function readBackup(text: string): Book[] | null {
  const data = JSON.parse(text) as { app?: unknown; books?: unknown };
  if (data?.app !== "Manuscripta" || !Array.isArray(data.books)) return null;
  const books: Book[] = [];
  for (const raw of data.books as Record<string, unknown>[]) {
    if (!raw || typeof raw.id !== "string" || typeof raw.title !== "string" || typeof raw.manuscript !== "string") return null;
    if (LISTS.some((key) => !Array.isArray(raw[key]) || (raw[key] as { id?: unknown }[]).some((item) => typeof item?.id !== "string"))) return null;
    if (Number.isNaN(new Date(String(raw.lastEdited)).getTime())) return null;
    const words = (key: string, otherwise: string) => (typeof raw[key] === "string" ? (raw[key] as string) : otherwise);
    books.push({
      ...(raw as unknown as Book),
      genre: words("genre", "Unspecified"),
      synopsis: words("synopsis", ""),
      coverGradient: words("coverGradient", ""),
      activeStructure: raw.activeStructure === "3-act" || raw.activeStructure === "5-act" ? raw.activeStructure : "custom",
    });
  }
  return books;
}
