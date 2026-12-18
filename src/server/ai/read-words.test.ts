import { describe, expect, it } from "vitest";
import { parsePhraseItems, parseWords, phraseKey, wordLanguages } from "./schemas";
import { isValidReadWordsInput, isValidSuggestPhrasesInput, isValidTranslateWordsInput, matchTranslated, readWordsContent, suggestPhrasesText, translateWordsText } from "./service";

const image = { data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), mediaType: "image/jpeg" };

const entry = (svenska: string, en: string, es: string, de: string, fr: string, box: number[] | null = [100, 100, 500, 500]) => ({ svenska, engelska: en, spanska: es, tyska: de, franska: fr, box });

describe("parseWords (Glosor)", () => {
  it("keeps a thing once, names it in every language, cleans each text to one line and keeps only what has a sound box", () => {
    const parsed = parseWords({
      words: [
        entry("bord", "  table\n", "la mesa", "der Tisch", "la table", [100, 500, 600, 900]),
        entry("Bord", "table", "la mesa", "der Tisch", "la table", [0, 0, 1000, 1000]),
        entry("stol", "chair", "la silla", "der Stuhl", "la chaise", [900, 900, 100, 100]),
        entry("", "lamp", "la lámpara", "die Lampe", "la lampe"),
        entry("fönster", "", "", "", ""),
      ],
    });
    expect(parsed.words.map((item) => [item.swedish, item.words])).toEqual([["bord", { en: "table", es: "la mesa", de: "der Tisch", fr: "la table" }]]);
    expect(parsed.words[0]!.box).toEqual({ left: 0.1, top: 0.5, width: 0.5, height: 0.4 });
    // Not marked in the photo (a box that is not reasonable, or none) is not a word of the photo: the duplicate, "stol",
    // the one without a Swedish name and the one without a box or names are all dropped.
    expect(parsed.dropped).toBe(4);
  });

  it("leaves out a thing the model gave no box for", () => {
    expect(parseWords({ words: [entry("lampa", "lamp", "la lámpara", "die Lampe", "la lampe", null)] })).toEqual({ words: [], dropped: 1 });
  });

  it("keeps a thing that one language is missing for, with an empty text there", () => {
    const parsed = parseWords({ words: [entry("lampa", "lamp", "", "die Lampe", "la lampe")] });
    expect(parsed.words[0]!.words).toEqual({ en: "lamp", es: "", de: "die Lampe", fr: "la lampe" });
  });

  it("keeps at most 30 words", () => {
    const words = Array.from({ length: 40 }, (_, index) => entry(`sak${index}`, `thing${index}`, `cosa${index}`, `Ding${index}`, `chose${index}`));
    expect(parseWords({ words }).words).toHaveLength(30);
  });
});

describe("readWords input", () => {
  it("knows the four languages, and takes a photo only", () => {
    expect(wordLanguages).toEqual(["en", "es", "de", "fr"]);
    expect(isValidReadWordsInput({ image })).toBe(true);
    expect(isValidReadWordsInput({ image: { ...image, mediaType: "text/html" } })).toBe(false);
  });

  it("names all four languages in Swedish in the message, with the photo as a file part", () => {
    const content = readWordsContent({ image });
    expect(content[0]).toMatchObject({ type: "text", text: expect.stringMatching(/engelska.*spanska.*tyska.*franska/) });
    expect(content[1]).toMatchObject({ type: "file", mediaType: "image/jpeg" });
  });
});

const phrase = (svenska: string, en: string, es: string, de: string, fr: string) => ({ svenska, engelska: en, spanska: es, tyska: de, franska: fr });

describe("parsePhraseItems (Språkträning)", () => {
  it("leaves out what is known, a repeat and an item missing a language, and cleans each text to one line", () => {
    const parsed = parsePhraseItems(
      {
        items: [
          phrase("Notan, tack.", "The bill, please", "La cuenta, por favor", "Die Rechnung, bitte", "L'addition, s'il vous plaît"),
          phrase("Var kan jag hyra en cykel?\n", "Where can I rent a bike?", "¿Dónde puedo alquilar una bicicleta?", "Wo kann ich ein Fahrrad mieten?", "Où puis-je louer un vélo ?"),
          phrase("var kan jag hyra en cykel", "x", "x", "x", "x"),
          phrase("Vilken tid stänger ni?", "What time do you close?", "", "Wann schließen Sie?", "À quelle heure fermez-vous ?"),
        ],
      },
      ["Notan, tack"],
      "phrases",
    );
    expect(parsed.items.map((item) => item.swedish)).toEqual(["Var kan jag hyra en cykel?"]);
    expect(parsed.items[0]!.words.de).toBe("Wo kann ich ein Fahrrad mieten?");
    expect(parsed.dropped).toBe(3);
  });

  it("keeps at most 20, and compares texts without case or the punctuation at the end", () => {
    expect(phraseKey("  Hej då!  ")).toBe("hej då");
    const items = Array.from({ length: 20 }, (_, index) => phrase(`sak ${index}`, `a${index}`, `b${index}`, `c${index}`, `d${index}`));
    expect(parsePhraseItems({ items }, [], "words").items).toHaveLength(20);
    expect(parsePhraseItems({ items }, [], "words", 5).items).toHaveLength(5);
  });
});

describe("suggestPhrases input", () => {
  it("takes a known kind, a one-line theme or none, and a short list of one-line known texts", () => {
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: [] })).toBe(true);
    expect(isValidSuggestPhrasesInput({ kind: "phrases", topic: "Äta ute", known: ["Hej!", "vatten"] })).toBe(true);
    expect(isValidSuggestPhrasesInput({ kind: "songs" as "words", topic: null, known: [] })).toBe(false);
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: "a\nb", known: [] })).toBe(false);
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: ["a\nb"] })).toBe(false);
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: Array.from({ length: 201 }, (_, index) => `ord${index}`) })).toBe(false);
  });

  it("says what is wanted, the theme and what is already known, one per line", () => {
    const text = suggestPhrasesText({ kind: "phrases", topic: "Handla", known: ["Hej!", "Tack"] });
    expect(text).toContain("vardagliga fraser");
    expect(text).toContain("Tema: Handla");
    expect(text).toContain("- Hej!\n- Tack");
  });
});

describe("how many, and translateWords", () => {
  it("takes a count of 1 to 20 and says it in the question", () => {
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: [], count: 20 })).toBe(true);
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: [], count: 0 })).toBe(false);
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: [], count: 21 })).toBe(false);
    expect(isValidSuggestPhrasesInput({ kind: "words", topic: null, known: [], count: 2.5 })).toBe(false);
    expect(suggestPhrasesText({ kind: "words", topic: null, known: [], count: 5 })).toContain("Antal: 5");
    expect(suggestPhrasesText({ kind: "words", topic: null, known: [] })).toContain("Antal: 10");
  });

  it("takes one to forty one-line names", () => {
    expect(isValidTranslateWordsInput({ names: ["bord", "stol"] })).toBe(true);
    expect(isValidTranslateWordsInput({ names: [] })).toBe(false);
    expect(isValidTranslateWordsInput({ names: ["a\nb"] })).toBe(false);
    expect(isValidTranslateWordsInput({ names: Array.from({ length: 41 }, (_, index) => `sak ${index}`) })).toBe(false);
    expect(translateWordsText({ names: ["bord", "stol"] })).toBe("Översätt de här namnen:\n- bord\n- stol");
  });

  it("gives back the names asked in the order asked, as they were asked, and nothing that was not asked or is incomplete", () => {
    const answer = {
      items: [
        phrase("Stol", "chair", "la silla", "der Stuhl", "la chaise"),
        phrase("bord", "table", "la mesa", "der Tisch", "la table"),
        phrase("oombedd", "x", "x", "x", "x"),
        phrase("lampa", "lamp", "", "die Lampe", "la lampe"),
      ],
    };
    const items = matchTranslated(["bord", "stol", "lampa"], answer);
    expect(items.map((item) => item.swedish)).toEqual(["bord", "stol"]);
    expect(items[1]!.words.es).toBe("la silla");
  });
});
