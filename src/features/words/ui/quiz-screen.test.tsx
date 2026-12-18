import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { WordRow } from "../domain/cards";
import { QuizScreen } from "./quiz-screen";

// The signed-in account is read with use() in the app; here it is given at once.
const account = vi.hoisted(() => ({ name: "Pontus" as string | null }));
vi.mock("@/components/app-shell/account", () => ({ useAccount: () => (account.name ? { name: account.name, email: "p@example.se", initial: "P" } : null) }));

const row = (swedish: string, word: string): WordRow => ({ key: `es:${swedish}`, cardId: "c", cardTitle: "Köket", language: "es", word, swedish, box: null, hasPhoto: false });
const rows = [row("vatten", "el agua"), row("bord", "la mesa"), row("stol", "la silla"), row("fönster", "la ventana")];
const sources = [
  { id: "words", label: "Mina glosor", rows },
  { id: "stars", label: "Mina stjärnor", rows: [] },
];

const show = (props: Partial<React.ComponentProps<typeof QuizScreen>> = {}) =>
  render(<QuizScreen sources={sources} language="es" onLanguage={() => {}} onPractice={() => {}} onExit={() => {}} {...props} />);

describe("Prov", () => {
  it("is set up with what it is about, how big and how hard, and sources with too few words are not offered", async () => {
    show();
    const setup = screen.getByTestId("quiz-setup");
    expect(within(setup).getByRole("radio", { name: /Mina glosor/ })).toBeInTheDocument();
    expect(within(setup).queryByRole("radio", { name: /Mina stjärnor/ })).not.toBeInTheDocument();
    expect(within(setup).getByRole("radio", { name: /Förhör \(4\)/ })).toBeInTheDocument();
    expect(within(setup).getByRole("radio", { name: "Lätt" })).toBeChecked();
  });

  it("says what is missing when there are too few words", () => {
    show({ sources: [{ id: "words", label: "Mina glosor", rows: rows.slice(0, 1) }] });
    expect(screen.getByTestId("quiz-empty")).toHaveTextContent("minst två");
  });

  it("is handed out as a paper, answered, handed in and marked with ticks, crosses, score, grade and stars", async () => {
    const u = userEvent.setup();
    show();
    await u.click(screen.getByTestId("quiz-start"));
    const paper = screen.getByTestId("quiz-paper");
    expect(paper).toHaveTextContent("Prov i spanska");
    const questions = within(paper).getAllByTestId("quiz-question");
    expect(questions).toHaveLength(4);
    // Answer the first question right (the option that is its translation) and leave the rest.
    const first = within(questions[0]!).getAllByTestId("quiz-option");
    const answerOf = (text: string) => rows.find((entry) => text.includes(entry.swedish))!.word;
    const prompt = questions[0]!.textContent ?? "";
    const right = first.find((option) => option.textContent?.includes(answerOf(prompt)))!;
    await u.click(right);
    expect(right).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("quiz-handin")).toHaveTextContent("3 obesvarade");

    await u.click(screen.getByTestId("quiz-handin"));
    const marked = screen.getByTestId("quiz-marked");
    expect(within(marked).getByTestId("quiz-score")).toHaveTextContent("1/4");
    expect(within(marked).getByTestId("quiz-grade")).toHaveTextContent("IG");
    const results = within(marked).getAllByTestId("quiz-result");
    expect(results.filter((result) => result.getAttribute("data-right") === "true")).toHaveLength(1);
    expect(within(marked).getAllByText(/Rätt svar:/)).toHaveLength(3);
    expect(within(marked).getByTestId("quiz-stars")).toHaveAccessibleName("0 av 3 stjärnor");
  });

  it("gives full marks and three stars for a paper answered right, and offers a new one", async () => {
    const u = userEvent.setup();
    show();
    await u.click(screen.getByTestId("quiz-start"));
    for (const question of screen.getAllByTestId("quiz-question")) {
      const wanted = rows.find((entry) => (question.textContent ?? "").includes(entry.swedish))!.word;
      await u.click(within(question).getAllByTestId("quiz-option").find((option) => option.textContent?.includes(wanted))!);
    }
    await u.click(screen.getByTestId("quiz-handin"));
    expect(screen.getByTestId("quiz-score")).toHaveTextContent("4/4");
    expect(screen.getByTestId("quiz-grade")).toHaveTextContent("MVG");
    expect(screen.getByTestId("quiz-stars")).toHaveAccessibleName("3 av 3 stjärnor");
    expect(screen.queryByTestId("quiz-practice-missed")).not.toBeInTheDocument();
    await u.click(screen.getByTestId("quiz-again"));
    expect(screen.getByTestId("quiz-paper")).toBeInTheDocument();
  });

  it("practises what was missed", async () => {
    const u = userEvent.setup();
    const onPractice = vi.fn();
    show({ onPractice });
    await u.click(screen.getByTestId("quiz-start"));
    await u.click(screen.getByTestId("quiz-handin"));
    await u.click(screen.getByTestId("quiz-practice-missed"));
    expect(onPractice).toHaveBeenCalledTimes(1);
    expect(onPractice.mock.calls[0]![0]).toHaveLength(4);
  });

  it("has the name of whoever is signed in on the line for the name", async () => {
    const u = userEvent.setup();
    show();
    await u.click(screen.getByTestId("quiz-start"));
    expect(screen.getByTestId("quiz-name")).toHaveTextContent("Pontus");
  });

  it("marks what is right with an R and what is wrong with an F, in the margin", async () => {
    const u = userEvent.setup();
    show();
    await u.click(screen.getByTestId("quiz-start"));
    const first = screen.getAllByTestId("quiz-question")[0]!;
    const wanted = rows.find((entry) => (first.textContent ?? "").includes(entry.swedish))!.word;
    await u.click(within(first).getAllByTestId("quiz-option").find((option) => option.textContent?.includes(wanted))!);
    await u.click(screen.getByTestId("quiz-handin"));
    const results = screen.getAllByTestId("quiz-result");
    expect(within(results[0]!).getByRole("img", { name: "Rätt" })).toHaveTextContent("R");
    expect(within(results[1]!).getByRole("img", { name: "Fel" })).toHaveTextContent("F");
  });

  it("shares the result with the share sheet, or copies it when there is none", async () => {
    const u = userEvent.setup();
    const share = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    show();
    await u.click(screen.getByTestId("quiz-start"));
    await u.click(screen.getByTestId("quiz-handin"));
    await u.click(screen.getByTestId("quiz-share"));
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining("0/4") }));

    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await u.click(screen.getByTestId("quiz-share"));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Prov i spanska"));
    expect(await screen.findByTestId("quiz-shared")).toHaveTextContent("kopierat");
  });
});
