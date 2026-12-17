// Glosor (Tillval, off by default): photograph a room or anything else and see what the things are called in English,
// Spanish, German or French, written right in the photo. Pure helpers and what is kept on this phone: the language last
// chosen and the words saved to learn. Nothing here is sent anywhere; the photo is read by POST /api/words/read.

export const wordLanguages = ["en", "es", "de", "fr"] as const;
export type WordLanguage = (typeof wordLanguages)[number];

/** The names the language chips show, in Swedish. */
export const languageLabels: Record<WordLanguage, string> = { en: "Engelska", es: "Spanska", de: "Tyska", fr: "Franska" };

/** The short names for the chips, where room is tight (Swedish abbreviations), and the country's flag beside them. */
export const languageShort: Record<WordLanguage, string> = { en: "En", es: "Sp", de: "Ty", fr: "Fr" };
export const languageFlags: Record<WordLanguage, string> = { en: "🇬🇧", es: "🇪🇸", de: "🇩🇪", fr: "🇫🇷" };

export const defaultLanguage: WordLanguage = "es";

export const isWordLanguage = (value: unknown): value is WordLanguage => typeof value === "string" && (wordLanguages as readonly string[]).includes(value);

/** A box as fractions of the photo, as the port gives it. */
export type WordBox = { left: number; top: number; width: number; height: number };

/** A thing's name in each language it is known in; a language that is missing or empty has no name yet. */
export type Translations = Partial<Record<WordLanguage, string>>;

/** The name in `language`, or `null` when there is none. */
export function wordIn(entry: { words: Translations }, language: WordLanguage): string | null {
  const text = entry.words[language]?.trim();
  return text ? text : null;
}

/** One word of a reading: its name in every language, in Swedish, and where it is in the photo (`null` when the model gave no box). */
export type ShownWord = { swedish: string; words: Translations; box: WordBox | null };

/**
 * Where a word's label sits in the photo, in percent from its top left corner: the middle of the box, kept far enough
 * from the edges that the label is never cut off.
 */
export function labelSpot(box: WordBox): { left: number; top: number } {
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  return {
    left: clamp((box.left + box.width / 2) * 100, 14, 86),
    top: clamp((box.top + box.height / 2) * 100, 6, 94),
  };
}

/**
 * The words of a reading in the order of the photo (top to bottom, then left to right) for the labels, so two labels
 * that meet are drawn in a steady order. Words without a box come last.
 */
export function inPhotoOrder<T extends { box: WordBox | null }>(words: readonly T[]): T[] {
  const rank = (word: T) => (word.box ? word.box.top * 10 + word.box.left : Infinity);
  return [...words].sort((a, b) => rank(a) - rank(b));
}

// What is kept on this phone -------------------------------------------------------------------------------------------
// (The cards and their photos are in IndexedDB, ui/card-store.ts. The plain list of saved words below is what the first
// version kept in localStorage; it is only read to move its words into cards, then cleared.)

export const languageStorageKey = "livskoll-words-language-v1";
export const savedWordsStorageKey = "livskoll-words-saved-v1";

export type SavedWord = { word: string; swedish: string; language: WordLanguage; savedAt: string };

export function readLanguage(): WordLanguage {
  try {
    const value = localStorage.getItem(languageStorageKey);
    return isWordLanguage(value) ? value : defaultLanguage;
  } catch {
    return defaultLanguage;
  }
}

export function writeLanguage(language: WordLanguage) {
  try {
    localStorage.setItem(languageStorageKey, language);
  } catch {
    // Blocked or full storage: the next visit starts on the default language.
  }
}

const isSavedWord = (value: unknown): value is SavedWord =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as SavedWord).word === "string" &&
  (value as SavedWord).word !== "" &&
  (value as SavedWord).word.length <= 80 &&
  typeof (value as SavedWord).swedish === "string" &&
  (value as SavedWord).swedish.length <= 80 &&
  isWordLanguage((value as SavedWord).language) &&
  typeof (value as SavedWord).savedAt === "string";

/** The saved words, newest first; what is not a word this code wrote is left out. */
export function readSavedWords(): SavedWord[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(savedWordsStorageKey) ?? "[]");
    return Array.isArray(value) ? value.filter(isSavedWord).slice(0, 300) : [];
  } catch {
    return [];
  }
}

export function writeSavedWords(words: readonly SavedWord[]) {
  try {
    localStorage.setItem(savedWordsStorageKey, JSON.stringify(words.slice(0, 300)));
  } catch {
    // Blocked or full storage: the words are lost when the page is left.
  }
}
