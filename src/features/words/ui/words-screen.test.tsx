import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ok, type Result } from "@/lib/errors";
import { saveOption } from "@/lib/options";
import { openCardStore, resetCardStore } from "./card-store";
import { cardFrom } from "../domain/cards";
import { writeSavedWords } from "../domain/words";
import { WordsScreen } from "./words-screen";

// The screen: off without the Tillval, then a photo read once in all four languages, the labels in the photo in the
// language chosen (changed without reading again), a card kept, the list of cards with Föregående and Nästa, the table
// with a side hidden, and Öva. The photo is not decoded here (downscaleImage is mocked), the route is a mocked
// fetch, and the cards go to the store in memory (jsdom has no IndexedDB).

const downscaleImage = vi.fn<(file: Blob) => Promise<Result<Blob>>>();
vi.mock("@/lib/downscale-image", () => ({ downscaleImage: (file: Blob) => downscaleImage(file) }));

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
const box = { left: 0.1, top: 0.5, width: 0.4, height: 0.3 };
const words = [
  { swedish: "bord", words: { en: "table", es: "la mesa", de: "der Tisch", fr: "la table" }, box },
  { swedish: "stol", words: { en: "chair", es: "la silla", de: "der Stuhl", fr: "la chaise" }, box: { left: 0.6, top: 0.5, width: 0.2, height: 0.3 } },
  { swedish: "lampa", words: { en: "lamp", es: "la lámpara", de: "die Lampe", fr: "la lampe" }, box: null },
];

beforeEach(() => {
  window.history.replaceState(null, "", "/sprak");
  localStorage.clear();
  resetCardStore();
  saveOption("wordLearning", true);
  downscaleImage.mockReset().mockResolvedValue(ok(new Blob(["jpeg"], { type: "image/jpeg" })));
  fetchMock.mockReset().mockImplementation(() => Promise.resolve(answer({ ok: true, data: { words } })));
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:foto");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

const photo = () => new File(["x"], "rum.jpg", { type: "image/jpeg" });

type Names = { en?: string; es?: string; de?: string; fr?: string };
const kitchen: [string, Names][] = [
  ["bord", { es: "la mesa", fr: "la table" }],
  ["stol", { es: "la silla", fr: "la chaise" }],
];

/** A card already kept, as an earlier visit would have left it: each word as its Swedish name and its names. */
async function keep(id: string, title: string, at: string, list: [string, Names][] = kitchen) {
  const store = await openCardStore();
  await store.save(cardFrom({ id, title, at, hasPhoto: true, words: list.map(([swedish, names]) => ({ swedish, words: names, box })) }), new Blob(["jpeg"]));
}

async function readAPhoto(u: ReturnType<typeof userEvent.setup>) {
  await u.upload(await screen.findByTestId("words-file"), photo());
  await screen.findByTestId("words-save-card");
}

describe("Glosor", () => {
  it("is off by default and says where to turn it on", async () => {
    localStorage.clear();
    render(<WordsScreen />);
    expect(await screen.findByText(/Språkträning är avstängt/)).toBeInTheDocument();
    expect(screen.queryByTestId("words-photo-button")).not.toBeInTheDocument();
  });

  it("offers the four languages, each with its flag and a short name, and remembers the choice", async () => {
    const u = userEvent.setup();
    const first = render(<WordsScreen />);
    const group = await screen.findByRole("radiogroup", { name: "Språk" });
    expect(within(group).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["🇬🇧En", "🇪🇸Sp", "🇩🇪Ty", "🇫🇷Fr"]);
    await u.click(within(group).getByRole("radio", { name: "Tyska" }));
    first.unmount();
    render(<WordsScreen />);
    expect(await screen.findByRole("radio", { name: "Tyska" })).toBeChecked();
  });

  it("sends the photo once, with no language, and writes each word on its thing in the language chosen", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await u.click(await screen.findByRole("radio", { name: "Franska" }));
    await readAPhoto(u);
    const labels = await screen.findAllByTestId("words-label");
    // Two words have a box and are in the photo; the third is only in the list.
    expect(labels.map((label) => label.getAttribute("aria-label"))).toEqual(["la table, bord", "la chaise, stol"]);
    expect(within(screen.getByTestId("words-list")).getAllByRole("listitem")).toHaveLength(3);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/words/read");
    expect((init.body as FormData).get("language")).toBeNull();
  });

  it("changes the language of the words in the photo and in the list without reading the photo again", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await readAPhoto(u);
    expect((await screen.findAllByTestId("words-label")).map((label) => label.getAttribute("aria-label"))).toEqual(["la mesa, bord", "la silla, stol"]);
    await u.click(screen.getByRole("radio", { name: "Tyska" }));
    expect(screen.getAllByTestId("words-label").map((label) => label.getAttribute("aria-label"))).toEqual(["der Tisch, bord", "der Stuhl, stol"]);
    expect(within(screen.getByTestId("words-list")).getByText("die Lampe")).toBeInTheDocument();
    await u.click(screen.getByRole("radio", { name: "Engelska" }));
    expect(within(screen.getByTestId("words-list")).getByText("table")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reads several photos from the album one after the other, each as a reading of its own, and saves them all at once", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await u.upload(await screen.findByTestId("words-file"), [photo(), photo()]);
    expect(await screen.findByRole("heading", { name: "Bild 2 av 2" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Bild 1 av 2" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getAllByTestId("words-save-card")).toHaveLength(2);
    expect((screen.getAllByLabelText("Rubrik på kortet") as HTMLInputElement[]).map((input) => input.value)).toEqual([expect.stringMatching(/^Glosor /), expect.stringMatching(/\(2\)$/)]);

    await u.click(screen.getByTestId("words-save-all"));
    await waitFor(() => expect(screen.getAllByTestId("words-saved-note")).toHaveLength(2));
    expect(screen.queryByTestId("words-save-all")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("words-back-start"));
    expect(screen.getByTestId("words-tab-cards")).toHaveTextContent("2");
  });

  it("shows the Swedish word when a label is tapped", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await readAPhoto(u);
    const [first] = await screen.findAllByTestId("words-label");
    expect(first).not.toHaveTextContent("bord");
    await u.click(first!);
    expect(first).toHaveTextContent("bord");
  });

  it("says so when nothing could be named, and when the model could not be reached", async () => {
    const u = userEvent.setup();
    fetchMock.mockImplementationOnce(() => Promise.resolve(answer({ ok: true, data: { words: [] } })));
    render(<WordsScreen />);
    await u.upload(await screen.findByTestId("words-file"), photo());
    expect(await screen.findByRole("alert")).toHaveTextContent("inget tydligt");

    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await u.upload(screen.getByTestId("words-file"), photo());
    await waitFor(() => expect(screen.getByRole("alert")).not.toHaveTextContent("inget tydligt"));
  });
});

describe("the cards", () => {
  it("keeps a reading as a card with a title, lists it, and it is still there on the next visit", async () => {
    const u = userEvent.setup();
    const first = render(<WordsScreen />);
    await readAPhoto(u);
    const title = screen.getByLabelText("Rubrik på kortet");
    await u.clear(title);
    await u.type(title, "Vårt kök");
    await u.click(screen.getByTestId("words-save-card"));
    expect(await screen.findByTestId("words-saved-note")).toBeInTheDocument();
    await u.click(screen.getByTestId("words-back-start"));
    expect(screen.getByTestId("words-tab-cards")).toHaveTextContent("1");

    await u.click(screen.getByTestId("words-tab-cards"));
    const row = await screen.findByTestId("words-card-row");
    expect(row).toHaveTextContent("Vårt kök");
    expect(row).toHaveTextContent("3 ord");
    first.unmount();

    // A new visit starts on Start.
    window.history.replaceState(null, "", "/sprak");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    expect(await screen.findByText("Vårt kök")).toBeInTheDocument();
  });

  it("says what a card is for when there is none", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    expect(await screen.findByTestId("words-no-cards")).toHaveTextContent("Spara kort");
  });

  it("opens a card, renames it in place and takes one word off it", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click(await screen.findByTestId("words-card-row"));
    expect(await screen.findByTestId("words-photo")).toBeInTheDocument();

    const title = screen.getByLabelText("Rubrik");
    await u.clear(title);
    await u.type(title, "Matrummet");
    await u.tab();
    await u.click(screen.getByRole("button", { name: "Ta bort la mesa" }));
    await waitFor(() => expect(within(screen.getByTestId("words-list")).getAllByRole("listitem")).toHaveLength(1));

    await u.click(screen.getByTestId("words-card-back"));
    expect(await screen.findByTestId("words-card-row")).toHaveTextContent("Matrummet");
    expect(screen.getByTestId("words-card-row")).toHaveTextContent("1 ord");
  });

  it("takes a card away after asking, with its photo", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click(await screen.findByTestId("words-card-row"));
    await u.click(screen.getByTestId("words-card-delete"));
    await u.click(await screen.findByRole("button", { name: /^Ta bort$/ }));
    expect(await screen.findByTestId("words-no-cards")).toBeInTheDocument();
    expect(await (await openCardStore()).list()).toEqual([]);
  });

  it("goes to the next and the previous card, and says which card it is", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    await keep("k2", "Vardagsrummet", "2026-12-11T10:00:00Z", [["soffa", { es: "el sofá" }]]);
    await keep("k3", "Badrummet", "2026-12-12T10:00:00Z", [["handduk", { es: "la toalla" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    // Newest first: Badrummet, Vardagsrummet, Köket.
    await u.click((await screen.findAllByTestId("words-card-row"))[0]!);
    expect(screen.getByLabelText("Rubrik")).toHaveValue("Badrummet");
    expect(screen.getByTestId("words-card-position")).toHaveTextContent("1 av 3");
    expect(screen.getByTestId("words-card-prev")).toBeDisabled();

    await u.click(screen.getByTestId("words-card-next"));
    expect(screen.getByLabelText("Rubrik")).toHaveValue("Vardagsrummet");
    expect(screen.getByTestId("words-card-position")).toHaveTextContent("2 av 3");
    await u.click(screen.getByTestId("words-card-next"));
    expect(screen.getByLabelText("Rubrik")).toHaveValue("Köket");
    expect(screen.getByTestId("words-card-next")).toBeDisabled();
    await u.click(screen.getByTestId("words-card-prev"));
    expect(screen.getByLabelText("Rubrik")).toHaveValue("Vardagsrummet");
  });

  it("shows a card in another language without reading its photo again, and keeps the choice on the next card", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    await keep("k2", "Köket två", "2026-12-11T10:00:00Z");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click((await screen.findAllByTestId("words-card-row"))[0]!);
    expect(within(screen.getByTestId("words-list")).getByText("la mesa")).toBeInTheDocument();
    await u.click(screen.getByRole("radio", { name: "Franska" }));
    expect(within(screen.getByTestId("words-list")).getByText("la table")).toBeInTheDocument();
    expect(screen.getAllByTestId("words-label").map((label) => label.getAttribute("aria-label"))).toEqual(["la table, bord", "la chaise, stol"]);
    await u.click(screen.getByTestId("words-card-next"));
    expect(screen.getByRole("radio", { name: "Franska" })).toBeChecked();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("chooses several cards and practises their words together", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    await keep("k2", "Vardagsrummet", "2026-12-11T10:00:00Z", [["soffa", { es: "el sofá" }]]);
    await keep("k3", "Badrummet", "2026-12-12T10:00:00Z", [["handduk", { es: "la toalla" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click(await screen.findByTestId("words-choose"));
    expect(screen.getByTestId("words-practice-chosen")).toBeDisabled();
    const rows = screen.getAllByTestId("words-card-row");
    // Newest first: Badrummet, Vardagsrummet, Köket.
    await u.click(rows[0]!);
    await u.click(rows[2]!);
    expect(rows[0]).toBeChecked();
    expect(rows[1]).not.toBeChecked();
    expect(screen.getByTestId("words-practice-chosen")).toHaveTextContent("Öva valda (2 kort, 3 ord)");
    await u.click(screen.getByTestId("words-practice-chosen"));
    expect(screen.getByTestId("words-progress")).toHaveTextContent("0/3");
  });

  it("chooses all cards, and none again", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    await keep("k2", "Vardagsrummet", "2026-12-11T10:00:00Z", [["soffa", { es: "el sofá" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click(await screen.findByTestId("words-choose"));
    await u.click(screen.getByTestId("words-choose-all"));
    expect(screen.getByTestId("words-practice-chosen")).toHaveTextContent("Öva valda (2 kort, 3 ord)");
    await u.click(screen.getByTestId("words-choose-all"));
    expect(screen.getByTestId("words-practice-chosen")).toHaveTextContent("Välj kort att öva på");
    await u.click(screen.getByTestId("words-choose-done"));
    expect(screen.queryByTestId("words-practice-chosen")).not.toBeInTheDocument();
  });

  it("moves words saved one by one in the first version into a card", async () => {
    const u = userEvent.setup();
    writeSavedWords([{ word: "la mesa", swedish: "bord", language: "es", savedAt: "2026-12-01T10:00:00Z" }]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    expect(await screen.findByTestId("words-card-row")).toHaveTextContent("Sparade ord, spanska");
    expect(localStorage.getItem("livskoll-words-saved-v1")).toBe("[]");
  });
});

describe("the table", () => {
  it("has every word of every card once, in the language chosen", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    await keep("k2", "Vardagsrummet", "2026-12-11T10:00:00Z", [["bord", { es: "la mesa" }], ["soffa", { es: "el sofá" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    expect(await screen.findByTestId("words-count")).toHaveTextContent("3 ord");
    expect(screen.queryByRole("button", { name: "Alla språk" })).not.toBeInTheDocument();
  });

  it("changes language, says when a language has no words yet, and groups the words under the cards' titles", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    await keep("k2", "Café", "2026-12-11T10:00:00Z", [["bord", { fr: "la table basse" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    // Spanish: only the kitchen has it.
    expect(screen.getByTestId("words-count")).toHaveTextContent("2 ord");
    await u.click(screen.getByRole("radio", { name: "Franska" }));
    expect(screen.getByTestId("words-count")).toHaveTextContent("3 ord");
    await u.click(screen.getByTestId("words-group"));
    expect(screen.getByRole("heading", { name: "Café" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Köket" })).toBeInTheDocument();
    await u.click(screen.getByRole("radio", { name: "Tyska" }));
    expect(screen.getByTestId("words-count")).toHaveTextContent("0 ord");
    expect(screen.getByTestId("words-none-in-language")).toHaveTextContent("Inga ord på tyska");
  });

  it("hides the Swedish word until a row is tapped, then all at once with Visa alla", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    const table = await screen.findByTestId("words-all");
    expect(within(table).getByText("bord")).toBeInTheDocument();

    await u.click(screen.getByRole("radio", { name: "Göm svenskan" }));
    expect(within(table).queryByText("bord")).not.toBeInTheDocument();
    // The words stay in sight; the two Swedish words are closed.
    expect(within(table).getByText("la mesa")).toBeInTheDocument();
    expect(within(table).getAllByTestId("words-hidden")).toHaveLength(2);

    await u.click(within(table).getByRole("button", { name: "Visa svenskan för la mesa" }));
    expect(within(table).getByText("bord")).toBeInTheDocument();
    expect(within(table).queryByText("stol")).not.toBeInTheDocument();

    await u.click(screen.getByTestId("words-reveal-all"));
    expect(within(table).getByText("stol")).toBeInTheDocument();
    expect(screen.queryByTestId("words-reveal-all")).not.toBeInTheDocument();
  });

  it("can hide the word instead, to guess it from the Swedish", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    await u.click(await screen.findByRole("radio", { name: "Göm ordet" }));
    const table = screen.getByTestId("words-all");
    expect(within(table).queryByText("la mesa")).not.toBeInTheDocument();
    expect(within(table).getByText("bord")).toBeInTheDocument();
  });
});

describe("Öva", () => {
  it("goes through the words, brings a missed one back and ends with how many were known at once", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    await u.click(await screen.findByTestId("words-practice-table"));

    expect(screen.getByTestId("words-progress")).toHaveTextContent("0/2");
    // The first card is not known; the answer is shown only after "Visa svaret".
    expect(screen.queryByTestId("words-answer")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("words-turn"));
    expect(screen.getByTestId("words-answer")).toBeInTheDocument();
    await u.click(screen.getByTestId("words-not-yet"));
    expect(screen.getByTestId("words-progress")).toHaveTextContent("0/2");

    // The other card, then the missed one again: both known.
    for (let step = 0; step < 2; step++) {
      await u.click(screen.getByTestId("words-turn"));
      await u.click(screen.getByTestId("words-knew"));
    }
    expect(await screen.findByTestId("words-practice-done")).toBeInTheDocument();
    expect(screen.getByTestId("words-summary")).toHaveTextContent(/Du kunde 1 av 2 direkt\.|Du kunde alla 2 direkt/);
    await u.click(screen.getByTestId("words-practice-exit"));
    expect(await screen.findByTestId("words-table")).toBeInTheDocument();
  });

  it("counts words known in a row with a flame, and gives stars at the end", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z", [["bord", { es: "la mesa" }], ["stol", { es: "la silla" }], ["lampa", { es: "la lámpara" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    await u.click(await screen.findByTestId("words-practice-table"));
    expect(screen.queryByTestId("words-streak")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("words-turn"));
    await u.click(screen.getByTestId("words-knew"));
    expect(screen.queryByTestId("words-streak")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("words-turn"));
    await u.click(screen.getByTestId("words-knew"));
    expect(screen.getByTestId("words-streak")).toHaveTextContent("🔥 2");
    await u.click(screen.getByTestId("words-turn"));
    await u.click(screen.getByTestId("words-knew"));
    expect(await screen.findByTestId("words-practice-done")).toBeInTheDocument();
    expect(screen.getByTestId("words-stars")).toHaveAccessibleName("3 av 3 stjärnor");
    expect(screen.getByTestId("words-best-streak")).toHaveTextContent("Längsta svit: 3");
  });

  it("marks the thing in the photo when the card has one, and gives the Swedish word as a hint on request", async () => {
    const u = userEvent.setup();
    await keep("k1", "Köket", "2026-12-10T10:00:00Z", [["bord", { es: "la mesa" }]]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click(await screen.findByTestId("words-card-row"));
    await u.click(await screen.findByTestId("words-practice-card"));
    expect(await screen.findByTestId("words-highlight")).toBeInTheDocument();
    expect(screen.queryByTestId("words-hint")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("words-show-hint"));
    expect(screen.getByTestId("words-hint")).toHaveTextContent("bord");
  });

  it("shows the Swedish word instead when the word has no photo to show", async () => {
    const u = userEvent.setup();
    writeSavedWords([{ word: "la mesa", swedish: "bord", language: "es", savedAt: "2026-12-01T10:00:00Z" }]);
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-table"));
    await u.click(await screen.findByTestId("words-practice-table"));
    expect(await screen.findByTestId("words-front-swedish")).toHaveTextContent("bord");
  });
});

describe("Fraser", () => {
  const openPhrases = async (u: ReturnType<typeof userEvent.setup>) => {
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-phrases"));
    return screen.findByTestId("words-phrases");
  };
  const countOf = (view: HTMLElement) => Number(within(view).getByTestId("phrases-count").textContent?.match(/^\d+/)?.[0]);

  it("lists the everyday phrases in the language chosen, and changes language without anything fetched", async () => {
    const u = userEvent.setup();
    const view = await openPhrases(u);
    expect(within(view).getByText("¡Hola!")).toBeInTheDocument();
    expect(within(view).getByText("Hej!")).toBeInTheDocument();
    await u.click(within(view).getByRole("radio", { name: "Tyska" }));
    expect(within(view).getByText("Hallo!")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("switches between phrases and words, and narrows to a theme", async () => {
    const u = userEvent.setup();
    const view = await openPhrases(u);
    const all = countOf(view);
    await u.click(within(view).getByRole("radio", { name: "Äta och dricka" }));
    const food = countOf(view);
    expect(food).toBeGreaterThan(5);
    expect(food).toBeLessThan(all);
    expect(within(view).queryByText("¡Hola!")).not.toBeInTheDocument();

    await u.click(within(view).getByRole("radio", { name: /^Glosor/ }));
    expect(within(view).getByTestId("phrases-count")).toHaveTextContent("glosor på spanska");
    expect(within(view).getByText("el agua")).toBeInTheDocument();
  });

  it("hides the Swedish and opens it row by row, like the table", async () => {
    const u = userEvent.setup();
    const view = await openPhrases(u);
    await u.click(within(view).getByRole("radio", { name: "Göm svenskan" }));
    expect(within(view).queryByText("Hej!")).not.toBeInTheDocument();
    await u.click(within(view).getByRole("button", { name: "Visa svenskan för ¡Hola!" }));
    expect(within(view).getByText("Hej!")).toBeInTheDocument();
  });

  it("practises the phrases shown, asked as 'Hur säger man det' with the Swedish phrase in front", async () => {
    const u = userEvent.setup();
    const view = await openPhrases(u);
    await u.click(within(view).getByRole("radio", { name: "Handla" }));
    const shown = countOf(view);
    await u.click(within(view).getByTestId("phrases-practice"));
    expect(await screen.findByTestId("words-front-swedish")).toBeInTheDocument();
    expect(screen.getByTestId("words-front")).toHaveTextContent("Hur säger man det på spanska?");
    expect(screen.getByTestId("words-progress")).toHaveTextContent(`0/${shown}`);
  });

  it("fetches new phrases for the theme chosen, sending what is already had, and keeps them on the phone", async () => {
    const u = userEvent.setup();
    const fresh = { swedish: "Var kan jag hyra en cykel?", words: { en: "Where can I rent a bike?", es: "¿Dónde puedo alquilar una bicicleta?", de: "Wo kann ich ein Fahrrad mieten?", fr: "Où puis-je louer un vélo ?" } };
    fetchMock.mockImplementationOnce(() => Promise.resolve(answer({ ok: true, data: { items: [fresh, { ...fresh, swedish: "Hej!" }] } })));
    const first = render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-phrases"));
    const view = await screen.findByTestId("words-phrases");
    await u.click(within(view).getByRole("radio", { name: "Hitta och resa" }));
    await u.click(within(view).getByTestId("phrases-fetch"));
    expect(await within(view).findByTestId("phrases-message")).toHaveTextContent("1 nya fraser i hitta och resa");

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/words/more");
    const sent = JSON.parse(init.body as string) as { kind: string; topic: string; known: string[] };
    expect(sent).toMatchObject({ kind: "phrases", topic: "Hitta och resa" });
    expect(sent.known).toContain("Hej!");
    expect(within(view).getByText("¿Dónde puedo alquilar una bicicleta?")).toBeInTheDocument();

    first.unmount();
    window.history.replaceState(null, "", "/sprak");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-phrases"));
    await u.click(await screen.findByRole("radio", { name: "Hitta och resa" }));
    expect(await screen.findByText("¿Dónde puedo alquilar una bicicleta?")).toBeInTheDocument();
  });

  it("says when nothing new came, and when the model could not be reached", async () => {
    const u = userEvent.setup();
    fetchMock.mockImplementationOnce(() => Promise.resolve(answer({ ok: true, data: { items: [] } })));
    const view = await openPhrases(u);
    await u.click(within(view).getByTestId("phrases-fetch"));
    expect(await within(view).findByTestId("phrases-message")).toHaveTextContent("Inget nytt");
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await u.click(within(view).getByTestId("phrases-fetch"));
    await waitFor(() => expect(within(view).getByTestId("phrases-message")).not.toHaveTextContent("Inget nytt"));
  });
});

describe("Start", () => {
  it("is the first page: train what there is, or add material, and says what is missing", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    const start = await screen.findByTestId("words-start");
    expect(within(start).getByTestId("start-practice-words")).toBeDisabled();
    expect(within(start).getByTestId("start-practice-words")).toHaveTextContent("Inga än");
    expect(within(start).getByTestId("words-stats")).toHaveTextContent("Glosor");
    expect(within(start).getByText(/Använd i Språkträning/)).toBeInTheDocument();
    await u.click(within(start).getByTestId("start-add-more"));
    expect(await screen.findByTestId("words-phrases")).toBeInTheDocument();
  });

  it("practises the words of the cards in the language chosen", async () => {
    const u = userEvent.setup();
    await keep("a", "Köket", "2026-12-17T10:00:00.000Z");
    render(<WordsScreen />);
    const button = await screen.findByTestId("start-practice-words");
    await waitFor(() => expect(button).toBeEnabled());
    expect(button).toHaveTextContent("Öva glosor");
    expect(button).toHaveTextContent("2 ord");
    await u.click(button);
    expect(await screen.findByTestId("words-practice")).toBeInTheDocument();
  });
});

describe("Fraser: how many, stars, and clearing", () => {
  const fresh = { swedish: "Var kan jag hyra en cykel?", words: { en: "Where can I rent a bike?", es: "¿Dónde puedo alquilar una bicicleta?", de: "Wo kann ich ein Fahrrad mieten?", fr: "Où puis-je louer un vélo ?" } };
  const openPhrases = async (u: ReturnType<typeof userEvent.setup>) => {
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-phrases"));
    return screen.findByTestId("words-phrases");
  };

  it("asks for the number chosen, in the theme chosen", async () => {
    const u = userEvent.setup();
    fetchMock.mockImplementationOnce(() => Promise.resolve(answer({ ok: true, data: { items: [fresh] } })));
    const view = await openPhrases(u);
    await u.click(within(view).getByRole("radio", { name: "Handla" }));
    expect(within(view).getByTestId("phrases-more")).toHaveTextContent("läggs i handla");
    await u.click(within(view).getByRole("radio", { name: "20 st" }));
    expect(within(view).getByTestId("phrases-fetch")).toHaveTextContent("Hämta 20 nya fraser");
    await u.click(within(view).getByTestId("phrases-fetch"));
    await within(view).findByTestId("phrases-message");
    const sent = JSON.parse(fetchMock.mock.calls[0]![1].body as string) as { count: number; topic: string };
    expect(sent).toMatchObject({ count: 20, topic: "Handla" });
  });

  it("stars what is to be learnt first, puts it on top, keeps it, and can show only the stars", async () => {
    const u = userEvent.setup();
    const first = render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-phrases"));
    let view = await screen.findByTestId("words-phrases");
    const before = within(view).getAllByRole("listitem")[0]!;
    expect(before).not.toHaveTextContent("Tack så mycket");
    await u.click(within(view).getByRole("button", { name: "Vill lära mig först: Muchas gracias" }));
    expect(within(view).getAllByRole("listitem")[0]).toHaveTextContent("Muchas gracias");
    expect(within(view).getByRole("button", { name: "Vill lära mig först: Muchas gracias" })).toHaveAttribute("aria-pressed", "true");

    first.unmount();
    window.history.replaceState(null, "", "/sprak");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-phrases"));
    view = await screen.findByTestId("words-phrases");
    expect(within(view).getAllByRole("listitem")[0]).toHaveTextContent("Muchas gracias");
    await u.click(within(view).getByTestId("phrases-only-starred"));
    expect(within(view).getAllByRole("listitem")).toHaveLength(1);
    await u.click(within(view).getByTestId("phrases-only-starred"));
    expect(within(view).getByTestId("phrases-practice-starred")).toHaveTextContent("(1)");
  });

  it("removes one fetched item with its bin, or all fetched ones shown after asking; the app's own have no bin", async () => {
    const u = userEvent.setup();
    const other = { ...fresh, swedish: "Vilken tid stänger ni?", words: { en: "What time do you close?", es: "¿A qué hora cierran?", de: "Wann schließen Sie?", fr: "À quelle heure fermez-vous ?" } };
    fetchMock.mockImplementationOnce(() => Promise.resolve(answer({ ok: true, data: { items: [fresh, other] } })));
    const view = await openPhrases(u);
    expect(within(view).queryByTestId("phrases-clear")).not.toBeInTheDocument();
    await u.click(within(view).getByTestId("phrases-fetch"));
    await within(view).findByTestId("phrases-message");
    expect(within(view).getByTestId("phrases-clear")).toHaveTextContent("(2)");
    expect(within(view).queryByRole("button", { name: "Ta bort ¡Hola!" })).not.toBeInTheDocument();

    await u.click(within(view).getByRole("button", { name: "Ta bort ¿Dónde puedo alquilar una bicicleta?" }));
    expect(within(view).queryByText("¿Dónde puedo alquilar una bicicleta?")).not.toBeInTheDocument();
    expect(within(view).getByTestId("phrases-clear")).toHaveTextContent("(1)");

    await u.click(within(view).getByTestId("phrases-clear"));
    expect(within(view).getByTestId("phrases-clear-ask")).toBeInTheDocument();
    await u.click(within(view).getByTestId("phrases-clear-yes"));
    expect(within(view).queryByText("¿A qué hora cierran?")).not.toBeInTheDocument();
    expect(within(view).queryByTestId("phrases-clear")).not.toBeInTheDocument();
    expect(within(view).getByText("¡Hola!")).toBeInTheDocument();
  });
});

describe("Tillbaka", () => {
  it("goes back to Start from a card, one step at a time, before it leaves Språkträning", async () => {
    const u = userEvent.setup();
    await keep("a", "Köket", "2026-12-17T10:00:00.000Z");
    window.history.replaceState(null, "", "/sprak");
    render(<WordsScreen />);
    await u.click(await screen.findByTestId("words-tab-cards"));
    await u.click(await screen.findByRole("button", { name: /Köket/ }));
    expect(window.location.search).toContain("kort=a");
    window.history.back();
    await waitFor(() => expect(window.location.search).toBe("?vy=cards"));
    expect(await screen.findByTestId("words-tabs")).toBeInTheDocument();
    window.history.back();
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(await screen.findByTestId("words-start")).toBeInTheDocument();
  });
});

describe("Start as a dashboard", () => {
  it("shows what there is as figures and the ways on as tiles, and the other pages have a bar back to Start instead of tabs", async () => {
    const u = userEvent.setup();
    await keep("a", "Köket", "2026-12-17T10:00:00.000Z");
    render(<WordsScreen />);
    const start = await screen.findByTestId("words-start");
    await waitFor(() => expect(within(start).getByTestId("words-stats")).toHaveTextContent("2Glosor"));
    expect(within(start).getByTestId("words-stats")).toHaveTextContent("1Kort");
    expect(within(start).getByTestId("start-quiz")).toBeEnabled();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    await u.click(within(start).getByTestId("start-quiz"));
    expect(await screen.findByTestId("quiz-setup")).toBeInTheDocument();
    expect(screen.getByTestId("words-tabs")).toHaveTextContent("Prov");
    await u.click(screen.getByTestId("words-back-start"));
    expect(await screen.findByTestId("words-start")).toBeInTheDocument();
  });
});
