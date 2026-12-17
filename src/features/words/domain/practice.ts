import type { WordRow } from "./cards";

// Öva: a deck of the words, one at a time. A word the person did not know comes back a few cards later, until every word
// has been known once. The summary says how many were known at the first try. Pure: the shuffle takes the random source.

export type Deck = {
  /** What is left, the card in front first. */
  queue: WordRow[];
  total: number;
  /** Keys known the first time they were shown. */
  firstTry: ReadonlySet<string>;
  /** Keys missed at least once. */
  missed: ReadonlySet<string>;
  /** How many times "Kunde den" was answered (a missed word counts once it is known). */
  known: number;
  /** "Kunde den" in a row right now, and the most in a row so far (the flame). */
  streak: number;
  bestStreak: number;
};

/** A word that was not known comes back after this many other cards (or at the end, when fewer are left). */
export const comeBackAfter = 3;

/** Fisher–Yates; `random` gives a number in [0, 1). */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let at = result.length - 1; at > 0; at--) {
    const other = Math.floor(random() * (at + 1));
    [result[at], result[other]] = [result[other]!, result[at]!];
  }
  return result;
}

export function startDeck(rows: readonly WordRow[], random: () => number = Math.random): Deck {
  return { queue: shuffled(rows, random), total: rows.length, firstTry: new Set(), missed: new Set(), known: 0, streak: 0, bestStreak: 0 };
}

export const isFinished = (deck: Deck) => deck.queue.length === 0;

/** The card in front, or null when the deck is done. */
export const currentCard = (deck: Deck): WordRow | null => deck.queue[0] ?? null;

/** The answer to the card in front: known (it leaves the deck) or not yet (it comes back a few cards later). */
export function answer(deck: Deck, knew: boolean): Deck {
  const [front, ...rest] = deck.queue;
  if (!front) return deck;
  if (knew) {
    const firstTry = deck.missed.has(front.key) ? deck.firstTry : new Set([...deck.firstTry, front.key]);
    const streak = deck.streak + 1;
    return { ...deck, queue: rest, firstTry, known: deck.known + 1, streak, bestStreak: Math.max(deck.bestStreak, streak) };
  }
  const queue = [...rest];
  queue.splice(Math.min(comeBackAfter, queue.length), 0, front);
  return { ...deck, queue, missed: new Set([...deck.missed, front.key]), streak: 0 };
}

/** How far the person has come: words known out of all of them. */
export function progress(deck: Deck): { done: number; total: number } {
  return { done: deck.known, total: deck.total };
}

/** One to three stars for a round: by how many words were known at the first try. Nothing to practise gives none. */
export function stars(deck: Deck): 0 | 1 | 2 | 3 {
  if (deck.total === 0) return 0;
  const share = deck.firstTry.size / deck.total;
  return share >= 0.9 ? 3 : share >= 0.6 ? 2 : 1;
}

/** The line shown at the end: "Du kunde 7 av 10 direkt." */
export function summaryText(deck: Deck): string {
  const first = deck.firstTry.size;
  if (deck.total === 0) return "Det fanns inga ord att öva på.";
  if (first === deck.total) return `Du kunde alla ${deck.total} direkt. Snyggt!`;
  return `Du kunde ${first} av ${deck.total} direkt.`;
}

/** The words that were missed at least once, in the order they were first shown, for "Öva på de svåra". */
export function missedRows(deck: Deck, rows: readonly WordRow[]): WordRow[] {
  return rows.filter((row) => deck.missed.has(row.key));
}
