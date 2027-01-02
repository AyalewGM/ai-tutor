import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Pause,
  PenLine,
  Play,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { selectNextProblem } from '../data/generators';
import { SKILL_MAP, SKILL_PREREQS } from '../data/skills';
import { gradeAnswer } from '../lib/math';
import { createInitialProgress, getTierLabel, updateSmartScore } from '../lib/smartscore';
import type {
  AttemptRecord,
  CustomQuestion,
  GeneratedProblem,
  GradeResult,
  LearningMode,
  SkillProgress,
} from '../types/bank';
import MathExpr from './MathExpr';
import MathKeypad from './MathKeypad';
import ProblemVisual from './ProblemVisual';
import ScratchPad from './ScratchPad';

interface PracticeViewProps {
  skillCode: string;
  progress: SkillProgress;
  customQuestions: CustomQuestion[];
  recentAttempts: AttemptRecord[];
  onBackToCatalog: () => void;
  onStartSkill?: (skillCode: string) => void;
  onRecordAttempt: (attempt: AttemptRecord, nextProgress: SkillProgress) => void;
  onResetSkill: (skillCode: string) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function PracticeView({
  skillCode,
  progress,
  customQuestions,
  recentAttempts,
  onBackToCatalog,
  onStartSkill,
  onRecordAttempt,
  onResetSkill,
}: PracticeViewProps) {
  const skill = SKILL_MAP.get(skillCode)!;

  const [mode, setMode] = useState<LearningMode>('INDEPENDENT');
  const [problem, setProblem] = useState<GeneratedProblem>(() =>
    selectNextProblem(skill, progress.currentDifficulty, 'INDEPENDENT', progress.recentProblemIds, customQuestions)
  );
  const [input, setInput] = useState('');
  const [validationMsg, setValidationMsg] = useState('');
  const [result, setResult] = useState<{ grade: GradeResult; delta: number } | null>(null);
  const [hintIndex, setHintIndex] = useState(0);
  const [assisted, setAssisted] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showStepCheck, setShowStepCheck] = useState(false);
  const [stepInput, setStepInput] = useState('');
  const [stepFeedback, setStepFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [consecutiveMisses, setConsecutiveMisses] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset stage when switching skills
  useEffect(() => {
    const p = progress ?? createInitialProgress(skillCode);
    const next = selectNextProblem(skill, p.currentDifficulty, mode, p.recentProblemIds, customQuestions);
    setProblem(next);
    setInput('');
    setValidationMsg('');
    setResult(null);
    setHintIndex(0);
    setAssisted(false);
    setShowExample(false);
    setConfirmReset(false);
    setShowStepCheck(false);
    setStepInput('');
    setStepFeedback(null);
    setConsecutiveMisses(0);
    setSeconds(0);
    setPaused(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillCode]);

  // Timer tick
  useEffect(() => {
    if (paused || result?.grade.correct === false) return;
    const id = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, result]);

  // DeltaMath/Kumon ergonomics: press Enter after grading to jump to the next question
  useEffect(() => {
    if (!result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const handleModeChange = (nextMode: LearningMode) => {
    setMode(nextMode);
    const nextDiff =
      nextMode === 'EXTENSION' ? skill.maxDifficulty : progress.currentDifficulty;
    const nextProb = selectNextProblem(skill, nextDiff, nextMode, progress.recentProblemIds, customQuestions);
    setProblem(nextProb);
    setInput('');
    setValidationMsg('');
    setResult(null);
    setHintIndex(0);
    setAssisted(false);
  };

  const handleKeypad = (token: string) => {
    if (result) return;
    if (token === '\b') {
      setInput((prev) => prev.slice(0, -1));
    } else {
      setInput((prev) => prev + token);
    }
    setValidationMsg('');
    inputRef.current?.focus();
  };

  const revealHint = () => {
    if (hintIndex < problem.hints.length) {
      setHintIndex((i) => i + 1);
      setAssisted(true);
    }
  };

  const submitValue = (raw: string) => {
    if (result) return;
    const grade = gradeAnswer(
      raw,
      problem.expectedAnswer,
      problem.answerContract,
      problem.misconceptions,
      problem.variable ?? 'x'
    );
    if (!grade.valid) {
      setValidationMsg(grade.message);
      return;
    }
    setValidationMsg('');

    const { next, delta } = updateSmartScore(
      progress,
      grade.correct,
      assisted,
      problem.id,
      skill.minDifficulty,
      skill.maxDifficulty
    );

    const attempt: AttemptRecord = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      skillCode: skill.code,
      problemId: problem.id,
      prompt: problem.promptLatex ?? problem.prompt,
      submitted: grade.normalizedSubmitted,
      expected: problem.expectedAnswer,
      correct: grade.correct,
      assisted,
      difficulty: problem.difficulty,
      misconceptionCode: grade.misconception?.code,
      scoreBefore: progress.smartScore,
      scoreAfter: next.smartScore,
      timestamp: new Date().toISOString(),
    };

    setResult({ grade, delta });
    setConsecutiveMisses((prev) => (grade.correct ? 0 : prev + 1));
    onRecordAttempt(attempt, next);
  };

  const handleNext = () => {
    const nextDiff =
      mode === 'EXTENSION' ? skill.maxDifficulty : progress.currentDifficulty;
    const nextProb = selectNextProblem(
      skill,
      nextDiff,
      mode,
      [problem.id, ...progress.recentProblemIds],
      customQuestions
    );
    setProblem(nextProb);
    setInput('');
    setValidationMsg('');
    setResult(null);
    setHintIndex(0);
    setAssisted(false);
    setShowExample(false);
    setShowStepCheck(false);
    setStepInput('');
    setStepFeedback(null);
    window.setTimeout(() => inputRef.current?.focus(), 30);
  };

  const handleReset = () => {
    onResetSkill(skill.code);
    setConfirmReset(false);
    const nextProb = selectNextProblem(skill, skill.minDifficulty, mode, [], customQuestions);
    setProblem(nextProb);
    setInput('');
    setResult(null);
    setHintIndex(0);
    setAssisted(false);
    setSeconds(0);
  };

  const skillAttempts = recentAttempts.filter((a) => a.skillCode === skill.code).slice(0, 5);
  const accuracy =
    progress.attempts > 0 ? Math.round((progress.correct / progress.attempts) * 100) : null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Mode Bar */}
      <div className="flex flex-col gap-3 border-b border-[var(--color-line)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Skills
          </button>
          <span className="text-[var(--color-line)]" aria-hidden="true">/</span>
          <span className="text-[var(--color-ink-muted)]">{skill.strand}</span>
          <span className="text-[var(--color-line)]" aria-hidden="true">/</span>
          <span className="font-mono font-semibold text-[var(--color-brand)]">{skill.code}</span>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[var(--color-surface-subtle)] p-1" role="tablist" aria-label="Learning mode">
          {(['INDEPENDENT', 'GUIDED', 'DIAGNOSTIC', 'EXTENSION'] as LearningMode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => handleModeChange(m)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === m
                  ? 'bg-white text-[var(--color-ink)] shadow-sm'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {m === 'INDEPENDENT'
                ? 'Independent'
                : m === 'GUIDED'
                  ? 'Guided'
                  : m === 'DIAGNOSTIC'
                    ? 'Diagnostic'
                    : 'Challenge'}
            </button>
          ))}
        </div>
      </div>

      {/* Two-zone Sandbox Layout */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        {/* Main Interactive Question Stage */}
        <section className="space-y-5">
          <div className="rounded-lg border border-[var(--color-line)] bg-white p-6 sm:p-8">
            {/* Skill heading + Example toggle */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-line)] pb-4">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-[var(--color-ink)]">{skill.name}</h1>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  <span>Tier {problem.difficulty} of 4</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{skill.standardRefs[0]}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono">seed {problem.seed || 'custom'}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!result && (
                  <button
                    type="button"
                    onClick={handleNext}
                    title="Generate a fresh randomized variant without affecting SmartScore"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink-muted)] whitespace-nowrap hover:border-[var(--color-brand)] hover:text-[var(--color-ink)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    New variant
                  </button>
                )}
                {problem.example && (
                  <button
                    type="button"
                    onClick={() => setShowExample((v) => !v)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-brand)] whitespace-nowrap hover:bg-[var(--color-surface-subtle)]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {showExample ? 'Hide example' : 'Learn with an example'}
                  </button>
                )}
              </div>
            </div>

            {/* Optional Worked Example Drawer */}
            {showExample && problem.example && (
              <div className="mt-4 rounded-md border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--color-ink)]">Worked example</span>
                  <span className="text-xs text-[var(--color-ink-muted)]">Does not affect SmartScore</span>
                </div>
                <p className="text-sm text-[var(--color-ink)]">{problem.example.prompt}</p>
                {problem.example.promptLatex && (
                  <MathExpr latex={problem.example.promptLatex} display className="text-base" />
                )}
                <ol className="space-y-1 text-xs text-[var(--color-ink-muted)]">
                  {problem.example.steps.map((st, idx) => (
                    <li key={idx}>
                      <span className="font-semibold text-[var(--color-ink)]">{st.title}:</span>{' '}
                      {st.text}
                    </li>
                  ))}
                </ol>
                <div className="pt-1 text-sm font-semibold text-[var(--color-mastery)]">
                  Answer: <MathExpr latex={problem.example.answerLatex} />
                </div>
              </div>
            )}

            {/* Question Prompt & Expression */}
            <div className="py-6 space-y-4">
              <p className="text-lg font-medium leading-snug text-[var(--color-ink)]">
                {problem.prompt}
              </p>

              {problem.promptLatex && (
                <div className="math-prompt rounded-md bg-[var(--color-canvas)] px-5 py-4 text-[var(--color-ink)]">
                  <MathExpr latex={problem.promptLatex} display />
                </div>
              )}

              {problem.table && (
                <div className="overflow-x-auto">
                  <table className="w-full max-w-xs border-collapse rounded-md border border-[var(--color-line)] text-center font-mono text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--color-line)] bg-[var(--color-surface-subtle)]">
                        {problem.table.headers.map((h) => (
                          <th key={h} className="px-4 py-2 font-semibold text-[var(--color-ink)]">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-line)]">
                      {problem.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-4 py-2 text-[var(--color-ink)]">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {problem.visualSpec && (
                <ProblemVisual
                  spec={problem.visualSpec}
                  interactive={!result}
                  onSendValue={(val) => {
                    if (result) return;
                    setInput(val);
                    setValidationMsg('');
                    inputRef.current?.focus();
                  }}
                />
              )}

              {problem.contextNote && (
                <p className="text-xs text-[var(--color-ink-muted)]">{problem.contextNote}</p>
              )}
            </div>

            {/* Answer Entry */}
            {problem.answerContract === 'MULTIPLE_CHOICE_V1' && problem.choices ? (
              <div className="space-y-2.5" role="group" aria-label="Answer choices">
                {problem.choices.map((choice) => {
                  const isPicked = input === choice.id;
                  const isCorrectChoice = result && choice.id === problem.expectedAnswer;
                  const isWrongPick = result && isPicked && !result.grade.correct;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => {
                        setInput(choice.id);
                        submitValue(choice.id);
                      }}
                      className={`flex w-full items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors ${
                        isCorrectChoice
                          ? 'border-[var(--color-mastery)] bg-[var(--color-mastery-soft)] text-[var(--color-ink)]'
                          : isWrongPick
                            ? 'border-[var(--color-err)] bg-[var(--color-err-soft)] text-[var(--color-ink)]'
                            : isPicked
                              ? 'border-[var(--color-brand)] bg-[var(--color-surface-subtle)]'
                              : 'border-[var(--color-line)] bg-white hover:border-[var(--color-brand)]'
                      } disabled:cursor-default`}
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current font-mono text-xs font-semibold">
                        {choice.id}
                      </span>
                      <span className="leading-snug">{choice.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitValue(input);
                }}
                className="space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1 max-w-md">
                    <label htmlFor="answer-input" className="sr-only">
                      Your answer
                    </label>
                    <input
                      ref={inputRef}
                      id="answer-input"
                      type="text"
                      value={input}
                      disabled={Boolean(result)}
                      onChange={(e) => {
                        setInput(e.target.value);
                        setValidationMsg('');
                      }}
                      placeholder={problem.inputPlaceholder}
                      autoComplete="off"
                      className="h-12 w-full rounded-md border border-[var(--color-line)] bg-white px-4 font-mono text-base text-[var(--color-ink)] placeholder:font-sans placeholder:text-sm placeholder:text-[var(--color-ink-muted)] focus-visible:border-[var(--color-brand)] focus-visible:outline-none disabled:bg-[var(--color-surface-subtle)]"
                    />
                  </div>

                  {!result ? (
                    <button
                      type="submit"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[var(--color-brand)] px-6 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[var(--color-brand-strong)]"
                    >
                      Submit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[var(--color-ink)] px-6 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-slate-800"
                    >
                      {result.grade.correct ? 'Next question' : 'Got it'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {validationMsg && (
                  <p className="text-xs font-medium text-[var(--color-err)]" role="alert">
                    {validationMsg}
                  </p>
                )}

                {/* Secondary input tools */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                  <button
                    type="button"
                    disabled={Boolean(result)}
                    onClick={() => setShowKeypad((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] disabled:opacity-40"
                  >
                    Math keypad
                    {showKeypad ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(result) || hintIndex >= problem.hints.length}
                    onClick={revealHint}
                    className="inline-flex items-center gap-1.5 text-[var(--color-brand)] hover:underline disabled:opacity-40"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {hintIndex === 0
                      ? 'Show hint'
                      : hintIndex < problem.hints.length
                        ? `Next hint (${hintIndex}/${problem.hints.length})`
                        : 'All hints shown'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowScratchpad((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    {showScratchpad ? 'Hide scratchpad' : 'Open scratchpad'}
                  </button>
                  {problem.stepCheck && (
                    <button
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setShowStepCheck((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-[var(--color-brand)] hover:underline disabled:opacity-40"
                    >
                      {showStepCheck ? 'Hide step check' : problem.stepCheck.label}
                    </button>
                  )}
                </div>

                {showStepCheck && problem.stepCheck && !result && (
                  <div className="rounded-md border border-[var(--color-brand)]/25 bg-[var(--color-canvas)] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--color-ink)]">{problem.stepCheck.label}</span>
                      <span className="text-[var(--color-ink-muted)]">Intermediate check · no SmartScore penalty</span>
                    </div>
                    <p className="text-sm text-[var(--color-ink)]">{problem.stepCheck.prompt}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={stepInput}
                        onChange={(e) => {
                          setStepInput(e.target.value);
                          setStepFeedback(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const sc = problem.stepCheck!;
                            const g = gradeAnswer(stepInput, sc.expectedAnswer, sc.answerContract);
                            setStepFeedback({
                              ok: g.valid && g.correct,
                              msg: !g.valid ? g.message : g.correct ? 'Step 1 is right! Now finish the final answer.' : sc.hint ? `Try again. Hint: ${sc.hint}` : 'Not quite right — check your arithmetic.',
                            });
                          }
                        }}
                        placeholder={problem.stepCheck.placeholder ?? 'Check intermediate value'}
                        className="h-9 w-48 rounded-md border border-[var(--color-line)] bg-white px-3 font-mono text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const sc = problem.stepCheck!;
                          const g = gradeAnswer(stepInput, sc.expectedAnswer, sc.answerContract);
                          setStepFeedback({
                            ok: g.valid && g.correct,
                            msg: !g.valid ? g.message : g.correct ? 'Step 1 is right! Now finish the final answer.' : sc.hint ? `Try again. Hint: ${sc.hint}` : 'Not quite right — check your arithmetic.',
                          });
                        }}
                        className="inline-flex h-9 items-center rounded-md border border-[var(--color-brand)] bg-white px-3 text-xs font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition-colors"
                      >
                        Check step
                      </button>
                    </div>
                    {stepFeedback && (
                      <p className={`text-xs font-semibold ${stepFeedback.ok ? 'text-[var(--color-mastery)]' : 'text-[var(--color-warn)]'}`}>
                        {stepFeedback.msg}
                      </p>
                    )}
                  </div>
                )}

                {showKeypad && !result && (
                  <div className="max-w-sm pt-1">
                    <MathKeypad
                      onKey={handleKeypad}
                      variables={skill.usesVariablesOnKeypad}
                      contract={problem.answerContract}
                    />
                  </div>
                )}
              </form>
            )}

            {/* Hints List */}
            {hintIndex > 0 && !result && (
              <div className="mt-5 space-y-2 rounded-md border border-[var(--color-line)] bg-[var(--color-warn-soft)] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-warn)]">
                  <span>Guided hint ({hintIndex}/{problem.hints.length})</span>
                  <span>Assisted attempt</span>
                </div>
                <ul className="space-y-1 text-sm text-[var(--color-ink)]">
                  {problem.hints.slice(0, hintIndex).map((h, idx) => (
                    <li key={idx}>• {h}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Grading Feedback & Worked Explanation */}
            {result && (
              <div
                className={`mt-6 rounded-lg border p-5 space-y-4 ${
                  result.grade.correct
                    ? 'border-[var(--color-mastery)]/40 bg-[var(--color-mastery-soft)]'
                    : 'border-[var(--color-err)]/35 bg-[var(--color-err-soft)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-[var(--color-ink)]">
                    {result.grade.correct ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-[var(--color-mastery)]" aria-hidden="true" />
                        <span>Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-[var(--color-err)]" aria-hidden="true" />
                        <span>Sorry, incorrect</span>
                      </>
                    )}
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      result.delta >= 0 ? 'text-[var(--color-mastery)]' : 'text-[var(--color-err)]'
                    }`}
                  >
                    {result.delta >= 0 ? `+${result.delta}` : result.delta} SmartScore
                    {assisted && result.grade.correct ? ' (assisted)' : ''}
                  </span>
                </div>

                {!result.grade.correct && (
                  <div className="space-y-3 text-sm">
                    <div className="grid gap-3 rounded-md bg-white p-3.5 sm:grid-cols-2">
                      <div>
                        <span className="text-xs font-medium text-[var(--color-ink-muted)]">You answered</span>
                        <div className="mt-0.5 font-mono font-semibold text-[var(--color-err)]">
                          {result.grade.normalizedSubmitted}
                        </div>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-[var(--color-ink-muted)]">Correct answer</span>
                        <div className="mt-0.5 font-semibold text-[var(--color-mastery)]">
                          <MathExpr latex={problem.expectedLatex} />
                        </div>
                      </div>
                    </div>

                    {result.grade.misconception && (
                      <div className="flex items-start gap-2.5 rounded-md border border-[var(--color-warn)]/30 bg-[var(--color-warn-soft)] p-3.5">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warn)]" aria-hidden="true" />
                        <div className="space-y-0.5 text-xs">
                          <p className="font-bold text-[var(--color-ink)]">
                            {result.grade.misconception.label}{' '}
                            <span className="font-mono font-normal text-[var(--color-ink-muted)]">
                              ({result.grade.misconception.code})
                            </span>
                          </p>
                          <p className="leading-relaxed text-[var(--color-ink)]">
                            {result.grade.misconception.feedback}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* IXL-style Review / Remember / Solve Explanation */}
                    <div className="rounded-md bg-white p-4 space-y-3">
                      <h3 className="text-xs font-bold text-[var(--color-ink)]">Step-by-step explanation</h3>
                      <ol className="space-y-3">
                        {problem.workedSteps.map((step, i) => (
                          <li key={i} className="space-y-1 text-xs">
                            <p className="font-semibold text-[var(--color-brand)]">{step.title}</p>
                            <p className="text-sm text-[var(--color-ink)]">{step.text}</p>
                            {step.latex && (
                              <div className="pt-0.5 text-sm text-[var(--color-ink)]">
                                <MathExpr latex={step.latex} display />
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Skill Recovery: Prerequisite link (stronger callout after 2 consecutive misses) */}
                    {(() => {
                      const prereqCode = SKILL_PREREQS[skill.code];
                      const prereq = prereqCode ? SKILL_MAP.get(prereqCode) : undefined;
                      if (!prereq || !onStartSkill) return null;
                      const isRepeatedMiss = consecutiveMisses >= 2;
                      return (
                        <div
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs ${
                            isRepeatedMiss
                              ? 'border-[var(--color-warn)] bg-[var(--color-warn-soft)]'
                              : 'border-[var(--color-line)] bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[var(--color-ink)]">
                              {isRepeatedMiss ? 'Skill Recovery (2 misses in a row): ' : 'Need a warm-up? '}
                            </span>
                            <span className="text-[var(--color-ink-muted)]">
                              Build up with prerequisite{' '}
                              <span className="font-mono font-semibold text-[var(--color-brand)]">
                                {prereq.code}
                              </span>{' '}
                              · {prereq.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartSkill(prereq.code)}
                            className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--color-brand)] hover:underline whitespace-nowrap"
                          >
                            Practice {prereq.code}
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {problem.answerContract === 'MULTIPLE_CHOICE_V1' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--color-ink)] px-5 text-sm font-semibold text-white whitespace-nowrap hover:bg-slate-800"
                    >
                      {result.grade.correct ? 'Next question' : 'Got it'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <p className="text-[11px] text-[var(--color-ink-muted)]">
                  Press <kbd className="rounded border border-[var(--color-line)] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-ink)]">Enter</kbd> to continue to the next randomized problem.
                </p>
              </div>
            )}
          </div>

          {/* Expandable ScratchPad with Clear My Writing / Clear All */}
          {showScratchpad && <ScratchPad promptReference={problem.promptLatex ?? problem.prompt} />}
        </section>

        {/* Right Telemetry Deck (SmartScore, Answered, Timer, Tier) */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-5">
            {/* SmartScore */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)]">SmartScore</span>
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                  {getTierLabel(progress.smartScore)}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span
                  className={`text-4xl font-extrabold tabular-nums ${
                    progress.smartScore >= 85
                      ? 'text-[var(--color-mastery)]'
                      : progress.smartScore >= 50
                        ? 'text-[var(--color-warn)]'
                        : 'text-[var(--color-ink)]'
                  }`}
                >
                  {progress.smartScore}
                </span>
                <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                  out of 100
                </span>
              </div>
              {/* IXL-style Milestone SmartScore bar with tick marks */}
              <div className="space-y-1.5">
                <div className="relative h-2.5 w-full overflow-visible rounded-full bg-[var(--color-surface-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      progress.smartScore >= 85
                        ? 'bg-[var(--color-mastery)]'
                        : progress.smartScore >= 50
                          ? 'bg-[var(--color-warn)]'
                          : 'bg-[var(--color-brand)]'
                    }`}
                    style={{ width: `${progress.smartScore}%` }}
                  />
                  <span
                    className="pointer-events-none absolute -top-0.5 h-3.5 w-px bg-[var(--color-ink)]/30"
                    style={{ left: '50%' }}
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute -top-0.5 h-3.5 w-0.5 bg-[var(--color-mastery)]"
                    style={{ left: '85%' }}
                    aria-hidden="true"
                  />
                </div>
                <div className="relative flex items-center justify-between text-[10px] font-medium text-[var(--color-ink-muted)] tabular-nums">
                  <span>0</span>
                  <span className="absolute -translate-x-1/2" style={{ left: '50%' }}>50</span>
                  <span
                    className={`absolute -translate-x-1/2 ${
                      progress.smartScore >= 85 ? 'font-bold text-[var(--color-mastery)]' : ''
                    }`}
                    style={{ left: '85%' }}
                  >
                    85
                  </span>
                  <span>100</span>
                </div>
              </div>
              {progress.smartScore >= 85 ? (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-mastery)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Mastery reached · Challenge Zone active
                </p>
              ) : (
                <p className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                  {85 - progress.smartScore} points to Mastery · 85–100 Challenge Zone
                </p>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-4 border-t border-[var(--color-line)] pt-4 text-xs">
              <div>
                <dt className="text-[var(--color-ink-muted)]">Answered</dt>
                <dd className="mt-0.5 text-xl font-bold text-[var(--color-ink)] tabular-nums">
                  {progress.attempts}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-ink-muted)]">Accuracy</dt>
                <dd className="mt-0.5 text-xl font-bold text-[var(--color-ink)] tabular-nums">
                  {accuracy === null ? '—' : `${accuracy}%`}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-ink-muted)]">Current streak</dt>
                <dd className="mt-0.5 text-xl font-bold text-[var(--color-ink)] tabular-nums">
                  {progress.streak}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-ink-muted)]">Time elapsed</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 text-xl font-bold text-[var(--color-ink)] tabular-nums">
                  <span>{formatClock(seconds)}</span>
                  <button
                    type="button"
                    aria-label={paused ? 'Resume timer' : 'Pause timer'}
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  >
                    {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  </button>
                </dd>
              </div>
            </dl>

            <div className="border-t border-[var(--color-line)] pt-4">
              {confirmReset ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--color-ink-muted)]">Reset this skill?</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded px-2 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded bg-[var(--color-err)] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset skill progress
                </button>
              )}
            </div>
          </div>

          {skillAttempts.length > 0 && (
            <div className="rounded-lg border border-[var(--color-line)] bg-white p-4 space-y-2.5">
              <h2 className="text-xs font-bold text-[var(--color-ink)]">Recent attempts</h2>
              <ul className="divide-y divide-[var(--color-line)] text-xs">
                {skillAttempts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      {a.correct ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-mastery)]" aria-label="Correct" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-[var(--color-err)]" aria-label="Incorrect" />
                      )}
                      <span className="truncate font-mono text-[var(--color-ink)]">{a.submitted}</span>
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-[var(--color-ink-muted)]">
                      {a.scoreBefore}→{a.scoreAfter}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
