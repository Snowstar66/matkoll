import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { applyChangeIn, deleteOccasionIn, listOccasionsIn } from "@/features/occasions/data/queries";
import { diffOccasion } from "@/features/occasions/domain/occasion-change";
import { newOccasion, withDish } from "@/features/occasions/domain/occasions";
import { adminClient, createTestUser, deleteTestUsers, householdOf, moveToHousehold, type TestUser } from "./support";

// Högtider: an occasion belongs to the household, shared by its members, and to nobody else. household-isolation.test.ts
// tries the three tables against another household and anon together with all the others; this file tries what is
// particular to them: a change written by one member and read, changed and removed by another, a dish that keeps its
// title when its recipe goes, and ticks that do not overwrite each other.

let a: TestUser;
let a2: TestUser;
let b: TestUser;
let householdA: string;

beforeAll(async () => {
  a = await createTestUser("occ-a");
  a2 = await createTestUser("occ-a2");
  b = await createTestUser("occ-b");
  householdA = await householdOf(a.id);
  await moveToHousehold(a2, householdA);
});

afterAll(async () => {
  await adminClient().from("household").delete().eq("id", householdA);
  await deleteTestUsers();
});

async function recipeOf(user: TestUser): Promise<string> {
  const made = await user.db.from("recipe").insert({ title: "Sillsallad", original_servings: 4, source_kind: "url", source_url: `https://www.koket.se/${crypto.randomUUID()}` }).select("id").single();
  expect(made.error).toBeNull();
  return made.data!.id;
}

describe("occasion", () => {
  it("is written by one member and read, changed and removed by another, and never seen by another household", async () => {
    const recipeId = await recipeOf(a);
    const occasion = withDish(newOccasion({ type: "jul", date: "2026-12-24", guests: 8 }), { id: recipeId, title: "Sillsallad" }, "kallt");
    await applyChangeIn(a.db, diffOccasion(null, occasion)!);

    const seen = await listOccasionsIn(a2.db);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ id: occasion.id, name: "Julbordet", guests: 8, date: "2026-12-24", dishes: [{ title: "Sillsallad", recipeId, course: "kallt", perGuest: 0.4 }] });
    expect(await listOccasionsIn(b.db), "another household").toEqual([]);

    const changed = { ...seen[0]!, guests: 12, status: "locked" as const, checked: ["i:x:g"] };
    await applyChangeIn(a2.db, diffOccasion(seen[0]!, changed)!);
    expect((await listOccasionsIn(a.db))[0]).toMatchObject({ guests: 12, status: "locked", checked: ["i:x:g"] });

    // Two members ticking different lines keep both ticks.
    const now = (await listOccasionsIn(a.db))[0]!;
    await applyChangeIn(a.db, diffOccasion(now, { ...now, checked: [...now.checked, "i:y:g"] })!);
    await applyChangeIn(a2.db, diffOccasion(now, { ...now, checked: [...now.checked, "i:z:g"] })!);
    expect((await listOccasionsIn(a.db))[0]!.checked.sort()).toEqual(["i:x:g", "i:y:g", "i:z:g"]);

    await deleteOccasionIn(b.db, occasion.id);
    expect(await listOccasionsIn(a.db), "B removes nothing of A").toHaveLength(1);
    await deleteOccasionIn(a2.db, occasion.id);
    expect(await listOccasionsIn(a.db)).toEqual([]);
    expect((await adminClient().from("occasion_dish").select("id").eq("household_id", householdA)).data, "the dishes go with it").toEqual([]);
  });

  it("keeps a dish with its title when its recipe is removed, and refuses another household's recipe", async () => {
    const recipeId = await recipeOf(a);
    const occasion = withDish(newOccasion({ type: "pask", date: null, guests: 4 }), { id: recipeId, title: "Gubbröra" }, "kallt");
    await applyChangeIn(a.db, diffOccasion(null, occasion)!);
    expect((await a.db.from("recipe").delete().eq("id", recipeId)).error).toBeNull();
    expect((await listOccasionsIn(a.db))[0]!.dishes).toMatchObject([{ title: "Gubbröra", recipeId: null }]);

    const theirs = await recipeOf(b);
    const mine = (await listOccasionsIn(a.db))[0]!;
    const withTheirs = withDish(mine, { id: theirs, title: "Annans recept" }, "varmt");
    await expect(applyChangeIn(a.db, diffOccasion(mine, withTheirs)!)).rejects.toThrow();
    await deleteOccasionIn(a.db, mine.id);
  });

  it("does not take a change for an occasion that is not the household's", async () => {
    const other = newOccasion({ type: "egen", date: null, guests: 2 });
    await applyChangeIn(b.db, diffOccasion(null, other)!);
    await expect(applyChangeIn(a.db, diffOccasion(other, { ...other, guests: 9 })!)).rejects.toThrow();
    expect((await adminClient().from("occasion").select("guests").eq("id", other.id).single()).data?.guests).toBe(2);
  });
});
