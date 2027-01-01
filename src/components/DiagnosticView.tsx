import { ArrowLeft, ArrowRight, CheckCircle2, Compass, RotateCcw, Timer, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { generateProblem } from '../data/generators';
import { SKILL_MAP } from '../data/skills';
import { gradeAnswer } from '../lib/math';
import type { GeneratedProblem } from '../types/bank';
import MathExpr from './MathExpr';
import ProblemVisual from './ProblemVisual';

const DIAGNOSTIC_KEY = 'mihur_qb_diagnostic_v1';
const TOTAL_ITEMS = 8;

type Band = 1 | 2 | 3 | 4;

const BAND_POOLS: Record<Band, string[]> = {
  1: ['K.1', 'K.3', 'K.5', 'G.1'],
  2: ['N.1', 'N.2', 'F.1', 'G.2'],
  3: ['F.2', 'A.1', 'B.5', 'G.7'],
  4: ['B.7', 'B.10', 'C.2', 'C.4'],
};

const BAND_META: Record<
  Band,
  {
    title: string;
    grades: string;
    drillLevel: string;
    summary: string;
    recommendedSkills: string[];
  }
> = {
  1: {
    title: 'Foundations & Early Number',
    grades: 'K–2',
    drillLevel: 'Level A',
    summary: 'Start with visual counting, mental addition/subtraction, and number-line fluency before moving to multiplication.',
    recommendedSkills: ['K.3', 'K.5', 'G.1'],
  },
  2: {
    title: 'Core Operations & Fractions',
    grades: '3–5',
    drillLevel: 'Level B',
    summary: 'Build rock-solid multiplication/division speed, fraction bar intuition, and area models.',
    recommendedSkills: ['N.1', 'F.1', 'G.2'],
  },
  3: {
    title: 'Pre-Algebra & Visual Geometry',
    grades: '6–8',
    drillLevel: 'Level E',
    summary: 'Focus on signed integers, fraction arithmetic, solving linear equations, and Pythagorean geometry.',
    recommendedSkills: ['F.2', 'B.5', 'G.7'],
  },
  4: {
    title: 'High School Algebra & Calculus',
    grades: '9–12',
    drillLevel: 'Level G',
    summary: 'Ready for multi-step equations, factoring quadratics, rate-of-change tables, and calculus power rule.',
    recommendedSkills: ['B.7', 'B.10', 'C.4'],
  },
};

interface DiagnosticItemRecord {
  problem: GeneratedProblem;
  band: Band;
  submitted: string;
  correct: boolean;
}

export interface DiagnosticSummary {
  recommendedBand: Band;
  correctCount: number;
  totalCount: number;
  completedAt: string;
}

export function loadLastDiagnostic(): DiagnosticSummary | null {
  try {
    const raw = window.localStorage.getItem(DIAGNOSTIC_KEY);
    return raw ? (JSON.parse(raw) as DiagnosticSummary) : null;
  } catch {
    return null;
  }
}

interface DiagnosticViewProps {
  onBackToSkills: () => void;
  onStartPractice: (skillCode: string) => void;
  onOpenDrill: () => void;
}

export default function DiagnosticView({
  onBackToSkills,
  onStartPractice,
  onOpenDrill,
}: DiagnosticViewProps) {
  const [phase, setPhase] = useState<'intro' | 'active' | 'results'>('intro');
  const [lastSaved, setLastSaved] = useState<DiagnosticSummary | null>(() => loadLastDiagnostic());
  const [currentBand, setCurrentBand] = useState<Band>(2);
  const [usedCodes, setUsedCodes] = useState<string[]>([]);
  const [currentProblem, setCurrentProblem] = useState<GeneratedProblem | null>(null);
  const [history, setHistory] = useState<DiagnosticItemRecord[]>([]);
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (phase === 'active') inputRef.current?.focus();
  }, [phase, history.length]);

  const pickProblemForBand = (band: Band, used: string[]): { problem: GeneratedProblem; code: string } => {
    const pool = BAND_POOLS[band];
    const available = pool.filter((c) => !used.includes(c));
    const code = available.length > 0 ? available[0] : pool[used.length % pool.length];
    const seed = Math.floor(Math.random() * 70000) + 2000;
    return {
      code,
      problem: generateProblem(code, seed, 2, 'DIAGNOSTIC'),
    };
  };

  const startDiagnostic = () => {
    const startBand: Band = 2;
    const { problem, code } = pickProblemForBand(startBand, []);
    setCurrentBand(startBand);
    setUsedCodes([code]);
    setCurrentProblem(problem);
    setHistory([]);
    setInput('');
    setNotice(null);
    setPhase('active');
  };

  const computeRecommendedBand = (records: DiagnosticItemRecord[]): Band => {
    const correctBands = records.filter((r) => r.correct).map((r) => r.band);
    if (correctBands.length === 0) return 1;
    // Take highest band where learner got at least 1 correct, moderated by overall accuracy
    const highestCorrect = Math.max(...correctBands) as Band;
    const hitsAtHighest = records.filter((r) => r.band === highestCorrect && r.correct).length;
    const attemptsAtHighest = records.filter((r) => r.band === highestCorrect).length;
    if (highestCorrect === 4 && hitsAtHighest >= 1 && hitsAtHighest / attemptsAtHighest >= 0.5) {
      return 4;
    }
    if (hitsAtHighest / attemptsAtHighest >= 0.5) return highestCorrect;
    return Math.max(1, highestCorrect - 1) as Band;
  };

  const submitAnswer = (skip = false) => {
    if (!currentProblem) return;
    const raw = skip ? '' : input.trim();
    if (!skip && !raw) {
      setNotice('Enter an answer or press Not sure to keep placement accurate.');
      return;
    }

    const grade = skip
      ? { valid: true, correct: false, normalizedSubmitted: 'Not sure', message: '' }
      : gradeAnswer(
          raw,
          currentProblem.expectedAnswer,
          currentProblem.answerContract,
          currentProblem.misconceptions,
          currentProblem.variable ?? 'x'
        );

    if (!grade.valid) {
      setNotice(grade.message);
      return;
    }

    const record: DiagnosticItemRecord = {
      problem: currentProblem,
      band: currentBand,
      submitted: skip ? 'Not sure' : grade.normalizedSubmitted,
      correct: grade.correct,
    };

    const nextHistory = [...history, record];
    setHistory(nextHistory);
    setInput('');
    setNotice(null);

    if (nextHistory.length >= TOTAL_ITEMS) {
      const recBand = computeRecommendedBand(nextHistory);
      const summary: DiagnosticSummary = {
        recommendedBand: recBand,
        correctCount: nextHistory.filter((r) => r.correct).length,
        totalCount: nextHistory.length,
        completedAt: new Date().toISOString().slice(0, 10),
      };
      try {
        window.localStorage.setItem(DIAGNOSTIC_KEY, JSON.stringify(summary));
      } catch {
        /* ignore */
      }
      setLastSaved(summary);
      setPhase('results');
      return;
    }

    const nextBand = (
      grade.correct ? Math.min(4, currentBand + 1) : Math.max(1, currentBand - 1)
    ) as Band;
    const { problem, code } = pickProblemForBand(nextBand, usedCodes);
    setCurrentBand(nextBand);
    setUsedCodes((prev) => [...prev, code]);
    setCurrentProblem(problem);
  };

  if (phase === 'intro') {
    const savedPlan = lastSaved ? BAND_META[lastSaved.recommendedBand] : null;
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <button
          type="button"
          onClick={onBackToSkills}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Skills
        </button>

        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-brand)]">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Adaptive Placement Diagnostic
            </div>
            <h1
              className="text-3xl font-extrabold tracking-tight text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Find the right starting level in 8 questions
            </h1>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Just like IXL and Kumon placement checks, each question adjusts up or down automatically based on your previous answer across number sense, fractions, algebra, and geometry.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-4 border-y border-[var(--color-line)] py-4 text-xs tabular-nums">
            <div>
              <dt className="text-[var(--color-ink-muted)]">Length</dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--color-ink)]">{TOTAL_ITEMS} questions</dd>
            </div>
            <div>
              <dt className="text-[var(--color-ink-muted)]">Grade span</dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--color-ink)]">KG–12</dd>
            </div>
            <div>
              <dt className="text-[var(--color-ink-muted)]">Output</dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--color-ink)]">Drill + 3 skills</dd>
            </div>
          </dl>

          {savedPlan && lastSaved && (
            <div className="rounded-md bg-[var(--color-canvas)] p-4 text-xs space-y-1">
              <div className="font-semibold text-[var(--color-ink)]">
                Last placement ({lastSaved.completedAt}): {savedPlan.title} (Grades {savedPlan.grades})
              </div>
              <p className="text-[var(--color-ink-muted)] tabular-nums">
                Score {lastSaved.correctCount}/{lastSaved.totalCount} · Recommended Drill: {savedPlan.drillLevel}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startDiagnostic}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-[var(--color-brand)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-strong)]"
            >
              Start diagnostic
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBackToSkills}
              className="inline-flex h-11 items-center rounded-md border border-[var(--color-line)] bg-white px-5 text-sm font-semibold text-[var(--color-ink)] hover:border-[var(--color-ink-muted)]"
            >
              Browse catalog instead
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'active' && currentProblem) {
    const progressPct = (history.length / TOTAL_ITEMS) * 100;
    const skillName = SKILL_MAP.get(currentProblem.skillCode)?.name ?? currentProblem.skillCode;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <div className="font-semibold text-[var(--color-ink)]">
              Placement Check · Question {history.length + 1} of {TOTAL_ITEMS}
            </div>
            <button
              type="button"
              onClick={() => setPhase('intro')}
              className="font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              Cancel check
            </button>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-line)]">
            <div
              className="h-full bg-[var(--color-brand)] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--color-ink-muted)]">
              Band {currentBand} ({BAND_META[currentBand].grades}) · {skillName}
            </p>
            <h2 className="text-lg font-semibold leading-snug text-[var(--color-ink)]">
              {currentProblem.prompt}
            </h2>
          </div>

          {currentProblem.visualSpec && (
            <div className="flex justify-center">
              <ProblemVisual
                spec={currentProblem.visualSpec}
                interactive
                onSendValue={(val) => {
                  setInput(val);
                  setNotice(null);
                }}
              />
            </div>
          )}

          {currentProblem.promptLatex && (
            <div className="rounded-lg bg-[var(--color-canvas)] py-5 text-center text-2xl font-medium text-[var(--color-ink)]">
              <MathExpr latex={currentProblem.promptLatex} display />
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAnswer(false);
            }}
            className="space-y-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                ref={inputRef}
                type="text"
                autoComplete="off"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (notice) setNotice(null);
                }}
                placeholder={currentProblem.inputPlaceholder}
                className="h-12 flex-1 rounded-md border border-[var(--color-line)] bg-white px-4 font-mono text-lg font-semibold text-[var(--color-ink)] outline-none focus:border-[var(--color-brand)]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => submitAnswer(true)}
                  className="h-12 rounded-md border border-[var(--color-line)] bg-white px-4 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] whitespace-nowrap"
                >
                  Not sure
                </button>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center gap-2 rounded-md bg-[var(--color-brand)] px-6 text-sm font-semibold text-white hover:bg-[var(--color-brand-strong)]"
                >
                  {history.length + 1 === TOTAL_ITEMS ? 'See plan' : 'Next'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {notice && <p className="text-xs font-medium text-[var(--color-warn)]">{notice}</p>}
          </form>
        </div>
      </div>
    );
  }

  // Results Placement Plan
  const recBand = computeRecommendedBand(history);
  const plan = BAND_META[recBand];
  const correctCount = history.filter((r) => r.correct).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-mastery)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Placement complete
          </div>
          <h1
            className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Recommended start: {plan.title} (Grades {plan.grades})
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)]">{plan.summary}</p>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-y border-[var(--color-line)] py-4 sm:grid-cols-3 tabular-nums">
          <div>
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Score</dt>
            <dd className="mt-1 text-2xl font-bold text-[var(--color-ink)]">
              {correctCount} / {history.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Target band</dt>
            <dd className="mt-1 text-2xl font-bold text-[var(--color-brand)]">Band {recBand} · G{plan.grades}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Recommended Drill</dt>
            <dd className="mt-1 text-2xl font-bold text-[var(--color-ink)]">{plan.drillLevel}</dd>
          </div>
        </dl>

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[var(--color-ink)]">Your 3 starting skills</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {plan.recommendedSkills.map((code) => {
              const sk = SKILL_MAP.get(code);
              if (!sk) return null;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onStartPractice(code)}
                  className="flex flex-col justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 text-left transition-colors hover:border-[var(--color-brand)]"
                >
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-bold text-[var(--color-brand)]">{code}</span>
                    <h3 className="text-sm font-bold text-[var(--color-ink)] leading-snug">{sk.name}</h3>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)]">
                    Start practicing <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenDrill}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--color-brand)] px-5 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
          >
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            Open Drill ({plan.drillLevel})
          </button>
          <button
            type="button"
            onClick={startDiagnostic}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--color-line)] bg-white px-4 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-ink-muted)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retake check
          </button>
          <button
            type="button"
            onClick={onBackToSkills}
            className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            Back to Skills
          </button>
        </div>
      </div>

      {/* Placement Response Log */}
      <div className="overflow-hidden rounded-lg border border-[var(--color-line)] bg-white">
        <div className="border-b border-[var(--color-line)] px-5 py-3 text-sm font-bold text-[var(--color-ink)]">
          Diagnostic breakdown
        </div>
        <div className="divide-y divide-[var(--color-line)]">
          {history.map((item, idx) => (
            <div key={item.problem.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                {item.correct ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-mastery)]" aria-label="Correct" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-[var(--color-err)]" aria-label="Incorrect" />
                )}
                <span className="font-mono text-[var(--color-ink-muted)] tabular-nums">#{idx + 1}</span>
                <span className="font-mono font-semibold text-[var(--color-brand)]">{item.problem.skillCode}</span>
                <span className="text-[var(--color-ink-muted)]">Band {item.band}</span>
              </div>
              <div className="flex items-center gap-4 font-mono tabular-nums">
                <span className={item.correct ? 'text-[var(--color-mastery)] font-semibold' : 'text-[var(--color-err)]'}>
                  {item.submitted}
                </span>
                {!item.correct && (
                  <span className="text-[var(--color-ink)] font-semibold">
                    Ans: {item.problem.expectedAnswer}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
