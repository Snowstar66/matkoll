// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { diffOccasion, occasionChangeSchema, occasionFromRows } from "./occasion-change";
import { changeDish, newOccasion, toggleChecked, withDish, withoutDish } from "./occasions";

const recipe = { id: "11111111-1111-4111-8111-111111111111", title: "Sillsallad" };
const base = () => withDish(newOccasion({ type: "jul", date: "2026-12-24", guests: 8 }), recipe, "kallt");

describe("diffOccasion", () => {
  it("is the whole occasion for a new one, and valid", () => {
    const change = diffOccasion(null, base())!;
    expect(change.create).toMatchObject({ type: "jul", name: "Julbordet", guests: 8, status: "planning" });
    expect(change.dishesAdd).toHaveLength(1);
    expect(occasionChangeSchema.safeParse(change).success).toBe(true);
  });

  it("is nothing when nothing changed, and only what changed otherwise", () => {
    const before = base();
    expect(diffOccasion(before, structuredClone(before))).toBeNull();
    const id = before.dishes[0]!.id;
    const after = toggleChecked(changeDish({ ...before, guests: 10 }, id, { perGuest: 1 }), "i:x:g");
    const change = diffOccasion(before, after)!;
    expect(change).toMatchObject({ create: null, header: { guests: 10 }, dishesAdd: [], dishesRemove: [], checksAdd: ["i:x:g"], checksRemove: [] });
    expect(change.dishesChange).toEqual([{ id, perGuest: 1 }]);
    expect(diffOccasion(after, withoutDish(after, id))!.dishesRemove).toEqual([id]);
  });

  it("refuses what is not a change this code makes", () => {
    const change = diffOccasion(null, base())!;
    expect(occasionChangeSchema.safeParse({ ...change, occasionId: "inte-uuid" }).success).toBe(false);
    expect(occasionChangeSchema.safeParse({ ...change, create: { ...change.create!, guests: 0 } }).success).toBe(false);
    expect(occasionChangeSchema.safeParse({ ...change, dishesAdd: [{ ...change.dishesAdd[0]!, course: "okänd" }] }).success).toBe(false);
  });
});

describe("occasionFromRows", () => {
  it("puts the dishes in their order, with a removed recipe as null, and leaves out what it does not know", () => {
    const occasion = occasionFromRows(
      { id: "o", type: "midsommar", name: "Midsommarbordet", day: "2027-06-25", guests: 6, status: "paused", created_at: "2026-12-18T00:00:00Z" },
      [
        { id: "d2", recipe_id: null, title: "Jordgubbar", course: "dessert", per_guest: 0.5, prep_days: 1, position: 1 },
        { id: "d1", recipe_id: "r", title: "Sill", course: "kallt", per_guest: 0.4, prep_days: 0, position: 0 },
        { id: "d3", recipe_id: "r", title: "X", course: "okänd", per_guest: 1, prep_days: 0, position: 2 },
      ],
      [{ line_key: "i:a:g" }],
    )!;
    expect(occasion.dishes.map((dish) => [dish.id, dish.recipeId])).toEqual([
      ["d1", "r"],
      ["d2", null],
    ]);
    expect(occasion).toMatchObject({ status: "paused", date: "2027-06-25", checked: ["i:a:g"] });
    expect(occasionFromRows({ id: "o", type: "okänd", name: "x", day: null, guests: 1, status: "planning", created_at: "" }, [], [])).toBeNull();
  });
});
