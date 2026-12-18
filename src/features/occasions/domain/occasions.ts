import { type Category, displayCategory, formatQuantity, type Section, type Unit } from "@/features/catalog";
import { factorText, scaleFactor } from "@/features/recipes";
import type { DishKind } from "@/lib/dish-kind";

// Högtider (Tillval): a plan for a feast that is not tied to the days of a week: Julbordet, Påskbordet, Midsommar. It is
// started, planned over weeks (recipes put on the parts of the table, with the portions per guest), paused and taken up
// again, locked when it is time, and gives its own shopping list and a list of what to cook when. Etapp 1 keeps it on this
// device (see storage); the recipes are the household's own. Pure, so it is tested without a browser.

export type Course = "kallt" | "varmt" | "tillbehor" | "dessert" | "godis" | "forratt" | "potatis" | "grillat" | "tilltugg" | "kraftor";

/** The parts of a table: its name, and how much of a recipe one guest has by default (a portion of the recipe per guest). */
export const courses: Record<Course, { emoji: string; label: string; perGuest: number }> = {
  kallt: { emoji: "🐟", label: "Sill och kallt", perGuest: 0.4 },
  varmt: { emoji: "🍖", label: "Varmt", perGuest: 0.5 },
  tillbehor: { emoji: "🥔", label: "Tillbehör", perGuest: 0.4 },
  dessert: { emoji: "🍰", label: "Dessert", perGuest: 0.5 },
  godis: { emoji: "🍬", label: "Godis och sött", perGuest: 0.25 },
  forratt: { emoji: "🥗", label: "Förrätt", perGuest: 0.5 },
  potatis: { emoji: "🥔", label: "Potatis och tillbehör", perGuest: 0.5 },
  grillat: { emoji: "🔥", label: "Grillat", perGuest: 0.5 },
  tilltugg: { emoji: "🥂", label: "Tilltugg", perGuest: 0.25 },
  kraftor: { emoji: "🦞", label: "Kräftor och bröd", perGuest: 1 },
};

export type OccasionType = "jul" | "nyar" | "pask" | "midsommar" | "kraftskiva" | "egen";

export type OccasionKind = { id: OccasionType; emoji: string; label: string; name: string; courses: readonly Course[] };

/** The usual feasts, and "Eget tillfälle" for the rest. */
export const occasionKinds: readonly OccasionKind[] = [
  { id: "jul", emoji: "🎄", label: "Jul", name: "Julbordet", courses: ["kallt", "varmt", "tillbehor", "dessert", "godis"] },
  { id: "nyar", emoji: "🎆", label: "Nyår", name: "Nyårsmiddagen", courses: ["tilltugg", "forratt", "varmt", "dessert"] },
  { id: "pask", emoji: "🐣", label: "Påsk", name: "Påskbordet", courses: ["kallt", "varmt", "tillbehor", "dessert"] },
  { id: "midsommar", emoji: "🌼", label: "Midsommar", name: "Midsommarbordet", courses: ["kallt", "potatis", "grillat", "dessert"] },
  { id: "kraftskiva", emoji: "🦞", label: "Kräftskiva", name: "Kräftskivan", courses: ["kraftor", "tillbehor", "dessert"] },
  { id: "egen", emoji: "🎉", label: "Eget tillfälle", name: "Festen", courses: ["forratt", "varmt", "tillbehor", "dessert"] },
];

export const kindOf = (type: OccasionType): OccasionKind => occasionKinds.find((entry) => entry.id === type) ?? occasionKinds[occasionKinds.length - 1]!;

export type OccasionStatus = "planning" | "paused" | "locked" | "archived";

export const statusLabels: Record<OccasionStatus, string> = { planning: "Planeras", paused: "Pausad", locked: "Låst", archived: "Arkiverad" };

/** Under way: planned or locked. A paused one is set aside for now and an archived one is done; neither is shown as under way. */
export const isActive = (occasion: Pick<Occasion, "status">) => occasion.status === "planning" || occasion.status === "locked";

/** One recipe on the table. The title is kept, so the list survives a recipe that is removed. */
export type OccasionDish = {
  id: string;
  /** The recipe, or `null` once it has been removed (the title stays). */
  recipeId: string | null;
  title: string;
  course: Course;
  /** Portions of the recipe per guest. */
  perGuest: number;
  /** Days before the feast it is made (0 = the day itself). */
  prepDays: number;
};

export type Occasion = {
  id: string;
  type: OccasionType;
  name: string;
  /** The day of the feast, `YYYY-MM-DD`, or `null` when not decided. */
  date: string | null;
  guests: number;
  status: OccasionStatus;
  dishes: OccasionDish[];
  /** The keys of the shopping list lines that are ticked. */
  checked: string[];
  createdAt: string;
};

export const maxOccasions = 20;
export const maxDishes = 80;
export const maxGuests = 200;
export const perGuestChoices = [0.25, 0.5, 0.75, 1, 1.5, 2] as const;
export const prepDayChoices = [0, 1, 2, 3, 7] as const;

/** A new id, always a uuid: the database keeps the occasions and their dishes under it. */
export const newId = (): string =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = Math.floor(Math.random() * 16);
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });

export const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

// Dates ----------------------------------------------------------------------------------------------------------------

const iso = (year: number, month: number, day: number) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
const toUtc = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
};
const fromUtc = (ms: number) => {
  const d = new Date(ms);
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};

export const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUtc(toUtc(value)) === value;

/** Easter Sunday of `year` (the Gregorian computus). */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(year, month, day);
}

const weekday = (date: string) => new Date(toUtc(date)).getUTCDay();

/** The day of the feast in `year`: Julafton, Nyårsafton, Påskafton, Midsommarafton (the Friday 19–25 June), the second Friday of August for Kräftskiva. */
export function dateOfFeast(type: OccasionType, year: number): string | null {
  switch (type) {
    case "jul":
      return iso(year, 12, 24);
    case "nyar":
      return iso(year, 12, 31);
    case "pask":
      return fromUtc(toUtc(easterSunday(year)) - 86_400_000);
    case "midsommar": {
      for (let day = 19; day <= 25; day += 1) if (weekday(iso(year, 6, day)) === 5) return iso(year, 6, day);
      return null;
    }
    case "kraftskiva": {
      let fridays = 0;
      for (let day = 1; day <= 31; day += 1) if (weekday(iso(year, 8, day)) === 5 && (fridays += 1) === 2) return iso(year, 8, day);
      return null;
    }
    default:
      return null;
  }
}

/** The next day of the feast on or after `today` (`YYYY-MM-DD`); `null` for "Eget tillfälle". */
export function suggestedDate(type: OccasionType, today: string): string | null {
  const year = Number(today.slice(0, 4));
  const this_ = dateOfFeast(type, year);
  if (this_ !== null && this_ >= today) return this_;
  return dateOfFeast(type, year + 1);
}

export const daysUntil = (date: string, today: string) => Math.round((toUtc(date) - toUtc(today)) / 86_400_000);

/** "om 6 dagar", "i morgon", "idag", "för 2 dagar sedan". */
export function untilText(date: string | null, today: string): string {
  if (date === null) return "Inget datum än";
  const days = daysUntil(date, today);
  if (days === 0) return "idag";
  if (days === 1) return "i morgon";
  if (days === -1) return "i går";
  return days > 0 ? `om ${days} dagar` : `för ${-days} dagar sedan`;
}

const weekdays = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
const months = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

/** "fredag 20 december". */
export function dateText(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${weekdays[weekday(date)]} ${d} ${months[m! - 1]}`;
}

/** Today as `YYYY-MM-DD` in the local time of this device. */
export function todayText(now: Date = new Date()): string {
  return iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// The occasion ---------------------------------------------------------------------------------------------------------

export function newOccasion(input: { type: OccasionType; name?: string; date: string | null; guests: number; now?: Date }): Occasion {
  const kind = kindOf(input.type);
  return {
    id: newId(),
    type: input.type,
    name: cleanName(input.name ?? "", kind.name),
    date: input.date !== null && isDate(input.date) ? input.date : null,
    guests: clampGuests(input.guests),
    status: "planning",
    dishes: [],
    checked: [],
    createdAt: (input.now ?? new Date()).toISOString(),
  };
}

export const clampGuests = (guests: number) => (Number.isFinite(guests) ? Math.min(maxGuests, Math.max(1, Math.round(guests))) : 1);

export function cleanName(text: string, fallback: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned === "" ? fallback : [...cleaned].slice(0, 40).join("");
}

/**
 * A copy to plan again: the same feast with the same dishes, amounts and guests, a day a year later (or the feast's next day
 * when the old one has no day or the year later is already past), nothing ticked, planned again. Dishes get new ids.
 */
export function copyOccasion(source: Occasion, today: string, now: Date = new Date()): Occasion {
  const yearLater = source.date !== null ? `${Number(source.date.slice(0, 4)) + 1}${source.date.slice(4)}` : null;
  const date = yearLater !== null && isDate(yearLater) && yearLater >= today ? yearLater : suggestedDate(source.type, today);
  return {
    ...source,
    id: newId(),
    date,
    status: "planning",
    dishes: source.dishes.map((dish) => ({ ...dish, id: newId() })),
    checked: [],
    createdAt: now.toISOString(),
  };
}

/** Open for change: planned or paused (a paused one is changed by taking it up again), never a locked one. */
export const isEditable = (occasion: Occasion) => occasion.status !== "locked" && occasion.status !== "archived";

/** The recipe put on a part of the table, with that part's usual amount per guest. */
export function withDish(occasion: Occasion, recipe: { id: string; title: string }, course: Course): Occasion {
  if (occasion.dishes.length >= maxDishes) return occasion;
  const dish: OccasionDish = { id: newId(), recipeId: recipe.id, title: recipe.title, course, perGuest: courses[course].perGuest, prepDays: course === "godis" || course === "dessert" ? 1 : 0 };
  return { ...occasion, dishes: [...occasion.dishes, dish] };
}

export const withoutDish = (occasion: Occasion, dishId: string): Occasion => ({ ...occasion, dishes: occasion.dishes.filter((dish) => dish.id !== dishId) });

export const changeDish = (occasion: Occasion, dishId: string, change: Partial<Pick<OccasionDish, "perGuest" | "prepDays" | "course">>): Occasion => ({
  ...occasion,
  dishes: occasion.dishes.map((dish) => (dish.id === dishId ? { ...dish, ...change } : dish)),
});

/** The dishes of a part of the table, in the order they were put there. */
export const dishesOf = (occasion: Occasion, course: Course) => occasion.dishes.filter((dish) => dish.course === course);

/** The portions of a dish for the guests: guests times the amount per guest, at least one. */
export const portionsOf = (occasion: Occasion, dish: OccasionDish) => Math.max(1, Math.round(occasion.guests * dish.perGuest));

/** "6 portioner" or "× 1,5". */
export const portionsText = (occasion: Occasion, dish: OccasionDish) => {
  const portions = portionsOf(occasion, dish);
  return `${portions} ${portions === 1 ? "portion" : "portioner"}`;
};

// Advice on the amounts ---------------------------------------------------------------------------------------------------

const keepsWords = ["köttbullar", "skinka", "sill", "gravad", "rimmad", "revbensspjäll", "leverpastej", "rödkål", "sylt", "knäck", "kaka", "kakor", "pepparkak", "godis", "choklad", "ost", "korv", "prinskorv", "lax", "pastej", "inlagd", "saft"];
const freshWords = ["sallad", "sås", "gräddfil", "hollandaise", "tartar", "toast", "soufflé", "gratäng", "fräst", "stekt", "kräft", "räkor", "skaldjur", "mousse", "glass", "vispad", "grädde", "fisk"];

/** A dish that keeps well, so extra can be saved for the day after ("köttbullar", "skinka", "sill", sweets). */
export const keepsWell = (dish: Pick<OccasionDish, "title">) => keepsWords.some((word) => dish.title.toLowerCase().includes(word)) && !spoilsFast(dish);

/** A dish that is best eaten at once, so it should not be bought for much more than the guests will eat. */
export const spoilsFast = (dish: Pick<OccasionDish, "title">) => freshWords.some((word) => dish.title.toLowerCase().includes(word)) && !keepsWords.some((word) => dish.title.toLowerCase().includes(word));

/** More than this per guest of one part of the table (all its dishes together) is a lot; food is thrown away. */
export const manyPerGuest = 1.5;

/** What the guests are served of a part of the table, per guest, all its dishes together. */
export const perGuestOfCourse = (occasion: Occasion, course: Course) => dishesOf(occasion, course).reduce((sum, dish) => sum + dish.perGuest, 0);

/** A warning when a part of the table adds up to much more than the guests eat, or `null`. */
export function courseWarning(occasion: Occasion, course: Course): string | null {
  const total = perGuestOfCourse(occasion, course);
  if (total <= manyPerGuest) return null;
  const portions = Math.round(total * occasion.guests);
  return `${courses[course].label} blir ${portions} portioner för ${occasion.guests} gäster (${String(Math.round(total * 100) / 100).replace(".", ",")} per gäst). Det är mycket: minska en rätt så blir det inte mat över.`;
}

/**
 * A tip for a dish, or `null`: a dish that keeps can be made larger to be saved for the day after; one that is best eaten at
 * once should not be bought for much more than the guests will eat, with several other dishes on the table.
 */
export function dishAdvice(occasion: Occasion, dish: OccasionDish): { kind: "keeps" | "fresh"; text: string } | null {
  if (keepsWell(dish) && dish.perGuest < 1) return { kind: "keeps", text: "Håller sig bra. Vill alla ha mer, öka mängden: resten kan sparas till dagen efter." };
  const others = occasion.dishes.length - 1;
  if (spoilsFast(dish) && dish.perGuest >= 1 && others >= 3) return { kind: "fresh", text: "Smakar bäst direkt. Med så många andra rätter blir det lätt över: köp inte för mycket." };
  return null;
}

// Calories ---------------------------------------------------------------------------------------------------------------

/**
 * What each guest gets if everything is eaten: the kcal of a portion of each dish times the amount per guest, added up.
 * `kcalById` is the kcal per portion of a recipe (`null` when it cannot be counted reliably). `known` is how many dishes are
 * in the figure and `missing` how many are left out, so the text can say it is about.
 */
export function kcalPerGuest(occasion: Occasion, kcalById: Readonly<Record<string, number | null>>): { kcal: number; known: number; missing: number } {
  let kcal = 0;
  let known = 0;
  let missing = 0;
  for (const dish of occasion.dishes) {
    const perPortion = dish.recipeId ? kcalById[dish.recipeId] : null;
    if (typeof perPortion === "number") {
      kcal += perPortion * dish.perGuest;
      known += 1;
    } else missing += 1;
  }
  return { kcal: Math.round(kcal / 10) * 10, known, missing };
}

// Which recipes fit which feast -----------------------------------------------------------------------------------------

const seasonWords: Record<Exclude<OccasionType, "egen">, readonly string[]> = {
  jul: ["jul", "skinka", "grisfötter", "lutfisk", "janssons", "rödkål", "risgrynsgröt", "ris à la malta", "pepparkak", "knäck", "saffran", "glögg", "lussekatt", "julkorv", "prinskorv", "revbensspjäll", "sill", "inlagd", "köttbullar", "gravad lax", "leverpastej", "ugnsbakad"],
  nyar: ["nyår", "champagne", "tårta", "hummer", "pyttipanna", "oxfilé", "gravad lax", "toast skagen"],
  pask: ["påsk", "ägg", "lamm", "gubbröra", "sill", "gravad lax", "janssons", "ansjovis", "kalkon"],
  midsommar: ["midsommar", "sill", "sillsallad", "matjes", "nypotatis", "jordgubb", "gräddfil", "gravad lax", "rimmad lax", "röra", "dill", "västerbottenpaj", "rabarber", "gräslök"],
  kraftskiva: ["kräft", "västerbottenpaj", "dill", "hårt bröd", "kräftskiva", "rödlök", "gräslök"],
};

/** Whether a recipe's title looks like it belongs to the feast: used to put those first, never to hide any. */
export function fitsFeast(type: OccasionType, title: string): boolean {
  if (type === "egen") return false;
  const lower = title.toLowerCase();
  return seasonWords[type].some((word) => lower.includes(word));
}

const courseWords: Record<Course, readonly string[]> = {
  kallt: ["sill", "gravad", "rimmad", "lax", "matjes", "ansjovis", "röra", "inlagd", "ägg", "sallad", "paté", "pastej"],
  varmt: ["skinka", "köttbullar", "revbensspjäll", "prinskorv", "korv", "lamm", "kalkon", "lutfisk", "oxfilé", "kyckling", "fläsk", "stek", "biff", "gryta", "lax", "ugnsbakad"],
  tillbehor: ["potatis", "gratäng", "janssons", "rödkål", "kål", "sallad", "gröt", "rotfrukt", "bröd", "sås", "stuvad", "grönsak"],
  potatis: ["potatis", "gratäng", "janssons", "rödkål", "kål", "sallad", "sås", "stuvad", "grönsak"],
  dessert: ["kaka", "tårta", "mousse", "pannacotta", "glass", "paj", "pudding", "gröt", "kräm", "kolasås", "rabarber", "jordgubb", "dessert", "ris à la malta", "äppelkaka", "saffranspannkaka"],
  godis: ["knäck", "kola", "choklad", "konfekt", "fudge", "pepparkak", "toffee", "marsipan", "polkagris", "kakor", "lussekatt", "godis", "brända mandlar"],
  forratt: ["toast", "soppa", "sallad", "carpaccio", "paté", "förrätt", "skagen", "tartar"],
  grillat: ["grill", "spett", "bbq", "burgare", "hamburgare", "bränd", "revben", "korv", "kotlett", "entrecôte"],
  tilltugg: ["dip", "ost", "canapé", "tapas", "nötter", "chips", "blinis", "paj", "pizza", "tilltugg", "snacks"],
  kraftor: ["kräft", "kräftor", "västerbotten", "paj", "bröd"],
};

/** A title that looks like it belongs to a part of the table ("Köttbullar": Varmt), for the tips when a dish is added. */
export function fitsCourse(course: Course, title: string): boolean {
  const lower = title.toLowerCase();
  return courseWords[course].some((word) => lower.includes(word));
}

/** How well a recipe suits a part of a feast: 3 for both, 2 for the feast, 1 for the part of the table, 0 for neither. */
export const suggestionScore = (type: OccasionType, course: Course | null, title: string): number =>
  (fitsFeast(type, title) ? 2 : 0) + (course !== null && fitsCourse(course, title) ? 1 : 0);

/** The feasts a title looks like it belongs to ("Sillsallad": jul, påsk, midsommar), for a chip. */
export function feastsOf(title: string): OccasionType[] {
  return occasionKinds.filter((kind) => kind.id !== "egen" && fitsFeast(kind.id, title)).map((kind) => kind.id);
}

// The shopping list ----------------------------------------------------------------------------------------------------

/** A recipe as far as the list needs it (a row of the recipe library). */
export type ListRecipe = {
  id: string;
  title: string;
  /** The recipe's own photo, or `null` for a drawing of the dish. */
  imageUrl?: string | null;
  /** The kind of dish drawn without a photo. */
  dish?: DishKind;
  originalServings: number;
  lines: readonly { ingredientId: string | null; amount: number | null; unit: Unit | null; isVague: boolean; originalText: string }[];
};

export type ListLine = {
  key: string;
  /** The ingredient, or the written line when the recipe line has no catalog ingredient. */
  label: string;
  /** The amount and unit as written ("1,5 kg"), or `null` for "efter smak" and for an unlinked line. */
  amount: string | null;
  /** The dishes it is for. */
  from: string[];
  checked: boolean;
  /** The category it is under in the list, as in the household's shopping list (Frukt & grönt, Mejeri & ägg, ...). */
  category: Category;
  /** An item the household added itself, not one of the dishes'. */
  own?: boolean;
};

const roundAmount = (amount: number) => Math.round(amount * 100) / 100;

/**
 * What to buy for the dishes of the occasion: each recipe's lines scaled to the portions the guests have, the same
 * ingredient in the same unit added together, a vague line ("salt efter smak") once. A line with no catalog ingredient is
 * kept as written, with how much it is scaled ("× 2"), since it cannot be added to another. Ticked lines last.
 */
export function shoppingList(
  occasion: Occasion,
  recipes: ReadonlyMap<string, ListRecipe>,
  names: Readonly<Record<string, string>>,
  sections: Readonly<Record<string, Section>> = {},
): { lines: ListLine[]; missing: string[] } {
  const sums = new Map<string, { label: string; amount: number | null; unit: Unit | null; from: Set<string>; section: Section }>();
  const loose: ListLine[] = [];
  const missing: string[] = [];
  for (const dish of occasion.dishes) {
    const recipe = dish.recipeId === null ? undefined : recipes.get(dish.recipeId);
    if (!recipe) {
      missing.push(dish.title);
      continue;
    }
    const factor = scaleFactor(portionsOf(occasion, dish), recipe.originalServings);
    for (const line of recipe.lines) {
      if (line.ingredientId === null) {
        const key = `t:${dish.id}:${line.originalText}`;
        loose.push({ key, label: line.originalText, amount: factor === 1 ? null : factorText(factor), from: [dish.title], checked: occasion.checked.includes(key), category: displayCategory("Övrigt", line.originalText) });
        continue;
      }
      const vague = line.isVague || line.amount === null;
      const unit = vague ? null : (line.unit ?? "st");
      const key = `i:${line.ingredientId}:${unit ?? "-"}`;
      const have = sums.get(key) ?? { label: names[line.ingredientId] ?? line.originalText, amount: vague ? null : 0, unit, from: new Set<string>(), section: sections[line.ingredientId] ?? ("Övrigt" as Section) };
      if (!vague && have.amount !== null) have.amount += (line.amount ?? 0) * factor;
      have.from.add(dish.title);
      sums.set(key, have);
    }
  }
  const lines: ListLine[] = [
    ...[...sums.entries()].map(([key, sum]) => ({
      key,
      label: sum.label,
      amount: sum.amount === null ? null : formatQuantity(roundAmount(sum.amount), sum.unit ?? "st"),
      from: [...sum.from],
      checked: occasion.checked.includes(key),
      category: displayCategory(sum.section, sum.label),
    })),
    ...loose,
  ];
  const removed = removedKeys(occasion);
  const shown = lines.filter((line) => !removed.has(line.key));
  for (const item of ownItems(occasion)) {
    const key = ownKey(item.id);
    shown.push({ key, label: item.label, amount: null, from: ["Egen vara"], checked: occasion.checked.includes(key), category: displayCategory("Övrigt", item.label), own: true });
  }
  shown.sort((a, b) => Number(a.checked) - Number(b.checked) || a.label.localeCompare(b.label, "sv"));
  return { lines: shown, missing };
}

// Own items and removed lines are kept among the ticked lines (occasion_check), as keys with a prefix, so they are shared by
// the household and saved like a tick, with nothing more in the database: `own:<id>:<label>` is an item of the household's own,
// `rm:<line key>` a line taken off the list. A ticked own item is `own:<id>` in the ticked lines.

export const maxOwnItems = 100;
export const maxOwnLabelChars = 60;

export const ownKey = (id: string) => `own:${id}`;

/** The items the household added to this list. */
export function ownItems(occasion: Occasion): { id: string; label: string }[] {
  return occasion.checked.flatMap((entry) => {
    const match = /^own:([^:]+):(.+)$/.exec(entry);
    return match ? [{ id: match[1]!, label: match[2]! }] : [];
  });
}

/** The keys of the lines taken off the list. */
export const removedKeys = (occasion: Occasion): Set<string> => new Set(occasion.checked.flatMap((entry) => (entry.startsWith("rm:") ? [entry.slice(3)] : [])));

/** An own item added: its label as one short line (cut, single spaces); nothing for an empty one or when there are too many. */
export function withOwnItem(occasion: Occasion, text: string): Occasion {
  const label = [...text.replace(/\s+/g, " ").trim()].slice(0, maxOwnLabelChars).join("");
  if (label === "" || ownItems(occasion).length >= maxOwnItems) return occasion;
  return { ...occasion, checked: [...occasion.checked, `own:${newId()}:${label}`] };
}

/** A line taken off the list: an own item is removed altogether, a line from the dishes is hidden (it comes back with `restoreLines`). Its tick goes too. */
export function withoutLine(occasion: Occasion, key: string): Occasion {
  const own = key.startsWith("own:");
  const checked = occasion.checked.filter((entry) => entry !== key && !(own && entry.startsWith(`${key}:`)));
  return { ...occasion, checked: own ? checked : [...checked, `rm:${key}`] };
}

/** The lines that were ticked taken off the list (the shopping is done), as `withoutLine` each. */
export const withoutTicked = (occasion: Occasion, keys: readonly string[]): Occasion => keys.reduce(withoutLine, occasion);

/** What is ticked: every kept entry that is neither an own item nor a hidden line. */
const isTick = (entry: string) => !entry.startsWith("rm:") && !/^own:[^:]+:.+/.test(entry);
export const hasTicks = (occasion: Occasion) => occasion.checked.some(isTick);
/** Nothing ticked any more; own items and hidden lines stay. */
export const withoutTicks = (occasion: Occasion): Occasion => ({ ...occasion, checked: occasion.checked.filter((entry) => !isTick(entry)) });

/** Every hidden line back on the list. */
export const restoreLines = (occasion: Occasion): Occasion => ({ ...occasion, checked: occasion.checked.filter((entry) => !entry.startsWith("rm:")) });

export const toggleChecked = (occasion: Occasion, key: string): Occasion => ({
  ...occasion,
  checked: occasion.checked.includes(key) ? occasion.checked.filter((entry) => entry !== key) : [...occasion.checked, key],
});

// What to cook when -----------------------------------------------------------------------------------------------------

export type PrepDay = { days: number; date: string | null; dishes: OccasionDish[] };

/** The dishes by the day they are made, the earliest first: `prepDays` before the feast, with the date when the feast has one. */
export function prepPlan(occasion: Occasion): PrepDay[] {
  const byDays = new Map<number, OccasionDish[]>();
  for (const dish of occasion.dishes) byDays.set(dish.prepDays, [...(byDays.get(dish.prepDays) ?? []), dish]);
  return [...byDays.entries()]
    .sort(([a], [b]) => b - a)
    .map(([days, dishes]) => ({ days, date: occasion.date === null ? null : fromUtc(toUtc(occasion.date) - days * 86_400_000), dishes }));
}

export const prepDaysText = (days: number) => (days === 0 ? "Samma dag" : days === 1 ? "1 dag före" : `${days} dagar före`);

// Kept on this device ---------------------------------------------------------------------------------------------------

export const occasionsStorageKey = "livskoll-occasions-v1";

const isCourse = (value: unknown): value is Course => typeof value === "string" && value in courses;
const isType = (value: unknown): value is OccasionType => occasionKinds.some((kind) => kind.id === value);

function readDish(value: unknown): OccasionDish | null {
  if (typeof value !== "object" || value === null) return null;
  const dish = value as Record<string, unknown>;
  if (typeof dish.id !== "string" || !(dish.recipeId === null || typeof dish.recipeId === "string") || typeof dish.title !== "string" || !isCourse(dish.course)) return null;
  const perGuest = typeof dish.perGuest === "number" && dish.perGuest > 0 && dish.perGuest <= 5 ? dish.perGuest : courses[dish.course].perGuest;
  const prepDays = typeof dish.prepDays === "number" && Number.isInteger(dish.prepDays) && dish.prepDays >= 0 && dish.prepDays <= 30 ? dish.prepDays : 0;
  return { id: dish.id, recipeId: dish.recipeId as string | null, title: dish.title.slice(0, 120), course: dish.course, perGuest, prepDays };
}

/** An occasion as it was kept, or `null` for what is not one. */
export function readOccasion(value: unknown): Occasion | null {
  if (typeof value !== "object" || value === null) return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !isType(raw.type) || typeof raw.name !== "string") return null;
  const status: OccasionStatus = raw.status === "paused" || raw.status === "locked" || raw.status === "archived" ? raw.status : "planning";
  return {
    id: raw.id,
    type: raw.type,
    name: cleanName(raw.name, kindOf(raw.type).name),
    date: isDate(raw.date) ? raw.date : null,
    guests: clampGuests(typeof raw.guests === "number" ? raw.guests : 1),
    status,
    dishes: (Array.isArray(raw.dishes) ? raw.dishes : []).map(readDish).filter((dish): dish is OccasionDish => dish !== null).slice(0, maxDishes),
    checked: (Array.isArray(raw.checked) ? raw.checked : []).filter((key): key is string => typeof key === "string").slice(0, 1000),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date(0).toISOString(),
  };
}

export function readOccasions(): Occasion[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(occasionsStorageKey) ?? "[]");
    return Array.isArray(value) ? value.map(readOccasion).filter((entry): entry is Occasion => entry !== null).slice(0, maxOccasions) : [];
  } catch {
    return [];
  }
}

export function writeOccasions(list: readonly Occasion[]) {
  try {
    localStorage.setItem(occasionsStorageKey, JSON.stringify(list.slice(0, maxOccasions)));
  } catch {
    // Blocked or full storage: the plans are lost when the page is left.
  }
}
