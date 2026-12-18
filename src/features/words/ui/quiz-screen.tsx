"use client";

import { type ReactNode, Suspense, useMemo, useState } from "react";
import { useAccount } from "@/components/app-shell/account";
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
  shareText,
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
const pen = "text-paper-pen";
/** The ruled sheet: a blue line every 28 px. */
const ruled = { backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent 27px, var(--paper-rule) 27px, var(--paper-rule) 28px)", backgroundPositionY: "12px" };
const hand = { fontFamily: '"Segoe Script", "Bradley Hand", "Marker Felt", "Comic Sans MS", cursive' };
const typed = "font-mono";
const letters = ["a", "b", "c", "d", "e"];

/** A sheet of ruled paper with the red margin line, as in an old exercise book. */
function Sheet({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <article className={`relative overflow-hidden rounded-sm border border-paper-edge bg-paper shadow-md ${ink}`} style={ruled} data-testid={testId}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-10 w-px bg-paper-red opacity-60" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[2.65rem] w-px bg-paper-red opacity-60" />
      <div className="relative flex flex-col gap-6 py-5 pr-4 pl-14">{children}</div>
    </article>
  );
}

/** The name of whoever is signed in, written in pen on the line for it. */
function PupilName() {
  const account = useAccount();
  return (
    <span className={`text-body ${pen}`} style={hand} data-testid="quiz-name">
      {account?.name ?? ""}
    </span>
  );
}

/** The head of the paper: the subject and a ruled box with name, date, level and score. */
function PaperHead({ language, level, count, score }: { language: WordLanguage; level: Level; count: number; score?: ReactNode }) {
  const today = useMemo(() => new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric" }).format(new Date()), []);
  const cell = "flex min-h-12 flex-col justify-end border border-paper-ink px-2 py-1";
  const label = `${typed} text-badge tracking-wider uppercase`;
  return (
    <header className="flex flex-col gap-3 bg-paper pb-1">
      <div>
        <p className={`${typed} text-badge tracking-[0.25em] uppercase`}>Språkprov</p>
        <h2 className={`${typed} text-[1.75rem] leading-8 font-bold uppercase`}>{languageLabels[language]}</h2>
      </div>
      <div className="grid grid-cols-2 bg-paper">
        <div className={cell}>
          <span className={label}>Namn</span>
          <Suspense fallback={<span className="h-5" />}>
            <PupilName />
          </Suspense>
        </div>
        <div className={`${cell} border-l-0`}>
          <span className={label}>Datum</span>
          <span className={`text-body ${pen}`} style={hand}>
            {today}
          </span>
        </div>
        <div className={`${cell} border-t-0`}>
          <span className={label}>Nivå</span>
          <span className={`text-body ${pen}`} style={hand}>
            {levels[level].label}, {count} frågor
          </span>
        </div>
        <div className={`${cell} border-t-0 border-l-0`}>
          <span className={label}>Poäng</span>
          {score ?? <span className={`${typed} text-body`}>___ / {count}</span>}
        </div>
      </div>
    </header>
  );
}

/** A square box to tick, with the pen's cross when chosen. */
function Box({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className="relative flex size-6 shrink-0 items-center justify-center border-2 border-paper-ink bg-paper">
      {on ? (
        <svg width="26" height="26" viewBox="0 0 24 24" className="absolute -top-0.5 -left-0.5">
          <path d="M4 4l16 16M20 4L4 20" fill="none" stroke="var(--paper-pen)" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      ) : null}
    </span>
  );
}

/**
 * How the teacher marks. "classic" is letters anyone reads at once: a red R for what is right and a red F for what is wrong
 * (fel). "ticks" is the other way people know: a tick for right and a cross for wrong. Change this one word to switch.
 */
const marking: "classic" | "ticks" = "classic";

/** A red tick in the margin. */
function Tick({ label }: { label: string }) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" role="img" aria-label={label} className="shrink-0">
      <path d="M2.5 13.5l6 6L22 4" fill="none" stroke="var(--paper-red)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A red cross in the margin. */
function Cross({ label }: { label: string }) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" role="img" aria-label={label} className="shrink-0">
      <path d="M4 4l16 16M20 4L4 20" fill="none" stroke="var(--paper-red)" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

/** A red letter in the margin: R for "rätt", F for "fel". */
function Letter({ letter, label }: { letter: "R" | "F"; label: string }) {
  return (
    <span role="img" aria-label={label} className={`flex size-[30px] shrink-0 items-center justify-center text-[1.75rem] leading-none font-bold text-paper-red ${letter === "R" ? "-rotate-6" : "rotate-3"}`} style={hand}>
      {letter}
    </span>
  );
}

/** The mark of one answer in the margin, as `marking` says. */
function Mark({ right }: { right: boolean }) {
  if (marking === "classic") return right ? <Letter letter="R" label="Rätt" /> : <Letter letter="F" label="Fel" />;
  return right ? <Tick label="Rätt" /> : <Cross label="Fel" />;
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
  const lang = languageLabels[language].toLowerCase();
  return (
    <div className="flex flex-col gap-4" data-testid="quiz-paper">
      <Sheet>
        <h2 className="sr-only">Prov i {lang}</h2>
        <PaperHead language={language} level={level} count={questions.length} />
        <p className={`${typed} text-meta leading-[28px] italic`}>
          Kryssa i rutan för rätt svar. Vid en samvetsfråga säger du ordet tyst, vänder på svaret och rättar dig själv. Ärligt!
        </p>
        <ol className="flex flex-col gap-7">
          {questions.map((question, index) => (
            <li key={question.id} className="flex flex-col" data-testid="quiz-question">
              <div className={`${typed} flex items-baseline gap-2 text-body leading-[28px]`}>
                <span className="font-bold">{index + 1}.</span>
                <p className="min-w-0 flex-1">
                  {question.kind === "self" ? (
                    <span className="mr-2 inline-block -rotate-2 border-2 border-paper-ink px-1.5 text-badge leading-4 font-bold uppercase">Samvetet</span>
                  ) : null}
                  {question.kind === "self"
                    ? question.direction === "toLanguage"
                      ? `Säg på ${lang} (tyst): `
                      : "Säg tyst vad det betyder: "
                    : question.direction === "toLanguage"
                      ? `Vad heter ”${question.prompt}” på ${lang}?`
                      : "Vad betyder "}
                  {question.kind === "self" || question.direction === "toSwedish" ? <strong>”{question.prompt}”</strong> : null}
                  {question.kind === "choice" && question.direction === "toSwedish" ? "?" : null}
                  {question.direction === "toSwedish" ? <SpeakButton word={question.prompt} language={language} className="inline-flex align-middle" /> : null}
                </p>
                <span className="shrink-0 text-meta">(1 p)</span>
              </div>
              {question.kind === "choice" ? (
                <div role="radiogroup" aria-label={`Fråga ${index + 1}`} className="flex flex-col">
                  {question.options.map((option, at) => {
                    const on = answers[index] === at;
                    return (
                      <button key={option} type="button" role="radio" aria-checked={on} onClick={() => onAnswer(index, at)} data-testid="quiz-option" className={`${typed} flex min-h-tap items-center gap-3 pl-6 text-left text-body`}>
                        <Box on={on} />
                        <span className="font-bold">{letters[at]})</span>
                        <span className={`min-w-0 flex-1 break-words ${on ? pen : ""}`} style={on ? hand : undefined}>
                          {option}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : revealed.has(index) ? (
                <div className="flex flex-col pl-6" data-testid="quiz-self">
                  <p className={`${typed} text-body leading-[28px]`}>
                    Svar: <strong>{question.answer}</strong>
                  </p>
                  <div role="radiogroup" aria-label={`Fråga ${index + 1}, hade du rätt?`} className="flex flex-col">
                    {[
                      { value: true, label: "Jag hade rätt" },
                      { value: false, label: "Jag hade fel" },
                    ].map((entry) => (
                      <button key={entry.label} type="button" role="radio" aria-checked={answers[index] === entry.value} onClick={() => onAnswer(index, entry.value)} className={`${typed} flex min-h-tap items-center gap-3 text-left text-body`}>
                        <Box on={answers[index] === entry.value} />
                        <span>{entry.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setRevealed((current) => new Set([...current, index]))} data-testid="quiz-reveal" className={`${typed} min-h-tap self-start pl-6 text-left text-body font-bold underline decoration-2 underline-offset-4`}>
                  Vänd på svaret
                </button>
              )}
            </li>
          ))}
        </ol>
        <p className={`${typed} border-t-2 border-paper-ink pt-2 text-meta`}>Slut på provet. Kontrollera att du svarat på alla frågor.</p>
      </Sheet>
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
  const [shared, setShared] = useState<string | null>(null);

  /** The phone's share sheet where there is one, else the text is copied. */
  async function share() {
    const text = shareText(marked, { languageLabel: languageLabels[language], levelLabel: levels[level].label });
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Mitt språkprov", text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setShared("Resultatet är kopierat. Klistra in det där du vill dela det.");
    } catch (error) {
      // Closing the share sheet is not a problem.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShared("Det gick inte att dela. Försök igen.");
    }
  }
  return (
    <div className="flex flex-col gap-4" data-testid="quiz-marked">
      <Sheet>
        <PaperHead
          language={language}
          level={level}
          count={marked.total}
          score={
            <span className={`text-body ${red}`} style={hand}>
              {marked.score} / {marked.total}
            </span>
          }
        />
        <section className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${red}`} style={hand}>
          <span className="flex size-28 -rotate-6 flex-col items-center justify-center rounded-full border-[5px] border-paper-red" data-testid="quiz-score-circle">
            <span className="text-[2.25rem] leading-none font-bold" data-testid="quiz-score">
              {marked.score}/{marked.total}
            </span>
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-[2.25rem] leading-none font-bold underline decoration-4 underline-offset-4" data-testid="quiz-grade" aria-label={marked.gradeText}>
              {marked.grade}
            </span>
            <span className="flex gap-0.5" role="img" aria-label={`${marked.stars} av 3 stjärnor`} data-testid="quiz-stars">
              {[0, 1, 2].map((at) => (
                <span key={at} className={at < marked.stars ? "" : "opacity-25 grayscale"}>
                  <StarIcon size={30} />
                </span>
              ))}
            </span>
          </span>
        </section>
        <p className={`text-[1.125rem] leading-7 ${red}`} style={hand} data-testid="quiz-comment">
          {marked.gradeText}. {marked.comment}
        </p>
        <ol className="flex flex-col gap-5">
          {marked.results.map((result, index) => (
            <li key={result.question.id} className="relative flex flex-col" data-testid="quiz-result" data-right={result.right}>
              <span className="absolute top-0 -left-11"><Mark right={result.right} /></span>
              <div className={`${typed} flex items-baseline gap-2 text-body leading-[28px]`}>
                <span className="font-bold">{index + 1}.</span>
                <span className="min-w-0 flex-1 break-words">{result.question.prompt}</span>
                {result.question.direction === "toLanguage" ? <SpeakButton word={result.question.answer} language={language} /> : <SpeakButton word={result.question.prompt} language={language} />}
              </div>
              {result.question.kind === "choice" && typeof result.answer === "number" ? (
                <span className={`pl-6 text-body ${pen} ${result.right ? "" : "line-through decoration-paper-red decoration-2"}`} style={hand}>
                  Ditt svar: {result.question.options[result.answer]}
                </span>
              ) : null}
              {result.question.kind === "choice" && result.answer === null ? <span className={`${typed} pl-6 text-meta italic`}>Obesvarad</span> : null}
              {result.question.kind === "self" ? (
                <span className={`${typed} pl-6 text-meta`}>
                  Samvetsfråga: du rättade dig själv {result.answer === true ? "rätt" : result.answer === false ? "fel" : "inte alls"}
                </span>
              ) : null}
              {!result.right ? (
                <span className={`pl-6 text-body font-bold ${red}`} style={hand}>
                  Rätt svar: {result.question.answer}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </Sheet>
      <Button variant="secondary" fullWidth onClick={() => void share()} data-testid="quiz-share">
        Dela resultatet
      </Button>
      {shared ? (
        <p className="text-meta text-ink-2" role="status" data-testid="quiz-shared">
          {shared}
        </p>
      ) : null}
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
