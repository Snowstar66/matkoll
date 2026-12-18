import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fail, ok, type ErrorCode, type Result } from "@/lib/errors";
import { normalizeTitle } from "@/lib/suggest-input";
import {
  aiRecipe,
  analyzeImageAnswer,
  listThingsWorthAnswer,
  parseShoppingList,
  shoppingListAnswer,
  menuAnswer,
  parseMenu,
  type MenuAnswer,
  parseAnalyzeItems,
  parseThings,
  suggestDishesAnswerCompact,
  suggestOfferIdeasFixture,
  type AiRecipe,
  type WordItem,
  type PhraseItem,
  phraseKey,
} from "../schemas";
import { fromCompactDish } from "../compact-dish";
import { reportUsage } from "../usage";
import { recipePages } from "../service";
import type { AiService, AnalyzeImageResult, SummarizeCardResult, AskThingsInput, AskThingsResult, CategorizeThingsInput, CategorizeThingsResult, ExplainDishInput, ExplainDishResult, ExplainWorthInput, ExplainWorthResult, ThingSearchTermsInput, ThingSearchTermsResult, ListThingsResult, LocateThingInput, LocateThingResult, MatchOffersInput, MatchOffersResult, MergeThingsInput, MergeThingsResult, NowIdeasInput, NowIdeasResult, ParseRecipeInput, ReadShoppingListResult, SuggestDishesInput, SuggestedDish } from "../service";
import { labelKey } from "@/lib/label-key";

// Deterministic stand-in for a model, used in all tests and in CI (AD-9). It
// answers from tests/fixtures/ai/: manifest.json lists the cases, each with a
// recipe text (<name>.txt), the answer (<name>.response.json) and optionally
// JSON-LD (<name>.jsonld.json) and an image (<name>.png). The key is the
// SHA-256 of the normalized input text (text plus JSON-LD), or of the image
// bytes when there is no text. Unknown input gets the default case. Reserved
// inputs in manifest.json make the mock fail with an error code, so the import
// flow's error messages can be tested end to end; reserved images do the same
// for a photo. suggestDishes answers the three recipes in
// <suggest>.response.json, whatever is at home, written as a model answers
// them (the compact form of Story 12.3) and turned into AiRecipe with the
// port's own fromCompactDish, or the first set in
// suggestAlternatives none of whose titles is to be avoided (ai_invalid when
// every set has one), unless a pantry item's name is one of the reserved
// inputs for ai_unavailable, ai_invalid or ai_rejected. listThings (Story 18.2) answers one fixture, <things>.things.json, for any
// photo, and the reserved images give their error codes. analyzeImage answers
// from the manifest's `analyze` part: <name>.analyze.json for the photo
// <name>.png, keyed on the SHA-256 of the image bytes, and the default case
// for any other photo, read through parseAnalyzeItems like a model's answer
// (Kylfoto B: the short form, with a point per item, so the numbers on the
// photo come with the reading), so repeated labels are merged and counted as
// the port does (Story 6.5);
// the reserved images for ai_unavailable, ai_invalid and
// ai_rejected give their codes (import_no_recipe means nothing to a photo of
// a place, so it gets the default answer). The suggest and analyze
// fixtures are each loaded on their own, so a broken one never breaks an
// import. locateThing (Story 18.7) answers the box the things fixture gives a
// thing of the same name (any photo), no box for a name it does not have, and
// a name that holds a reserved text fails with that code.

/** Error codes the mock can be asked to return through a reserved input. */
export const mockErrorCodes = ["ai_unavailable", "ai_invalid", "ai_rejected", "import_no_recipe"] as const;
type MockErrorCode = (typeof mockErrorCodes)[number] & ErrorCode;

/** The reserved inputs that make suggestDishes fail, as a pantry item's name. */
export const mockSuggestErrorCodes = ["ai_unavailable", "ai_invalid", "ai_rejected"] as const;

/** The reserved images that make analyzeImage fail. */
export const mockAnalyzeErrorCodes = ["ai_unavailable", "ai_invalid", "ai_rejected"] as const;

type Manifest = {
  default: string;
  cases: { name: string; jsonLd?: boolean; image?: boolean }[];
  reserved: { text: string; code: MockErrorCode }[];
  reservedImages?: { image: string; code: MockErrorCode }[];
  /** The case suggestDishes answers with: <suggest>.response.json. */
  suggest: string;
  /** Further answers, for when every title of the ones before is to be avoided ("Föreslå andra rätter"). */
  suggestAlternatives?: string[];
  /** The answer when the message has offers (Story 9.5): <suggestOffers>.response.json. */
  suggestOffers?: string;
  /** The answer when the message has old items (Story 16.13): <suggestOld>.response.json, with dishes that use them. */
  suggestOld?: string;
  /** analyzeImage: each case is a photo <name>.png with the answer <name>.analyze.json; `default` answers any other photo. */
  analyze?: { default: string; cases: { name: string }[] };
  /** listThings (Story 18.2): the answer <things>.things.json for any photo that is not a reserved image. */
  things?: string;
  /** readShoppingList: the answer <list>.list.json for any photo that is not a reserved image. */
  list?: string;
  /** readMenu: the answer <menu>.menu.json for any photo that is not a reserved image. */
  menu?: string;
};

type Answer = { recipe: AiRecipe } | { code: MockErrorCode };
type Fixtures = { byKey: Map<string, Answer>; fallback: AiRecipe };
type SuggestFixtures = {
  /** The answer sets in the order they are tried. */
  sets: AiRecipe[][];
  /** The answer for a message with offers, if the manifest has one. */
  offersSet: SuggestedDish[] | undefined;
  /** The answer for a message with items that have lain long (Story 16.13), if the manifest has one. */
  oldSet: AiRecipe[] | undefined;
  /** Normalized reserved text → its code, for the pantry items given to suggestDishes. */
  errors: Map<string, MockErrorCode>;
};
/** A fixture's answer: its items after parseAnalyzeItems, and how many repeats were merged. */
type AnalyzeAnswer = Pick<AnalyzeImageResult, "items" | "repeated">;
type AnalyzeFixtures = {
  /** SHA-256 of the image bytes → the answer or an error code. */
  byKey: Map<string, AnalyzeAnswer | { code: MockErrorCode }>;
  fallback: AnalyzeAnswer;
};

type ThingsFixtures = {
  /** SHA-256 of the image bytes → an error code, for the reserved images. */
  errors: Map<string, MockErrorCode>;
  answer: Omit<ListThingsResult, "invalid" | "trimmed">;
};

type ListFixtures = {
  /** SHA-256 of the image bytes → an error code, for the reserved images. */
  errors: Map<string, MockErrorCode>;
  answer: ReadShoppingListResult;
};

type MenuFixtures = {
  /** SHA-256 of the image bytes → an error code, for the reserved images. */
  errors: Map<string, MockErrorCode>;
  answer: MenuAnswer;
};

export const defaultFixturesDir = join(process.cwd(), "tests", "fixtures", "ai");

/** Normalized input text: Unicode NFC, one space between words, lower case. */
export function normalizeInputText(input: Pick<ParseRecipeInput, "text" | "jsonLd">): string {
  return [input.text, input.jsonLd]
    .filter((part): part is string => Boolean(part?.trim()))
    .join("\n")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function mockKey(input: ParseRecipeInput): string | undefined {
  const text = normalizeInputText(input);
  if (text) return sha256(text);
  // Several photos of one recipe: the first page decides, as the one photo does.
  const first = recipePages(input)[0];
  return first ? sha256(first.data) : undefined;
}

function sha256(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function loadFixtures(dir: string): Fixtures {
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Manifest;
  const byKey = new Map<string, Answer>();
  const recipes = new Map<string, AiRecipe>();

  for (const { name, jsonLd, image } of manifest.cases) {
    const recipe = aiRecipe.parse(JSON.parse(read(`${name}.response.json`)));
    recipes.set(name, recipe);
    const text = read(`${name}.txt`);
    byKey.set(sha256(normalizeInputText({ text, jsonLd: jsonLd ? read(`${name}.jsonld.json`) : undefined })), {
      recipe,
    });
    if (image) byKey.set(sha256(readFileSync(join(dir, `${name}.png`))), { recipe });
  }
  const checked = (code: MockErrorCode) => {
    if (!(mockErrorCodes as readonly string[]).includes(code)) throw new Error("unknown reserved code");
    return { code };
  };
  for (const { text, code } of manifest.reserved) byKey.set(sha256(normalizeInputText({ text })), checked(code));
  for (const { image, code } of manifest.reservedImages ?? []) {
    byKey.set(sha256(readFileSync(join(dir, image))), checked(code));
  }

  const fallback = recipes.get(manifest.default);
  if (!fallback) throw new Error("default case missing");
  return { byKey, fallback };
}

function loadSuggestFixtures(dir: string): SuggestFixtures {
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Manifest;
  const sets = [manifest.suggest, ...(manifest.suggestAlternatives ?? [])].map(
    (name) => suggestDishesAnswerCompact.parse(JSON.parse(read(`${name}.response.json`))).suggestions.map(fromCompactDish),
  );
  // The friend's way (intro, why and uses) when the fixture has them; the mock hands them out only when asked (`friendly`).
  const offersSet = manifest.suggestOffers
    ? (() => {
        const answer = suggestOfferIdeasFixture.parse(JSON.parse(read(`${manifest.suggestOffers}.response.json`)));
        return answer.suggestions.map((dish) => ({
          ...fromCompactDish({ ...dish, ingredients: dish.ingredients }),
          friend: { intro: answer.intro, why: dish.why, uses: dish.uses },
        }));
      })()
    : undefined;
  const oldSet = manifest.suggestOld
    ? suggestDishesAnswerCompact.parse(JSON.parse(read(`${manifest.suggestOld}.response.json`))).suggestions.map(fromCompactDish)
    : undefined;
  const errors = new Map<string, MockErrorCode>();
  for (const { text, code } of manifest.reserved) {
    if ((mockSuggestErrorCodes as readonly string[]).includes(code)) errors.set(normalizeInputText({ text }), code);
  }
  return { sets, offersSet, oldSet, errors };
}

function loadAnalyzeFixtures(dir: string): AnalyzeFixtures {
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Manifest;
  if (!manifest.analyze) throw new Error("analyze missing");
  const byKey: AnalyzeFixtures["byKey"] = new Map();
  const answers = new Map<string, AnalyzeAnswer>();
  for (const { name } of manifest.analyze.cases) {
    // Kylfoto B: the short form with a point per item; the items are kept where a photo of the fridge keeps them.
    const { items, invalid, repeated } = parseAnalyzeItems(analyzeImageAnswer.parse(JSON.parse(read(`${name}.analyze.json`))).i, "Kyl");
    // Every item must pass on its own: a fixture is a valid answer.
    if (invalid > 0) throw new Error("invalid analyze fixture");
    answers.set(name, { items, repeated });
    byKey.set(sha256(readFileSync(join(dir, `${name}.png`))), { items, repeated });
  }
  for (const { image, code } of manifest.reservedImages ?? []) {
    if ((mockAnalyzeErrorCodes as readonly string[]).includes(code)) {
      byKey.set(sha256(readFileSync(join(dir, image))), { code });
    }
  }
  const fallback = answers.get(manifest.analyze.default);
  if (!fallback) throw new Error("default case missing");
  return { byKey, fallback };
}

function loadThingsFixtures(dir: string): ThingsFixtures {
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Manifest;
  if (!manifest.things) throw new Error("things missing");
  const parsed = parseThings(listThingsWorthAnswer.parse(JSON.parse(read(`${manifest.things}.things.json`))));
  // Every thing must pass on its own: a fixture is a valid answer.
  if (parsed.invalid > 0) throw new Error("invalid things fixture");
  const errors = new Map<string, MockErrorCode>();
  for (const { image, code } of manifest.reservedImages ?? []) {
    if ((mockAnalyzeErrorCodes as readonly string[]).includes(code)) errors.set(sha256(readFileSync(join(dir, image))), code);
  }
  return { errors, answer: parsed };
}

function loadListFixtures(dir: string): ListFixtures {
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Manifest;
  if (!manifest.list) throw new Error("list missing");
  const raw = shoppingListAnswer.parse(JSON.parse(read(`${manifest.list}.list.json`)));
  const parsed = parseShoppingList(raw);
  // Every line must pass as it is: a fixture is a valid answer.
  if (parsed.invalid > 0 || parsed.items.length !== raw.items.length) throw new Error("invalid list fixture");
  const errors = new Map<string, MockErrorCode>();
  for (const { image, code } of manifest.reservedImages ?? []) {
    if ((mockAnalyzeErrorCodes as readonly string[]).includes(code)) errors.set(sha256(readFileSync(join(dir, image))), code);
  }
  return { errors, answer: { items: parsed.items } };
}

function loadMenuFixtures(dir: string): MenuFixtures {
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Manifest;
  if (!manifest.menu) throw new Error("menu missing");
  const answer = menuAnswer.parse(JSON.parse(read(`${manifest.menu}.menu.json`)));
  // Every dish must pass as it is: a fixture is a valid answer.
  if (parseMenu(answer).ratter.length !== answer.ratter.length) throw new Error("invalid menu fixture");
  const errors = new Map<string, MockErrorCode>();
  for (const { image, code } of manifest.reservedImages ?? []) {
    if ((mockAnalyzeErrorCodes as readonly string[]).includes(code)) errors.set(sha256(readFileSync(join(dir, image))), code);
  }
  return { errors, answer };
}

/**
 * locateThing (Story 18.7) without a model: the box of the fixture's thing
 * with the same name (labelKey), or none.
 */
function mockLocatedBox(input: LocateThingInput, things: ListThingsResult["things"]): LocateThingResult {
  const key = labelKey(input.name);
  const found = things.find((thing) => labelKey(thing.name) === key && thing.box !== null);
  return { box: found?.box ? { ...found.box } : null };
}

/**
 * askThings (Story 18.4) without a model: the places whose things have a word
 * of the question in their name (a word of four letters or more matches by its
 * first four, so "måla" finds "Målarfärgsburkar"), named in a fixed sentence
 * with the closed containers added when a place has any; or "Jag hittar inget
 * som passar." A question that holds a reserved text of the manifest fails
 * with its code.
 */
/** Small words that would match inside a name ("att" in "Kratta"). */
const mockStopWords = new Set(["har", "att", "med", "och", "det", "den", "ett", "som", "var", "finns", "något", "någon", "några", "ligger", "kan", "till", "för", "inte"]);

function mockAskAnswer(input: AskThingsInput): AskThingsResult {
  const words = input.question
    .normalize("NFC")
    .toLocaleLowerCase("sv")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 3 && !mockStopWords.has(word))
    .map((word) => (word.length > 4 ? word.slice(0, 4) : word));
  const found = input.places.flatMap((place, index) => {
    const names = place.things.filter((thing) => words.some((word) => thing.name.toLocaleLowerCase("sv").includes(word))).map((thing) => thing.name);
    return names.length > 0 ? [{ place, index, names }] : [];
  });
  if (found.length === 0) {
    // The chat (Story 18.14) names the closed containers too.
    const boxes = (input.unseen ?? []).reduce((sum, entry) => sum + entry.count, 0);
    const where = boxes > 0 ? ` Innehållet i ${boxes === 1 ? "en låda" : `${boxes} lådor`} syns inte, så där kan det ligga.` : "";
    return { answer: `Jag hittar inget som passar i dina listor.${where}`, places: [] };
  }
  const sentences = found.slice(0, 3).map(({ place, names }) => {
    const hidden = place.hidden > 0 ? ` Innehållet i ${place.hidden === 1 ? "en låda" : `${place.hidden} lådor`} syns inte, så där kan det också ligga något.` : "";
    // Story 18.19: a place Pontus wrote in himself says so, with the day.
    const noted = place.noted ? ` Det skrev du in själv ${place.cardDate}.` : "";
    return `${names.slice(0, 3).join(", ")} finns i ${place.title} (${place.site}).${hidden}${noted}`;
  });
  return { answer: sentences.join(" "), places: found.slice(0, 5).map(({ index }) => index) };
}

/**
 * thingSearchTerms (Story 18.14) without a model: the words of the question
 * that are not small words (and not "då", "och", "sett"), once each, at most
 * eight. A follow-up has its own words, so the history is not used.
 */
const mockTermStopWords = new Set([...mockStopWords, "sett", "hittar", "vet", "jag", "du", "vi", "ni", "min", "mina", "vår", "våra", "då", "var", "hur", "vad", "finns", "har", "är"]);

/**
 * Story 18.19 without a model: a statement "<thing> ligger|står|hänger i <part> i <room>"
 * (no question mark) is something to remember. The room is the last " i …"
 * (matched against the rooms given, in any case), the part what is before it;
 * the thing keeps the words as written, with a capital first letter, in Övrigt.
 */
const mockStatement = /^(.+?)\s+(?:ligger|står|hänger|finns|förvaras)\s+(?:i|på)\s+(.+?)\.?$/iu;

function mockRemember(input: ThingSearchTermsInput): ThingSearchTermsResult["remember"] {
  const text = input.question.normalize("NFC").trim();
  if (text.endsWith("?")) return null;
  const match = mockStatement.exec(text);
  if (!match) return null;
  const capital = (word: string) => word.charAt(0).toLocaleUpperCase("sv") + word.slice(1);
  const where = match[2];
  const split = where.toLocaleLowerCase("sv").lastIndexOf(" i ");
  const roomText = split >= 0 ? where.slice(split + 3) : where;
  const part = split >= 0 ? where.slice(0, split) : null;
  const known = (input.rooms ?? []).find((room) => room.room.toLocaleLowerCase("sv") === roomText.toLocaleLowerCase("sv"));
  return { name: capital(match[1]), room: known?.room ?? capital(roomText), part, category: "Övrigt" };
}

/**
 * Story 18.24 without a model: "jag har köpt [N] <thing>, var …?" is something bought to put away; the count is the
 * number before the thing, the category the one mockCategories gives its name.
 */
const mockBought = /^(?:jag\s+)?(?:har\s+)?köpt[e]?\s+(?:(\d{1,3})\s+)?(.+?)\s*(?:,|\s+var\b)/iu;

function mockRefill(input: ThingSearchTermsInput): ThingSearchTermsResult["refill"] {
  const match = mockBought.exec(input.question.normalize("NFC").trim());
  if (!match) return null;
  const name = match[2].charAt(0).toLocaleUpperCase("sv") + match[2].slice(1);
  const count = match[1] ? Number(match[1]) : null;
  return { name, count: count !== null && count >= 1 ? count : null, category: mockCategories({ names: [name] }).categories[0] };
}

function mockSearchTerms(input: ThingSearchTermsInput): ThingSearchTermsResult {
  const refill = mockRefill(input);
  const remember = refill ? null : mockRemember(input);
  const source = refill ? refill.name : remember ? remember.name : input.question;
  const words = source
    .normalize("NFC")
    .toLocaleLowerCase("sv")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => [...word].length >= 2 && !mockTermStopWords.has(word));
  return { terms: [...new Set(words)].slice(0, 8), intent: refill ? "refill" : remember ? "remember" : "question", remember, refill };
}

/**
 * categorizeThings (Story 18.13) without a model: a few words of each name
 * pick the category; anything else is "Övrigt".
 */
const mockCategoryWords: [RegExp, CategorizeThingsResult["categories"][number]][] = [
  [/hammare|skruv|borr|tång|nyckel|såg|mejsel|verktyg/, "Verktyg"],
  [/boll|cykel|skid|racket|fiske|tält/, "Sport & fritid"],
  [/kratta|spade|slang|kruka|gräs|lövblås/, "Trädgård"],
  [/sladd|lampa|batteri|belysning|laddare|kabel/, "Elektronik"],
  [/låda|back|korg|kartong|burk/, "Förvaring & lådor"],
  [/jacka|mössa|handske|kläder|strumpor|sjal/, "Kläder & textil"],
  [/disk|städ|handduk|ljusstake|ljus/, "Hushåll"],
  [/plank|spik|bräd|cement|färg/, "Byggmaterial"],
];

/** explainDish without a model: fixed Swedish sentences around the name, so the sheet and its states can be tried. */
function mockDishExplanation(input: ExplainDishInput): ExplainDishResult {
  return {
    svenskt_namn: input.language === "sv" ? "" : `${input.name} på svenska`,
    beskrivning: `${input.name} är en rätt som brukar serveras varm med ett par tillbehör. ${input.summary || "Menyn säger inte mer."}`,
    smak_och_storlek: "Brukar vara mild och passar som egen portion.",
    ursprung: input.language === "es" ? "Rätten kommer ursprungligen från Spanien." : "",
    osakert: "Restaurangen kan ha gjort rätten på ett annat sätt.",
  };
}

/** readWords without a model: a few fixed things in all four languages with boxes, so the photo with its labels can be tried. */
const mockWords: WordItem[] = [
  { swedish: "bord", words: { en: "table", es: "la mesa", de: "der Tisch", fr: "la table" }, box: { left: 0.1, top: 0.55, width: 0.5, height: 0.3 } },
  { swedish: "stol", words: { en: "chair", es: "la silla", de: "der Stuhl", fr: "la chaise" }, box: { left: 0.62, top: 0.5, width: 0.22, height: 0.35 } },
  { swedish: "fönster", words: { en: "window", es: "la ventana", de: "das Fenster", fr: "la fenêtre" }, box: { left: 0.3, top: 0.08, width: 0.35, height: 0.3 } },
];

/** suggestPhrases without a model: a few fixed new words and phrases, the ones already known left out. */
const mockNewWords: PhraseItem[] = [
  { swedish: "solkräm", words: { en: "sunscreen", es: "la crema solar", de: "die Sonnencreme", fr: "la crème solaire" } },
  { swedish: "strand", words: { en: "beach", es: "la playa", de: "der Strand", fr: "la plage" } },
];
const mockNewPhrases: PhraseItem[] = [
  { swedish: "Var kan jag hyra en cykel?", words: { en: "Where can I rent a bike?", es: "¿Dónde puedo alquilar una bicicleta?", de: "Wo kann ich ein Fahrrad mieten?", fr: "Où puis-je louer un vélo ?" } },
  { swedish: "Vilken tid stänger ni?", words: { en: "What time do you close?", es: "¿A qué hora cierran?", de: "Wann schließen Sie?", fr: "À quelle heure fermez-vous ?" } },
];

/** explainWorth without a model: fixed Swedish sentences around the name, so the sheet and its states can be tried. */
function mockWorthExplanation(input: ExplainWorthInput): ExplainWorthResult {
  return {
    darfor: `${input.name} har en form och ett material som ofta hör ihop med kända tillverkare. ${input.tip}`,
    kan_vara: "Det kan vara en äldre svensk tillverkning, men det här är en gissning utan synlig signatur.",
    undersok: ["Titta på undersidan efter en stämpel eller signatur.", "Jämför formen med kataloger och sålda annonser för samma typ.", `Sök på ”${input.name} vintage” för att se varianter.`],
    sokfras: `${input.name} vintage`,
    // A föremål that came with a tip is recommended; one without is not, so both answers can be tried. A name that holds "klassiker" or "vintage" is.
    recommends: input.tip !== null || /klassiker|vintage|antik/i.test(input.name),
    tip: input.tip ?? `${input.name} kan vara en äldre tillverkning, titta efter stämpel.`,
    confidence: input.confidence ?? "guess",
  };
}

/** summarizeCard without a model: a line and a short name made from the first names, so the card's line can be seen. */
function mockCardSummary(names: readonly string[]): { summary: string | null; title: string | null } {
  if (names.length === 0) return { summary: null, title: null };
  return { summary: `Mest ${names[0]!.toLocaleLowerCase("sv")} och annat`.slice(0, 70), title: `Kortet med ${names[0]!.toLocaleLowerCase("sv")}`.slice(0, 40) };
}

function mockCategories(input: CategorizeThingsInput): CategorizeThingsResult {
  return {
    categories: input.names.map((name) => {
      const lower = name.toLocaleLowerCase("sv");
      return mockCategoryWords.find(([pattern]) => pattern.test(lower))?.[1] ?? "Övrigt";
    }),
  };
}

/**
 * mergeThings (Story 18.6) without a model: a thing of the new card and a kept
 * thing with the same name (the same text in lower case) are the same thing,
 * each in at most one pair.
 */
function mockMergePairs(input: MergeThingsInput): MergeThingsResult {
  const taken = new Set<number>();
  const pairs: MergeThingsResult["pairs"] = [];
  input.added.forEach((thing, added) => {
    const key = thing.name.toLocaleLowerCase("sv");
    const existing = input.existing.findIndex((other, index) => !taken.has(index) && other.name.toLocaleLowerCase("sv") === key);
    if (existing < 0) return;
    taken.add(existing);
    pairs.push({ added, existing });
  });
  return { pairs };
}

/**
 * matchOffers (Story 9.10) without a model: an offer is the ingredient whose
 * name is the offer's name or one of its words (compared in lower case).
 */
function mockOfferPairs(input: MatchOffersInput): MatchOffersResult {
  const names = input.ingredients.map((name) => name.toLocaleLowerCase("sv"));
  const pairs: MatchOffersResult["pairs"] = [];
  input.offers.forEach((offer, index) => {
    const words = offer.toLocaleLowerCase("sv").split(/[\s,]+/);
    const ingredient = names.findIndex((name) => name === offer.toLocaleLowerCase("sv") || words.includes(name));
    if (ingredient >= 0) pairs.push({ offer: index, ingredient });
  });
  return { pairs };
}

/** The error code a reserved pantry item asks for, if any. */
function suggestErrorFor(input: SuggestDishesInput, errors: Map<string, MockErrorCode>): MockErrorCode | undefined {
  for (const item of input.pantry) {
    const code = errors.get(normalizeInputText({ text: item.name }));
    if (code) return code;
  }
  return undefined;
}

/**
 * ideasNow (Story 25.4) without a model: a dip of the first two things at home, a sandwich that misses one thing, and
 * an idea that misses two (which the suggestions module drops), so every step of the check can be seen.
 */
function mockNowIdeas(input: NowIdeasInput): NowIdeasResult {
  const [first, second] = input.pantry.map((item) => item.name);
  const dip = second ? `${first} med lite ${second}` : `${first} som den är`;
  return {
    intro: "Det är tunt hemma, men du har det som behövs för några små saker. Det som legat längst går åt först.",
    ideas: [
      { name: "Enkel dipp", how: dip, why: "Använder det du har mest av.", kind: "sås", uses: second ? [first, second] : [first], missing: [] },
      { name: "Macka med pålägg", how: `${first} på en skiva surdegsbröd`, why: "Går fort när det är tomt i kylen.", kind: "mellanmål", uses: [first], missing: ["surdegsbröd"] },
      { name: "Festmiddag", how: `${first} med tryffel och saffran`, why: "Lite finare.", kind: "rätt", uses: [first], missing: ["tryffel", "saffran"] },
    ],
  };
}

/** Loads on first use and remembers a failure too. */
function lazily<T>(load: () => T): () => T | undefined {
  let loaded: { value: T } | { error: true } | undefined;
  return () => {
    if (!loaded) {
      try {
        loaded = { value: load() };
      } catch {
        loaded = { error: true };
      }
    }
    return "value" in loaded ? loaded.value : undefined;
  };
}

/** The most AI_MOCK_DELAY_MS may be (AD-14), in milliseconds. */
export const maxMockDelayMs = 30_000;

/**
 * Waits `ms`, or until `signal` aborts. True when the time passed: a call
 * that is stopped ("Avbryt", a job that was cancelled) gives up at once.
 */
function wait(ms: number, signal: AbortSignal): Promise<boolean> {
  if (ms <= 0) return Promise.resolve(!signal.aborted);
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const done = (passed: boolean) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(passed);
    };
    const onAbort = () => done(false);
    const timer = setTimeout(() => done(true), ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

const clampedDelay = (ms: number) => Math.min(Math.max(ms, 0), maxMockDelayMs);

export type MockOptions = {
  /**
   * Time every AI-förslag call and every recipe import takes (AI_MOCK_DELAY_MS,
   * Stories 12.4 and 12.6), so the queue and the job row can be tried in the
   * end-to-end tests. Story 12.5: also a photo the mock does not know (not one
   * of the cases, not a reserved image), for the reading and for the numbers
   * each, so the queue of photos can be seen; the photos of the cases answer
   * at once, so the other end-to-end tests stay quick.
   */
  delayMs?: number;
};

/**
 * Story 17.6: a call that answered counts as a call of the model "mock" with
 * no tokens, so the usage rows can be tried without a real model. It costs 0 kr.
 */
function countingCalls(service: AiService): AiService {
  const counted = <Args extends unknown[], T>(call: (...args: Args) => Promise<Result<T>>) =>
    async (...args: Args): Promise<Result<T>> => {
      const result = await call(...args);
      if (result.ok) await reportUsage({ model: "mock", inputTokens: 0, outputTokens: 0 });
      return result;
    };
  return {
    ...service,
    parseRecipe: counted(service.parseRecipe),
    suggestDishes: counted(service.suggestDishes),
    ideasNow: counted(service.ideasNow),
    analyzeImage: counted(service.analyzeImage),
    listThings: counted(service.listThings),
    locateThing: counted(service.locateThing),
    readShoppingList: counted(service.readShoppingList),
    readMenu: counted(service.readMenu),
    askThings: counted(service.askThings),
    mergeThings: counted(service.mergeThings),
    matchOffers: counted(service.matchOffers),
    planWeek: counted(service.planWeek),
    findRestaurantsWeb: counted(service.findRestaurantsWeb),
    thingSearchTerms: counted(service.thingSearchTerms),
    categorizeThings: counted(service.categorizeThings),
    explainDish: counted(service.explainDish),
    explainWorth: counted(service.explainWorth),
    readWords: counted(service.readWords),
    summarizeCard: counted(service.summarizeCard),
    suggestPhrases: counted(service.suggestPhrases),
    translateWords: counted(service.translateWords),
  };
}

export function createMockAiService(dir: string = defaultFixturesDir, options: MockOptions = {}): AiService {
  return countingCalls(createMockService(dir, options));
}

function createMockService(dir: string, { delayMs = 0 }: MockOptions): AiService {
  // Each loaded once, on first use; a failure is remembered too.
  const fixtures = lazily(() => loadFixtures(dir));
  const suggestFixtures = lazily(() => loadSuggestFixtures(dir));
  const analyzeFixtures = lazily(() => loadAnalyzeFixtures(dir));
  const thingsFixtures = lazily(() => loadThingsFixtures(dir));
  const listFixtures = lazily(() => loadListFixtures(dir));
  const menuFixtures = lazily(() => loadMenuFixtures(dir));
  // The suggest fixtures hold the reserved texts askThings fails on (a question that contains one).
  const askErrors = lazily(() => loadSuggestFixtures(dir).errors);

  /** The fixtures, or undefined (logged) when they cannot be read. */
  const logged = <T>(current: T | undefined) => {
    if (current === undefined) console.error("ai_unavailable", { reason: "fixtures" });
    return current;
  };

  return {
    async parseRecipe(input, signal) {
      if (!(await wait(Math.min(Math.max(delayMs, 0), maxMockDelayMs), signal))) return fail("ai_unavailable");
      const current = logged(fixtures());
      if (!current) return fail("ai_unavailable");
      const key = mockKey(input);
      const answer = key ? current.byKey.get(key) : undefined;
      if (answer && "code" in answer) return fail(answer.code);
      // structuredClone: callers may change the result without changing the fixture.
      return ok(structuredClone(answer ? answer.recipe : current.fallback));
    },
    async suggestDishes(input, signal) {
      if (!(await wait(clampedDelay(delayMs), signal))) return fail("ai_unavailable");
      const current = logged(suggestFixtures());
      if (!current) return fail("ai_unavailable");
      const code = suggestErrorFor(input, current.errors);
      if (code) return fail(code);
      // Offers given: the answer built around them (Story 9.5), never an avoided title.
      if (input.offers && input.offers.length > 0 && current.offersSet) {
        const taken = new Set(input.avoidTitles.map(normalizeTitle));
        return current.offersSet.every((recipe) => !taken.has(normalizeTitle(recipe.title)))
          ? ok(structuredClone(current.offersSet).map(({ friend, ...recipe }) => (input.friendly ? { ...recipe, friend } : recipe)))
          : fail("ai_invalid");
      }
      // Old items given (Story 16.13): the answer that uses them, never an avoided title.
      if (input.oldItems && input.oldItems.length > 0 && current.oldSet) {
        const taken = new Set(input.avoidTitles.map(normalizeTitle));
        if (current.oldSet.every((recipe) => !taken.has(normalizeTitle(recipe.title)))) return ok(structuredClone(current.oldSet));
      }
      // Like a model held to avoidTitles: the first set without one of them.
      const avoided = new Set(input.avoidTitles.map(normalizeTitle));
      const set = current.sets.find((recipes) => recipes.every((recipe) => !avoided.has(normalizeTitle(recipe.title))));
      return set ? ok(structuredClone(set)) : fail("ai_invalid");
    },
    async ideasNow(input, signal) {
      if (!(await wait(clampedDelay(delayMs), signal))) return fail("ai_unavailable");
      const current = logged(suggestFixtures());
      if (!current) return fail("ai_unavailable");
      const code = suggestErrorFor({ pantry: input.pantry, avoidTitles: [] }, current.errors);
      if (code) return fail(code);
      return ok(mockNowIdeas(input));
    },
    async analyzeImage(input, signal, options) {
      if (signal.aborted) return fail("ai_unavailable");
      const current = logged(analyzeFixtures());
      if (!current) return fail("ai_unavailable");
      const answer = current.byKey.get(sha256(input.image.data));
      if (answer && "code" in answer) return fail(answer.code);
      const { items, repeated } = answer ?? current.fallback;
      // Like the port, an item is kept where the photo was taken.
      const kept = items.map((item) => ({ ...structuredClone(item), hint: { ...item.hint, location: input.place } }));
      const total = clampedDelay(delayMs);
      if (options?.onItems && total > 0 && !answer) {
        // Kylfoto C: like a model that streams, the items come one after another over the delay, so a reading can be
        // seen in progress; the last step is the time the model takes to finish.
        const step = total / (kept.length + 1);
        for (let count = 1; count <= kept.length; count++) {
          if (!(await wait(step, signal))) return fail("ai_unavailable");
          options.onItems(structuredClone(kept.slice(0, count)));
        }
        if (!(await wait(step, signal))) return fail("ai_unavailable");
      } else if (!answer && !(await wait(total, signal))) {
        return fail("ai_unavailable");
      }
      return ok({ items: kept, invalid: 0, repeated });
    },
    async listThings(input, signal) {
      if (signal.aborted) return fail("ai_unavailable");
      const current = logged(thingsFixtures());
      if (!current) return fail("ai_unavailable");
      const code = current.errors.get(sha256(input.image.data));
      // A photo the mock does not know takes the delay, so a reading can be seen in progress.
      if (!code && !(await wait(clampedDelay(delayMs), signal))) return fail("ai_unavailable");
      if (code) return fail(code);
      // Värdetips is only answered when it was asked for.
      const answer = structuredClone(current.answer);
      if (!input.worth) answer.things = answer.things.map((thing) => ({ ...thing, worth: null }));
      return ok({ ...answer, invalid: 0, trimmed: 0 });
    },
    async readShoppingList(input, signal) {
      if (signal.aborted) return fail("ai_unavailable");
      const current = logged(listFixtures());
      if (!current) return fail("ai_unavailable");
      const code = current.errors.get(sha256(input.image.data));
      // A photo the mock does not know takes the delay, so a reading can be seen in progress.
      if (!code && !(await wait(clampedDelay(delayMs), signal))) return fail("ai_unavailable");
      if (code) return fail(code);
      return ok(structuredClone(current.answer));
    },
    async readMenu(input, signal, options) {
      if (signal.aborted) return fail("ai_unavailable");
      const current = logged(menuFixtures());
      if (!current) return fail("ai_unavailable");
      // The first photo decides: a reserved image there gives its code.
      const code = current.errors.get(sha256(input.images[0]?.data ?? new Uint8Array(0)));
      if (!code && !(await wait(clampedDelay(delayMs), signal))) return fail("ai_unavailable");
      if (code) return fail(code);
      const quality = input.quality ?? "standard";
      // Tolka menyn with several photos: a later page that is a reserved image is a page that could not be read, so
      // the rest is read all the same (as a model does); the fixture's dishes are the one list of the whole menu.
      const unreadable = input.images.flatMap((image, index) => (index > 0 && current.errors.has(sha256(image.data)) ? [index + 1] : []));
      const menu = { ...structuredClone(current.answer), olasbara_sidor: unreadable };
      // A live reading in the mock: the dishes come together once the delay has passed (a real model sends them one by one).
      options?.onMenu?.({ stage: "reading", quality, escalated: false });
      options?.onMenu?.({ stage: "language", sprak: menu.sprak, symbol: menu.valutasymbol_pa_menyn });
      options?.onMenu?.({ stage: "dishes", dishes: menu.ratter, sprak: menu.sprak, symbol: menu.valutasymbol_pa_menyn });
      return ok({ menu, quality, escalated: false });
    },
    async locateThing(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const current = logged(thingsFixtures());
      const errors = logged(askErrors());
      if (!current || !errors) return fail("ai_unavailable");
      // A name that holds a reserved text fails with its code, so "AI svarar inte" can be tried.
      const name = normalizeInputText({ text: input.name });
      for (const [text, code] of errors) if (name.includes(text)) return fail(code);
      return ok(mockLocatedBox(input, current.answer.things));
    },
    async askThings(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const errors = logged(askErrors());
      if (!errors) return fail("ai_unavailable");
      const question = normalizeInputText({ text: input.question });
      for (const [text, code] of errors) if (question.includes(text)) return fail(code);
      return ok(mockAskAnswer(input));
    },
    async mergeThings(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      return ok(mockMergePairs(input));
    },
    async matchOffers(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      return ok(mockOfferPairs(input));
    },
    async planWeek(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      // Deterministic: the first dishes of the list on the open days, in order.
      const picks = input.openDays.slice(0, input.recipes.length).map((dayIndex, index) => ({ dayIndex, recipeId: input.recipes[index]?.id ?? "", reasons: [] }));
      return ok({ picks, quality: input.quality ?? "standard" });
    },
    async findRestaurantsWeb(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      // Deterministic and offline: two invented places, each citing an invented page that the "search" returned.
      const sourceUrls = ["https://mock.example/restauranger/salvia", "https://mock.example/restauranger/fyrvaktaren"];
      const suggestions = [
        { name: "Mock Trattoria Salvia", area: input.place, website: "https://mock.example/", why: [{ text: "Har vegetariska pastarätter enligt sidan", sourceUrl: sourceUrls[0] }], menu: { text: "Pasta al pomodoro 135 kr\nPizza margherita 125 kr", sourceUrl: sourceUrls[0] }, address: { text: "Exempelgatan 4", sourceUrl: sourceUrls[0] }, hours: { text: "Måndag till fredag 11-21", sourceUrl: sourceUrls[0] }, rating: { value: 4.3, scale: 5, count: 120, sourceName: "mock.example", sourceUrl: sourceUrls[0], quote: "4,3 av 5, 120 omdömen" }, warnings: [] },
        { name: "Mock Bistro Fyrvaktaren", area: null, website: null, why: [{ text: "Husmanskost enligt sidan", sourceUrl: sourceUrls[1] }], menu: null, address: null, hours: null, rating: null, warnings: [] },
      ];
      return ok({ suggestions, sourceUrls, searches: 1, inputTokens: 0, outputTokens: 0, quality: input.quality ?? "standard" });
    },
    async thingSearchTerms(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const errors = logged(askErrors());
      if (!errors) return fail("ai_unavailable");
      const question = normalizeInputText({ text: input.question });
      for (const [text, code] of errors) if (question.includes(text)) return fail(code);
      return ok(mockSearchTerms(input));
    },
    async categorizeThings(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const errors = logged(askErrors());
      if (!errors) return fail("ai_unavailable");
      // A name that holds a reserved text fails with its code, so "AI svarar inte" can be tried.
      const names = normalizeInputText({ text: input.names.join(" ") });
      for (const [text, code] of errors) if (names.includes(text)) return fail(code);
      return ok(mockCategories(input));
    },
    async explainDish(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const errors = logged(askErrors());
      if (!errors) return fail("ai_unavailable");
      // A name that holds a reserved text fails with its code, so "AI svarar inte" can be tried.
      const name = normalizeInputText({ text: input.name });
      for (const [text, code] of errors) if (name.includes(text)) return fail(code);
      return ok(mockDishExplanation(input));
    },
    async explainWorth(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const errors = logged(askErrors());
      if (!errors) return fail("ai_unavailable");
      // A name that holds a reserved text fails with its code, so "AI svarar inte" can be tried.
      const name = normalizeInputText({ text: input.name });
      for (const [text, code] of errors) if (name.includes(text)) return fail(code);
      return ok(mockWorthExplanation(input));
    },
    async readWords(_input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      return ok({ words: structuredClone(mockWords) });
    },
    async suggestPhrases(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const known = new Set(input.known.map(phraseKey));
      const pool = input.kind === "words" ? mockNewWords : mockNewPhrases;
      return ok({ items: structuredClone(pool.filter((item) => !known.has(phraseKey(item.swedish)))).slice(0, input.count ?? 10) });
    },
    async translateWords(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      // Every name gets a made-up but recognisable text in each language, so the card that comes of it can be tried.
      return ok({ items: input.names.map((name) => ({ swedish: name, words: { en: `${name} (en)`, es: `${name} (es)`, de: `${name} (de)`, fr: `${name} (fr)` } })) });
    },
    async summarizeCard(input, signal) {
      if (!(await wait(clampedDelay(Math.min(delayMs, 1_000)), signal))) return fail("ai_unavailable");
      const errors = logged(askErrors());
      if (!errors) return fail("ai_unavailable");
      const joined = normalizeInputText({ text: input.names.join(" ") });
      for (const [text, code] of errors) if (joined.includes(text)) return fail(code);
      return ok(mockCardSummary(input.names));
    },
    // Story 12.2: the mock is never cold, so there is nothing to wake.
    warmUpKey() {
      return null;
    },
    async warmUp() {
      return { outcome: "skipped", reason: "provider" };
    },
  };
}
