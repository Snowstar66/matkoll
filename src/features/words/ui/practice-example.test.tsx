import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { WordRow } from "../domain/cards";
import { phraseRows, starterItems } from "../domain/phrases";
import { createMemoryStore } from "./card-store";
import { Practice } from "./practice";

// A word that is practised shows a phrase it is in under its answer: that is how a glosa gets a use.

const row = (swedish: string, word: string): WordRow => ({ key: `es:${swedish}`, cardId: "c", cardTitle: "Köket", language: "es", word, swedish, box: null, hasPhoto: false });

describe("an example under the answer", () => {
  it("shows a phrase the word is in, in the language, when the answer is turned", async () => {
    const u = userEvent.setup();
    render(<Practice rows={[row("vatten", "el agua")]} store={createMemoryStore()} items={starterItems} onExit={() => {}} />);
    expect(screen.queryByTestId("words-example")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("words-turn"));
    expect(screen.getByTestId("words-example")).toHaveTextContent("Un vaso de agua, por favor");
    expect(screen.getByTestId("words-example")).toHaveTextContent("Ett glas vatten, tack");
  });

  it("shows none for a word no phrase has, and none under a phrase", async () => {
    const u = userEvent.setup();
    const { unmount } = render(<Practice rows={[row("zebra", "la cebra")]} store={createMemoryStore()} items={starterItems} onExit={() => {}} />);
    await u.click(screen.getByTestId("words-turn"));
    expect(screen.queryByTestId("words-example")).not.toBeInTheDocument();
    unmount();

    const phrase = phraseRows(starterItems.filter((item) => item.swedish === "Ett glas vatten, tack"), "es");
    render(<Practice rows={phrase} store={createMemoryStore()} items={starterItems} onExit={() => {}} />);
    await u.click(screen.getByTestId("words-turn"));
    expect(screen.queryByTestId("words-example")).not.toBeInTheDocument();
  });
});
