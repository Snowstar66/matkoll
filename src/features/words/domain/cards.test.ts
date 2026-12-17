import { describe, expect, it } from "vitest";
import { allRows, cardFrom, cleanTitle, dayLabel, defaultTitle, filterRows, groupByCard, isShown, languagesIn, maxTitleChars, newestFirst, normalizeCard, withoutWord, type WordCard } from "./cards";
import type { Translations } from "./words";

const card = (id: string, createdAt: string, words: [string, Translations][], title = id): WordCard => ({
  id,
  title,
  createdAt,
  words: words.map(([swedish, names]) => ({ swedish, words: names, box: null })),
  hasPhoto: true,
});

describe("titles", () => {
  it("start as Glosor and the day, in Swedish time", () => {
    expect(dayLabel("2026-12-17T10:00:00Z")).toBe("17 dec");
    expect(dayLabel("2026-12-31T23:30:00Z")).toBe("1 jan");
    expect(defaultTitle("2026-12-17T10:00:00Z")).toBe("Glosor 17 dec");
  });

  it("are cleaned to single spaces and cut, with the fallback when nothing is left", () => {
    expect(cleanTitle("  Vårt   kök ", "x")).toBe("Vårt kök");
    expect(cleanTitle("   ", "Glosor 17 dec")).toBe("Glosor 17 dec");
    expect([...cleanTitle("a".repeat(200), "x")]).toHaveLength(maxTitleChars);
  });
});

describe("cardFrom", () => {
  const names = { en: "table", es: "la mesa", de: "der Tisch", fr: "la table" };

  it("keeps the names in every language and the box of each word, and titles a card without a title", () => {
    const made = cardFrom({ title: "", words: [{ swedish: "bord", words: names, box: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 } }], at: "2026-12-17T10:00:00Z", hasPhoto: true });
    expect(made.title).toBe("Glosor 17 dec");
    expect(made.words).toEqual([{ swedish: "bord", words: names, box: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 } }]);
    expect(made.id).not.toBe("");
  });

  it("drops one word without touching the others", () => {
    const base = card("a", "2026-12-01T10:00:00Z", [
      ["bord", { es: "la mesa" }],
      ["stol", { es: "la silla" }],
    ]);
    expect(withoutWord(base, "bord").words.map((entry) => entry.swedish)).toEqual(["stol"]);
  });
});

describe("normalizeCard", () => {
  it("reads a card of the first version (one language, one word) as the name in that language only", () => {
    const old = {
      id: "a",
      title: "Köket",
      language: "es",
      createdAt: "2026-12-01T10:00:00Z",
      hasPhoto: true,
      words: [{ word: "la mesa", swedish: "bord", box: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 } }, { word: "la silla", swedish: "stol", box: null }],
    };
    expect(normalizeCard(old)).toEqual({
      id: "a",
      title: "Köket",
      createdAt: "2026-12-01T10:00:00Z",
      hasPhoto: true,
      words: [
        { swedish: "bord", words: { es: "la mesa" }, box: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 } },
        { swedish: "stol", words: { es: "la silla" }, box: null },
      ],
    });
  });

  it("keeps a card of today as it is, leaving out empty names and what is not a language", () => {
    const made = normalizeCard({ id: "b", title: "x", createdAt: "2026-12-01T10:00:00Z", hasPhoto: false, words: [{ swedish: "bord", words: { en: "table", es: "", xx: "?" }, box: null }] });
    expect(made?.words).toEqual([{ swedish: "bord", words: { en: "table" }, box: null }]);
  });

  it("gives null for what is not a card", () => {
    expect(normalizeCard(null)).toBeNull();
    expect(normalizeCard({ id: 1 })).toBeNull();
  });
});

describe("the table", () => {
  const cards = [
    card(
      "old",
      "2026-12-01T10:00:00Z",
      [
        ["bord", { es: "la mesa", fr: "la table" }],
        ["stol", { es: "la silla" }],
      ],
      "Köket",
    ),
    card(
      "new",
      "2026-12-10T10:00:00Z",
      [
        ["bord", { es: "La Mesa" }],
        ["lampa", { es: "la lámpara", fr: "la lampe" }],
      ],
      "Vardagsrummet",
    ),
    card("fr", "2026-12-05T10:00:00Z", [["bord", { fr: "la table" }]], "Café"),
  ];

  it("has every word once in the language, from the newest card, newest card first", () => {
    expect(allRows(cards, "es").map((row) => `${row.cardTitle}: ${row.word}`)).toEqual(["Vardagsrummet: La Mesa", "Vardagsrummet: la lámpara", "Köket: la silla"]);
    expect(allRows(cards, "fr").map((row) => `${row.cardTitle}: ${row.word}`)).toEqual(["Vardagsrummet: la lampe", "Café: la table"]);
    expect(allRows(cards, "de")).toEqual([]);
    expect(newestFirst(cards).map((entry) => entry.id)).toEqual(["new", "fr", "old"]);
  });

  it("says which languages the cards have words in, in the order of the chips", () => {
    expect(languagesIn(cards)).toEqual(["es", "fr"]);
    expect(languagesIn([])).toEqual([]);
  });

  it("filters rows on a card", () => {
    const rows = allRows(cards, "es");
    expect(filterRows(rows, { language: null, cardId: "old" }).map((row) => row.word)).toEqual(["la silla"]);
    expect(filterRows(rows, { language: "fr", cardId: null })).toEqual([]);
  });

  it("is grouped under the cards' titles", () => {
    expect(groupByCard(allRows(cards, "fr")).map((group) => [group.title, group.rows.length])).toEqual([
      ["Vardagsrummet", 1],
      ["Café", 1],
    ]);
  });
});

describe("hiding one side", () => {
  const none = new Set<string>();
  it("shows everything with nothing hidden", () => {
    expect(isShown("none", "swedish", "k", none)).toBe(true);
    expect(isShown("none", "word", "k", none)).toBe(true);
  });

  it("hides only the chosen side, until its row is opened", () => {
    expect(isShown("swedish", "swedish", "k", none)).toBe(false);
    expect(isShown("swedish", "word", "k", none)).toBe(true);
    expect(isShown("swedish", "swedish", "k", new Set(["k"]))).toBe(true);
    expect(isShown("word", "word", "k", none)).toBe(false);
    expect(isShown("word", "swedish", "k", none)).toBe(true);
  });
});
