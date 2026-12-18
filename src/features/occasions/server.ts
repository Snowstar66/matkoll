import "server-only";
import { createClient } from "@/lib/supabase/server";
import { listOccasionsIn, OccasionsDataError } from "./data/queries";
import type { Occasion } from "./domain/occasions";

// Server-only entry (AD-1): the household's occasions for the page, after requireUserOrRedirect, inside <Suspense> (AD-18).

export { OccasionsDataError };

/** The household's occasions, newest first. Throws OccasionsDataError. */
export async function getOccasions(): Promise<Occasion[]> {
  return listOccasionsIn(await createClient());
}
