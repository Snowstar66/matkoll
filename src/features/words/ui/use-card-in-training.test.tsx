import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ok, type Result } from "@/lib/errors";
import { saveOption } from "@/lib/options";
import { createMemoryStore } from "./card-store";
import { UseCardInTraining } from "./use-card-in-training";

// "Använd i Språkträning" on a förrådskort: the photo is fetched from the card, the names are translated in one text call
// and the card is kept with its boxes; nothing is read from the photo.

const downscaleImage = vi.fn<(file: Blob) => Promise<Result<Blob>>>();
vi.mock("@/lib/downscale-image", () => ({ downscaleImage: (file: Blob) => downscaleImage(file) }));

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
const box = { left: 0.1, top: 0.2, width: 0.3, height: 0.4 };
const things = [
  { name: "Kruka", box },
  { name: "Vas", box },
  { name: "Ljusstake", box: null },
];
const translated = [
  { swedish: "Kruka", words: { en: "pot", es: "la maceta", de: "der Topf", fr: "le pot" } },
  { swedish: "Vas", words: { en: "vase", es: "el jarrón", de: "die Vase", fr: "le vase" } },
];

beforeEach(() => {
  localStorage.clear();
  saveOption("wordLearning", true);
  downscaleImage.mockReset().mockResolvedValue(ok(new Blob(["small"], { type: "image/jpeg" })));
  fetchMock.mockReset().mockImplementation((url) =>
    Promise.resolve(url.startsWith("/api/things/photo") ? new Response(new Blob(["jpeg"], { type: "image/jpeg" })) : json({ ok: true, data: { items: translated } })),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const show = (store = createMemoryStore(true)) => {
  render(<UseCardInTraining cardId="k1" title="Köksskåpet" photoUrl="/api/things/photo/k1" things={things} store={store} />);
  return store;
};

describe("Använd i Språkträning", () => {
  it("keeps the card with its photo, its boxes and the names in four languages, translating only the names that have a box", async () => {
    const u = userEvent.setup();
    const store = show();
    await u.click(screen.getByTestId("card-menu-training"));
    await waitFor(() => expect(screen.getByTestId("training-open")).toHaveAttribute("href", "/sprak"));
    const sent = JSON.parse(fetchMock.mock.calls.find(([url]) => url === "/api/words/translate")![1]!.body as string) as { names: string[] };
    expect(sent.names).toEqual(["Kruka", "Vas"]);
    const [card] = await store.list();
    expect(card).toMatchObject({ id: "forrad:k1", title: "Köksskåpet", hasPhoto: true });
    expect(card!.words.map((entry) => [entry.swedish, entry.words.es, entry.box])).toEqual([
      ["Kruka", "la maceta", box],
      ["Vas", "el jarrón", box],
    ]);
    expect(await store.photo("forrad:k1")).not.toBeNull();
    expect(screen.getByText(/Klart: 2 glosor/)).toBeInTheDocument();
    expect(screen.getByTestId("card-menu-training")).toHaveTextContent("Uppdatera i Språkträning");
  });

  it("done again replaces the card instead of doubling it", async () => {
    const u = userEvent.setup();
    const store = show();
    await u.click(screen.getByTestId("card-menu-training"));
    await screen.findByTestId("training-open");
    await u.click(screen.getByTestId("card-menu-training"));
    await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => url === "/api/words/translate")).toHaveLength(2));
    await screen.findByTestId("training-open");
    expect(await store.list()).toHaveLength(1);
  });

  it("says so when the model could not be reached, and keeps nothing", async () => {
    const u = userEvent.setup();
    fetchMock.mockImplementation((url) =>
      Promise.resolve(url.startsWith("/api/things/photo") ? new Response(new Blob(["jpeg"])) : json({ ok: false, error: { code: "ai_unavailable" } })),
    );
    const store = show();
    await u.click(screen.getByTestId("card-menu-training"));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(await store.list()).toEqual([]);
  });

  it("asks for the Tillval when Språkträning is off", () => {
    saveOption("wordLearning", false);
    show();
    expect(screen.getByTestId("training-off")).toHaveTextContent("Slå på Språkträning");
    expect(screen.queryByTestId("card-menu-training")).not.toBeInTheDocument();
  });

  it("explains when no föremål has a box", async () => {
    const u = userEvent.setup();
    render(<UseCardInTraining cardId="k2" title="Hyllan" photoUrl="/api/things/photo/k2" things={[{ name: "Ljusstake", box: null }]} store={createMemoryStore(true)} />);
    await u.click(screen.getByTestId("card-menu-training"));
    expect(await screen.findByRole("alert")).toHaveTextContent("ruta");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
