// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { cardFrom } from "../domain/cards";
import { savedWordsStorageKey, writeSavedWords } from "../domain/words";
import { createMemoryStore, migrateLooseWords } from "./card-store";

const card = (id: string, at: string, title = id) => cardFrom({ id, title, language: "es", words: [{ word: "la mesa", swedish: "bord", box: null }], at, hasPhoto: true });

beforeEach(() => localStorage.clear());

describe("the memory store", () => {
  it("lists the newest card first, with its photo apart", async () => {
    const store = createMemoryStore();
    await store.save(card("old", "2026-12-01T10:00:00Z"), new Blob(["a"]));
    await store.save(card("new", "2026-12-10T10:00:00Z"), null);
    const cards = await store.list();
    expect(cards.map((entry) => [entry.id, entry.hasPhoto])).toEqual([
      ["new", false],
      ["old", true],
    ]);
    expect(await store.photo("old")).not.toBeNull();
    expect(await store.photo("new")).toBeNull();
  });

  it("changes a card's title but keeps its photo, and removes a card with its photo", async () => {
    const store = createMemoryStore();
    await store.save(card("a", "2026-12-01T10:00:00Z"), new Blob(["a"]));
    await store.update({ ...card("a", "2026-12-01T10:00:00Z", "Köket"), hasPhoto: false });
    const [kept] = await store.list();
    expect(kept).toMatchObject({ title: "Köket", hasPhoto: true });
    await store.remove("a");
    expect(await store.list()).toEqual([]);
    expect(await store.photo("a")).toBeNull();
  });

  it("does not change a card behind its back (a list is a copy)", async () => {
    const store = createMemoryStore();
    await store.save(card("a", "2026-12-01T10:00:00Z"), null);
    (await store.list())[0]!.title = "ändrad";
    expect((await store.list())[0]!.title).toBe("a");
  });
});

describe("migrateLooseWords", () => {
  const word = (text: string, swedish: string, language: "es" | "fr") => ({ word: text, swedish, language, savedAt: "2026-12-01T10:00:00Z" });

  it("makes one card per language of the words saved one by one, and clears the old list", async () => {
    const store = createMemoryStore();
    writeSavedWords([word("la mesa", "bord", "es"), word("la silla", "stol", "es"), word("la table", "bord", "fr")]);
    const made = await migrateLooseWords(store, "2026-12-17T10:00:00Z");
    expect(made.map((entry) => [entry.title, entry.words.length, entry.hasPhoto])).toEqual([
      ["Sparade ord, spanska", 2, false],
      ["Sparade ord, franska", 1, false],
    ]);
    expect((await store.list()).length).toBe(2);
    expect(localStorage.getItem(savedWordsStorageKey)).toBe("[]");
  });

  it("does nothing when there are no loose words, so it can run every time", async () => {
    const store = createMemoryStore();
    expect(await migrateLooseWords(store)).toEqual([]);
    expect(await store.list()).toEqual([]);
  });
});
