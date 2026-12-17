import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ok, type Result } from "@/lib/errors";
import { saveOption } from "@/lib/options";
import { WordsScreen } from "./words-screen";

// The screen: off without the Tillval, then a language, a photo, the labels in the photo and the saved words. The photo is
// not decoded here (downscaleImage is mocked) and the route is a mocked fetch.

const downscaleImage = vi.fn<(file: Blob) => Promise<Result<Blob>>>();
vi.mock("@/lib/downscale-image", () => ({ downscaleImage: (file: Blob) => downscaleImage(file) }));

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
const words = [
  { word: "la mesa", swedish: "bord", box: { left: 0.1, top: 0.5, width: 0.4, height: 0.3 } },
  { word: "la silla", swedish: "stol", box: { left: 0.6, top: 0.5, width: 0.2, height: 0.3 } },
  { word: "la lámpara", swedish: "lampa", box: null },
];

beforeEach(() => {
  localStorage.clear();
  saveOption("wordLearning", true);
  downscaleImage.mockReset().mockResolvedValue(ok(new Blob(["jpeg"], { type: "image/jpeg" })));
  fetchMock.mockReset().mockImplementation(() => Promise.resolve(answer({ ok: true, data: { words } })));
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:foto");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

const photo = () => new File(["x"], "rum.jpg", { type: "image/jpeg" });

describe("Glosor", () => {
  it("is off by default and says where to turn it on", async () => {
    localStorage.clear();
    render(<WordsScreen />);
    expect(await screen.findByText(/Glosor är avstängt/)).toBeInTheDocument();
    expect(screen.queryByTestId("words-photo-button")).not.toBeInTheDocument();
  });

  it("offers the four languages and remembers the choice", async () => {
    const u = userEvent.setup();
    const first = render(<WordsScreen />);
    const group = await screen.findByRole("radiogroup", { name: "Språk" });
    expect(within(group).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["Engelska", "Spanska", "Tyska", "Franska"]);
    await u.click(within(group).getByRole("radio", { name: "Tyska" }));
    first.unmount();
    render(<WordsScreen />);
    expect(await screen.findByRole("radio", { name: "Tyska" })).toBeChecked();
  });

  it("sends the photo with the language and writes each word on its thing", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await u.click(await screen.findByRole("radio", { name: "Franska" }));
    await u.upload(screen.getByTestId("words-file"), photo());
    const labels = await screen.findAllByTestId("words-label");
    // Two words have a box and are in the photo; the third is only in the list.
    expect(labels.map((label) => label.getAttribute("aria-label"))).toEqual(["la mesa, bord", "la silla, stol"]);
    expect(within(screen.getByTestId("words-list")).getAllByRole("listitem")).toHaveLength(3);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/words/read");
    expect((init.body as FormData).get("language")).toBe("fr");
  });

  it("shows the Swedish word when a label is tapped", async () => {
    const u = userEvent.setup();
    render(<WordsScreen />);
    await u.upload(await screen.findByTestId("words-file"), photo());
    const [first] = await screen.findAllByTestId("words-label");
    expect(first).not.toHaveTextContent("bord");
    await u.click(first!);
    expect(first).toHaveTextContent("bord");
  });

  it("saves words to a list on the phone, one by one or all, and takes them away again", async () => {
    const u = userEvent.setup();
    const first = render(<WordsScreen />);
    await u.upload(await screen.findByTestId("words-file"), photo());
    await u.click(await screen.findByRole("button", { name: "Spara la mesa" }));
    expect(within(screen.getByTestId("words-saved")).getByText("la mesa")).toBeInTheDocument();
    await u.click(screen.getByTestId("words-save-all"));
    expect(within(screen.getByTestId("words-saved")).getAllByRole("listitem")).toHaveLength(3);
    first.unmount();

    render(<WordsScreen />);
    const list = await screen.findByTestId("words-saved");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    await u.click(within(list).getByRole("button", { name: "Ta bort la silla" }));
    await waitFor(() => expect(within(screen.getByTestId("words-saved")).getAllByRole("listitem")).toHaveLength(2));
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
