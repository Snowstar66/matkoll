import { describe, expect, it } from "vitest";
import { parseWords, wordLanguages, type WordLanguage } from "./schemas";
import { isValidReadWordsInput, readWordsContent } from "./service";

const image = { data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), mediaType: "image/jpeg" };

describe("parseWords (Glosor)", () => {
  it("keeps a thing once, cleans each text to one line and checks the box", () => {
    const parsed = parseWords({
      words: [
        { ord: "  la mesa\n", svenska: "bord", box: [100, 500, 600, 900] },
        { ord: "la mesa", svenska: "Bord", box: [0, 0, 1000, 1000] },
        { ord: "la silla", svenska: "stol", box: [900, 900, 100, 100] },
        { ord: "", svenska: "lampa", box: null },
        { ord: "la ventana", svenska: "", box: null },
      ],
    });
    expect(parsed.words.map((entry) => [entry.word, entry.swedish])).toEqual([
      ["la mesa", "bord"],
      ["la silla", "stol"],
    ]);
    expect(parsed.words[0]!.box).toEqual({ left: 0.1, top: 0.5, width: 0.5, height: 0.4 });
    // A box that is not reasonable is left out, never the word.
    expect(parsed.words[1]!.box).toBeNull();
    expect(parsed.dropped).toBe(3);
  });

  it("keeps at most 30 words", () => {
    const words = Array.from({ length: 40 }, (_, index) => ({ ord: `ord${index}`, svenska: `sak${index}`, box: null }));
    expect(parseWords({ words }).words).toHaveLength(30);
  });
});

describe("readWords input", () => {
  it("takes the four languages and nothing else", () => {
    expect(wordLanguages).toEqual(["en", "es", "de", "fr"]);
    for (const language of wordLanguages) expect(isValidReadWordsInput({ image, language }), language).toBe(true);
    expect(isValidReadWordsInput({ image, language: "sv" as WordLanguage })).toBe(false);
    expect(isValidReadWordsInput({ image: { ...image, mediaType: "text/html" }, language: "en" })).toBe(false);
  });

  it("names the language in Swedish in the message, with the photo as a file part", () => {
    const content = readWordsContent({ image, language: "de" });
    expect(content[0]).toMatchObject({ type: "text", text: expect.stringContaining("tyska") });
    expect(content[1]).toMatchObject({ type: "file", mediaType: "image/jpeg" });
  });
});
