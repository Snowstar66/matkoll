import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ok } from "@/lib/errors";
import { fakeAi } from "../../../../tests/mocks/fake-ai-jobs";

// Story 20.1: "Lägg till ett recept" in the welcome tour opens Importera recept on Recept.

const find = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai-jobs-client", async () => (await import("../../../../tests/mocks/fake-ai-jobs")).fakeAiJobsModule);
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("../actions/find-recipe-by-source", () => ({ findRecipeBySource: find }));
vi.mock("@/lib/downscale-image", () => ({ downscaleImage: async (file: Blob) => ({ ok: true, data: file }) }));

const { ImportRecipeProvider, requestImportSheet } = await import("./import-sheet");

beforeEach(() => {
  fakeAi.reset();
  find.mockReset();
});

const sheet = () => screen.queryByRole("dialog", { name: "Importera recept" });

describe("requestImportSheet", () => {
  it("opens the sheet on the Recept that shows, once per request", async () => {
    const { unmount } = render(<ImportRecipeProvider>Recept</ImportRecipeProvider>);
    expect(sheet()).toBeNull();
    act(() => requestImportSheet());
    expect(sheet()).toBeInTheDocument();
    unmount();
    // A request already handled does not open the sheet again on the next Recept.
    render(<ImportRecipeProvider>Recept</ImportRecipeProvider>);
    expect(sheet()).toBeNull();
  });

  it("opens the sheet on a Recept that shows after the request", () => {
    requestImportSheet();
    render(<ImportRecipeProvider>Recept</ImportRecipeProvider>);
    expect(sheet()).toBeInTheDocument();
  });
});

describe("a link that is already in Recept (UX-23)", () => {
  it("says it exists and offers Öppna receptet and Spara en kopia instead of reading it again", async () => {
    find.mockResolvedValue(ok({ id: "r1", title: "Bakad fetaost" }));
    requestImportSheet();
    render(<ImportRecipeProvider>Recept</ImportRecipeProvider>);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Länk till receptet"), "https://www.tasteline.com/recept/bakad-fetaost");
    await user.click(screen.getByRole("button", { name: "Läs in recept" }));
    expect(await screen.findByText("Bakad fetaost finns redan.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Öppna receptet" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Spara en kopia" })).toBeInTheDocument();
    expect(find).toHaveBeenCalledWith("https://www.tasteline.com/recept/bakad-fetaost");
  });
});

describe("photos of a recipe", () => {
  const pageFiles = (count: number) => Array.from({ length: count }, (_, index) => new File([`page ${index + 1}`], `page-${index + 1}.jpg`, { type: "image/jpeg" }));

  async function choose(files: File[]) {
    requestImportSheet();
    render(<ImportRecipeProvider>Recept</ImportRecipeProvider>);
    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: "Foto" }));
    const pickers = document.querySelectorAll<HTMLInputElement>('input[type="file"]:not([capture])');
    expect(pickers).toHaveLength(1);
    // The picker takes several photos at once: the pages of one recipe.
    expect(pickers[0]!.multiple).toBe(true);
    await user.upload(pickers[0]!, files);
  }

  it("sends several chosen photos together as the pages of one recipe, in order", async () => {
    await choose(pageFiles(3));
    const call = fakeAi.calls.find((entry) => entry.path === "/api/ai/jobs/recipe-photos");
    expect(call).toBeDefined();
    const form = call!.form as FormData;
    expect(form.getAll("image")).toHaveLength(3);
    expect(fakeAi.calls.filter((entry) => entry.path === "/api/ai/jobs/photo")).toHaveLength(0);
  });

  it("sends one photo as before, to the single-photo job", async () => {
    await choose(pageFiles(1));
    expect(fakeAi.calls.map((entry) => entry.path)).toEqual(["/api/ai/jobs/photo"]);
  });

  it("takes at most six pages and says how many were left out", async () => {
    await choose(pageFiles(8));
    const call = fakeAi.calls.find((entry) => entry.path === "/api/ai/jobs/recipe-photos");
    expect((call!.form as FormData).getAll("image")).toHaveLength(6);
    expect(screen.getByText("Högst 6 sidor. 2 bilder kom inte med.")).toBeInTheDocument();
  });

  it("tells that a recipe of several pages can be read from several photos", async () => {
    requestImportSheet();
    render(<ImportRecipeProvider>Recept</ImportRecipeProvider>);
    await userEvent.setup().click(screen.getByRole("tab", { name: "Foto" }));
    expect(screen.getByTestId("photo-pages-help")).toHaveTextContent("flera sidor");
  });
});
