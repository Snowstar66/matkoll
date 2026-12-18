import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { type OccasionChange, occasionFromRows } from "../domain/occasion-change";
import type { Occasion } from "../domain/occasions";

/** A Supabase client for this module's data functions; in requests, the user's session client (so row security applies). */
export type OccasionsDb = SupabaseClient<Database>;

/** A failed query. The message holds only a fixed reason and the Postgres code, never user data. */
export class OccasionsDataError extends Error {
  constructor(
    readonly detail: string,
    readonly code?: string,
  ) {
    super(`occasions_data: ${detail}`);
    this.name = "OccasionsDataError";
  }
}

function failed(detail: string, error: { code?: string }): never {
  throw new OccasionsDataError(detail, error.code);
}

/** The household's occasions with their dishes and ticked lines, newest first. */
export async function listOccasionsIn(db: OccasionsDb): Promise<Occasion[]> {
  const occasions = await db.from("occasion").select("id, type, name, day, guests, status, created_at").order("created_at", { ascending: false }).limit(50);
  if (occasions.error) return failed("list_failed", occasions.error);
  if (occasions.data.length === 0) return [];
  const ids = occasions.data.map((row) => row.id);
  const [dishes, checks] = await Promise.all([
    db.from("occasion_dish").select("id, occasion_id, recipe_id, title, course, per_guest, prep_days, position").in("occasion_id", ids).limit(5000),
    db.from("occasion_check").select("occasion_id, line_key").in("occasion_id", ids).limit(20000),
  ]);
  if (dishes.error) return failed("list_dishes_failed", dishes.error);
  if (checks.error) return failed("list_checks_failed", checks.error);
  return occasions.data.flatMap((row) => {
    const made = occasionFromRows(
      row,
      dishes.data.filter((dish) => dish.occasion_id === row.id),
      checks.data.filter((check) => check.occasion_id === row.id),
    );
    return made ? [made] : [];
  });
}

/**
 * Applies a change: a new occasion's header is inserted (the household and the maker come from the session), else the
 * changed fields are updated; dishes are added, changed and removed by id, and ticked lines added and removed by key. A
 * recipe that is not the household's fails the insert (the composite foreign key), which is `save_failed`.
 */
export async function applyChangeIn(db: OccasionsDb, change: OccasionChange): Promise<void> {
  const { occasionId } = change;
  if (change.create) {
    const created = await db.from("occasion").insert({ id: occasionId, type: change.create.type, name: change.create.name, day: change.create.date, guests: change.create.guests, status: change.create.status });
    if (created.error) return failed("create_failed", created.error);
  } else if (change.header) {
    const { name, date, guests, status } = change.header;
    const patch = { ...(name !== undefined ? { name } : {}), ...(date !== undefined ? { day: date } : {}), ...(guests !== undefined ? { guests } : {}), ...(status !== undefined ? { status } : {}) };
    if (Object.keys(patch).length > 0) {
      const updated = await db.from("occasion").update(patch).eq("id", occasionId).select("id");
      if (updated.error) return failed("update_failed", updated.error);
      if (updated.data.length === 0) throw new OccasionsDataError("not_found");
    }
  }
  if (change.dishesAdd.length > 0) {
    const added = await db.from("occasion_dish").insert(
      change.dishesAdd.map((dish) => ({
        id: dish.id,
        occasion_id: occasionId,
        recipe_id: dish.recipeId,
        title: dish.title,
        course: dish.course,
        per_guest: dish.perGuest,
        prep_days: dish.prepDays,
        position: dish.position,
      })),
    );
    if (added.error) return failed("add_dishes_failed", added.error);
  }
  for (const dish of change.dishesChange) {
    const { id, title, course, perGuest, prepDays, position } = dish;
    const patch = {
      ...(title !== undefined ? { title } : {}),
      ...(course !== undefined ? { course } : {}),
      ...(perGuest !== undefined ? { per_guest: perGuest } : {}),
      ...(prepDays !== undefined ? { prep_days: prepDays } : {}),
      ...(position !== undefined ? { position } : {}),
    };
    const changed = await db.from("occasion_dish").update(patch).eq("id", id).eq("occasion_id", occasionId);
    if (changed.error) return failed("change_dish_failed", changed.error);
  }
  if (change.dishesRemove.length > 0) {
    const removed = await db.from("occasion_dish").delete().eq("occasion_id", occasionId).in("id", change.dishesRemove);
    if (removed.error) return failed("remove_dishes_failed", removed.error);
  }
  if (change.checksAdd.length > 0) {
    const ticked = await db.from("occasion_check").upsert(
      change.checksAdd.map((line_key) => ({ occasion_id: occasionId, line_key })),
      { onConflict: "occasion_id,line_key", ignoreDuplicates: true },
    );
    if (ticked.error) return failed("check_failed", ticked.error);
  }
  if (change.checksRemove.length > 0) {
    const unticked = await db.from("occasion_check").delete().eq("occasion_id", occasionId).in("line_key", change.checksRemove);
    if (unticked.error) return failed("uncheck_failed", unticked.error);
  }
}

/** Removes an occasion; its dishes and ticks go with it. */
export async function deleteOccasionIn(db: OccasionsDb, id: string): Promise<void> {
  const removed = await db.from("occasion").delete().eq("id", id);
  if (removed.error) return failed("delete_failed", removed.error);
}
