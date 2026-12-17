import { beforeEach, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/lib/errors";
import { ShoppingDataError } from "../data/client";

// setFlagged with the user check, the session client, the data function and revalidation stubbed.

const requireUser = vi.fn();
vi.mock("@/features/auth/server", () => ({ requireUser: () => requireUser() }));
const db = { session: true };
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db }));
const revalidateFor = vi.fn();
vi.mock("@/lib/revalidate", () => ({ revalidateFor: (table: string) => revalidateFor(table) }));
const setFlagIn = vi.fn();
vi.mock("../data/flags", () => ({ setFlagIn: (...args: unknown[]) => setFlagIn(...args) }));

const { setFlagged } = await import("./set-flagged");

const key = "r:11111111-1111-4111-8111-111111111111:st";

let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  requireUser.mockReset().mockResolvedValue(ok({ id: "user", email: "pontus@example.com" }));
  setFlagIn.mockReset().mockResolvedValue(undefined);
  revalidateFor.mockReset();
  log?.mockRestore();
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("setFlagged", () => {
  it.each([true, false])("saves flagged = %s for the household and revalidates the list", async (flagged) => {
    expect(await setFlagged({ key, flagged })).toEqual(ok({ key, flagged }));
    expect(setFlagIn).toHaveBeenCalledWith(db, key, flagged);
    expect(revalidateFor).toHaveBeenCalledWith("shopping_flag");
  });

  it("needs no plan: an own item's key works in any week", async () => {
    expect((await setFlagged({ key: "c:11111111-1111-4111-8111-111111111111", flagged: true })).ok).toBe(true);
  });

  it.each([[{ key: "r:inte-ett-id:st", flagged: true }], [{ key, flagged: "ja" }], [{ key: "t:  Två  ord", flagged: true }], [undefined]])(
    "rejects %j without writing",
    async (input) => {
      expect(await setFlagged(input as never)).toEqual(fail("validation"));
      expect(setFlagIn).not.toHaveBeenCalled();
    },
  );

  it("returns unauthorized without an allowed user", async () => {
    requireUser.mockResolvedValue(fail("unauthorized"));
    expect(await setFlagged({ key, flagged: true })).toEqual(fail("unauthorized"));
    expect(setFlagIn).not.toHaveBeenCalled();
  });

  it("fails with shopping_flag_failed and logs only the reason when the database refuses", async () => {
    setFlagIn.mockRejectedValue(new ShoppingDataError("flag_failed 42501"));
    expect(await setFlagged({ key, flagged: true })).toEqual(fail("shopping_flag_failed"));
    expect(log).toHaveBeenCalledWith("shopping_flag_failed", { reason: "flag_failed 42501" });
    expect(revalidateFor).not.toHaveBeenCalled();
  });
});
