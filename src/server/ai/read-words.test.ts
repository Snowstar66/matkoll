import { describe, expect, it } from "vitest";
import { parseWords, wordLanguages } from "./schemas";
import { isValidReadWordsInput, readWordsContent } from "./service";

const image = { data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), mediaType: "image/jpeg" };

const entry = (svenska: string, en: string, es: string, de: string, fr: string, box: number[] | null = null) => ({ svenska, engelska: en, spanska: es, tyska: de, franska: fr, box });

describe("parseWords (Glosor)", () => {
  it("keeps a thing once, names it in every language, cleans each text to one line and checks the box", () => {
    const parsed = parseWords({
      words: [
        entry("bord", "  table\n", "la mesa", "der Tisch", "la table", [100, 500, 600, 900]),
        entry("Bord", "table", "la mesa", "der Tisch", "la table", [0, 0, 1000, 1000]),
        entry("stol", "chair", "la silla", "der Stuhl", "la chaise", [900, 900, 100, 100]),
        entry("", "lamp", "la lámpara", "die Lampe", "la lampe"),
        entry("fönster", "", "", "", ""),
      ],
    });
    expect(parsed.words.map((item) => [item.swedish, item.words])).toEqual([
      ["bord", { en: "table", es: "la mesa", de: "der Tisch", fr: "la table" }],
      ["stol", { en: "chair", es: "la silla", de: "der Stuhl", fr: "la chaise" }],
    ]);
    expect(parsed.words[0]!.box).toEqual({ left: 0.1, top: 0.5, width: 0.5, height: 0.4 });
    // A box that is not reasonable is left out, never the word.
    expect(parsed.words[1]!.box).toBeNull();
    expect(parsed.dropped).toBe(3);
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
