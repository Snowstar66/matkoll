"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/button";
import { Chip, ChipRow } from "@/components/chip";
import { StarIcon } from "@/components/icons";
import type { WordRow } from "../domain/cards";
import {
  type Answer,
  buildQuiz,
  type Level,
  levels,
  type Marked,
  markQuiz,
  missedKeys,
  type Question,
  questionCount,
  sizeLabels,
  sizes,
} from "../domain/quiz";
import { languageLabels, type WordLanguage } from "../domain/words";
import { LanguageChips } from "./language-chips";
import { SpeakButton } from "./speak-button";

// Prov: a paper as in school. Set it up (what it is about, how big, how hard), "the teacher hands it out", the questions are
// answered with a tap (multiple choice, or silently with the conscience: say it in your head, turn the answer and mark
// yourself), it is handed in and marked with red ticks and crosses, a score, a grade and stars. Nothing is kept.

type Source = { id: string; label: string; rows: WordRow[] };

const ink = "text-paper-ink";
const red = "text-paper-red";
const paper = "rounded-lg border border-paper-edge bg-paper shadow-sm";
const hand = { fontFamily: '"Segoe Script", "Bradley Hand", "Marker Felt", "Comic Sans MS", cursive' };
const letters = ["a", "b", "c", "d", "e"];

/** A red tick, drawn by hand-ish strokes: "rätt". */
function Tick() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M3 13.5l5.5 5.5L21 5.5" fill="none" stroke="var(--paper-red)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A red cross: "fel". */
function Cross() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M5 5l14 14M19 5L5 19" fill="none" stroke="var(--paper-red)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function QuizScreen({ sources, language, onLanguage, onPractice, onExit }: { sources: readonly Source[]; language: WordLanguage; onLanguage: (language: WordLanguage) => void; onPractice: (rows: WordRow[]) => void; onExit: () => void }) {
  const usable = sources.filter((source) => source.rows.length >= 2);
  const [sourceId, setSourceId] = useState<string>(usable[0]?.id ?? "");
  const [size, setSize] = useState<(typeof sizes)[number]>(10);
  const [level, setLevel] = useState<Level>("easy");
  const [paperQuestions, setPaperQuestions] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [marked, setMarked] = useState<Marked | null>(null);

  const source = usable.find((entry) => entry.id === sourceId) ?? usable[0] ?? null;

  if (!source) {
    return (
      <div className="flex flex-col gap-3" data-testid="quiz-empty">
        <p className="text-body text-ink-2">Det behövs minst två glosor eller fraser för ett prov. Fota ett rum, använd ett förrådskort eller öva fraser först.</p>
        <Button variant="secondary" fullWidth onClick={onExit}>
          Tillbaka
        </Button>
      </div>
    );
  }

  const start = () => {
    const made = buildQuiz(source.rows, { size, level });
    setPaperQuestions(made);
    setAnswers(made.map(() => null));
    setMarked(null);
  };

  if (!paperQuestions) {
    return (
      <div className="flex flex-col gap-4" data-testid="quiz-setup">
        <p className="text-body text-ink-2">Ett prov som i skolan, på {languageLabels[language].toLowerCase()}. Du svarar, lämnar in och får det rättat med röda bockar och betyg. Inget sparas.</p>
        <LanguageChips language={language} onChange={onLanguage} />
        <section className="flex flex-col gap-2">
          <h2 className="text-section-label text-ink-2">Vad ska provet handla om?</h2>
          <ChipRow role="radiogroup" aria-label="Underlag" data-testid="quiz-sources">
            {usable.map((entry) => (
              <Chip key={entry.id} role="radio" aria-checked={source.id === entry.id} selected={source.id === entry.id} count={entry.rows.length} onClick={() => setSourceId(entry.id)}>
                {entry.label}
              </Chip>
            ))}
          </ChipRow>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-section-label text-ink-2">Hur stort?</h2>
          <ChipRow role="radiogroup" aria-label="Storlek" data-testid="quiz-sizes">
            {sizes.map((entry) => (
              <Chip key={entry} role="radio" aria-checked={size === entry} selected={size === entry} onClick={() => setSize(entry)}>
                {`${sizeLabels[entry]} (${questionCount(entry, source.rows.length)})`}
              </Chip>
            ))}
          </ChipRow>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-section-label text-ink-2">Hur svårt?</h2>
          <ChipRow role="radiogroup" aria-label="Svårighet" data-testid="quiz-levels">
            {(Object.keys(levels) as Level[]).map((entry) => (
              <Chip key={entry} role="radio" aria-checked={level === entry} selected={level === entry} onClick={() => setLevel(entry)}>
                {levels[entry].label}
              </Chip>
            ))}
          </ChipRow>
          <p className="text-meta text-ink-2">{levels[level].hint}</p>
        </section>
        <Button fullWidth onClick={start} data-testid="quiz-start">
          Dela ut provet
        </Button>
        <Button variant="text" fullWidth onClick={onExit}>
          Tillbaka
        </Button>
      </div>
    );
  }

  if (marked) {
    return (
      <Marking
        marked={marked}
        language={language}
        level={level}
        onAgain={start}
        onPractice={() => {
          const missed = new Set(missedKeys(marked));
          onPractice(source.rows.filter((row) => missed.has(row.key)));
        }}
        onDone={() => {
          setPaperQuestions(null);
          setMarked(null);
        }}
      />
    );
  }

  return (
    <Paper
      questions={paperQuestions}
      answers={answers}
      language={language}
      level={level}
      onAnswer={(index, answer) => setAnswers((current) => current.map((entry, at) => (at === index ? answer : entry)))}
      onHandIn={() => setMarked(markQuiz(paperQuestions, answers))}
      onCancel={() => setPaperQuestions(null)}
    />
  );
}

function Paper({
  questions,
  answers,
  language,
  level,
  onAnswer,
  onHandIn,
  onCancel,
}: {
  questions: readonly Question[];
  answers: readonly Answer[];
  language: WordLanguage;
  level: Level;
  onAnswer: (index: number, answer: Answer) => void;
  onHandIn: () => void;
  onCancel: () => void;
}) {
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const left = answers.filter((answer) => answer === null).length;
  const today = useMemo(() => new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric" }).format(new Date()), []);
  return (
    <div className="flex flex-col gap-4" data-testid="quiz-paper">
      <article className={`${paper} flex flex-col gap-5 p-5 ${ink}`}>
        <header className="flex flex-col gap-2 border-b-2 border-paper-ink pb-3">
          <h2 className="font-serif text-[1.5rem] leading-7 font-bold tracking-wide uppercase">Prov i {languageLabels[language].toLowerCase()}</h2>
          <p className="font-serif text-meta">
            Nivå: {levels[level].label} · {questions.length} frågor · {today}
          </p>
          <p className="font-serif text-meta">Namn: ______________________________</p>
          <p className="font-serif text-meta italic">Välj ett alternativ på varje fråga. Vid en samvetsfråga säger du ordet tyst, vänder på svaret och rättar dig själv. Ärligt!</p>
        </header>
        <ol className="flex flex-col gap-6">
          {questions.map((question, index) => (
            <li key={question.id} className="flex flex-col gap-2" data-testid="quiz-question">
              <p className="font-serif text-row-title">
                <span className="font-bold">{index + 1}. </span>
                {question.kind === "self"
                  ? question.direction === "toLanguage"
                    ? "Säg på " + languageLabels[language].toLowerCase() + " (tyst): "
                    : "Vad betyder det här? Säg svaret tyst: "
                  : question.direction === "toLanguage"
                    ? `Vad heter ”${question.prompt}” på ${languageLabels[language].toLowerCase()}?`
                    : "Vad betyder "}
                {question.kind === "self" || question.direction === "toSwedish" ? <strong>”{question.prompt}”</strong> : null}
                {question.kind === "choice" && question.direction === "toSwedish" ? "?" : null}
                {question.direction === "toSwedish" ? <SpeakButton word={question.prompt} language={language} className="inline-flex align-middle" /> : null}
              </p>
              {question.kind === "choice" ? (
                <div role="radiogroup" aria-label={`Fråga ${index + 1}`} className="flex flex-col gap-1.5">
                  {question.options.map((option, at) => {
                    const on = answers[index] === at;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onAnswer(index, at)}
                        data-testid="quiz-option"
                        className={`flex min-h-tap items-center gap-3 rounded-md border px-3 py-2 text-left font-serif text-body ${on ? "border-paper-ink bg-paper-fill" : "border-paper-line bg-transparent"}`}
                      >
                        <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-paper-ink text-[0.75rem] font-bold ${on ? "bg-paper-ink text-paper" : ""}`}>
                          {letters[at]}
                        </span>
                        <span className="min-w-0 flex-1 break-words">{option}</span>
                      </button>
                    );
                  })}
                </div>
              ) : revealed.has(index) ? (
                <div className="flex flex-col gap-2" data-testid="quiz-self">
                  <p className="rounded-md bg-paper-fill px-3 py-2 font-serif text-body">
                    Svar: <strong>{question.answer}</strong>
                  </p>
                  <div role="radiogroup" aria-label={`Fråga ${index + 1}, hade du rätt?`} className="grid grid-cols-2 gap-2">
                    {[
                      { value: true, label: "Jag hade rätt" },
                      { value: false, label: "Jag hade fel" },
                    ].map((entry) => (
                      <button
                        key={entry.label}
                        type="button"
                        role="radio"
                        aria-checked={answers[index] === entry.value}
                        onClick={() => onAnswer(index, entry.value)}
                        className={`min-h-tap rounded-md border px-3 py-2 font-serif text-body ${answers[index] === entry.value ? "border-paper-ink bg-paper-fill font-bold" : "border-paper-line"}`}
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealed((current) => new Set([...current, index]))}
                  data-testid="quiz-reveal"
                  className="min-h-tap self-start rounded-md border border-paper-ink px-4 py-2 font-serif text-body font-bold"
                >
                  Visa facit
                </button>
              )}
            </li>
          ))}
        </ol>
      </article>
      <Button fullWidth onClick={onHandIn} data-testid="quiz-handin">
        {left > 0 ? `Lämna in provet (${left} obesvarade)` : "Lämna in provet"}
      </Button>
      <Button variant="text" fullWidth onClick={onCancel}>
        Avbryt provet
      </Button>
    </div>
  );
}

function Marking({ marked, language, level, onAgain, onPractice, onDone }: { marked: Marked; language: WordLanguage; level: Level; onAgain: () => void; onPractice: () => void; onDone: () => void }) {
  const missed = marked.total - marked.score;
  return (
    <div className="flex flex-col gap-4" data-testid="quiz-marked">
      <article className={`${paper} flex flex-col gap-5 p-5 ${ink}`}>
        <header className="flex flex-col gap-3 border-b-2 border-paper-ink pb-4">
          <h2 className="font-serif text-[1.5rem] leading-7 font-bold tracking-wide uppercase">Prov i {languageLabels[language].toLowerCase()}</h2>
          <p className="font-serif text-meta">Nivå: {levels[level].label}</p>
          <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${red}`} style={hand}>
            <span className="text-[2.5rem] leading-none font-bold" data-testid="quiz-score">
              {marked.score}/{marked.total}
            </span>
            <span className="text-[2rem] leading-none font-bold" data-testid="quiz-grade" aria-label={marked.gradeText}>
              {marked.grade}
            </span>
            <span className="flex gap-0.5" role="img" aria-label={`${marked.stars} av 3 stjärnor`} data-testid="quiz-stars">
              {[0, 1, 2].map((at) => (
                <span key={at} className={at < marked.stars ? "" : "opacity-25 grayscale"}>
                  <StarIcon size={34} />
                </span>
              ))}
            </span>
          </div>
          <p className={`text-[1.125rem] leading-6 ${red}`} style={hand} data-testid="quiz-comment">
            {marked.gradeText}. {marked.comment}
          </p>
        </header>
        <ol className="flex flex-col gap-4">
          {marked.results.map((result, index) => (
            <li key={result.question.id} className="flex gap-3 border-b border-dashed border-paper-line pb-3 last:border-b-0" data-testid="quiz-result" data-right={result.right}>
              <span className="mt-0.5">{result.right ? <Tick /> : <Cross />}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-serif">
                <span className="text-body">
                  <span className="font-bold">{index + 1}. </span>
                  {result.question.prompt}
                </span>
                {result.question.kind === "choice" && typeof result.answer === "number" ? (
                  <span className={`text-meta ${result.right ? "" : "line-through decoration-paper-red"}`}>Ditt svar: {result.question.options[result.answer]}</span>
                ) : null}
                {result.question.kind === "choice" && result.answer === null ? <span className="text-meta italic">Obesvarad</span> : null}
                {result.question.kind === "self" ? <span className="text-meta">Samvetsfråga: du rättade dig själv {result.answer === true ? "rätt" : result.answer === false ? "fel" : "inte alls"}</span> : null}
                {!result.right ? (
                  <span className={`text-body font-bold ${red}`} style={hand}>
                    Rätt svar: {result.question.answer}
                  </span>
                ) : null}
              </span>
              {result.question.direction === "toLanguage" ? <SpeakButton word={result.question.answer} language={language} /> : <SpeakButton word={result.question.prompt} language={language} />}
            </li>
          ))}
        </ol>
      </article>
      {missed > 0 ? (
        <Button fullWidth onClick={onPractice} data-testid="quiz-practice-missed">
          Öva på det som blev fel ({missed})
        </Button>
      ) : null}
      <Button variant="secondary" fullWidth onClick={onAgain} data-testid="quiz-again">
        Nytt prov med samma inställningar
      </Button>
      <Button variant="text" fullWidth onClick={onDone} data-testid="quiz-done">
        Klar
      </Button>
    </div>
  );
}
