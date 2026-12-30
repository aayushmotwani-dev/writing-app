// Deep, muted cloth colours, so the title stays readable on every cover
export const CLOTHS = [
  ["Ocean", "#1f4358", "#122b3a"],
  ["Oxblood", "#6a2230", "#40131d"],
  ["Moss", "#38513c", "#1f3124"],
  ["Plum", "#4b3a66", "#2b203f"],
  ["Tobacco", "#70461f", "#462a11"],
  ["Slate", "#3f4859", "#252b37"],
  ["Vermilion", "#a5341b", "#6f1f0e"],
  ["Ink", "#26252a", "#121114"],
] as const;

export const PATTERNS = ["Orbits", "Guilloche", "Jali", "Sunrise", "Tide", "Arches", "Halftone", "Signals"] as const;

// Books made before covers were shown all share these two values
const OLD_DEFAULTS = [
  "linear-gradient(to bottom right, #4b5563, #000000)",
  "from-stone-800 to-stone-950",
];

const hash = (id: string) => [...id].reduce((sum, char) => Math.imul(sum ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** A cover is saved as a gradient. The angle, 150 to 157 degrees, says which pattern is stamped on it. */
export function makeCover(cloth: number, pattern: number): string {
  const [, light, dark] = CLOTHS[cloth];
  return `linear-gradient(${150 + pattern}deg, ${light}, ${dark})`;
}

/** Cloth and pattern of a book. Books without their own cover always get the same one, based on their id. */
export function getCover(book: { id: string; coverGradient?: string }): { background: string; cloth: number; pattern: number } {
  const number = hash(book.id);
  const own = book.coverGradient;
  if (!own || !own.includes("gradient(") || OLD_DEFAULTS.includes(own)) {
    const cloth = number % CLOTHS.length, pattern = (number >>> 4) % PATTERNS.length;
    return { background: makeCover(cloth, pattern), cloth, pattern };
  }
  const angle = Number(own.match(/gradient\((\d+)deg/)?.[1]) - 150;
  return {
    background: own,
    cloth: CLOTHS.findIndex(([, light]) => own.includes(light)),
    pattern: angle >= 0 && angle < PATTERNS.length ? angle : (number >>> 4) % PATTERNS.length,
  };
}
