"use server";

import { requireUser } from "@/features/auth/server";
import { fail, ok, type Result } from "@/lib/errors";
import { revalidateFor } from "@/lib/revalidate";
import { createClient } from "@/lib/supabase/server";
import { ShoppingDataError } from "../data/client";
import { setFlagIn } from "../data/flags";
import { flagChangeSchema, type FlagChange } from "../domain/flag";

/**
 * "Viktig" on a list line: flags it for the whole household, or takes the flag off. Idempotent, so a second tap
 * or another phone changes nothing more. The flag shows at once in the list and is saved here; it needs no plan,
 * since an own item is on every week's list. Revalidates the list (AD-18).
 *
 * Fails with `unauthorized`, `validation` or `shopping_flag_failed` (logged by reason only); nothing is changed then.
 */
export async function setFlagged(change: FlagChange): Promise<Result<FlagChange>> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = flagChangeSchema.safeParse(change);
  if (!parsed.success) return fail("validation");
  try {
    await setFlagIn(await createClient(), parsed.data.key, parsed.data.flagged);
    revalidateFor("shopping_flag");
    return ok(parsed.data);
  } catch (error) {
    if (!(error instanceof ShoppingDataError)) throw error;
    console.error("shopping_flag_failed", { reason: error.detail });
    return fail("shopping_flag_failed");
  }
}
