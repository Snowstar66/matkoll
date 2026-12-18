import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { saveOption } from "@/lib/options";
import type { ListRecipe } from "../domain/occasions";
import { OccasionsScreen } from "./occasions-screen";

const recipes: ListRecipe[] = [
  { id: "r1", title: "Sillsallad", originalServings: 4, lines: [{ ingredientId: "i-sill", amount: 400, unit: "g", isVague: false, originalText: "400 g sill" }] },
  { id: "r2", title: "Pannkakor", originalServings: 4, lines: [{ ingredientId: "i-mjol", amount: 3, unit: "dl", isVague: false, originalText: "3 dl mjöl" }] },
  { id: "r3", title: "Julskinka", originalServings: 10, lines: [{ ingredientId: "i-skinka", amount: 3, unit: "kg", isVague: false, originalText: "3 kg skinka" }] },
];
const names = { "i-sill": "Sill", "i-mjol": "Vetemjöl", "i-skinka": "Skinka" };

beforeEach(() => {
  localStorage.clear();
  saveOption("occasions", true);
});

async function startJul(u: ReturnType<typeof userEvent.setup>) {
  render(<OccasionsScreen recipes={recipes} names={names} />);
  await u.click(await screen.findByTestId("occasion-start"));
  await u.click(await screen.findByTestId("occasion-create"));
  return screen.findByTestId("occasion-view");
}

describe("Högtider", () => {
  it("is off by default and says where to turn it on", async () => {
    saveOption("occasions", false);
    render(<OccasionsScreen recipes={recipes} names={names} />);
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
    await u.click(screen.getByTestId("shopping-line"));
    expect(screen.getByTestId("shopping-line")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("shopping-count")).toHaveTextContent("0 av 1");
    await u.click(screen.getByTestId("occasion-tab-cook"));
    expect(screen.getAllByTestId("cook-day")[0]).toHaveTextContent("Samma dag");
  });

  it("removes a dish with Ångra, pauses and takes it up again, locks and unlocks, and is kept for the next visit", async () => {
    const u = userEvent.setup();
    const first = render(<OccasionsScreen recipes={recipes} names={names} />);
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
    render(<OccasionsScreen recipes={recipes} names={names} />);
    const card = await screen.findByTestId("occasion-card");
    expect(card).toHaveTextContent("Julbordet");
    expect(card).toHaveTextContent("1 rätter");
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
