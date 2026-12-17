import { describe, expect, it } from "vitest";
import type { WordRow } from "./cards";
import { answer, comeBackAfter, currentCard, isFinished, missedRows, progress, shuffled, stars, startDeck, summaryText } from "./practice";

const row = (word: string): WordRow => ({ key: `es:${word}`, cardId: "c", cardTitle: "Köket", language: "es", word, swedish: word.toUpperCase(), box: null, hasPhoto: false });
const rows = ["a", "b", "c", "d", "e", "f"].map(row);
/** No real shuffling: a random source that always gives the last slot keeps the order. */
const keep = () => 0.999;

describe("shuffled", () => {
  it("keeps every item, and does not change what it was given", () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffled(input, () => 0.3);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("a deck", () => {
  it("starts with every word and none done", () => {
    const deck = startDeck(rows, keep);
    expect(deck.queue).toHaveLength(6);
    expect(progress(deck)).toEqual({ done: 0, total: 6 });
  });

  it("is finished when every word was known, and a known word leaves it", () => {
    let deck = startDeck(rows.slice(0, 2), keep);
    deck = answer(deck, true);
    expect(progress(deck).done).toBe(1);
    expect(isFinished(deck)).toBe(false);
    deck = answer(deck, true);
    expect(isFinished(deck)).toBe(true);
    expect(summaryText(deck)).toBe("Du kunde alla 2 direkt. Snyggt!");
  });

  it("brings a missed word back after a few cards, and it is not a first-try word", () => {
    let deck = startDeck(rows, keep);
    const first = currentCard(deck)!;
    deck = answer(deck, false);
    expect(deck.queue).toHaveLength(6);
    // It sits comeBackAfter cards further back.
    expect(deck.queue[comeBackAfter]?.key).toBe(first.key);
    expect(currentCard(deck)?.key).not.toBe(first.key);
    while (!isFinished(deck)) deck = answer(deck, true);
    expect(deck.firstTry.size).toBe(5);
    expect(summaryText(deck)).toBe("Du kunde 5 av 6 direkt.");
    expect(missedRows(deck, rows).map((entry) => entry.key)).toEqual([first.key]);
  });

  it("puts a missed last card back, however few cards are left", () => {
    let deck = startDeck(rows.slice(0, 2), keep);
    deck = answer(deck, true);
    deck = answer(deck, false);
    expect(deck.queue).toHaveLength(1);
    expect(isFinished(deck)).toBe(false);
  });

  it("says so when there is nothing to practise, and does nothing on an empty deck", () => {
    const deck = startDeck([], keep);
    expect(isFinished(deck)).toBe(true);
    expect(summaryText(deck)).toBe("Det fanns inga ord att öva på.");
    expect(answer(deck, true)).toBe(deck);
  });
});

describe("the streak and the stars", () => {
  it("counts the words known in a row, breaks on a miss and remembers the best", () => {
    let deck = startDeck(rows.slice(0, 4), keep);
    deck = answer(answer(deck, true), true);
    expect([deck.streak, deck.bestStreak]).toEqual([2, 2]);
    deck = answer(deck, false);
    expect([deck.streak, deck.bestStreak]).toEqual([0, 2]);
    deck = answer(deck, true);
    expect([deck.streak, deck.bestStreak]).toEqual([1, 2]);
  });

  it("gives three stars for nearly all at the first try, two for most, one otherwise, none for an empty round", () => {
    const play = (count: number, missed: number) => {
      let deck = startDeck(rows.slice(0, count), keep);
      for (let at = 0; at < count; at++) deck = answer(deck, at >= missed);
      while (!isFinished(deck)) deck = answer(deck, true);
      return stars(deck);
    };
    expect(play(6, 0)).toBe(3);
    expect(play(6, 2)).toBe(2);
    expect(play(6, 5)).toBe(1);
    expect(stars(startDeck([], keep))).toBe(0);
  });
});
