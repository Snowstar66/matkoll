import { cardFrom, cleanTitle, defaultTitle, type WordCard } from "./cards";
import type { WordBox, WordLanguage } from "./words";

// A förrådskort used in Språkträning: the card's photo and its föremål (each with a name and a box on the photo) are kept
// as a card of glosor, the way a photo from the camera is, except that nothing is read from the photo: the names and boxes
// are there already, and only the names are translated. Pure, so it is tested without a browser.

/** A föremål of a förrådskort as far as this needs it. */
export type ThingForWords = { name: string; box: WordBox | null };

export const maxThingWords = 40;
const maxNameChars = 60;

/** The id a card made from a förrådskort has, so making it again replaces it and never doubles it. */
export const cardIdForThing = (thingCardId: string) => `forrad:${thingCardId}`;

const key = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * The föremål that can be a glosa: one with a box (every word is marked in the photo), a name of one short line, each
 * name once; at most maxThingWords. `left` is what had to be left out (no box, too long, a repeat, or too many).
 */
export function wordsFromThings(things: readonly ThingForWords[]): { names: { name: string; box: WordBox }[]; left: number } {
  const seen = new Set<string>();
  const names: { name: string; box: WordBox }[] = [];
  for (const thing of things) {
    const name = thing.name.replace(/\s+/g, " ").trim();
    if (thing.box === null || name === "" || [...name].length > maxNameChars || seen.has(key(name)) || names.length >= maxThingWords) continue;
    seen.add(key(name));
    names.push({ name, box: thing.box });
  }
  return { names, left: things.length - names.length };
}

/** The card: the names that came back translated in all four languages, each with its box; a name with no translation is left out. */
export function cardFromThings(input: {
  thingCardId: string;
  title: string;
  at: string;
  names: readonly { name: string; box: WordBox }[];
  translated: readonly { swedish: string; words: Record<WordLanguage, string> }[];
}): WordCard {
  const bySwedish = new Map(input.translated.map((entry) => [key(entry.swedish), entry.words]));
  const words = input.names.flatMap(({ name, box }) => {
    const found = bySwedish.get(key(name));
    return found ? [{ swedish: name, words: { ...found }, box }] : [];
  });
  return cardFrom({ id: cardIdForThing(input.thingCardId), title: cleanTitle(input.title, defaultTitle(input.at)), words, at: input.at, hasPhoto: true });
}
