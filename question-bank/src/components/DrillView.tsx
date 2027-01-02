import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Printer,
  RefreshCw,
  RotateCcw,
  Timer,
  XCircle,
} from 'lucide-react';
import { generateProblem } from '../data/generators';
import { SKILL_MAP } from '../data/skills';
import { gradeAnswer } from '../lib/math';
import { loadDrillBests, saveDrillBests, type DrillBestRecord } from '../lib/storage';
import type { GeneratedProblem, GradeResult } from '../types/bank';
import MathExpr from './MathExpr';
import ProblemVisual from './ProblemVisual';

interface DrillLevel {
  id: string;
  label: string;
  title: string;
  grades: string;
  description: string;
  skillCodes: string[];
  targetSeconds10: number;
  targetSeconds20: number;
}

const DRILL_LEVELS: DrillLevel[] = [
  {
    id: 'A',
    label: 'Level A',
    title: 'Counting & Mental Facts',
    grades: 'K–3',
    description: 'Subitizing ten-frames, number lines, and mental addition and subtraction.',
    skillCodes: ['K.1', 'K.3', 'K.5'],
    targetSeconds10: 90,
    targetSeconds20: 180,
  },
  {
    id: 'B',
    label: 'Level B',
    title: 'Multiplication & Division',
    grades: '2–5',
    description: 'Rapid recall of 2s–12s multiplication tables and inverse division facts.',
    skillCodes: ['N.1', 'N.2'],
    targetSeconds10: 75,
    targetSeconds20: 150,
  },
  {
    id: 'C',
    label: 'Level C',
    title: 'Fractions & Percents',
    grades: '3–7',
    description: 'Visual fraction bars, adding/subtracting fractions, and fraction-decimal-percent fluency.',
    skillCodes: ['F.1', 'F.2', 'F.3'],
    targetSeconds10: 135,
    targetSeconds20: 270,
  },
  {
    id: 'D',
    label: 'Level D',
    title: 'Signed Integers & Order of Ops',
    grades: '5–9',
    description: 'Negative arithmetic and nested expression evaluation without sign slips.',
    skillCodes: ['A.1', 'A.2'],
    targetSeconds10: 120,
    targetSeconds20: 240,
  },
  {
    id: 'E',
    label: 'Level E',
    title: 'Linear Equations & Balance',
    grades: '6–9',
    description: 'Balance-scale models, one-step equations, and signed two-step rationals.',
    skillCodes: ['B.5', 'B.6', 'B.9'],
    targetSeconds10: 150,
    targetSeconds20: 300,
  },
  {
    id: 'F',
    label: 'Level F',
    title: 'Parametrized Geometry',
    grades: '3–10',
    description: 'Perimeter, area, triangles, Pythagorean theorem, and 3D rectangular prism volume.',
    skillCodes: ['G.1', 'G.2', 'G.3', 'G.7', 'G.8'],
    targetSeconds10: 165,
    targetSeconds20: 330,
  },
  {
    id: 'G',
    label: 'Level G',
    title: 'Quadratics & Calculus',
    grades: '9–12',
    description: 'Factoring monic quadratics for exact roots and power-rule derivative evaluation.',
    skillCodes: ['B.10', 'C.4'],
    targetSeconds10: 210,
    targetSeconds20: 420,
  },
];

interface SheetAnswer {
  problem: GeneratedProblem;
  submitted: string;
  result: GradeResult;
  elapsedSeconds: number;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function DrillView({
  onDrillRecorded,
}: {
  onDrillRecorded?: (record: DrillBestRecord) => void;
}) {
  const [bests, setBests] = useState<Record<string, DrillBestRecord>>(() => loadDrillBests());
  const [selectedLevelId, setSelectedLevelId] = useState<string>('B');
  const [sheetLength, setSheetLength] = useState<10 | 20>(10);
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 4>(2);

  // Active sheet state
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary' | 'print'>('setup');
  const [includeAnswerKey, setIncludeAnswerKey] = useState<boolean>(true);
  const [printSeed, setPrintSeed] = useState<number>(4201);
  const [problems, setProblems] = useState<GeneratedProblem[]>([]);
  const [index, setIndex] = useState<number>(0);
  const [inputValue, setInputValue] = useState<string>('');
  const [answers, setAnswers] = useState<SheetAnswer[]>([]);
  const [elapsedTotal, setElapsedTotal] = useState<number>(0);
  const [itemStartSec, setItemStartSec] = useState<number>(0);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const startTimeRef = useRef<number>(0);

  const activeLevel = useMemo(
    () => DRILL_LEVELS.find((l) => l.id === selectedLevelId) ?? DRILL_LEVELS[0],
    [selectedLevelId]
  );

  const targetSeconds =
    sheetLength === 10 ? activeLevel.targetSeconds10 : activeLevel.targetSeconds20;

  useEffect(() => {
    if (phase !== 'active') return;
    const id = window.setInterval(() => {
      setElapsedTotal(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'active') {
      inputRef.current?.focus();
    }
  }, [phase, index]);

  const startSheet = (levelOverride?: DrillLevel) => {
    const lvl = levelOverride ?? activeLevel;
    if (levelOverride) setSelectedLevelId(levelOverride.id);

    const baseSeed = Math.floor(Math.random() * 80000) + 1000;
    const batch: GeneratedProblem[] = [];
    for (let i = 0; i < sheetLength; i++) {
      const code = lvl.skillCodes[i % lvl.skillCodes.length];
      batch.push(generateProblem(code, baseSeed + i * 37, difficulty, 'INDEPENDENT'));
    }

    setProblems(batch);
    setIndex(0);
    setInputValue('');
    setAnswers([]);
    setExpandedReviewId(null);
    setInlineNotice(null);
    setElapsedTotal(0);
    setItemStartSec(0);
    startTimeRef.current = Date.now();
    setPhase('active');
  };

  const openPrintableSheet = (seedOverride?: number) => {
    const baseSeed = seedOverride ?? Math.floor(Math.random() * 80000) + 1000;
    const batch: GeneratedProblem[] = [];
    for (let i = 0; i < sheetLength; i++) {
      const code = activeLevel.skillCodes[i % activeLevel.skillCodes.length];
      batch.push(generateProblem(code, baseSeed + i * 41, difficulty, 'INDEPENDENT'));
    }
    setPrintSeed(baseSeed);
    setProblems(batch);
    setPhase('print');
  };

  const finishSheet = (finalAnswers: SheetAnswer[], totalSec: number) => {
    const correctCount = finalAnswers.filter((a) => a.result.correct).length;
    const accuracy = Math.round((correctCount / finalAnswers.length) * 100);
    const passed = accuracy >= 90 && totalSec <= targetSeconds;

    const prev = bests[activeLevel.id];
    const nextRecord: DrillBestRecord = {
      levelId: activeLevel.id,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
      bestTimeSeconds:
        prev && prev.bestAccuracy >= accuracy
          ? Math.min(prev.bestTimeSeconds, totalSec)
          : totalSec,
      passed: Boolean(prev?.passed || passed),
      lastDate: new Date().toISOString().slice(0, 10),
      sheetCount: (prev?.sheetCount ?? 0) + 1,
    };

    const nextMap = { ...bests, [activeLevel.id]: nextRecord };
    setBests(nextMap);
    saveDrillBests(nextMap);
    onDrillRecorded?.(nextRecord);
    setElapsedTotal(totalSec);
    setPhase('summary');
  };

  const submitCurrent = (skip = false) => {
    const current = problems[index];
    if (!current) return;

    const raw = skip ? '' : inputValue.trim();
    if (!skip && !raw) {
      setInlineNotice('Enter an answer or choose Skip to keep pace.');
      return;
    }

    const result: GradeResult = skip
      ? {
          valid: true,
          correct: false,
          normalizedSubmitted: 'Skipped',
          message: 'Skipped item.',
        }
      : gradeAnswer(
          raw,
          current.expectedAnswer,
          current.answerContract,
          current.misconceptions,
          current.variable
        );

    if (!result.valid) {
      setInlineNotice(result.message);
      return;
    }

    const nowSec = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const entry: SheetAnswer = {
      problem: current,
      submitted: skip ? 'Skipped' : result.normalizedSubmitted,
      result,
      elapsedSeconds: Math.max(0, nowSec - itemStartSec),
    };

    const nextAnswers = [...answers, entry];
    setAnswers(nextAnswers);
    setInlineNotice(null);
    setInputValue('');

    if (index + 1 >= problems.length) {
      finishSheet(nextAnswers, nowSec);
    } else {
      setIndex(index + 1);
      setItemStartSec(nowSec);
    }
  };

  // Setup View
  if (phase === 'setup') {
    const passedLevels = DRILL_LEVELS.filter((l) => bests[l.id]?.passed).length;

    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1
              className="text-3xl font-extrabold tracking-tight text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Timed Worksheet Drill
            </h1>
            <p className="max-w-2xl text-sm text-[var(--color-ink-muted)]">
              Build automaticity with Kumon-style speed sheets. Reach 90% accuracy within the target time to clear each level and advance.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[var(--color-ink-muted)] tabular-nums shrink-0">
            <span>{passedLevels} of {DRILL_LEVELS.length} levels cleared</span>
          </div>
        </div>

        {/* Kumon-style Level Progression Rail (A → G) */}
        <div className="overflow-x-auto pb-1">
          <div className="flex min-w-[600px] items-center justify-between gap-2 rounded-lg border border-[var(--color-line)] bg-white px-5 py-4">
            {DRILL_LEVELS.map((lvl, idx) => {
              const best = bests[lvl.id];
              const isSelected = lvl.id === selectedLevelId;
              return (
                <div key={lvl.id} className="flex flex-1 items-center gap-2 last:flex-none">
                  <button
                    type="button"
                    onClick={() => setSelectedLevelId(lvl.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[var(--color-brand)]/10 text-[var(--color-brand)] ring-1 ring-[var(--color-brand)]/40'
                        : 'hover:bg-[var(--color-canvas)]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-mono text-xs font-bold ${
                        best?.passed
                          ? 'bg-[var(--color-mastery)] text-white'
                          : isSelected
                            ? 'bg-[var(--color-brand)] text-white'
                            : 'bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)]'
                      }`}
                    >
                      {best?.passed ? <CheckCircle2 className="h-4 w-4" aria-label="Cleared" /> : lvl.id}
                    </span>
                    <span className="leading-tight">
                      <span className="block text-xs font-bold text-[var(--color-ink)] whitespace-nowrap">
                        {lvl.label}
                      </span>
                      <span className="block text-[10px] text-[var(--color-ink-muted)] whitespace-nowrap tabular-nums">
                        {best?.passed ? 'Cleared' : best ? `Best ${best.bestAccuracy}%` : `G${lvl.grades}`}
                      </span>
                    </span>
                  </button>
                  {idx < DRILL_LEVELS.length - 1 && (
                    <span
                      className={`h-px flex-1 ${
                        best?.passed ? 'bg-[var(--color-mastery)]' : 'bg-[var(--color-line)]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sheet configuration strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[var(--color-line)] py-3.5">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--color-ink-muted)]">Sheet length</span>
              <div className="flex items-center gap-1 rounded-md border border-[var(--color-line)] bg-white p-0.5">
                {([10, 20] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setSheetLength(len)}
                    className={`rounded px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                      sheetLength === len
                        ? 'bg-[var(--color-brand)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {len} items
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--color-ink-muted)]">Tier</span>
              <div className="flex items-center gap-1 rounded-md border border-[var(--color-line)] bg-white p-0.5">
                {([1, 2, 3, 4] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setDifficulty(tier)}
                    className={`rounded px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                      difficulty === tier
                        ? 'bg-[var(--color-brand)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    D{tier}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPrintableSheet()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3.5 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print worksheet
            </button>
            <button
              type="button"
              onClick={() => startSheet(activeLevel)}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[var(--color-brand)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-strong)]"
            >
              <Timer className="h-3.5 w-3.5" />
              Start {activeLevel.label} ({sheetLength} items)
            </button>
          </div>
        </div>

        {/* Incremental Level Ladder */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DRILL_LEVELS.map((lvl) => {
            const best = bests[lvl.id];
            const isSelected = lvl.id === selectedLevelId;
            const tgt = sheetLength === 10 ? lvl.targetSeconds10 : lvl.targetSeconds20;

            return (
              <div
                key={lvl.id}
                onClick={() => setSelectedLevelId(lvl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedLevelId(lvl.id);
                  }
                }}
                className={`flex flex-col justify-between rounded-lg border bg-white p-5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--color-brand)] ring-1 ring-[var(--color-brand)]/30'
                    : 'border-[var(--color-line)] hover:border-[var(--color-ink-muted)]/50'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-brand)]">
                      <span>{lvl.label}</span>
                      <span className="text-[var(--color-ink-muted)]">· Grades {lvl.grades}</span>
                    </div>
                    {best?.passed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-mastery)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cleared
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-[var(--color-ink)]">{lvl.title}</h2>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">{lvl.description}</p>
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-[var(--color-line)] pt-3">
                  <div className="space-y-0.5 text-xs tabular-nums">
                    <div className="flex items-center gap-1.5 font-medium text-[var(--color-ink)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" />
                      Target {formatClock(tgt)}
                    </div>
                    <div className="text-[var(--color-ink-muted)]">
                      {best
                        ? `Best ${best.bestAccuracy}% · ${formatClock(best.bestTimeSeconds)}`
                        : lvl.skillCodes.join(' · ')}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startSheet(lvl);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--color-line)] bg-[var(--color-canvas)] px-3 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
                  >
                    Start
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Printable Kumon Worksheet + Answer Key View
  if (phase === 'print') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Screen-only print toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-line)] bg-white p-4 print:hidden">
          <div className="space-y-0.5">
            <h1 className="text-base font-bold text-[var(--color-ink)]">
              Printable Worksheet · {activeLevel.label} ({problems.length} items)
            </h1>
            <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
              Seed {printSeed} · Tier D{difficulty} · Target {formatClock(targetSeconds)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--color-ink)]">
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-brand)]"
              />
              Include answer key
            </label>
            <button
              type="button"
              onClick={() => openPrintableSheet()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-brand)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              New seed
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              Back
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <article className="rounded-lg border border-[var(--color-line)] bg-white p-8 print:rounded-none print:border-0 print:p-0">
          <header className="mb-6 flex flex-col gap-4 border-b-2 border-[#141b2d] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-xs font-bold tracking-wide text-[#546078]">
                MIHUR MATH PRACTICE WORKSHEET · SEED {printSeed}
              </div>
              <h2 className="mt-1 text-2xl font-extrabold text-[#141b2d]">
                {activeLevel.label}: {activeLevel.title}
              </h2>
              <p className="text-xs text-[#546078]">
                Grades {activeLevel.grades} · Tier D{difficulty} · {problems.length} problems · Target time: {formatClock(targetSeconds)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-[#141b2d]">
              <div>Name: ___________________</div>
              <div>Date: ________________</div>
              <div>Time: _______ / {formatClock(targetSeconds)}</div>
              <div>Score: ______ / {problems.length}</div>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 print:grid-cols-2">
            {problems.map((p, idx) => (
              <div
                key={p.id}
                className="print-avoid-break flex flex-col justify-between rounded-md border border-[#dfe5ee] p-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#546078] tabular-nums">
                    <span>#{idx + 1}</span>
                    <span className="font-mono">{p.skillCode}</span>
                  </div>
                  <p className="text-xs font-medium leading-snug text-[#141b2d]">{p.prompt}</p>
                  {p.promptLatex && (
                    <div className="py-1 text-base text-[#141b2d]">
                      <MathExpr latex={p.promptLatex} />
                    </div>
                  )}
                  {p.visualSpec && (
                    <div className="max-h-44 overflow-hidden">
                      <ProblemVisual spec={p.visualSpec} />
                    </div>
                  )}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-dashed border-[#cbd5e1] pt-2 text-xs text-[#546078]">
                  <span>Answer:</span>
                  <span className="w-36 border-b border-[#141b2d]" />
                </div>
              </div>
            ))}
          </div>

          {includeAnswerKey && (
            <section className="print-page-break mt-10 border-t-2 border-[#141b2d] pt-6">
              <header className="mb-4 flex items-baseline justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-[#141b2d]">
                    Answer Key · {activeLevel.label} ({activeLevel.title})
                  </h2>
                  <p className="text-xs text-[#546078]">
                    Seed {printSeed} · Tier D{difficulty} · {problems.length} problems
                  </p>
                </div>
              </header>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4 print:grid-cols-4 tabular-nums">
                {problems.map((p, idx) => (
                  <div
                    key={`key-${p.id}`}
                    className="flex items-center justify-between border-b border-[#dfe5ee] py-1.5"
                  >
                    <span className="font-semibold text-[#546078]">
                      #{idx + 1} <span className="font-mono text-[10px]">({p.skillCode})</span>
                    </span>
                    <span className="font-mono font-bold text-[#141b2d]">{p.expectedAnswer}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>
      </div>
    );
  }

  // Active Worksheet View
  if (phase === 'active') {
    const current = problems[index];
    const progressPct = ((index) / problems.length) * 100;
    const isOverTime = elapsedTotal > targetSeconds;
    const isWarningTime = !isOverTime && elapsedTotal >= targetSeconds * 0.8;
    const skillName = current ? SKILL_MAP.get(current.skillCode)?.name : '';

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top worksheet status strip */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--color-ink)] tabular-nums">
              <span>{activeLevel.label}</span>
              <span className="text-[var(--color-ink-muted)]">·</span>
              <span>Question {index + 1} of {problems.length}</span>
              <span className="hidden text-[var(--color-ink-muted)] sm:inline">· {current?.skillCode}</span>
            </div>

            <div className="flex items-center gap-4">
              <div
                className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
                  isOverTime
                    ? 'text-[var(--color-err)]'
                    : isWarningTime
                      ? 'text-[var(--color-warn)]'
                      : 'text-[var(--color-ink)]'
                }`}
              >
                <Timer className="h-4 w-4" aria-hidden="true" />
                {formatClock(elapsedTotal)}
                <span className="font-normal text-[var(--color-ink-muted)]">/ {formatClock(targetSeconds)}</span>
                <span className="hidden font-sans text-[11px] font-semibold sm:inline">
                  · {isOverTime ? 'Over target' : isWarningTime ? 'Near limit' : 'On pace'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                Exit sheet
              </button>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-line)]">
            <div
              className="h-full bg-[var(--color-brand)] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Focused single-elevation question card */}
        {current && (
          <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[var(--color-ink-muted)]">
                {skillName} · D{current.difficulty}
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-ink)] leading-snug">
                {current.prompt}
              </h2>
            </div>

            {current.visualSpec && (
              <div className="flex justify-center">
                <ProblemVisual spec={current.visualSpec} />
              </div>
            )}

            {current.promptLatex && (
              <div className="rounded-lg bg-[var(--color-canvas)] py-5 text-center text-2xl font-medium text-[var(--color-ink)]">
                <MathExpr latex={current.promptLatex} display />
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCurrent(false);
              }}
              className="space-y-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (inlineNotice) setInlineNotice(null);
                  }}
                  placeholder={current.inputPlaceholder}
                  className="h-12 flex-1 rounded-md border border-[var(--color-line)] bg-white px-4 font-mono text-lg font-semibold text-[var(--color-ink)] outline-none transition-colors focus:border-[var(--color-brand)]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => submitCurrent(true)}
                    className="h-12 rounded-md border border-[var(--color-line)] bg-white px-4 text-xs font-semibold text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-12 items-center gap-2 rounded-md bg-[var(--color-brand)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-strong)]"
                  >
                    {index + 1 === problems.length ? 'Finish' : 'Next'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {inlineNotice && (
                <p className="text-xs font-medium text-[var(--color-warn)]">{inlineNotice}</p>
              )}

              <p className="text-xs text-[var(--color-ink-muted)]">
                Press Enter to record and advance immediately. Answers and worked steps appear on your end-of-sheet scorecard.
              </p>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Summary Scorecard View
  const correctCount = answers.filter((a) => a.result.correct).length;
  const accuracy = answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0;
  const onTime = elapsedTotal <= targetSeconds;
  const passed = accuracy >= 90 && onTime;
  const levelIndex = DRILL_LEVELS.findIndex((l) => l.id === activeLevel.id);
  const nextLevel = levelIndex >= 0 && levelIndex < DRILL_LEVELS.length - 1 ? DRILL_LEVELS[levelIndex + 1] : null;
  const missedCount = answers.length - correctCount;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                passed
                  ? 'text-[var(--color-mastery)]'
                  : accuracy >= 90
                    ? 'text-[var(--color-warn)]'
                    : 'text-[var(--color-err)]'
              }`}
            >
              {passed ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              {passed
                ? 'Mastery Pass'
                : accuracy >= 90
                  ? 'Accurate — Build Speed'
                  : 'Retry for Mastery'}
            </div>
            <h1
              className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activeLevel.label}: {activeLevel.title}
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)]">
              {passed
                ? 'You hit both 90%+ accuracy and target pace. Advance to the next level when ready.'
                : accuracy >= 90
                  ? `Great accuracy (${accuracy}%). Run one more sheet to finish within ${formatClock(targetSeconds)}.`
                  : `Target is 90% accuracy within ${formatClock(targetSeconds)}. Review missed steps below, then retry.`}
            </p>
          </div>
        </div>

        {/* Clean metric strip */}
        <div className="grid grid-cols-2 gap-4 border-y border-[var(--color-line)] py-4 sm:grid-cols-4 tabular-nums">
          <div>
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">Accuracy</div>
            <div className="mt-1 text-2xl font-bold text-[var(--color-ink)]">{accuracy}%</div>
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">Correct</div>
            <div className="mt-1 text-2xl font-bold text-[var(--color-ink)]">
              {correctCount} / {answers.length}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">Total time</div>
            <div
              className={`mt-1 text-2xl font-bold ${
                onTime ? 'text-[var(--color-mastery)]' : 'text-[var(--color-warn)]'
              }`}
            >
              {formatClock(elapsedTotal)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--color-ink-muted)]">Target pace</div>
            <div className="mt-1 text-2xl font-bold text-[var(--color-ink-muted)]">
              {formatClock(targetSeconds)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {passed && nextLevel && (
            <button
              type="button"
              onClick={() => startSheet(nextLevel)}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--color-mastery)] px-5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              Advance to {nextLevel.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => startSheet(activeLevel)}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--color-brand)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-strong)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry {activeLevel.label}
          </button>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="inline-flex h-10 items-center rounded-md border border-[var(--color-line)] bg-white px-4 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-ink-muted)]"
          >
            Choose another level
          </button>
        </div>
      </div>

      {/* Detailed Answer Review */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            Worksheet Review {missedCount > 0 ? `(${missedCount} to review)` : '(Perfect sheet)'}
          </h2>
        </div>

        <div className="divide-y divide-[var(--color-line)] overflow-hidden rounded-lg border border-[var(--color-line)] bg-white">
          {answers.map((item, idx) => {
            const isOpen = expandedReviewId === item.problem.id;
            return (
              <div key={item.problem.id} className="p-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {item.result.correct ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-mastery)]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-err)]" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
                        <span className="font-semibold text-[var(--color-ink)]">#{idx + 1}</span>
                        <span>· {item.problem.skillCode}</span>
                        <span>· {item.elapsedSeconds}s</span>
                      </div>
                      <p className="text-sm font-medium text-[var(--color-ink)]">{item.problem.prompt}</p>
                      {item.problem.promptLatex && (
                        <div className="pt-0.5 text-sm text-[var(--color-ink)]">
                          <MathExpr latex={item.problem.promptLatex} />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs tabular-nums">
                    <div className="text-right">
                      <div className="text-[var(--color-ink-muted)]">You entered</div>
                      <div
                        className={`font-mono font-bold ${
                          item.result.correct ? 'text-[var(--color-mastery)]' : 'text-[var(--color-err)]'
                        }`}
                      >
                        {item.submitted}
                      </div>
                    </div>
                    {!item.result.correct && (
                      <div className="text-right">
                        <div className="text-[var(--color-ink-muted)]">Exact answer</div>
                        <div className="font-mono font-bold text-[var(--color-ink)]">
                          {item.problem.expectedAnswer}
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedReviewId(isOpen ? null : item.problem.id)}
                      className="inline-flex h-8 items-center gap-1 rounded border border-[var(--color-line)] px-2.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                    >
                      Steps
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 space-y-3 border-t border-[var(--color-line)] pt-4">
                    {item.problem.visualSpec && (
                      <div className="max-w-sm">
                        <ProblemVisual spec={item.problem.visualSpec} />
                      </div>
                    )}
                    {item.result.misconception && (
                      <p className="text-xs font-medium text-[var(--color-warn)]">
                        {item.result.misconception.label}: {item.result.misconception.feedback}
                      </p>
                    )}
                    <ol className="space-y-1.5 text-xs text-[var(--color-ink-muted)]">
                      {item.problem.workedSteps.map((step, sIdx) => (
                        <li key={sIdx} className="flex flex-wrap items-baseline gap-1.5">
                          <span className="font-semibold text-[var(--color-ink)]">{step.title}:</span>
                          <span>{step.text}</span>
                          {step.latex && <MathExpr latex={step.latex} />}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
