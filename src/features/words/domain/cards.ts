import { isWordLanguage, type ShownWord, type Translations, type WordBox, type WordLanguage, wordIn, wordLanguages } from "./words";

// Glosor: the cards and the table of words. A card is one reading kept on this phone: a title, the words (each with its
// name in every language and its box in the photo) and the photo itself (kept apart, in IndexedDB, see ui/card-store.ts).
// The language is only what is shown: the card holds them all. The table is every word of every card in the language
// shown, once per word. Pure, so it is tested without a browser.

export type CardWord = { swedish: string; words: Translations; box: WordBox | null };

/** A card without its photo. `hasPhoto` says whether the store holds one. */
export type WordCard = {
  id: string;
  title: string;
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

/** The title a new card starts with: "Glosor 17 dec". */
export function defaultTitle(at: string): string {
  return `Glosor ${dayLabel(at)}`;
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
export function cardFrom(input: { id?: string; title: string; words: readonly ShownWord[]; at: string; hasPhoto: boolean }): WordCard {
  return {
    id: input.id ?? newId(),
    title: cleanTitle(input.title, defaultTitle(input.at)),
    createdAt: input.at,
    words: input.words.map((entry) => ({ swedish: entry.swedish, words: { ...entry.words }, box: entry.box })),
    hasPhoto: input.hasPhoto,
  };
}

const isBox = (value: unknown): value is WordBox =>
  typeof value === "object" && value !== null && ["left", "top", "width", "height"].every((key) => typeof (value as Record<string, unknown>)[key] === "number");

/**
 * A card as it was kept, in today's shape. The first cards had one language (`language`) and one word per thing
 * (`word`); they become a thing with its name in that language only. `null` for what is not a card this code wrote.
 */
export function normalizeCard(raw: unknown): WordCard | null {
  if (typeof raw !== "object" || raw === null) return null;
  const card = raw as Record<string, unknown>;
  if (typeof card.id !== "string" || typeof card.title !== "string" || typeof card.createdAt !== "string" || !Array.isArray(card.words)) return null;
  const words: CardWord[] = [];
  for (const entry of card.words as unknown[]) {
    if (typeof entry !== "object" || entry === null) continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.swedish !== "string") continue;
    const names: Translations = {};
    if (typeof item.words === "object" && item.words !== null) {
      for (const language of wordLanguages) {
        const text = (item.words as Record<string, unknown>)[language];
        if (typeof text === "string" && text !== "") names[language] = text;
      }
    } else if (typeof item.word === "string" && isWordLanguage(card.language)) {
      names[card.language] = item.word;
    }
    words.push({ swedish: item.swedish, words: names, box: isBox(item.box) ? item.box : null });
  }
  return { id: card.id, title: card.title, createdAt: card.createdAt, words, hasPhoto: card.hasPhoto === true };
}

/** The languages some word of the cards has a name in, in the order of the chips. */
export function languagesIn(cards: readonly { words: readonly CardWord[] }[]): WordLanguage[] {
  return wordLanguages.filter((language) => cards.some((card) => card.words.some((entry) => wordIn(entry, language) !== null)));
}

/** The cards, newest first. */
export function newestFirst(cards: readonly WordCard[]): WordCard[] {
  return [...cards].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** The card without one word (the Swedish word is the key inside a card). */
export function withoutWord(card: WordCard, swedish: string): WordCard {
  return { ...card, words: card.words.filter((entry) => entry.swedish !== swedish) };
}

// The table ----------------------------------------------------------------------------------------------------------

/** One line of the table: a word, in the language shown, with the card it came from. */
export type WordRow = {
  key: string;
  cardId: string;
  cardTitle: string;
  language: WordLanguage;
  word: string;
  swedish: string;
  box: WordBox | null;
  hasPhoto: boolean;
  /** A whole phrase (Språkträning) rather than a word: asked "Hur säger man det?" and with no photo. */
  phrase?: boolean;
};

const rowKey = (language: WordLanguage, word: string) => `${language}:${word.trim().toLowerCase()}`;

/**
 * Every word of every card in `language`, newest card first (a word with no name in that language is left out). The same
 * word is one row, kept from the newest card (it has the photo the person has most likely just seen).
 */
export function allRows(cards: readonly WordCard[], language: WordLanguage): WordRow[] {
  const seen = new Set<string>();
  const rows: WordRow[] = [];
  for (const card of newestFirst(cards)) {
    for (const entry of card.words) {
      const word = wordIn(entry, language);
      if (word === null) continue;
      const key = rowKey(language, word);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ key, cardId: card.id, cardTitle: card.title, language, word, swedish: entry.swedish, box: entry.box, hasPhoto: card.hasPhoto });
    }
  }
  return rows;
}

export type RowFilter = { language: WordLanguage | null; cardId: string | null };

export function filterRows(rows: readonly WordRow[], filter: RowFilter): WordRow[] {
  return rows.filter((row) => (filter.language === null || row.language === filter.language) && (filter.cardId === null || row.cardId === filter.cardId));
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

