import type { WordRow } from "./cards";

// Ett prov: a paper like the ones in school, made from the words and phrases, marked afterwards by "the teacher" with ticks
// and crosses. Questions are multiple choice, or "samvetsfrågor" where the person says the word silently, turns the answer
// and marks themself. Nothing is typed and nothing is kept. Pure, so it is tested without a browser.

export type Level = "easy" | "medium" | "hard";

export const levels: Record<Level, { label: string; hint: string; options: number; self: number; both: boolean; similar: boolean }> = {
  easy: { label: "Lätt", hint: "3 alternativ, svenska till språket", options: 3, self: 0, both: false, similar: false },
  medium: { label: "Medel", hint: "4 alternativ, båda hållen och lite samvete", options: 4, self: 0.2, both: true, similar: false },
  hard: { label: "Svår", hint: "5 liknande alternativ, båda hållen och mer samvete", options: 5, self: 0.3, both: true, similar: true },
};

export const sizes = [10, 20, 30] as const;
export const sizeLabels: Record<(typeof sizes)[number], string> = { 10: "Förhör", 20: "Prov", 30: "Stort prov" };

/** Which way the question goes: to the language, or back to Swedish. */
export type Direction = "toLanguage" | "toSwedish";

export type Question = {
  id: number;
  kind: "choice" | "self";
  direction: Direction;
  /** What is asked: the Swedish text, or the text in the language. */
  prompt: string;
  /** The right answer, in the other language than the prompt. */
  answer: string;
  /** The alternatives of a choice, in the order shown; empty for a self question. */
  options: string[];
  /** The index of the right alternative; -1 for a self question. */
  correct: number;
  phrase: boolean;
  /** The row it came from, for practising what was missed. */
  rowKey: string;
};

const shuffle = <T>(list: readonly T[], random: () => number): T[] => {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
};

/** How alike two texts look, for the hard level's wrong alternatives: the same first letter and about the same length. */
const likeness = (a: string, b: string) => (a.charAt(0).toLowerCase() === b.charAt(0).toLowerCase() ? 2 : 0) + 1 / (1 + Math.abs(a.length - b.length));

/** How many questions a paper of `size` can have from `available` rows: never more than there are rows. */
export const questionCount = (size: number, available: number) => Math.min(size, available);

/** The paper: `size` questions (at most one per row) from `rows`, shuffled. Fewer than 2 rows gives none. */
export function buildQuiz(rows: readonly WordRow[], input: { size: number; level: Level }, random: () => number = Math.random): Question[] {
  if (rows.length < 2) return [];
  const settings = levels[input.level];
  const chosen = shuffle(rows, random).slice(0, questionCount(input.size, rows.length));
  return chosen.map((row, id) => {
    const direction: Direction = settings.both && random() < 0.5 ? "toSwedish" : "toLanguage";
    const prompt = direction === "toLanguage" ? row.swedish : row.word;
    const answer = direction === "toLanguage" ? row.word : row.swedish;
    const base = { id, direction, prompt, answer, phrase: row.phrase === true, rowKey: row.key };
    if (random() < settings.self) return { ...base, kind: "self" as const, options: [], correct: -1 };
    const pool = rows.filter((other) => other.key !== row.key).map((other) => (direction === "toLanguage" ? other.word : other.swedish)).filter((text, index, all) => text !== answer && all.indexOf(text) === index);
    const wrong = settings.similar ? [...shuffle(pool, random)].sort((a, b) => likeness(b, answer) - likeness(a, answer)).slice(0, settings.options - 1) : shuffle(pool, random).slice(0, settings.options - 1);
    if (wrong.length === 0) return { ...base, kind: "self" as const, options: [], correct: -1 };
    const options = shuffle([answer, ...wrong], random);
    return { ...base, kind: "choice" as const, options, correct: options.indexOf(answer) };
  });
}

/** What was answered: the index chosen for a choice, `true` or `false` for a self question (knew it, or did not), `null` for nothing. */
export type Answer = number | boolean | null;

export type Result = { question: Question; answer: Answer; right: boolean };

export type Grade = "MVG" | "VG" | "G" | "IG";

export type Marked = { score: number; total: number; percent: number; grade: Grade; gradeText: string; stars: 0 | 1 | 2 | 3; comment: string; results: Result[] };

const gradeOf = (percent: number): { grade: Grade; gradeText: string; stars: 0 | 1 | 2 | 3; comment: string } => {
  if (percent >= 90) return { grade: "MVG", gradeText: "Mycket väl godkänd", stars: 3, comment: "Utmärkt! Det här sitter. Bra jobbat." };
  if (percent >= 75) return { grade: "VG", gradeText: "Väl godkänd", stars: 2, comment: "Mycket bra. Nästan hela vägen fram." };
  if (percent >= 50) return { grade: "G", gradeText: "Godkänd", stars: 1, comment: "Godkänt, men det finns mer att hämta. Öva på det som blev fel." };
  return { grade: "IG", gradeText: "Icke godkänd", stars: 0, comment: "Det här behöver du öva mer på. Ta det i små steg, du kommer dit." };
};

/** The teacher's marking: a point for each right answer; an unanswered question is wrong. */
export function markQuiz(questions: readonly Question[], answers: readonly Answer[]): Marked {
  const results = questions.map((question, index): Result => {
    const answer = answers[index] ?? null;
    const right = question.kind === "choice" ? answer === question.correct : answer === true;
    return { question, answer, right };
  });
  const score = results.filter((result) => result.right).length;
  const total = questions.length;
  const percent = total === 0 ? 0 : Math.round((score / total) * 100);
  return { score, total, percent, results, ...gradeOf(percent) };
}

/**
 * The result as a message to send to someone: the subject, the score, the grade and stars, and a row of squares, a green one
 * for each right answer and a red one for each wrong (like a Wordle). Nothing of the words themselves.
 */
export function shareText(marked: Marked, input: { languageLabel: string; levelLabel: string }): string {
  const stars = "★".repeat(marked.stars) + "☆".repeat(3 - marked.stars);
  const squares = marked.results.map((result) => (result.right ? "🟩" : "🟥")).join("");
  return `Prov i ${input.languageLabel.toLowerCase()} (${input.levelLabel.toLowerCase()}): ${marked.score}/${marked.total}, ${marked.grade} ${stars}
${squares}
Gjort i Livskoll Språkträning`;
}

/** The rows of the questions that were wrong, to practise them. */
export const missedKeys = (marked: Marked) => marked.results.filter((result) => !result.right).map((result) => result.question.rowKey);

/** Whether every question has an answer. */
export const allAnswered = (questions: readonly Question[], answers: readonly Answer[]) => questions.every((_, index) => (answers[index] ?? null) !== null);
