import { Check, Copy, Download, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { generateProblem } from '../data/generators';
import { SKILL_MAP, SKILLS } from '../data/skills';
import type { AnswerContract, CustomQuestion, MihurContentPackage } from '../types/bank';
import MathExpr from './MathExpr';
import ProblemVisual from './ProblemVisual';

interface AuthoringViewProps {
  initialSkillCode: string;
  customQuestions: CustomQuestion[];
  onAddCustomQuestion: (q: CustomQuestion) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onStartPractice: (skillCode: string) => void;
}

export default function AuthoringView({
  initialSkillCode,
  customQuestions,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
  onStartPractice,
}: AuthoringViewProps) {
  const [selectedCode, setSelectedCode] = useState(initialSkillCode || 'B.1');
  const [baseSeed, setBaseSeed] = useState(1001);
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 4>(2);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'preview' | 'create' | 'export'>('preview');

  // Custom question form state
  const [prompt, setPrompt] = useState('');
  const [promptLatex, setPromptLatex] = useState('');
  const [answerContract, setAnswerContract] = useState<AnswerContract>('EXACT_VARIABLE_RATIONAL_V1');
  const [expectedAnswer, setExpectedAnswer] = useState('');
  const [hint, setHint] = useState('');
  const [miscCode, setMiscCode] = useState('');
  const [miscTrigger, setMiscTrigger] = useState('');
  const [miscFeedback, setMiscFeedback] = useState('');
  const [step1, setStep1] = useState('');
  const [step2, setStep2] = useState('');
  const [step3, setStep3] = useState('');
  const [formMsg, setFormMsg] = useState('');

  const skill = SKILL_MAP.get(selectedCode) ?? SKILLS[0];

  const batch = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) =>
      generateProblem(skill.code, baseSeed + i * 17, difficulty, 'INDEPENDENT')
    );
  }, [skill.code, baseSeed, difficulty]);

  const skillCustom = useMemo(
    () => customQuestions.filter((q) => q.skillCode === skill.code),
    [customQuestions, skill.code]
  );

  const exportPackage: MihurContentPackage = useMemo(
    () => ({
      schema: 'MIHUR_CONTENT_PACKAGE_V1',
      package_id: `${skill.localSkillCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-v1`,
      family_id: skill.familyCode,
      canonical_skill: skill.canonicalSkillCode,
      curricula: skill.curricula,
      local_skill: skill.localSkillCode,
      grades: skill.grades,
      jurisdiction_standards: skill.jurisdictionStandards,
      modes: skill.modes.map((m) => m.toLowerCase()),
      scorer: skill.answerContract,
      activation: skill.coverageStatus === 'Accepted' ? 'active' : 'staging',
      seed_count: batch.length + skillCustom.length,
      evidence_dimensions: skill.evidenceDimensions,
      standards_refs: skill.standardRefs,
      sample_items: batch.map((p) => ({
        id: p.id,
        seed: p.seed,
        difficulty: p.difficulty,
        prompt: p.prompt,
        prompt_latex: p.promptLatex,
        expected_answer: p.expectedAnswer,
        hints: p.hints,
        misconception_codes: p.misconceptions.map((m) => m.code),
        visual_type: p.visualSpec?.type,
      })),
      custom_items: skillCustom.length > 0 ? skillCustom : undefined,
    }),
    [skill, batch, skillCustom]
  );

  const packageJson = useMemo(() => JSON.stringify(exportPackage, null, 2), [exportPackage]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(packageJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([packageJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportPackage.package_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !expectedAnswer.trim()) {
      setFormMsg('Please enter both a question prompt and an exact expected answer.');
      return;
    }
    const item: CustomQuestion = {
      id: `custom-${skill.code}-${Date.now()}`,
      skillCode: skill.code,
      difficulty,
      prompt: prompt.trim(),
      promptLatex: promptLatex.trim() || undefined,
      answerContract,
      expectedAnswer: expectedAnswer.trim(),
      variable: skill.variable ?? 'x',
      hint: hint.trim(),
      misconceptionCode: miscCode.trim() || undefined,
      misconceptionTrigger: miscTrigger.trim() || undefined,
      misconceptionFeedback: miscFeedback.trim() || undefined,
      step1: step1.trim(),
      step2: step2.trim(),
      step3: step3.trim(),
      createdAt: new Date().toISOString(),
    };
    onAddCustomQuestion(item);
    setPrompt('');
    setPromptLatex('');
    setExpectedAnswer('');
    setHint('');
    setMiscCode('');
    setMiscTrigger('');
    setMiscFeedback('');
    setStep1('');
    setStep2('');
    setStep3('');
    setFormMsg('Added to question bank and blended into live practice for this skill.');
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-[var(--color-line)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-ink)]">
            Question bank authoring studio
          </h1>
          <p className="text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
            Inspect deterministic generators by seed and difficulty, add custom curated items, and export packages formatted as <span className="font-mono text-xs text-[var(--color-ink)]">MIHUR_CONTENT_PACKAGE_V1</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartPractice(skill.code)}
          className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-brand)] px-4 text-sm font-semibold text-white whitespace-nowrap hover:bg-[var(--color-brand-strong)]"
        >
          Test {skill.code} in practice
        </button>
      </header>

      {/* Skill selector + Sub-tabs */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-[var(--color-ink-muted)]" htmlFor="family-select">
            Problem family
          </label>
          <select
            id="family-select"
            value={skill.code}
            onChange={(e) => {
              const code = e.target.value;
              setSelectedCode(code);
              const next = SKILL_MAP.get(code);
              if (next) setAnswerContract(next.answerContract);
            }}
            className="h-9 min-w-[260px] rounded-md border border-[var(--color-line)] bg-white px-3 text-sm font-medium text-[var(--color-ink)]"
          >
            {SKILLS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-surface-subtle)] p-1" role="tablist">
          {(
            [
              ['preview', 'Seed Preview'],
              ['create', `Add Custom (${skillCustom.length})`],
              ['export', 'Export Package'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-white text-[var(--color-ink)] shadow-sm'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'preview' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--color-line)] bg-white p-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <label htmlFor="seed-input" className="font-semibold text-[var(--color-ink-muted)]">
                  Base seed
                </label>
                <input
                  id="seed-input"
                  type="number"
                  value={baseSeed}
                  onChange={(e) => setBaseSeed(Number(e.target.value) || 0)}
                  className="h-8 w-24 rounded border border-[var(--color-line)] px-2 font-mono text-xs tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--color-ink-muted)]">Difficulty</span>
                <div className="inline-flex rounded border border-[var(--color-line)] bg-[var(--color-canvas)] p-0.5">
                  {([1, 2, 3, 4] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`h-7 w-7 rounded text-xs font-semibold tabular-nums ${
                        difficulty === d ? 'bg-white text-[var(--color-ink)] shadow-sm' : 'text-[var(--color-ink-muted)]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setBaseSeed((s) => s + 101)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Generate new batch
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {batch.map((item) => (
              <article key={item.id} className="flex flex-col justify-between rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-ink-muted)] tabular-nums">
                    <span>seed {item.seed}</span>
                    <span>tier {item.difficulty}</span>
                  </div>
                  <p className="text-sm font-medium text-[var(--color-ink)]">{item.prompt}</p>
                  {item.promptLatex && (
                    <div className="rounded bg-[var(--color-canvas)] px-3 py-2 text-sm text-[var(--color-ink)]">
                      <MathExpr latex={item.promptLatex} display />
                    </div>
                  )}
                  {item.visualSpec && <ProblemVisual spec={item.visualSpec} />}
                  {item.table && (
                    <table className="w-full border-collapse text-center font-mono text-[11px] tabular-nums">
                      <thead>
                        <tr className="border-b border-[var(--color-line)]">
                          {item.table.headers.map((h) => (
                            <th key={h} className="py-1 font-semibold">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {item.table.rows.map((r, i) => (
                          <tr key={i} className="border-b border-[var(--color-line)]/50 last:border-0">
                            {r.map((c, j) => (
                              <td key={j} className="py-0.5">{c}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="space-y-1 border-t border-[var(--color-line)] pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--color-ink-muted)]">Expected</span>
                    <span className="font-mono font-semibold text-[var(--color-mastery)]">
                      {item.expectedAnswer}
                    </span>
                  </div>
                  {item.misconceptions.length > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-ink-muted)]">Misconceptions</span>
                      <span className="truncate font-mono text-[11px] text-[var(--color-warn)]">
                        {item.misconceptions.map((m) => m.code).join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'create' && (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <form onSubmit={handleCreate} className="space-y-4 rounded-lg border border-[var(--color-line)] bg-white p-6">
            <h2 className="text-base font-bold text-[var(--color-ink)]">
              Add custom item to {skill.code}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="c-contract" className="text-xs font-semibold text-[var(--color-ink)]">
                  Answer contract
                </label>
                <select
                  id="c-contract"
                  value={answerContract}
                  onChange={(e) => setAnswerContract(e.target.value as AnswerContract)}
                  className="h-10 w-full rounded-md border border-[var(--color-line)] px-3 text-sm"
                >
                  <option value="EXACT_VARIABLE_RATIONAL_V1">Exact variable rational (x = -7/3)</option>
                  <option value="LINEAR_EXPRESSION_V1">Linear expression (3x + 12)</option>
                  <option value="ORDERED_PAIR_V1">Ordered pair ((3, -2))</option>
                  <option value="INEQUALITY_V1">Linear inequality (x &gt;= -3)</option>
                  <option value="EXACT_RADICAL_V1">Exact radical (2√3)</option>
                  <option value="NUMERIC_EXACT_V1">Exact number / fraction</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="c-answer" className="text-xs font-semibold text-[var(--color-ink)]">
                  Expected exact answer
                </label>
                <input
                  id="c-answer"
                  type="text"
                  value={expectedAnswer}
                  onChange={(e) => setExpectedAnswer(e.target.value)}
                  placeholder="e.g. -7/3, (3, -2), x >= -3, or 2√3"
                  className="h-10 w-full rounded-md border border-[var(--color-line)] px-3 font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="c-prompt" className="text-xs font-semibold text-[var(--color-ink)]">
                Question prompt
              </label>
              <textarea
                id="c-prompt"
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Write a clear original question for the learner..."
                className="w-full rounded-md border border-[var(--color-line)] p-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="c-latex" className="text-xs font-semibold text-[var(--color-ink)]">
                Display LaTeX (optional)
              </label>
              <input
                id="c-latex"
                type="text"
                value={promptLatex}
                onChange={(e) => setPromptLatex(e.target.value)}
                placeholder="e.g. -3(x - 4) = 15"
                className="h-10 w-full rounded-md border border-[var(--color-line)] px-3 font-mono text-sm"
              />
              {promptLatex.trim() && (
                <div className="rounded bg-[var(--color-canvas)] px-3 py-2">
                  <MathExpr latex={promptLatex} display />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="c-hint" className="text-xs font-semibold text-[var(--color-ink)]">
                Student hint
              </label>
              <input
                id="c-hint"
                type="text"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                placeholder="Give a concise first-step nudge without revealing the answer."
                className="h-10 w-full rounded-md border border-[var(--color-line)] px-3 text-sm"
              />
            </div>

            <div className="space-y-3 border-t border-[var(--color-line)] pt-4">
              <h3 className="text-xs font-bold text-[var(--color-ink-muted)]">
                Optional misconception rule
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={miscCode}
                  onChange={(e) => setMiscCode(e.target.value)}
                  placeholder="Code (e.g. DIST_001)"
                  className="h-9 rounded-md border border-[var(--color-line)] px-3 font-mono text-xs"
                />
                <input
                  type="text"
                  value={miscTrigger}
                  onChange={(e) => setMiscTrigger(e.target.value)}
                  placeholder="Wrong answer trigger (e.g. 3x + 4)"
                  className="h-9 rounded-md border border-[var(--color-line)] px-3 font-mono text-xs"
                />
              </div>
              <input
                type="text"
                value={miscFeedback}
                onChange={(e) => setMiscFeedback(e.target.value)}
                placeholder="Targeted remediation message when trigger matches..."
                className="h-9 w-full rounded-md border border-[var(--color-line)] px-3 text-xs"
              />
            </div>

            <div className="space-y-2 border-t border-[var(--color-line)] pt-4">
              <h3 className="text-xs font-bold text-[var(--color-ink-muted)]">
                Worked explanation (optional)
              </h3>
              <input
                type="text"
                value={step1}
                onChange={(e) => setStep1(e.target.value)}
                placeholder="Review step..."
                className="h-9 w-full rounded-md border border-[var(--color-line)] px-3 text-xs"
              />
              <input
                type="text"
                value={step2}
                onChange={(e) => setStep2(e.target.value)}
                placeholder="Remember step..."
                className="h-9 w-full rounded-md border border-[var(--color-line)] px-3 text-xs"
              />
              <input
                type="text"
                value={step3}
                onChange={(e) => setStep3(e.target.value)}
                placeholder="Solve step..."
                className="h-9 w-full rounded-md border border-[var(--color-line)] px-3 text-xs"
              />
            </div>

            {formMsg && (
              <p className="text-xs font-medium text-[var(--color-mastery)]">{formMsg}</p>
            )}

            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--color-brand)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-brand-strong)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Save question
            </button>
          </form>

          <aside className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--color-ink)]">
              Saved custom items ({skillCustom.length})
            </h3>
            {skillCustom.length === 0 ? (
              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                No custom questions saved for {skill.code} yet. Added items persist locally and automatically rotate into live practice.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-line)] text-xs">
                {skillCustom.map((item) => (
                  <li key={item.id} className="space-y-1.5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-[var(--color-ink)]">{item.prompt}</p>
                      <button
                        type="button"
                        aria-label="Delete custom question"
                        onClick={() => onDeleteCustomQuestion(item.id)}
                        className="shrink-0 text-[var(--color-ink-muted)] hover:text-[var(--color-err)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="font-mono text-[11px] text-[var(--color-mastery)]">
                      Answer: {item.expectedAnswer}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </section>
      )}

      {tab === 'export' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-line)] bg-white p-4">
            <div className="text-xs text-[var(--color-ink-muted)]">
              Export schema: <span className="font-mono font-semibold text-[var(--color-ink)]">MIHUR_CONTENT_PACKAGE_V1</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{exportPackage.seed_count} sample items</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[var(--color-mastery)]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy JSON'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download JSON
              </button>
            </div>
          </div>

          <pre className="max-h-[480px] overflow-auto rounded-lg border border-[var(--color-line)] bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-100">
            {packageJson}
          </pre>
        </section>
      )}
    </div>
  );
}
