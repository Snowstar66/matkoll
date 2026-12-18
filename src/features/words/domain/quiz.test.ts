import { describe, expect, it } from "vitest";
import type { WordRow } from "./cards";
import { buildQuiz, markQuiz, missedKeys, questionCount, shareText } from "./quiz";

const row = (swedish: string, word: string, phrase = false): WordRow => ({ key: `es:${swedish}`, cardId: "c", cardTitle: "Köket", language: "es", word, swedish, box: null, hasPhoto: false, phrase });
const rows = [row("vatten", "el agua"), row("bord", "la mesa"), row("stol", "la silla"), row("fönster", "la ventana"), row("dörr", "la puerta"), row("lampa", "la lámpara")];

/** A repeatable stand-in for Math.random. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe("buildQuiz", () => {
  it("makes one question per row at most, with the right answer among the alternatives, each text once", () => {
    const quiz = buildQuiz(rows, { size: 20, level: "medium" }, seeded(7));
    expect(quiz).toHaveLength(6);
    expect(new Set(quiz.map((question) => question.rowKey)).size).toBe(6);
    for (const question of quiz.filter((entry) => entry.kind === "choice")) {
      expect(question.options).toHaveLength(4);
      expect(question.options[question.correct]).toBe(question.answer);
      expect(new Set(question.options).size).toBe(question.options.length);
    }
  });

  it("asks only from Swedish at the easy level, with three alternatives and no conscience questions", () => {
    const quiz = buildQuiz(rows, { size: 10, level: "easy" }, seeded(3));
    expect(quiz.every((question) => question.kind === "choice" && question.direction === "toLanguage" && question.options.length === 3)).toBe(true);
    expect(quiz.every((question) => question.prompt === rows.find((entry) => entry.key === question.rowKey)!.swedish)).toBe(true);
  });

  it("goes both ways and has conscience questions on the harder levels, and five alternatives on the hardest", () => {
    const quiz = buildQuiz(Array.from({ length: 30 }, (_, index) => row(`ord${index}`, `palabra${index}`)), { size: 30, level: "hard" }, seeded(11));
    expect(quiz.some((question) => question.direction === "toSwedish")).toBe(true);
    expect(quiz.some((question) => question.kind === "self")).toBe(true);
    expect(quiz.filter((question) => question.kind === "choice").every((question) => question.options.length === 5)).toBe(true);
  });

  it("is no paper from fewer than two rows, and never asks for more than there are", () => {
    expect(buildQuiz([row("a", "b")], { size: 10, level: "easy" })).toEqual([]);
    expect(questionCount(30, 4)).toBe(4);
    expect(buildQuiz(rows.slice(0, 2), { size: 10, level: "hard" }, seeded(5))).toHaveLength(2);
  });
});

describe("markQuiz", () => {
  const quiz = buildQuiz(rows, { size: 10, level: "easy" }, seeded(1));

  it("gives a point for each right answer, an unanswered question being wrong, with the grade and stars", () => {
    const all = markQuiz(quiz, quiz.map((question) => question.correct));
    expect(all).toMatchObject({ score: 6, total: 6, percent: 100, grade: "MVG", stars: 3 });
    const none = markQuiz(quiz, quiz.map(() => null));
    expect(none).toMatchObject({ score: 0, grade: "IG", stars: 0 });
    expect(missedKeys(none)).toHaveLength(6);
  });

  it("marks a conscience question by what the person said", () => {
    const self = { id: 0, kind: "self" as const, direction: "toLanguage" as const, prompt: "vatten", answer: "el agua", options: [], correct: -1, phrase: false, rowKey: "es:vatten" };
    expect(markQuiz([self], [true]).score).toBe(1);
    expect(markQuiz([self], [false]).score).toBe(0);
    expect(markQuiz([self], [null]).score).toBe(0);
  });

  it("sets the grades at 90, 75 and 50 percent", () => {
    const make = (right: number) => markQuiz(quiz, quiz.map((question, index) => (index < right ? question.correct : null)));
    expect([make(6).grade, make(5).grade, make(3).grade, make(2).grade]).toEqual(["MVG", "VG", "G", "IG"]);
  });
});

describe("shareText", () => {
  it("says the subject, the score, the grade and stars and a row of squares, and nothing of the words", () => {
    const quiz = buildQuiz(rows, { size: 10, level: "easy" }, seeded(2));
    const marked = markQuiz(quiz, quiz.map((question, index) => (index < 5 ? question.correct : null)));
    const text = shareText(marked, { languageLabel: "Spanska", levelLabel: "Lätt" });
    expect(text).toContain("Prov i spanska (lätt): 5/6, VG ★★☆");
    expect(text).toContain("🟩🟩🟩🟩🟩🟥");
    for (const entry of rows) expect(text).not.toContain(entry.word);
  });
});
