import { describe, expect, it } from "vitest";
import { cardFromThings, cardIdForThing, maxThingWords, wordsFromThings } from "./from-things";

const box = { left: 0.1, top: 0.2, width: 0.3, height: 0.4 };
const names = (en: string) => ({ en, es: `${en}-es`, de: `${en}-de`, fr: `${en}-fr` });

describe("wordsFromThings", () => {
  it("keeps the föremål that have a box and a short one-line name, each name once, and counts what was left out", () => {
    const { names: kept, left } = wordsFromThings([
      { name: "Kruka", box },
      { name: "  kruka ", box },
      { name: "Ljusstake", box: null },
      { name: "", box },
      { name: "Vas\n  med   blommor", box },
      { name: "x".repeat(61), box },
    ]);
    expect(kept.map((entry) => entry.name)).toEqual(["Kruka", "Vas med blommor"]);
    expect(left).toBe(4);
  });

  it("takes at most maxThingWords", () => {
    const many = Array.from({ length: maxThingWords + 10 }, (_, index) => ({ name: `sak ${index}`, box }));
    expect(wordsFromThings(many).names).toHaveLength(maxThingWords);
  });
});

describe("cardFromThings", () => {
  it("is a card with a photo, each word with its box and four names; the same card for the same förrådskort", () => {
    const input = {
      thingCardId: "k1",
      title: "Köksskåpet",
      at: "2026-12-18T10:00:00.000Z",
      names: [
        { name: "Kruka", box },
        { name: "Vas", box },
      ],
      translated: [{ swedish: "kruka", words: names("pot") }],
    };
    const card = cardFromThings(input);
    expect(card.id).toBe(cardIdForThing("k1"));
    expect(card.hasPhoto).toBe(true);
    expect(card.title).toBe("Köksskåpet");
    expect(card.words).toEqual([{ swedish: "Kruka", words: names("pot"), box }]);
    expect(cardFromThings(input).id).toBe(card.id);
  });
});
