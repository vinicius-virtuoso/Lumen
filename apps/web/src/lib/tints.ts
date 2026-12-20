/** The soft pastel pairs (fill and the dark ink to read on it). Classes are written out so Tailwind sees them. */
export const TINTS = [
  { bg: "bg-tint-ice", ink: "text-tint-ice-ink" },
  { bg: "bg-tint-sand", ink: "text-tint-sand-ink" },
  { bg: "bg-tint-sage", ink: "text-tint-sage-ink" },
  { bg: "bg-tint-butter", ink: "text-tint-butter-ink" },
] as const;

export const tintAt = (index: number) => TINTS[index % TINTS.length];

/** The same text always gets the same tint (a group chip keeps its color everywhere). */
export function tintFor(text: string) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return tintAt(hash);
}
