// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { inPhotoOrder, labelSpot, languageStorageKey, readLanguage, readSavedWords, savedWordsStorageKey, wordLanguages, writeLanguage, writeSavedWords, type SavedWord } from "./words";

beforeEach(() => localStorage.clear());

const saved = (word: string, language: SavedWord["language"] = "es", swedish = "x"): SavedWord => ({ word, swedish, language, savedAt: "2026-12-17T10:00:00Z" });

describe("the languages", () => {
  it("are English, Spanish, German and French", () => {
    expect(wordLanguages).toEqual(["en", "es", "de", "fr"]);
  });

  it("start on Spanish, and keep the last choice on this phone", () => {
    expect(readLanguage()).toBe("es");
    writeLanguage("fr");
    expect(readLanguage()).toBe("fr");
    localStorage.setItem(languageStorageKey, "sv");
    expect(readLanguage()).toBe("es");
  });
});

describe("labelSpot", () => {
  it("puts the label in the middle of the box", () => {
    expect(labelSpot({ left: 0.4, top: 0.4, width: 0.2, height: 0.2 })).toEqual({ left: 50, top: 50 });
  });

  it("keeps a label near an edge inside the photo", () => {
    expect(labelSpot({ left: 0, top: 0, width: 0.1, height: 0.05 })).toEqual({ left: 14, top: 6 });
    expect(labelSpot({ left: 0.95, top: 0.97, width: 0.05, height: 0.03 })).toEqual({ left: 86, top: 94 });
  });
});

describe("inPhotoOrder", () => {
  it("goes from the top of the photo down, with the words without a box last", () => {
    const words = [
      { swedish: "c", words: {}, box: null },
      { swedish: "b", words: {}, box: { left: 0.1, top: 0.6, width: 0.1, height: 0.1 } },
      { swedish: "a", words: {}, box: { left: 0.5, top: 0.1, width: 0.1, height: 0.1 } },
    ];
    expect(inPhotoOrder(words).map((entry) => entry.swedish)).toEqual(["a", "b", "c"]);
  });
});

describe("the plain list of saved words of the first version", () => {
  it("is read from the phone, and a broken copy gives none", () => {
    writeSavedWords([saved("la mesa")]);
    expect(readSavedWords()).toEqual([saved("la mesa")]);
    localStorage.setItem(savedWordsStorageKey, JSON.stringify([{ word: "ok", swedish: "ok", language: "xx", savedAt: "" }, saved("la mesa")]));
    expect(readSavedWords()).toEqual([saved("la mesa")]);
    localStorage.setItem(savedWordsStorageKey, "{not json");
    expect(readSavedWords()).toEqual([]);
  });
});
