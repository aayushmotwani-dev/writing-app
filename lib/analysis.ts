// Text and outline checks for the Editor's Desk. Everything is counted from the book itself.

const COMMON_WORDS = new Set(
  (
    "a about above after again against all almost along already also although always am an and another any anything are around as asked at away " +
    "back be became because been before began behind being below between both but by came can cannot could did do does done down during each either else enough even ever every everything " +
    "felt few first for from gave get go goes going gone got had has have having he her here hers herself him himself his how however i if in into is it its itself just keep kept knew know known " +
    "last left less let like little long look looked made make many may maybe me might mine more most much must my myself near never next no nobody none nor not nothing now of off often on once one only onto or other others our out over own " +
    "perhaps put quite rather really said same saw say says see seemed seen shall she should since so some someone something still such take taken than that the their them themselves then there these they thing things think this those though thought three through thus to together told too took toward towards turned two " +
    "under until up upon us very want wanted was way we well went were what when where whether which while who whole whom whose why will with within without would yes yet you your yours yourself " +
    "aber alle als also am an auch auf aus bei bin bis bist da damit dann das dass dem den der des die dies diese dieser doch du durch ein eine einem einen einer er es etwas für hat hatte hier ich ihm ihn ihr ihre im in ist ja kann kein keine mehr mein mit nach nicht noch nun nur ob oder schon sehr sein seine sich sie sind so über um und uns von vor war waren was wenn wer wie wieder wir wird wo zu zum zur"
  ).split(" ")
);

const wordsOf = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];

export function splitSentences(text: string): string[] {
  // The dot in "Dr. Vasik" or "3.5" does not end a sentence
  const cleaned = text.replace(/\b(Dr|Mr|Mrs|Ms|Prof|St)\./g, "$1").replace(/(\d)\.(?=\d)/g, "$1");
  return cleaned.split(/[.!?…]+/).filter((s) => /[\p{L}\p{N}]/u.test(s));
}

/** Plain text paragraphs of a manuscript that is stored as HTML or as plain text. */
export function getParagraphs(manuscript: string): string[] {
  return manuscript
    .replace(/<\/(?:p|h[1-6]|li|blockquote|pre)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function manuscriptWords(manuscript: string) {
  return getParagraphs(manuscript).reduce((sum, p) => sum + p.split(/\s+/).length, 0);
}

export interface TextStats {
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: string;
  readingTime: number;
}

export function getStats(paragraphs: string[]): TextStats {
  // Same rule as the word counts in the sidebar and the Typewriter
  const wordCount = paragraphs.reduce((sum, p) => sum + p.split(/\s+/).filter(Boolean).length, 0);
  const sentenceCount = paragraphs.reduce((sum, p) => sum + splitSentences(p).length, 0);
  return {
    wordCount,
    sentenceCount,
    avgSentenceLength: sentenceCount ? (wordCount / sentenceCount).toFixed(1) : "0",
    readingTime: wordCount ? Math.max(1, Math.ceil(wordCount / 250)) : 0,
  };
}

export interface ActCheck {
  id: string;
  title: string;
  beats: number;
}

export function checkOutline(
  acts: { id: string; title: string }[],
  beats: { actId: string; title: string; description: string }[]
) {
  const perAct: ActCheck[] = acts.map((act) => ({
    id: act.id,
    title: act.title,
    beats: beats.filter((b) => b.actId === act.id).length,
  }));
  return {
    perAct,
    totalBeats: beats.length,
    emptyActs: perAct.filter((a) => a.beats === 0).map((a) => a.title),
    beatsWithoutDescription: beats.filter((b) => !b.description?.trim()).map((b) => b.title || "Untitled beat"),
  };
}

/** Words of four letters or more that appear at least three times. */
export function findRepeatedWords(paragraphs: string[], names: string[], limit = 12) {
  const nameParts = new Set(names.flatMap((n) => wordsOf(n.toLowerCase())));
  const counts = new Map<string, number>();
  for (const p of paragraphs) {
    for (const raw of wordsOf(p.toLowerCase())) {
      const word = raw.replace(/['’]s$/, "");
      if (word.length < 4 || COMMON_WORDS.has(word) || nameParts.has(word) || /['’]/.test(word)) continue;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return [...counts]
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

const TITLES = new Set(["dr", "mr", "mrs", "ms", "prof", "sir", "the", "lady", "lord"]);

/**
 * In how many paragraphs each character is named, by first or last name. A name that several
 * characters share, such as a family name, is skipped because it does not say who is meant.
 */
export function countCharacters(paragraphs: string[], names: string[]) {
  const texts = paragraphs.map((p) => new Set(wordsOf(p).map((w) => w.replace(/['’]s$/, "").toLowerCase())));
  const partsOf = names.map((name) =>
    [...new Set(wordsOf(name.toLowerCase()))].filter((part) => part.length > 1 && !TITLES.has(part))
  );
  return names.map((name, i) => {
    const own = partsOf[i].filter((part) => partsOf.every((other, j) => j === i || !other.includes(part)));
    return { name, paragraphs: texts.filter((words) => own.some((part) => words.has(part))).length };
  });
}

export interface PacingPart {
  label: string;
  avgSentenceLength: number;
}

/** Splits the draft into up to five equal parts and measures the average sentence length of each. */
export function measurePacing(paragraphs: string[]): PacingPart[] {
  const lengths = paragraphs.flatMap((p) => splitSentences(p).map((s) => wordsOf(s).length));
  if (lengths.length < 10) return [];
  const count = 5;
  return Array.from({ length: count }, (_, i) => {
    const part = lengths.slice(Math.floor((i * lengths.length) / count), Math.floor(((i + 1) * lengths.length) / count));
    return {
      label: `Part ${i + 1}`,
      avgSentenceLength: part.reduce((a, b) => a + b, 0) / part.length,
    };
  });
}
