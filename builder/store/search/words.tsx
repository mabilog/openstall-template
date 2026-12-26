/** Part of every store page, so it stays small. The library itself is in engine.ts. */

export const LONGEST_QUERY = 100;
export const cleanQuery = (text: string): string => text.trim().slice(0, LONGEST_QUERY);

/** "Érable" as "erable", "cœur" as "coeur". */
export const foldWord = (word: string): string =>
  word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/œ/g, "oe").replace(/æ/g, "ae");

/** The text in pieces, where every second one is a word. An apostrophe ends a word, so "d'avoine" has "avoine". */
const pieces = (text: string) => text.split(/([\p{L}\p{N}\p{M}]+)/u);
export const wordsOf = (text: string): string[] => pieces(text).filter((_, index) => index % 2 === 1);

/** What the search found by, marked in a name. `words` are folded. */
export function Marked({ text, words }: { text: string; words: string[] }) {
  return pieces(text).map((piece, index) => (index % 2 === 1 && words.includes(foldWord(piece)) ? <mark key={index}>{piece}</mark> : piece));
}
