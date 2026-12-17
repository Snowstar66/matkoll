import "server-only";
import { z } from "zod";
import { lineKeySchema } from "../domain/line-key";
import { oldestFreshFlag } from "../domain/flag";
import { ShoppingDataError, type ShoppingDb } from "./client";

// The household's flags on the shopping list (shopping_flag): which lines are "Viktig". RLS gives the household's
// rows; a flag is one row per line key, so flagging twice (two phones) is one row.

/** The keys of the fresh flags (younger than flagMaxAgeDays). Throws ShoppingDataError. */
export async function listFlagKeysIn(db: ShoppingDb, now: Date = new Date()): Promise<string[]> {
  const { data, error } = await db.from("shopping_flag").select("line_key").gte("created_at", oldestFreshFlag(now).toISOString());
  if (error) throw new ShoppingDataError(`list_flags_failed ${error.code}`, error.code);
  return data.map((row) => row.line_key);
}

/** Flags the line, or takes the flag off; both are idempotent. Throws ShoppingDataError. */
export async function setFlagIn(db: ShoppingDb, key: string, flagged: boolean): Promise<void> {
  if (!lineKeySchema.safeParse(key).success) throw new ShoppingDataError("invalid_line_key");
  if (flagged) {
    // An old flag on the same line is renewed: taken off first, so its age starts again.
    const removed = await db.from("shopping_flag").delete().eq("line_key", key);
    if (removed.error) throw new ShoppingDataError(`flag_failed ${removed.error.code}`, removed.error.code);
    const { error } = await db.from("shopping_flag").insert({ line_key: key });
    // Two phones at the same moment: the other one won, and the line is flagged all the same.
    if (error && error.code !== "23505") throw new ShoppingDataError(`flag_failed ${error.code}`, error.code);
    return;
  }
  const { error } = await db.from("shopping_flag").delete().eq("line_key", key);
  if (error) throw new ShoppingDataError(`flag_failed ${error.code}`, error.code);
}

const keysSchema = z.array(lineKeySchema);

/** Takes the flags off several lines (checked off). Throws ShoppingDataError. */
export async function clearFlagsIn(db: ShoppingDb, keys: readonly string[]): Promise<void> {
  const parsed = keysSchema.safeParse(keys);
  if (!parsed.success) throw new ShoppingDataError("invalid_line_key");
  if (parsed.data.length === 0) return;
  const { error } = await db.from("shopping_flag").delete().in("line_key", parsed.data);
  if (error) throw new ShoppingDataError(`flag_failed ${error.code}`, error.code);
}
