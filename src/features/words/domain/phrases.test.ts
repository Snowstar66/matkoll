// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { allItems, categoriesIn, exampleFor, extraFrom, extrasStorageKey, filterItems, knownTexts, maxExtras, phraseCategories, phraseRows, readExtras, starterItems, textKey, writeExtras } from "./phrases";
import { wordLanguages } from "./words";

beforeEach(() => localStorage.clear());

describe("the starter set", () => {
  it("has every item in Swedish and in all four languages, with a category, and no item twice", () => {
    const ids = new Set<string>();
    for (const item of starterItems) {
      expect(item.swedish.trim(), item.id).not.toBe("");
      for (const language of wordLanguages) expect(item.words[language]?.trim(), `${item.id} ${language}`).toBeTruthy();
      expect(phraseCategories.some((entry) => entry.id === item.category), item.id).toBe(true);
      expect(ids.has(item.id), item.id).toBe(false);
      ids.add(item.id);
    }
  });

  it("is enough to start with: phrases and words in every category", () => {
    for (const { id } of phraseCategories) {
      expect(filterItems(starterItems, { kind: "phrase", category: id }).length, `fraser ${id}`).toBeGreaterThanOrEqual(5);
      expect(filterItems(starterItems, { kind: "word", category: id }).length, `glosor ${id}`).toBeGreaterThanOrEqual(2);
    }
    expect(filterItems(starterItems, { kind: "phrase", category: null }).length).toBeGreaterThanOrEqual(60);
  });

  it("names the words a phrase uses in lower case, and each of them is a word of the set", () => {
    const words = new Set(starterItems.filter((item) => item.kind === "word").map((item) => textKey(item.swedish)));
    for (const item of starterItems) for (const used of item.uses) expect(words.has(used), `${item.id}: ${used}`).toBe(true);
  });
});

describe("textKey", () => {
  it("is the text without case, punctuation at the end and extra spaces", () => {
    expect(textKey("  Hej  då! ")).toBe("hej då");
    expect(textKey("Var finns kassan?")).toBe("var finns kassan");
  });
});

describe("what was fetched", () => {
  const item = extraFrom("phrase", "resa", { swedish: "Var kan jag hyra en cykel?", words: { en: "Where can I rent a bike?", es: "¿Dónde puedo alquilar una bicicleta?", de: "Wo kann ich ein Fahrrad mieten?", fr: "Où puis-je louer un vélo ?" } });

  it("is kept on the phone and read back as fetched, newest first", () => {
    const second = extraFrom("word", "bo", { swedish: "balkong", words: { en: "balcony", es: "el balcón", de: "der Balkon", fr: "le balcon" } });
    writeExtras([second, item]);
    const read = readExtras();
    expect(read.map((entry) => entry.swedish)).toEqual(["balkong", "Var kan jag hyra en cykel?"]);
    expect(read.every((entry) => entry.fetched)).toBe(true);
  });

  it("leaves out what is not an item this code wrote, and a broken copy gives none", () => {
    localStorage.setItem(extrasStorageKey, JSON.stringify([{ id: "x" }, { ...item, category: "okänd" }, item]));
    expect(readExtras()).toHaveLength(1);
    localStorage.setItem(extrasStorageKey, "{inte json");
    expect(readExtras()).toEqual([]);
  });

  it("keeps at most maxExtras", () => {
    writeExtras(Array.from({ length: maxExtras + 20 }, (_, index) => ({ ...item, id: `p:${index}` })));
    expect(readExtras()).toHaveLength(maxExtras);
  });

  it("is added to the starter set without doubling an item already there", () => {
    const double = extraFrom("phrase", "hej", { swedish: "Hej!", words: { en: "Hi!", es: "¡Hola!", de: "Hallo!", fr: "Salut !" } });
    const all = allItems([item, double]);
    expect(all).toHaveLength(starterItems.length + 1);
    expect(all.at(-1)?.swedish).toBe("Var kan jag hyra en cykel?");
  });

  it("is sent as what is known together with the cards' words, once each and never a long or multi-line text", () => {
    const known = knownTexts([item], ["bord", "Bord", "stol", "a\nb", "x".repeat(200)]);
    expect(known).toEqual(["Var kan jag hyra en cykel?", "bord", "stol"]);
    expect(knownTexts(starterItems, [], 50)).toHaveLength(50);
  });
});

describe("practising", () => {
  it("makes rows in the language, with no photo, for the items that have a text there", () => {
    const rows = phraseRows(starterItems.filter((item) => item.swedish === "Hej!" || item.swedish === "vatten"), "es");
    expect(rows.map((row) => [row.word, row.swedish, row.phrase, row.hasPhoto, row.box])).toEqual([
      ["¡Hola!", "Hej!", true, false, null],
      ["el agua", "vatten", false, false, null],
    ]);
    expect(phraseRows([{ ...starterItems[0]!, words: { en: "Hello!" } }], "es")).toEqual([]);
  });

  it("lists the categories that have an item, in order", () => {
    expect(categoriesIn(starterItems)).toEqual(phraseCategories.map((entry) => entry.id));
    expect(categoriesIn([])).toEqual([]);
  });

  it("finds a phrase a word is in: one that names it, else one that has it as a whole word, else none", () => {
    expect(exampleFor("vatten", starterItems, "es")?.words.es).toMatch(/agua/);
    // "Kan jag få menyn?" has "meny" in "menyn" but not as a whole word, and the phrase names it in `uses`.
    expect(exampleFor("meny", starterItems, "en")?.swedish).toBe("Kan jag få menyn?");
    expect(exampleFor("zebra", starterItems, "es")).toBeNull();
    expect(exampleFor("", starterItems, "es")).toBeNull();
    // A phrase with no text in the language is no example.
    expect(exampleFor("vatten", [{ ...starterItems.find((item) => item.uses.includes("vatten"))!, words: { en: "x" } }], "de")).toBeNull();
  });
});

describe("what the person marks", () => {
  it("keeps the stars on the phone and reads them back, a broken copy giving none", async () => {
    const { readStars, starsStorageKey, writeStars } = await import("./phrases");
    writeStars(new Set(["p:hej", "w:vatten"]));
    expect([...readStars()].sort()).toEqual(["p:hej", "w:vatten"]);
    localStorage.setItem(starsStorageKey, "{inte json");
    expect(readStars().size).toBe(0);
    localStorage.setItem(starsStorageKey, JSON.stringify(["a", 3, null]));
    expect([...readStars()]).toEqual(["a"]);
  });

  it("puts the starred first, each group in its own order, and drops fetched items by id", async () => {
    const { starredFirst, withoutExtras } = await import("./phrases");
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
    expect(starredFirst(items, new Set(["c", "b"])).map((item) => item.id)).toEqual(["b", "c", "a", "d"]);
    const extra = (id: string) => ({ ...starterItems[0]!, id, fetched: true });
    expect(withoutExtras([extra("x"), extra("y")], new Set(["x"])).map((item) => item.id)).toEqual(["y"]);
  });
});
