// Deep, muted colours, so the white title stays readable on every cover
const COVERS = [
  "linear-gradient(135deg, #1f3b4d 0%, #14242f 55%, #080c0f 100%)",
  "linear-gradient(135deg, #5b2333 0%, #33141f 55%, #0f0609 100%)",
  "linear-gradient(135deg, #2f4a3c 0%, #1a2b23 55%, #090f0c 100%)",
  "linear-gradient(135deg, #4a3b6b 0%, #281f3d 55%, #0d0a14 100%)",
  "linear-gradient(135deg, #6b4423 0%, #3a2413 55%, #120b06 100%)",
  "linear-gradient(135deg, #3d4557 0%, #212632 55%, #0a0c10 100%)",
];

// Books made before covers were shown all share these two values
const OLD_DEFAULTS = [
  "linear-gradient(to bottom right, #4b5563, #000000)",
  "from-stone-800 to-stone-950",
];

function pickCover(id: string): string {
  let sum = 0;
  for (const char of id) sum = (sum * 31 + char.charCodeAt(0)) >>> 0;
  return COVERS[sum % COVERS.length];
}

/** The cover of a book. Books without their own colour always get the same one, based on their id. */
export function getCover(book: { id: string; coverGradient?: string }): string {
  const own = book.coverGradient;
  return own && own.includes("gradient(") && !OLD_DEFAULTS.includes(own) ? own : pickCover(book.id);
}
