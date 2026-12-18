import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { saveOption } from "@/lib/options";
import { ok } from "@/lib/errors";
import type { OccasionChange } from "../domain/occasion-change";
import { type ListRecipe, type Occasion, occasionsStorageKey, withDish, newOccasion } from "../domain/occasions";
import { OccasionsScreen } from "./occasions-screen";

// The household's database, as a stand-in: the changes the screen sends are kept and applied, so a second visit (or a second
// member) is given what the first one saved.
function fakeServer(start: Occasion[] = []) {
  const state = { list: start, changes: [] as OccasionChange[] };
  const api = {
    load: async () => ok(structuredClone(state.list)),
    save: async (change: OccasionChange) => {
      state.changes.push(change);
      const found = state.list.find((entry) => entry.id === change.occasionId);
      const occasion: Occasion = found ?? { id: change.occasionId, type: change.create!.type, name: change.create!.name, date: change.create!.date, guests: change.create!.guests, status: change.create!.status, dishes: [], checked: [], createdAt: "2026-12-18T00:00:00.000Z" };
      if (!found) state.list = [occasion, ...state.list];
      Object.assign(occasion, change.header ?? {});
      occasion.dishes = occasion.dishes.filter((dish) => !change.dishesRemove.includes(dish.id)).map((dish) => ({ ...dish, ...(change.dishesChange.find((entry) => entry.id === dish.id) ?? {}) }));
      for (const dish of change.dishesAdd) occasion.dishes.push({ id: dish.id, recipeId: dish.recipeId, title: dish.title, course: dish.course, perGuest: dish.perGuest, prepDays: dish.prepDays });
      occasion.checked = [...occasion.checked.filter((key) => !change.checksRemove.includes(key)), ...change.checksAdd];
      return ok(null);
    },
    remove: async (id: string) => {
      state.list = state.list.filter((entry) => entry.id !== id);
      return ok(null);
    },
  };
  return { state, api };
}
let server = fakeServer();
const sections = { "i-sill": "Kött och fisk", "i-mjol": "Skafferi", "i-skinka": "Chark" } as const;
const Screen = ({ initial }: { initial?: Occasion[] }) => <OccasionsScreen recipes={recipes} names={names} sections={sections} initial={initial ?? server.state.list} api={server.api} />;

const recipes: ListRecipe[] = [
  { id: "r1", title: "Sillsallad", originalServings: 4, lines: [{ ingredientId: "i-sill", amount: 400, unit: "g", isVague: false, originalText: "400 g sill" }] },
  { id: "r2", title: "Pannkakor", originalServings: 4, lines: [{ ingredientId: "i-mjol", amount: 3, unit: "dl", isVague: false, originalText: "3 dl mjöl" }] },
  { id: "r3", title: "Julskinka", originalServings: 10, lines: [{ ingredientId: "i-skinka", amount: 3, unit: "kg", isVague: false, originalText: "3 kg skinka" }] },
];
const names = { "i-sill": "Sill", "i-mjol": "Vetemjöl", "i-skinka": "Skinka" };

beforeEach(() => {
  localStorage.clear();
  server = fakeServer();
  saveOption("occasions", true);
});

async function startJul(u: ReturnType<typeof userEvent.setup>) {
  render(<Screen />);
  await u.click(await screen.findByTestId("occasion-start"));
  await u.click(await screen.findByTestId("occasion-create"));
  return screen.findByTestId("occasion-view");
}

describe("Högtider", () => {
  it("is off by default and says where to turn it on", async () => {
    saveOption("occasions", false);
    render(<Screen />);
    expect(await screen.findByText(/Högtider är avstängt/)).toBeInTheDocument();
  });

  it("starts a feast with the parts of its table, puts the recipes that fit first, and adds a recipe", async () => {
    const u = userEvent.setup();
    const view = await startJul(u);
    expect(within(view).getByRole("heading", { name: "Julbordet" })).toBeInTheDocument();
    for (const part of ["Sill och kallt", "Varmt", "Tillbehör", "Dessert", "Godis och sött"]) expect(within(view).getByRole("heading", { name: part })).toBeInTheDocument();

    await u.click(within(view).getByTestId("add-kallt"));
    const rows = within(await screen.findByTestId("picker-list")).getAllByRole("listitem");
    // Sillsallad and Julskinka fit jul and come before Pannkakor, which is still there.
    expect(rows[2]).toHaveTextContent("Pannkakor");
    await u.click(within(rows[0]!).getByRole("button"));
    await u.click(screen.getByRole("button", { name: "Klar" }));
    expect(within(within(view).getByTestId("course-kallt")).getByText("Sillsallad")).toBeInTheDocument();
    expect(within(view).getByTestId("dish-portions")).toHaveTextContent("3 portioner");
  });

  it("scales to the guests, makes its own shopping list with ticks, and a list of what to cook when", async () => {
    const u = userEvent.setup();
    const view = await startJul(u);
    await u.click(within(view).getByTestId("add-kallt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    // 8 guests x 0,4 = 3 portions of a recipe for 4: 300 g sill.
    await u.click(within(view).getByTestId("occasion-tab-list"));
    expect(await screen.findByTestId("shopping-line")).toHaveTextContent("300 g");
    // As in the household's list: under the category of the ingredient.
    expect(within(screen.getByTestId("list-category")).getByText("Kött, fisk & chark")).toBeInTheDocument();
    await u.click(screen.getByRole("checkbox", { name: /Sill, 300 g/ }));
    expect(screen.getByTestId("shopping-line")).toHaveAttribute("data-checked", "true");
    expect(screen.getByTestId("list-basket")).toHaveTextContent("I korgen (1)");
    expect(screen.getByTestId("shopping-count")).toHaveTextContent("0 av 1");
    await u.click(screen.getByTestId("occasion-tab-cook"));
    expect(screen.getAllByTestId("cook-day")[0]).toHaveTextContent("Samma dag");
  });

  it("removes a dish with Ångra, pauses and takes it up again, locks and unlocks, and is kept for the next visit", async () => {
    const u = userEvent.setup();
    const first = render(<Screen />);
    await u.click(await screen.findByTestId("occasion-start"));
    await u.click(await screen.findByTestId("occasion-create"));
    const view = await screen.findByTestId("occasion-view");
    await u.click(within(view).getByTestId("add-varmt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    await u.click(within(view).getByTestId("dish-remove"));
    expect(within(view).queryByTestId("dish-portions")).not.toBeInTheDocument();
    await u.click(within(view).getByTestId("dish-undo"));
    expect(within(view).getByTestId("dish-portions")).toBeInTheDocument();

    await u.click(within(view).getByTestId("occasion-pause"));
    expect(within(view).getByTestId("occasion-status")).toHaveTextContent("Pausad");
    expect(within(view).queryByTestId("add-varmt")).not.toBeInTheDocument();
    await u.click(within(view).getByTestId("occasion-resume"));
    expect(within(view).getByTestId("add-varmt")).toBeInTheDocument();

    await u.click(within(view).getByTestId("occasion-lock"));
    expect(within(view).queryByTestId("add-varmt")).not.toBeInTheDocument();
    expect(within(view).queryByTestId("dish-remove")).not.toBeInTheDocument();
    await u.click(within(view).getByTestId("occasion-unlock"));
    expect(within(view).getByTestId("add-varmt")).toBeInTheDocument();

    first.unmount();
    render(<Screen />);
    const card = await screen.findByTestId("occasion-card");
    expect(card).toHaveTextContent("Julbordet");
    expect(card).toHaveTextContent("1 rätt");
  });

  it("asks before it takes a feast away", async () => {
    const u = userEvent.setup();
    const view = await startJul(u);
    await u.click(within(view).getByTestId("occasion-delete"));
    await u.click(within(view).getByTestId("occasion-delete-yes"));
    await waitFor(() => expect(screen.queryByTestId("occasion-card")).not.toBeInTheDocument());
    expect(screen.getByText("Du har ingen högtid än.")).toBeInTheDocument();
  });
});

describe("shared with the household", () => {
  it("sends only what changed, and what one member saved the other gets", async () => {
    const u = userEvent.setup();
    const first = render(<Screen />);
    await u.click(await screen.findByTestId("occasion-start"));
    await u.click(await screen.findByTestId("occasion-create"));
    const view = await screen.findByTestId("occasion-view");
    await u.click(within(view).getByTestId("add-kallt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    await waitFor(() => expect(server.state.list[0]?.dishes).toHaveLength(1));
    const [created, added] = server.state.changes;
    expect(created!.create).toMatchObject({ type: "jul", name: "Julbordet" });
    expect(added).toMatchObject({ create: null, header: null });
    expect(added!.dishesAdd).toHaveLength(1);

    await u.click(within(view).getByTestId("occasion-tab-list"));
    await u.click(await screen.findByRole("checkbox", { name: /Sill/ }));
    await waitFor(() => expect(server.state.list[0]?.checked).toHaveLength(1));
    expect(server.state.changes.at(-1)).toMatchObject({ dishesAdd: [], checksAdd: [expect.any(String)] });

    first.unmount();
    render(<Screen />);
    expect(await screen.findByTestId("occasion-card")).toHaveTextContent("1 rätt");
  });

  it("says so when a change could not be saved, and shows the household's version", async () => {
    const u = userEvent.setup();
    server.api.save = async () => ({ ok: false, error: { code: "occasions_save_failed" } }) as never;
    render(<Screen />);
    await u.click(await screen.findByTestId("occasion-start"));
    await u.click(await screen.findByTestId("occasion-create"));
    expect(await screen.findByRole("alert")).toHaveTextContent("inte att spara");
  });

  it("moves the occasions kept on this device to the household once, and forgets them here", async () => {
    const local = withDish(newOccasion({ type: "pask", date: "2027-03-27", guests: 6 }), { id: "11111111-1111-4111-8111-111111111111", title: "Sillsallad" }, "kallt");
    localStorage.setItem(occasionsStorageKey, JSON.stringify([local]));
    render(<Screen />);
    expect(await screen.findByText(/flyttats till hushållet/)).toBeInTheDocument();
    await waitFor(() => expect(server.state.list).toHaveLength(1));
    // The recipe is not among the household's: the dish stays with its title and no recipe.
    expect(server.state.list[0]).toMatchObject({ name: "Påskbordet", dishes: [{ title: "Sillsallad", recipeId: null }] });
    await waitFor(() => expect(localStorage.getItem(occasionsStorageKey)).toBeNull());
  });
});

describe("the look of it", () => {
  it("shows the days left, how far the table has come, and that the household sees it", async () => {
    const u = userEvent.setup();
    const view = await startJul(u);
    expect(within(view).getByTestId("occasion-hero")).toHaveTextContent("Julbordet");
    expect(within(view).getByTestId("occasion-growing")).toHaveTextContent("0 av 5 delar har rätter");
    expect(within(view).getByTestId("occasion-shared")).toHaveTextContent("Hela hushållet ser och kan ändra planen");
    await u.click(within(view).getByTestId("add-kallt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    expect(within(view).getByTestId("occasion-growing")).toHaveTextContent("1 av 5 delar har rätter. Saknas: varmt");
  });
});

describe("planning again", () => {
  it("makes a copy of a table with its dishes, which is a table of its own, and several can be open at once", async () => {
    const u = userEvent.setup();
    const view = await startJul(u);
    await u.click(within(view).getByTestId("add-kallt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    await u.click(within(view).getByTestId("occasion-copy"));
    await waitFor(() => expect(server.state.list).toHaveLength(2));
    expect(server.state.list.every((entry) => entry.dishes.length === 1)).toBe(true);
    expect(new Set(server.state.list.flatMap((entry) => entry.dishes.map((dish) => dish.id))).size).toBe(2);
    await u.click(screen.getByTestId("occasion-back"));
    expect(await screen.findAllByTestId("occasion-card")).toHaveLength(2);
  });
});

describe("the archive", () => {
  it("puts a done feast away, out of the list under way, and brings it back or copies it for next time", async () => {
    const u = userEvent.setup();
    const view = await startJul(u);
    await u.click(within(view).getByTestId("add-kallt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    await u.click(within(view).getByTestId("occasion-archive-it"));
    expect(within(view).getByTestId("occasion-status")).toHaveTextContent("Arkiverad");
    expect(within(view).queryByTestId("add-kallt")).not.toBeInTheDocument();
    await waitFor(() => expect(server.state.list[0]?.status).toBe("archived"));

    await u.click(screen.getByTestId("occasion-back"));
    expect(screen.getByText(/Inget pågår just nu/)).toBeInTheDocument();
    expect(screen.queryByTestId("occasion-list")?.children ?? []).toHaveLength(0);
    const archive = screen.getByTestId("occasion-archive");
    expect(archive).toHaveTextContent("Arkiv (1)");

    // A copy to plan again starts from it, and the archived one stays.
    await u.click(within(archive).getByTestId("occasion-card"));
    await u.click(await screen.findByTestId("occasion-copy"));
    await waitFor(() => expect(server.state.list).toHaveLength(2));
    expect(server.state.list.filter((entry) => entry.status === "archived")).toHaveLength(1);
    expect(server.state.list.find((entry) => entry.status === "planning")?.dishes).toHaveLength(1);

    await u.click(screen.getByTestId("occasion-back"));
    await u.click(within(screen.getByTestId("occasion-archive")).getByTestId("occasion-card"));
    await u.click(await screen.findByTestId("occasion-unarchive"));
    await waitFor(() => expect(server.state.list.every((entry) => entry.status === "planning")).toBe(true));
  });
});

describe("the shopping list works like the ordinary one", () => {
  async function withSill(u: ReturnType<typeof userEvent.setup>) {
    const view = await startJul(u);
    await u.click(within(view).getByTestId("add-kallt"));
    await u.click(within(await screen.findByTestId("picker-list")).getAllByRole("button")[0]!);
    await u.click(screen.getByRole("button", { name: "Klar" }));
    await u.click(within(view).getByTestId("occasion-tab-list"));
  }

  it("takes a line off, with Ångra, adds an own item, and clears the basket when the shopping is done", async () => {
    const u = userEvent.setup();
    await withSill(u);
    await u.type(await screen.findByTestId("own-item-input"), "Glögg");
    await u.click(screen.getByTestId("own-item-add"));
    expect(await screen.findByText("Glögg")).toBeInTheDocument();
    await waitFor(() => expect(server.state.list[0]?.checked.some((entry) => entry.endsWith(":Glögg"))).toBe(true));

    await u.click(screen.getByRole("button", { name: "Svep bort Sill" }));
    expect(screen.queryByRole("checkbox", { name: /Sill/ })).not.toBeInTheDocument();
    await u.click(screen.getByTestId("line-undo"));
    expect(await screen.findByRole("checkbox", { name: /Sill/ })).toBeInTheDocument();

    await u.click(screen.getByRole("checkbox", { name: /Sill/ }));
    await u.click(screen.getByRole("checkbox", { name: /Glögg/ }));
    expect(screen.getByTestId("list-basket")).toHaveTextContent("I korgen (2)");
    await u.click(screen.getByTestId("shopping-done"));
    expect(screen.queryByTestId("list-basket")).not.toBeInTheDocument();
    expect(screen.getByTestId("shopping-count")).toHaveTextContent(/Lägg till rätter/);
    await u.click(screen.getByTestId("shopping-restore"));
    expect(await screen.findByRole("checkbox", { name: /Sill/ })).toBeInTheDocument();
  });
});
