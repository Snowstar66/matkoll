"use server";

import { z } from "zod";
import { requireUser } from "@/features/auth/server";
import { fail, ok, type Result } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { applyChangeIn, deleteOccasionIn, listOccasionsIn, OccasionsDataError } from "../data/queries";
import { type OccasionChange, occasionChangeSchema } from "../domain/occasion-change";
import { isUuid, type Occasion } from "../domain/occasions";

/** The household's occasions, for the page to refresh what it shows when another member has changed something. */
export async function loadOccasions(): Promise<Result<Occasion[]>> {
  const user = await requireUser();
  if (!user.ok) return user;
  try {
    return ok(await listOccasionsIn(await createClient()));
  } catch (error) {
    if (!(error instanceof OccasionsDataError)) throw error;
    console.error("occasions_unavailable", { reason: error.detail, code: error.code });
    return fail("occasions_unavailable");
  }
}

/** Saves a change of one occasion (the difference only, see diffOccasion). Fails with `validation` or `occasions_save_failed`. */
export async function saveOccasionChange(change: OccasionChange): Promise<Result<null>> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = occasionChangeSchema.safeParse(change);
  if (!parsed.success) return fail("validation");
  try {
    await applyChangeIn(await createClient(), parsed.data);
    return ok(null);
  } catch (error) {
    if (!(error instanceof OccasionsDataError)) throw error;
    console.error("occasions_save_failed", { reason: error.detail, code: error.code });
    return fail("occasions_save_failed");
  }
}

/** Removes an occasion. */
export async function deleteOccasion(id: string): Promise<Result<null>> {
  const user = await requireUser();
  if (!user.ok) return user;
  if (!z.string().refine(isUuid).safeParse(id).success) return fail("validation");
  try {
    await deleteOccasionIn(await createClient(), id);
    return ok(null);
  } catch (error) {
    if (!(error instanceof OccasionsDataError)) throw error;
    console.error("occasions_save_failed", { reason: error.detail, code: error.code });
    return fail("occasions_save_failed");
  }
}
