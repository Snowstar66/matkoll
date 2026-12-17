import { z } from "zod";
import { lineKeySchema } from "./line-key";

// "Viktig" på inköpslistan: the household flags the lines that must be bought now, and the list can show
// only those ("Viktigast"). A flag is one row per line key for the whole household (shopping_flag), not per
// plan: an own item is on every week's list. It ends when the line is checked off, and after flagMaxAgeDays.

/** What setFlagged takes: the line's key and whether it is flagged. */
export const flagChangeSchema = z.object({ key: lineKeySchema, flagged: z.boolean() });
export type FlagChange = z.infer<typeof flagChangeSchema>;

/** A flag older than this is not read any more: a forgotten flag does not come back weeks later. */
export const flagMaxAgeDays = 14;

/** The oldest creation time a flag is still read at. */
export function oldestFreshFlag(now: Date): Date {
  return new Date(now.getTime() - flagMaxAgeDays * 24 * 60 * 60 * 1000);
}

/** The label of the flag, on the row's screen-reader text, in the detail and on the filter chip. */
export const flagLabel = "Viktig";
