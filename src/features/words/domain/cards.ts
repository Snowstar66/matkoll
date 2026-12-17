import { languageLabels, type ShownWord, type WordBox, type WordLanguage } from "./words";

// Glosor: the cards and the table of words. A card is one reading kept on this phone: a title, the language, the words
// (each with its box in the photo) and the photo itself (kept apart, in IndexedDB, see ui/card-store.ts). The table is
// every word of every card, once per word and language. Pure, so it is tested without a browser.

export type CardWord = { word: string; swedish: string; box: WordBox | null };

/** A card without its photo. `hasPhoto` says whether the store holds one. */
export type WordCard = {
  id: string;
  title: string;
  language: WordLanguage;
  createdAt: string;
  words: CardWord[];
  hasPhoto: boolean;
};

export const maxTitleChars = 60;
export const maxCards = 200;

const months = ["jan", "feb", "mars", "apr", "maj", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];

/** "17 dec", in Swedish time. */
export function dayLabel(at: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", day: "numeric", month: "numeric" }).formatToParts(new Date(at));
  const day = Number(parts.find((part) => part.type === "day")?.value ?? "0");
  const month = Number(parts.find((part) => part.type === "month")?.value ?? "1");
  return `${day} ${months[month - 1] ?? ""}`.trim();
}

/** The title a new card starts with: "Spanska 17 dec". */
export function defaultTitle(language: WordLanguage, at: string): string {
  return `${languageLabels[language]} ${dayLabel(at)}`;
}

/** A title as typed: single spaces, cut to maxTitleChars; the default when nothing is left. */
export function cleanTitle(text: string, fallback: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned === "" ? fallback : [...cleaned].slice(0, maxTitleChars).join("");
}

export function newId(): string {
  const cryptoApi = typeof globalThis.crypto !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** A new card from a reading; its words are cut to what a card keeps. */
export function cardFrom(input: { id?: string; title: string; language: WordLanguage; words: readonly ShownWord[]; at: string; hasPhoto: boolean }): WordCard {
  return {
    id: input.id ?? newId(),
    title: cleanTitle(input.title, defaultTitle(input.language, input.at)),
    language: input.language,
    createdAt: input.at,
    words: input.words.map((entry) => ({ word: entry.word, swedish: entry.swedish, box: entry.box })),
    hasPhoto: input.hasPhoto,
  };
}

/** The cards, newest first. */
export function newestFirst(cards: readonly WordCard[]): WordCard[] {
  return [...cards].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** The card without one word (the word is the key inside a card). */
export function withoutWord(card: WordCard, word: string): WordCard {
  return { ...card, words: card.words.filter((entry) => entry.word !== word) };
}

// The table ----------------------------------------------------------------------------------------------------------

/** One line of the table: a word with the card it came from. */
export type WordRow = {
  key: string;
  cardId: string;
  cardTitle: string;
  language: WordLanguage;
  word: string;
  swedish: string;
  box: WordBox | null;
  hasPhoto: boolean;
};

const rowKey = (language: WordLanguage, word: string) => `${language}:${word.trim().toLowerCase()}`;

/**
 * Every word of every card, newest card first. The same word in the same language is one row, kept from the newest card
 * (it has the photo the person has most likely just seen).
 */
export function allRows(cards: readonly WordCard[]): WordRow[] {
  const seen = new Set<string>();
  const rows: WordRow[] = [];
  for (const card of newestFirst(cards)) {
    for (const entry of card.words) {
      const key = rowKey(card.language, entry.word);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ key, cardId: card.id, cardTitle: card.title, language: card.language, word: entry.word, swedish: entry.swedish, box: entry.box, hasPhoto: card.hasPhoto });
    }
  }
  return rows;
}

export type RowFilter = { language: WordLanguage | null; cardId: string | null };

export function filterRows(rows: readonly WordRow[], filter: RowFilter): WordRow[] {
  return rows.filter((row) => (filter.language === null || row.language === filter.language) && (filter.cardId === null || row.cardId === filter.cardId));
}

/** The languages that have a word, in the order of wordLanguages' labels (for the table's chips). */
export function languagesIn(rows: readonly WordRow[]): WordLanguage[] {
  const present = new Set(rows.map((row) => row.language));
  return (Object.keys(languageLabels) as WordLanguage[]).filter((language) => present.has(language));
}

/** The rows grouped under their card's title, in the order the cards come. */
export function groupByCard(rows: readonly WordRow[]): { cardId: string; title: string; language: WordLanguage; rows: WordRow[] }[] {
  const groups = new Map<string, { cardId: string; title: string; language: WordLanguage; rows: WordRow[] }>();
  for (const row of rows) {
    const group = groups.get(row.cardId) ?? { cardId: row.cardId, title: row.cardTitle, language: row.language, rows: [] };
    group.rows.push(row);
    groups.set(row.cardId, group);
  }
  return [...groups.values()];
}

// Hiding one side ----------------------------------------------------------------------------------------------------

/** What is hidden to practise: nothing, the Swedish word (guess the word's meaning) or the word (guess what it is called). */
export type HideMode = "none" | "swedish" | "word";

/** Whether `side` of row `key` is shown, given the mode and the rows the person has opened one by one. */
export function isShown(mode: HideMode, side: "word" | "swedish", key: string, opened: ReadonlySet<string>): boolean {
  if (mode === "none") return true;
  if (mode !== side) return true;
  return opened.has(key);
}
