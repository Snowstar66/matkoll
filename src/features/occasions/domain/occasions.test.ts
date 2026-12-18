// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  changeDish,
  daysUntil,
  dateOfFeast,
  dateText,
  easterSunday,
  feastsOf,
  fitsFeast,
  type ListRecipe,
  newOccasion,
  occasionsStorageKey,
  portionsOf,
  prepPlan,
  readOccasions,
  shoppingList,
  suggestedDate,
  toggleChecked,
  untilText,
  withDish,
  withoutDish,
  writeOccasions,
  courseWarning,
  dishAdvice,
  keepsWell,
  spoilsFast,
  fitsCourse,
  kcalPerGuest,
  suggestionScore,
} from "./occasions";

beforeEach(() => localStorage.clear());

describe("the days of the feasts", () => {
  it("knows Easter, Midsommarafton and the rest", () => {
    expect(easterSunday(2026)).toBe("2026-04-05");
    expect(easterSunday(2027)).toBe("2027-03-28");
    expect(dateOfFeast("pask", 2026)).toBe("2026-04-04");
    expect(dateOfFeast("midsommar", 2026)).toBe("2026-06-19");
    expect(dateOfFeast("midsommar", 2027)).toBe("2027-06-25");
    expect(dateOfFeast("jul", 2026)).toBe("2026-12-24");
    expect(dateOfFeast("kraftskiva", 2026)).toBe("2026-08-14");
    expect(dateOfFeast("egen", 2026)).toBeNull();
  });

  it("suggests the next one on or after today", () => {
    expect(suggestedDate("jul", "2026-11-01")).toBe("2026-12-24");
    expect(suggestedDate("jul", "2026-12-24")).toBe("2026-12-24");
    expect(suggestedDate("jul", "2026-12-26")).toBe("2027-12-24");
    expect(suggestedDate("egen", "2026-11-01")).toBeNull();
  });

  it("says how far away, and the day in words", () => {
    expect(daysUntil("2026-12-24", "2026-12-18")).toBe(6);
    expect(untilText("2026-12-24", "2026-12-18")).toBe("om 6 dagar");
    expect(untilText("2026-12-19", "2026-12-18")).toBe("i morgon");
    expect(untilText(null, "2026-12-18")).toBe("Inget datum än");
    expect(dateText("2026-12-24")).toBe("torsdag 24 december");
  });
});

const recipe = (id: string, title: string, servings: number, lines: ListRecipe["lines"]): ListRecipe => ({ id, title, originalServings: servings, lines });
const sill = recipe("r1", "Sillsallad", 4, [
  { ingredientId: "i-sill", amount: 400, unit: "g", isVague: false, originalText: "400 g sill" },
  { ingredientId: "i-salt", amount: null, unit: null, isVague: true, originalText: "salt" },
  { ingredientId: null, amount: null, unit: null, isVague: false, originalText: "en nypa dill" },
]);
const skinka = recipe("r2", "Julskinka", 10, [
  { ingredientId: "i-sill", amount: 100, unit: "g", isVague: false, originalText: "100 g sill" },
  { ingredientId: "i-salt", amount: null, unit: null, isVague: true, originalText: "salt" },
  { ingredientId: "i-skinka", amount: 3, unit: "kg", isVague: false, originalText: "3 kg skinka" },
]);
const names = { "i-sill": "Sill", "i-salt": "Salt", "i-skinka": "Skinka" };

describe("the occasion", () => {
  const base = () => newOccasion({ type: "jul", date: "2026-12-24", guests: 10 });

  it("starts with the name of the feast, and puts a recipe on a part of the table with that part's amount per guest", () => {
    const occasion = withDish(withDish(base(), sill, "kallt"), skinka, "varmt");
    expect(occasion.name).toBe("Julbordet");
    expect(occasion.dishes.map((dish) => [dish.course, dish.perGuest])).toEqual([["kallt", 0.4], ["varmt", 0.5]]);
    expect(portionsOf(occasion, occasion.dishes[0]!)).toBe(4);
    expect(portionsOf({ ...occasion, guests: 1 }, occasion.dishes[0]!)).toBe(1);
  });

  it("removes a dish, changes its amount and the day it is made", () => {
    let occasion = withDish(base(), sill, "kallt");
    const id = occasion.dishes[0]!.id;
    occasion = changeDish(occasion, id, { perGuest: 1, prepDays: 3 });
    expect(portionsOf(occasion, occasion.dishes[0]!)).toBe(10);
    expect(prepPlan(occasion)[0]).toMatchObject({ days: 3, date: "2026-12-21" });
    expect(withoutDish(occasion, id).dishes).toEqual([]);
  });

  it("adds the shopping list up for the guests: the same ingredient in the same unit together, vague once, written lines kept", () => {
    const occasion = withDish(withDish(base(), sill, "kallt"), skinka, "varmt");
    const { lines, missing } = shoppingList(occasion, new Map([sill, skinka].map((entry) => [entry.id, entry])), names, { "i-sill": "Kött och fisk", "i-skinka": "Chark", "i-salt": "Skafferi" });
    expect(missing).toEqual([]);
    // Sillsallad: 4 portions of a recipe for 4 is x1 (400 g); Julskinka: 5 portions of 10 is x0,5 (50 g sill, 1,5 kg skinka).
    const byLabel = Object.fromEntries(lines.map((line) => [line.label, line]));
    expect(byLabel["Sill"]).toMatchObject({ amount: "450 g", from: ["Sillsallad", "Julskinka"] });
    expect(byLabel["Skinka"]!.amount).toBe("1,5 kg");
    expect(byLabel["Salt"]!.amount).toBeNull();
    expect(lines.filter((line) => line.label === "Salt")).toHaveLength(1);
    expect(lines.some((line) => line.label === "en nypa dill")).toBe(true);
    expect([byLabel["Sill"]!.category, byLabel["Skinka"]!.category, byLabel["Salt"]!.category]).toEqual(["Kött, fisk & chark", "Kött, fisk & chark", "Såser & smaksättare"]);
  });

  it("puts ticked lines last and names a recipe that is gone", () => {
    let occasion = withDish(withDish(base(), sill, "kallt"), { id: "borta", title: "Borttaget" }, "varmt");
    const recipes = new Map([[sill.id, sill]]);
    const first = shoppingList(occasion, recipes, names);
    expect(first.missing).toEqual(["Borttaget"]);
    occasion = toggleChecked(occasion, first.lines[0]!.key);
    const after = shoppingList(occasion, recipes, names);
    expect(after.lines.at(-1)).toMatchObject({ key: first.lines[0]!.key, checked: true });
    expect(toggleChecked(occasion, first.lines[0]!.key).checked).toEqual([]);
  });
});

describe("which recipes fit", () => {
  it("puts a title with a word of the feast with it, and says which feasts a title fits", () => {
    expect(fitsFeast("jul", "Julskinka med senap")).toBe(true);
    expect(fitsFeast("midsommar", "Sillsallad")).toBe(true);
    expect(fitsFeast("midsommar", "Julskinka")).toBe(false);
    expect(fitsFeast("egen", "Sillsallad")).toBe(false);
    expect(feastsOf("Sillsallad")).toEqual(expect.arrayContaining(["jul", "pask", "midsommar"]));
    expect(feastsOf("Pannkakor")).toEqual([]);
  });
});

describe("kept on the device", () => {
  it("is read back, a broken copy giving none and a broken occasion mended", () => {
    const occasion = withDish(newOccasion({ type: "midsommar", date: "2026-06-19", guests: 6 }), sill, "kallt");
    writeOccasions([occasion]);
    expect(readOccasions()).toEqual([occasion]);
    localStorage.setItem(occasionsStorageKey, "{inte json");
    expect(readOccasions()).toEqual([]);
    localStorage.setItem(occasionsStorageKey, JSON.stringify([{ id: "x", type: "jul", name: "  ", date: "inte", guests: 9999, status: "okänd", dishes: [{ nonsense: true }], checked: [1, "a"] }, { id: "y", type: "okänd" }]));
    const [mended] = readOccasions();
    expect(readOccasions()).toHaveLength(1);
    expect(mended).toMatchObject({ name: "Julbordet", date: null, guests: 200, status: "planning", dishes: [], checked: ["a"] });
  });
});

describe("copyOccasion", () => {
  it("is the same table a year later with new ids and nothing ticked, planned again", async () => {
    const { copyOccasion } = await import("./occasions");
    const dish = (title: string) => ({ id: title, recipeId: null, title, course: "kallt" as const, perGuest: 0.4, prepDays: 1 });
    const source = { ...newOccasion({ type: "jul", date: "2026-12-24", guests: 10 }), status: "locked" as const, dishes: [dish("Sill"), dish("Skinka")], checked: ["i:x:g"] };
    const copy = copyOccasion(source, "2026-12-26");
    expect(copy).toMatchObject({ type: "jul", name: "Julbordet", guests: 10, date: "2027-12-24", status: "planning", checked: [] });
    expect(copy.id).not.toBe(source.id);
    expect(copy.dishes.map((entry) => entry.title)).toEqual(["Sill", "Skinka"]);
    expect(copy.dishes.every((entry, index) => entry.id !== source.dishes[index]!.id && entry.perGuest === 0.4 && entry.prepDays === 1)).toBe(true);
    // The old one has not changed.
    expect(source.dishes[0]!.id).toBe("Sill");
  });

  it("takes the feast's next day when the old one had none or a year later is past", async () => {
    const { copyOccasion } = await import("./occasions");
    expect(copyOccasion(newOccasion({ type: "midsommar", date: null, guests: 4 }), "2026-12-26").date).toBe("2027-06-25");
    expect(copyOccasion(newOccasion({ type: "jul", date: "2020-12-24", guests: 4 }), "2026-12-26").date).toBe("2027-12-24");
    expect(copyOccasion(newOccasion({ type: "egen", date: null, guests: 4 }), "2026-12-26").date).toBeNull();
  });
});

describe("own items and taken off lines", () => {
  const withDishes = () => withDish(withDish(newOccasion({ type: "jul", date: "2026-12-24", guests: 10 }), sill, "kallt"), skinka, "varmt");
  const recipesMap = new Map([sill, skinka].map((entry) => [entry.id, entry]));

  it("adds an own item as one short line, which is on the list and can be ticked and taken away", async () => {
    const { ownItems, withOwnItem, withoutLine } = await import("./occasions");
    let occasion = withOwnItem(withDishes(), "  glögg   och pepparkakor ");
    expect(ownItems(occasion).map((item) => item.label)).toEqual(["glögg och pepparkakor"]);
    expect(withOwnItem(occasion, "   ")).toBe(occasion);
    const line = shoppingList(occasion, recipesMap, names).lines.find((entry) => entry.own)!;
    expect(line).toMatchObject({ label: "glögg och pepparkakor", checked: false });
    occasion = toggleChecked(occasion, line.key);
    expect(shoppingList(occasion, recipesMap, names).lines.find((entry) => entry.own)!.checked).toBe(true);
    occasion = withoutLine(occasion, line.key);
    expect(shoppingList(occasion, recipesMap, names).lines.some((entry) => entry.own)).toBe(false);
    expect(occasion.checked).toEqual([]);
  });

  it("takes a line of a dish off the list, and brings it back, without touching the dishes", async () => {
    const { removedKeys, restoreLines, withoutLine } = await import("./occasions");
    let occasion = withDishes();
    const before = shoppingList(occasion, recipesMap, names).lines;
    const skinkaLine = before.find((entry) => entry.label === "Skinka")!;
    occasion = withoutLine(toggleChecked(occasion, skinkaLine.key), skinkaLine.key);
    expect(removedKeys(occasion).has(skinkaLine.key)).toBe(true);
    expect(shoppingList(occasion, recipesMap, names).lines.some((entry) => entry.label === "Skinka")).toBe(false);
    expect(occasion.dishes).toHaveLength(2);
    expect(shoppingList(restoreLines(occasion), recipesMap, names).lines).toHaveLength(before.length);
  });

  it("takes everything ticked off the list at once, and ticks can be cleared without losing own items", async () => {
    const { hasTicks, withOwnItem, withoutTicked, withoutTicks } = await import("./occasions");
    let occasion = withOwnItem(withDishes(), "glögg");
    const lines = shoppingList(occasion, recipesMap, names).lines;
    occasion = toggleChecked(toggleChecked(occasion, lines[0]!.key), lines[1]!.key);
    expect(hasTicks(occasion)).toBe(true);
    const cleared = withoutTicks(occasion);
    expect(hasTicks(cleared)).toBe(false);
    expect(shoppingList(cleared, recipesMap, names).lines).toHaveLength(lines.length);
    const done = withoutTicked(occasion, [lines[0]!.key, lines[1]!.key]);
    expect(shoppingList(done, recipesMap, names).lines).toHaveLength(lines.length - 2);
  });
});

describe("advice on the amounts", () => {
  const base = () => newOccasion({ type: "jul", date: "2026-12-24", guests: 8 });
  const add = (occasion: ReturnType<typeof base>, title: string, course: "varmt" | "tillbehor") => withDish(occasion, { id: title, title }, course);

  it("tells dishes that keep from dishes that are best eaten at once", () => {
    expect(keepsWell({ title: "Köttbullar" })).toBe(true);
    expect(keepsWell({ title: "Grönsallad" })).toBe(false);
    expect(spoilsFast({ title: "Potatisgratäng" })).toBe(true);
    expect(spoilsFast({ title: "Gravad lax med sås" })).toBe(false);
  });

  it("suggests more of a dish that keeps, so the rest can be saved for the day after", () => {
    const occasion = add(base(), "Köttbullar", "varmt");
    const dish = occasion.dishes[0]!;
    expect(dishAdvice(occasion, dish)?.kind).toBe("keeps");
    const more = changeDish(occasion, dish.id, { perGuest: 1.5 });
    expect(dishAdvice(more, more.dishes[0]!)).toBeNull();
  });

  it("warns against buying much of a dish that is best eaten at once, when many dishes are planned", () => {
    let occasion = add(base(), "Potatisgratäng", "tillbehor");
    const gratin = occasion.dishes[0]!;
    occasion = changeDish(occasion, gratin.id, { perGuest: 1 });
    expect(dishAdvice(occasion, occasion.dishes[0]!)).toBeNull();
    for (const title of ["Sill", "Skinka", "Köttbullar"]) occasion = add(occasion, title, "varmt");
    expect(dishAdvice(occasion, occasion.dishes[0]!)?.kind).toBe("fresh");
  });

  it("warns when one part of the table adds up to much more than the guests eat", () => {
    let occasion = add(base(), "Skinka", "varmt");
    expect(courseWarning(occasion, "varmt")).toBeNull();
    for (const title of ["Köttbullar", "Revbensspjäll", "Prinskorv"]) occasion = add(occasion, title, "varmt");
    expect(courseWarning(occasion, "varmt")).toContain("16 portioner för 8 gäster");
  });
});

describe("suggestions and calories", () => {
  it("scores a recipe by the feast and the part of the table", () => {
    expect(fitsCourse("varmt", "Köttbullar med gräddsås")).toBe(true);
    expect(fitsCourse("dessert", "Köttbullar")).toBe(false);
    expect(suggestionScore("jul", "varmt", "Julskinka")).toBe(3);
    expect(suggestionScore("jul", "dessert", "Julskinka")).toBe(2);
    expect(suggestionScore("midsommar", "varmt", "Köttbullar")).toBe(1);
    expect(suggestionScore("jul", "varmt", "Vegansk gryta")).toBe(1);
    expect(suggestionScore("jul", null, "Bananbröd")).toBe(0);
  });

  it("adds up what each guest gets, and says how many dishes are left out", () => {
    let occasion = newOccasion({ type: "jul", date: "2026-12-24", guests: 8 });
    occasion = withDish(occasion, { id: "a", title: "Skinka" }, "varmt");
    occasion = withDish(occasion, { id: "b", title: "Sill" }, "kallt");
    occasion = withDish(occasion, { id: "c", title: "Eget" }, "dessert");
    const result = kcalPerGuest(occasion, { a: 400, b: 300, c: null });
    // varmt 0,5 × 400 + kallt 0,4 × 300 = 320
    expect(result).toEqual({ kcal: 320, known: 2, missing: 1 });
  });
});
