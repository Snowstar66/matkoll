import { describe, expect, it } from "vitest";
import { allRows, cardFrom, cleanTitle, dayLabel, defaultTitle, filterRows, groupByCard, isShown, languagesIn, maxTitleChars, newestFirst, withoutWord, type WordCard } from "./cards";

const card = (id: string, language: WordCard["language"], createdAt: string, words: [string, string][], title = id): WordCard => ({
  id,
  title,
  language,
  createdAt,
  words: words.map(([word, swedish]) => ({ word, swedish, box: null })),
  hasPhoto: true,
});

describe("titles", () => {
  it("start as the language and the day, in Swedish time", () => {
    expect(dayLabel("2026-12-17T10:00:00Z")).toBe("17 dec");
    expect(dayLabel("2026-12-31T23:30:00Z")).toBe("1 jan");
    expect(defaultTitle("es", "2026-12-17T10:00:00Z")).toBe("Spanska 17 dec");
  });

  it("are cleaned to single spaces and cut, with the fallback when nothing is left", () => {
    expect(cleanTitle("  Vårt   kök ", "x")).toBe("Vårt kök");
    expect(cleanTitle("   ", "Spanska 17 dec")).toBe("Spanska 17 dec");
    expect([...cleanTitle("a".repeat(200), "x")]).toHaveLength(maxTitleChars);
  });
});

describe("cardFrom", () => {
  it("keeps the words and the box of each, and titles a card without a title", () => {
    const made = cardFrom({ title: "", language: "de", words: [{ word: "der Tisch", swedish: "bord", box: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 } }], at: "2026-12-17T10:00:00Z", hasPhoto: true });
    expect(made.title).toBe("Tyska 17 dec");
    expect(made.words).toEqual([{ word: "der Tisch", swedish: "bord", box: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 } }]);
    expect(made.id).not.toBe("");
  });

  it("drops one word without touching the others", () => {
    const base = card("a", "es", "2026-12-01T10:00:00Z", [
      ["la mesa", "bord"],
      ["la silla", "stol"],
    ]);
    expect(withoutWord(base, "la mesa").words.map((entry) => entry.word)).toEqual(["la silla"]);
  });
});

describe("the table", () => {
  const cards = [
    card(
      "old",
      "es",
      "2026-12-01T10:00:00Z",
      [
        ["la mesa", "bord"],
        ["la silla", "stol"],
      ],
      "Köket",
    ),
    card(
      "new",
      "es",
      "2026-12-10T10:00:00Z",
      [
        ["La Mesa", "bord"],
        ["la lámpara", "lampa"],
      ],
      "Vardagsrummet",
    ),
    card("fr", "fr", "2026-12-05T10:00:00Z", [["la table", "bord"]], "Café"),
  ];

  it("has every word once per language, from the newest card, newest card first", () => {
    const rows = allRows(cards);
    expect(rows.map((row) => `${row.cardTitle}: ${row.word}`)).toEqual(["Vardagsrummet: La Mesa", "Vardagsrummet: la lámpara", "Café: la table", "Köket: la silla"]);
    expect(newestFirst(cards).map((entry) => entry.id)).toEqual(["new", "fr", "old"]);
  });

  it("filters on language and says which languages are there", () => {
    const rows = allRows(cards);
    expect(filterRows(rows, { language: "fr", cardId: null }).map((row) => row.word)).toEqual(["la table"]);
    expect(filterRows(rows, { language: null, cardId: "old" }).map((row) => row.word)).toEqual(["la silla"]);
    expect(languagesIn(rows)).toEqual(["es", "fr"]);
  });

  it("is grouped under the cards' titles", () => {
    expect(groupByCard(allRows(cards)).map((group) => [group.title, group.rows.length])).toEqual([
      ["Vardagsrummet", 2],
      ["Café", 1],
      ["Köket", 1],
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
