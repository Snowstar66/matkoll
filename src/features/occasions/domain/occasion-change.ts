import { z } from "zod";
import { type Course, courses, isDate, isUuid, maxDishes, maxGuests, type Occasion, type OccasionDish, type OccasionStatus, type OccasionType, occasionKinds } from "./occasions";

// What is sent to the database when an occasion is changed: only the difference, so two members changing different things
// at once never overwrite each other (a dish added by one is not lost when the other ticks a line). `diffOccasion` makes it
// from the occasion as it was and as it is; the server checks it with `occasionChangeSchema` and applies it. Pure.

const types = occasionKinds.map((kind) => kind.id) as [OccasionType, ...OccasionType[]];
const courseIds = Object.keys(courses) as [Course, ...Course[]];
const statuses = ["planning", "paused", "locked", "archived"] as const satisfies readonly OccasionStatus[];

const headerSchema = z.object({
  type: z.enum(types),
  name: z.string().trim().min(1).max(40),
  date: z.string().refine(isDate).nullable(),
  guests: z.number().int().min(1).max(maxGuests),
  status: z.enum(statuses),
});

const dishSchema = z.object({
  id: z.string().refine(isUuid),
  recipeId: z.string().refine(isUuid).nullable(),
  title: z.string().min(1).max(120),
  course: z.enum(courseIds),
  perGuest: z.number().gt(0).max(5),
  prepDays: z.number().int().min(0).max(30),
  position: z.number().int().min(0).max(maxDishes),
});

export const occasionChangeSchema = z.object({
  occasionId: z.string().refine(isUuid),
  /** The occasion is new: its header is inserted. Otherwise `header` holds what changed in it. */
  create: headerSchema.nullable(),
  header: headerSchema.partial().omit({ type: true }).nullable(),
  dishesAdd: z.array(dishSchema).max(maxDishes),
  dishesChange: z.array(dishSchema.partial().required({ id: true }).omit({ recipeId: true })).max(maxDishes),
  dishesRemove: z.array(z.string().refine(isUuid)).max(maxDishes),
  checksAdd: z.array(z.string().min(1).max(200)).max(1000),
  checksRemove: z.array(z.string().min(1).max(200)).max(1000),
});

export type OccasionChange = z.infer<typeof occasionChangeSchema>;

const header = (occasion: Occasion) => ({ type: occasion.type, name: occasion.name, date: occasion.date, guests: occasion.guests, status: occasion.status });
const dishRow = (dish: OccasionDish, position: number) => ({ id: dish.id, recipeId: dish.recipeId, title: dish.title, course: dish.course, perGuest: dish.perGuest, prepDays: dish.prepDays, position });

/** What changed from `before` (`null` for a new occasion) to `after`; `null` when nothing did. */
export function diffOccasion(before: Occasion | null, after: Occasion): OccasionChange | null {
  const old = before ? new Map(before.dishes.map((dish, index) => [dish.id, dishRow(dish, index)])) : new Map<string, ReturnType<typeof dishRow>>();
  const next = after.dishes.map(dishRow);
  const nextIds = new Set(next.map((dish) => dish.id));
  const dishesAdd = next.filter((dish) => !old.has(dish.id));
  const dishesChange = next.flatMap((dish) => {
    const was = old.get(dish.id);
    if (!was) return [];
    const changed: Record<string, unknown> = {};
    for (const key of ["title", "course", "perGuest", "prepDays", "position"] as const) if (was[key] !== dish[key]) changed[key] = dish[key];
    return Object.keys(changed).length > 0 ? [{ id: dish.id, ...changed }] : [];
  });
  const dishesRemove = [...old.keys()].filter((id) => !nextIds.has(id));
  const wasChecked = new Set(before?.checked ?? []);
  const isChecked = new Set(after.checked);
  const checksAdd = [...isChecked].filter((key) => !wasChecked.has(key));
  const checksRemove = [...wasChecked].filter((key) => !isChecked.has(key));

  let headerChange: Record<string, unknown> | null = null;
  if (before) {
    const was = header(before);
    const now = header(after);
    const changed: Record<string, unknown> = {};
    for (const key of ["name", "date", "guests", "status"] as const) if (was[key] !== now[key]) changed[key] = now[key];
    headerChange = Object.keys(changed).length > 0 ? changed : null;
  }
  const nothing = before !== null && headerChange === null && dishesAdd.length + dishesChange.length + dishesRemove.length + checksAdd.length + checksRemove.length === 0;
  if (nothing) return null;
  return {
    occasionId: after.id,
    create: before ? null : header(after),
    header: headerChange as OccasionChange["header"],
    dishesAdd,
    dishesChange: dishesChange as OccasionChange["dishesChange"],
    dishesRemove,
    checksAdd,
    checksRemove,
  };
}

/** An occasion as the database rows give it (the dishes in their order, the ticked lines). */
export function occasionFromRows(
  row: { id: string; type: string; name: string; day: string | null; guests: number; status: string; created_at: string },
  dishes: readonly { id: string; recipe_id: string | null; title: string; course: string; per_guest: number; prep_days: number; position: number }[],
  checks: readonly { line_key: string }[],
): Occasion | null {
  if (!types.includes(row.type as OccasionType)) return null;
  const status: OccasionStatus = row.status === "paused" || row.status === "locked" || row.status === "archived" ? row.status : "planning";
  return {
    id: row.id,
    type: row.type as OccasionType,
    name: row.name,
    date: row.day,
    guests: row.guests,
    status,
    dishes: [...dishes]
      .sort((a, b) => a.position - b.position)
      .flatMap((dish) => (dish.course in courses ? [{ id: dish.id, recipeId: dish.recipe_id, title: dish.title, course: dish.course as Course, perGuest: Number(dish.per_guest), prepDays: dish.prep_days }] : [])),
    checked: checks.map((check) => check.line_key),
    createdAt: row.created_at,
  };
}
