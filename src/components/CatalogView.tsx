import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Compass,
  PlayCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { generateProblem } from '../data/generators';
import {
  ALL_GRADES,
  JURISDICTION_META,
  JURISDICTION_ORDER,
  SKILLS,
  SKILL_MAP,
  STRAND_ORDER,
} from '../data/skills';
import { getMappingVerification } from '../data/standardsRegistry';
import { createInitialProgress, getTierLabel } from '../lib/smartscore';
import type {
  AttemptRecord,
  CustomQuestion,
  GradeLevel,
  JurisdictionId,
  PracticeMeta,
  SkillDefinition,
  SkillProgress,
} from '../types/bank';
import MathExpr from './MathExpr';
import ProblemVisual from './ProblemVisual';

type StatusFilter = 'ALL' | 'NOT_STARTED' | 'PRACTICING' | 'MASTERED';

interface CatalogViewProps {
  progressMap: Record<string, SkillProgress>;
  meta: PracticeMeta;
  customQuestions: CustomQuestion[];
  attempts: AttemptRecord[];
  onStartPractice: (skillCode: string) => void;
  onInspectFamily: (skillCode: string) => void;
  onOpenDiagnostic?: () => void;
}

export default function CatalogView({
  progressMap,
  meta,
  customQuestions,
  attempts,
  onStartPractice,
  onInspectFamily,
  onOpenDiagnostic,
}: CatalogViewProps) {
  const [region, setRegion] = useState<JurisdictionId>('ONTARIO');
  const [grade, setGrade] = useState<'ALL' | GradeLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [strandFilter, setStrandFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [previewSeed, setPreviewSeed] = useState<number>(4219);
  const [previewSkill, setPreviewSkill] = useState<SkillDefinition>(
    SKILLS.find((s) => s.code === 'G.7') ?? SKILLS[0]
  );

  const customCountBySkill = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of customQuestions) {
      map.set(q.skillCode, (map.get(q.skillCode) ?? 0) + 1);
    }
    return map;
  }, [customQuestions]);

  const summary = useMemo(() => {
    let mastered = 0;
    let attempts = 0;
    let correct = 0;
    let visualCount = 0;
    for (const s of SKILLS) {
      if (s.isParametrizedGeometry) visualCount += 1;
      const p = progressMap[s.code];
      if (!p) continue;
      if (p.smartScore >= 85 && p.attempts > 0) mastered += 1;
      attempts += p.attempts;
      correct += p.correct;
    }
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
    return { mastered, attempts, accuracy, totalSkills: SKILLS.length, visualCount };
  }, [progressMap]);

  // Real IXL-style Trouble Spots derived strictly from recorded local attempts
  const troubleSpots = useMemo(() => {
    const bySkill = new Map<string, { skillCode: string; misses: number; lastCode?: string }>();
    for (const a of attempts) {
      if (a.correct) continue;
      const cur = bySkill.get(a.skillCode) ?? { skillCode: a.skillCode, misses: 0 };
      cur.misses += 1;
      if (!cur.lastCode && a.misconceptionCode) cur.lastCode = a.misconceptionCode;
      bySkill.set(a.skillCode, cur);
    }
    return [...bySkill.values()]
      .filter((t) => {
        const p = progressMap[t.skillCode];
        return !p || p.smartScore < 85;
      })
      .sort((a, b) => b.misses - a.misses)
      .slice(0, 3);
  }, [attempts, progressMap]);

  const continueSkill = useMemo(() => {
    const inProgress = SKILLS.filter((s) => {
      const p = progressMap[s.code];
      return p && p.attempts > 0 && p.smartScore < 85;
    });
    if (inProgress.length === 0) return null;
    return inProgress.sort((a, b) => {
      const pa = progressMap[a.code]?.smartScore ?? 0;
      const pb = progressMap[b.code]?.smartScore ?? 0;
      return pb - pa;
    })[0];
  }, [progressMap]);

  const strandStats = useMemo(() => {
    return STRAND_ORDER.map((strand) => {
      const list = SKILLS.filter((s) => s.strand === strand);
      let mastered = 0;
      let practicing = 0;
      for (const s of list) {
        const p = progressMap[s.code];
        if (!p || p.attempts === 0) continue;
        if (p.smartScore >= 85) mastered += 1;
        else practicing += 1;
      }
      return {
        strand,
        total: list.length,
        mastered,
        practicing,
        notStarted: list.length - mastered - practicing,
      };
    });
  }, [progressMap]);

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SKILLS.filter((skill) => {
      if (region !== 'ALL' && !skill.curricula.includes(region)) return false;
      if (grade !== 'ALL' && !skill.grades.includes(grade)) return false;
      if (strandFilter !== 'ALL' && skill.strand !== strandFilter) return false;
      const p = progressMap[skill.code] ?? createInitialProgress(skill.code);
      if (statusFilter === 'NOT_STARTED' && p.status !== 'NOT_STARTED') return false;
      if (
        statusFilter === 'PRACTICING' &&
        p.status !== 'PRACTICING' &&
        p.status !== 'PROFICIENT'
      ) {
        return false;
      }
      if (statusFilter === 'MASTERED' && p.status !== 'MASTERED') return false;
      if (!q) return true;
      const regionCode =
        region !== 'ALL' ? skill.jurisdictionStandards[region].toLowerCase() : '';
      return (
        skill.name.toLowerCase().includes(q) ||
        skill.code.toLowerCase().includes(q) ||
        skill.familyCode.toLowerCase().includes(q) ||
        skill.strand.toLowerCase().includes(q) ||
        regionCode.includes(q) ||
        skill.standardRefs.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [region, grade, strandFilter, statusFilter, query, progressMap]);

  const groupedByStrand = useMemo(() => {
    return STRAND_ORDER.map((strand) => ({
      strand,
      items: filteredSkills.filter((s) => s.strand === strand),
    })).filter((g) => g.items.length > 0);
  }, [filteredSkills]);

  const sampleProblem = useMemo(() => {
    return generateProblem(previewSkill.code, previewSeed, 2, 'INDEPENDENT');
  }, [previewSkill, previewSeed]);

  const previewProgress = progressMap[previewSkill.code] ?? createInitialProgress(previewSkill.code);

  const getRegionCode = (skill: SkillDefinition) =>
    region === 'ALL' ? skill.standardRefs[0] : skill.jurisdictionStandards[region];

  return (
    <div className="space-y-8">
      {/* Intro & Metrics Strip */}
      <section className="space-y-6 border-b border-[var(--color-line)] pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--color-ink)] sm:text-[2.25rem]">
              KG–12 math &amp; parametrized geometry bank
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
              Every skill is mapped across Ontario, Maryland, Virginia, Washington, D.C., Texas, California, Washington, and New York with randomized visual diagrams so learners master concepts instead of memorizing answers.
            </p>
          </div>
          {onOpenDiagnostic && (
            <button
              type="button"
              onClick={onOpenDiagnostic}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-[var(--color-brand)] bg-white px-4 text-xs font-semibold text-[var(--color-brand)] whitespace-nowrap transition-colors hover:bg-[var(--color-brand)] hover:text-white"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              Take placement check
            </button>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div className="space-y-1">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Skills mastered</dt>
            <dd className="text-2xl font-bold text-[var(--color-ink)] tabular-nums">
              {summary.mastered}
              <span className="ml-1 text-sm font-normal text-[var(--color-ink-muted)]">
                / {summary.totalSkills}
              </span>
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Visual &amp; geometry families</dt>
            <dd className="text-2xl font-bold text-[var(--color-ink)] tabular-nums">
              {summary.visualCount}
              <span className="ml-1 text-sm font-normal text-[var(--color-ink-muted)]">
                live SVG
              </span>
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Overall accuracy</dt>
            <dd className="text-2xl font-bold text-[var(--color-ink)] tabular-nums">
              {summary.accuracy === null ? '—' : `${summary.accuracy}%`}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Practice streak</dt>
            <dd className="text-2xl font-bold text-[var(--color-ink)] tabular-nums">
              {meta.daysStreak}
              <span className="ml-1 text-sm font-normal text-[var(--color-ink-muted)]">
                {meta.daysStreak === 1 ? 'day' : 'days'}
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Personalized Action Row: Continue + Trouble Spots (IXL Analytics style) */}
      {(continueSkill || troubleSpots.length > 0) && (
        <section className="grid gap-4 lg:grid-cols-2">
          {continueSkill && (
            <div className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--color-line)] bg-white p-5 sm:flex-row sm:items-center">
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold text-[var(--color-brand)]">
                  Continue where you left off
                </div>
                <h2 className="truncate text-base font-bold text-[var(--color-ink)]">
                  {continueSkill.code} · {continueSkill.name}
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                  SmartScore {progressMap[continueSkill.code]?.smartScore ?? 0} ·{' '}
                  {85 - (progressMap[continueSkill.code]?.smartScore ?? 0)} points to Mastery
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartPractice(continueSkill.code)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[var(--color-brand)] px-4 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[var(--color-brand-strong)]"
              >
                Resume
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {troubleSpots.length > 0 && (
            <div className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-warn)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Trouble spots from recent attempts</span>
              </div>
              <ul className="divide-y divide-[var(--color-line)] text-xs">
                {troubleSpots.map((spot) => {
                  const sk = SKILL_MAP.get(spot.skillCode);
                  if (!sk) return null;
                  return (
                    <li key={spot.skillCode} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-[var(--color-ink)]">{sk.code}</span>
                        <span className="mx-1.5 text-[var(--color-ink-muted)]">·</span>
                        <span className="truncate text-[var(--color-ink)]">{sk.name}</span>
                        <div className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                          {spot.misses} {spot.misses === 1 ? 'miss' : 'misses'}
                          {spot.lastCode ? ` · ${spot.lastCode}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartPractice(sk.code)}
                        className="shrink-0 font-semibold text-[var(--color-brand)] hover:underline whitespace-nowrap"
                      >
                        Review
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Strand Mastery Overview Grid (Khan / IXL visual progress map) */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-bold text-[var(--color-ink)]">Mastery by strand</h2>
          {strandFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setStrandFilter('ALL')}
              className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              Show all strands
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {strandStats.map((st) => {
            const active = strandFilter === st.strand;
            const masteredPct = (st.mastered / Math.max(st.total, 1)) * 100;
            const practicingPct = (st.practicing / Math.max(st.total, 1)) * 100;
            return (
              <button
                key={st.strand}
                type="button"
                onClick={() => setStrandFilter(active ? 'ALL' : st.strand)}
                className={`flex flex-col justify-between rounded-lg border bg-white p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--color-brand)] ring-1 ring-[var(--color-brand)]/25'
                    : 'border-[var(--color-line)] hover:border-[var(--color-ink-muted)]/50'
                }`}
              >
                <div className="space-y-1">
                  <span className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--color-ink)]">
                    {st.strand}
                  </span>
                  <div className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                    {st.mastered}/{st.total} mastered
                  </div>
                </div>
                <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                  <div className="h-full bg-[var(--color-mastery)]" style={{ width: `${masteredPct}%` }} />
                  <div className="h-full bg-[var(--color-brand)]" style={{ width: `${practicingPct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Region + Grade + Search Controls */}
      <section className="space-y-3">
        <div
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[var(--color-surface-subtle)] p-1"
          role="tablist"
          aria-label="Filter by jurisdiction"
        >
          {(['ALL', ...JURISDICTION_ORDER] as JurisdictionId[]).map((jid) => (
            <button
              key={jid}
              type="button"
              role="tab"
              aria-selected={region === jid}
              onClick={() => setRegion(jid)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                region === jid
                  ? 'bg-white text-[var(--color-ink)] shadow-sm'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {JURISDICTION_META[jid].label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Grade Strip KG -> 12 */}
          <div
            className="flex items-center gap-1 overflow-x-auto pb-1 xl:pb-0"
            role="tablist"
            aria-label="Filter by grade level"
          >
            <button
              type="button"
              role="tab"
              aria-selected={grade === 'ALL'}
              onClick={() => setGrade('ALL')}
              className={`h-8 shrink-0 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                grade === 'ALL'
                  ? 'bg-[var(--color-ink)] text-white'
                  : 'border border-[var(--color-line)] bg-white text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              All Grades
            </button>
            {ALL_GRADES.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={grade === g}
                onClick={() => setGrade(g)}
                className={`h-8 min-w-[34px] shrink-0 rounded-md px-2 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors ${
                  grade === g
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'border border-[var(--color-line)] bg-white text-[var(--color-ink-muted)] hover:border-[var(--color-brand)] hover:text-[var(--color-ink)]'
                }`}
              >
                {g === 'K' ? 'KG' : g}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative flex-1 sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search skills or standards..."
                className="h-9 w-full rounded-md border border-[var(--color-line)] bg-white pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus-visible:border-[var(--color-brand)] focus-visible:outline-none"
              />
            </label>

            <div className="inline-flex items-center gap-1 rounded-md border border-[var(--color-line)] bg-white px-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
              <select
                aria-label="Filter by mastery status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="h-9 bg-transparent pr-2 text-xs font-medium text-[var(--color-ink)] focus-visible:outline-none"
              >
                <option value="ALL">All statuses</option>
                <option value="NOT_STARTED">Not started</option>
                <option value="PRACTICING">In progress</option>
                <option value="MASTERED">Mastered (85+)</option>
              </select>
            </div>
          </div>
        </div>
        <p className="text-xs text-[var(--color-ink-muted)]">
          Showing {filteredSkills.length} of {SKILLS.length} skills · {JURISDICTION_META[region].framework}
          {grade !== 'ALL' ? ` · Grade ${grade === 'K' ? 'KG' : grade}` : ' · Grades KG–12'}
        </p>
      </section>

      {/* Main Split: Skill Tree (Left) + Sticky Visual Preview (Right) */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
        <div className="space-y-8">
          {groupedByStrand.length === 0 ? (
            <div className="rounded-lg border border-[var(--color-line)] bg-white p-10 text-center">
              <p className="text-sm font-medium text-[var(--color-ink)]">No skills match your current filters.</p>
              <button
                type="button"
                onClick={() => {
                  setRegion('ALL');
                  setGrade('ALL');
                  setStrandFilter('ALL');
                  setStatusFilter('ALL');
                  setQuery('');
                }}
                className="mt-3 text-sm font-semibold text-[var(--color-brand)] hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            groupedByStrand.map(({ strand, items }) => (
              <section key={strand} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-[var(--color-line)] pb-2">
                  <h2 className="text-lg font-bold text-[var(--color-ink)]">{strand}</h2>
                  <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                    {items.length} {items.length === 1 ? 'skill' : 'skills'}
                  </span>
                </div>

                <ul className="divide-y divide-[var(--color-line)] rounded-lg border border-[var(--color-line)] bg-white">
                  {items.map((skill) => {
                    const p = progressMap[skill.code] ?? createInitialProgress(skill.code);
                    const isSelected = previewSkill.code === skill.code;
                    const customCount = customCountBySkill.get(skill.code) ?? 0;

                    return (
                      <li
                        key={skill.code}
                        onMouseEnter={() => setPreviewSkill(skill)}
                        className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                          isSelected ? 'bg-[var(--color-surface-subtle)]/75' : 'hover:bg-[var(--color-canvas)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewSkill(skill);
                            onStartPractice(skill.code);
                          }}
                          className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        >
                          <span className="mt-0.5 shrink-0">
                            {p.status === 'MASTERED' ? (
                              <CheckCircle2
                                className="h-4 w-4 text-[var(--color-mastery)]"
                                aria-label="Mastered"
                              />
                            ) : p.attempts > 0 ? (
                              <PlayCircle
                                className="h-4 w-4 text-[var(--color-brand)]"
                                aria-label="In progress"
                              />
                            ) : (
                              <CircleDashed
                                className="h-4 w-4 text-[var(--color-ink-muted)]/60"
                                aria-label="Not started"
                              />
                            )}
                          </span>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-baseline gap-x-2">
                              <span className="font-mono text-xs font-semibold text-[var(--color-brand)] tabular-nums">
                                {skill.code}
                              </span>
                              <span className="text-sm font-semibold text-[var(--color-ink)]">
                                {skill.name}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--color-ink-muted)]">
                              <span className="font-mono">{getRegionCode(skill)}</span>
                              {region !== 'ALL' && (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span
                                    className={
                                      getMappingVerification(skill.code, region) === 'VERIFIED'
                                        ? 'font-medium text-[var(--color-mastery)]'
                                        : getMappingVerification(skill.code, region) === 'PARTIAL'
                                          ? 'font-medium text-[var(--color-warn)]'
                                          : ''
                                    }
                                  >
                                    {getMappingVerification(skill.code, region) === 'VERIFIED'
                                      ? 'Verified'
                                      : getMappingVerification(skill.code, region) === 'PARTIAL'
                                        ? 'Partial'
                                        : 'Draft map'}
                                  </span>
                                </>
                              )}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>
                                {skill.grades.length > 1
                                  ? `G${skill.grades[0]}–${skill.grades[skill.grades.length - 1]}`
                                  : `Grade ${skill.grades[0]}`}
                              </span>
                              {skill.isParametrizedGeometry && (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>Visual SVG</span>
                                </>
                              )}
                              {customCount > 0 && (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{customCount} custom</span>
                                </>
                              )}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center justify-between gap-4 pl-7 sm:justify-end sm:pl-0">
                          <div className="flex w-28 flex-col items-end gap-1">
                            <div className="flex items-center gap-1.5 text-xs tabular-nums">
                              <span
                                className={
                                  p.status === 'MASTERED'
                                    ? 'font-semibold text-[var(--color-mastery)]'
                                    : p.attempts > 0
                                      ? 'font-semibold text-[var(--color-ink)]'
                                      : 'text-[var(--color-ink-muted)]'
                                }
                              >
                                {p.attempts > 0 ? p.smartScore : '—'}
                              </span>
                              <span className="text-[var(--color-ink-muted)]">
                                {p.status === 'MASTERED'
                                  ? 'Mastered'
                                  : p.status === 'PROFICIENT'
                                    ? 'Proficient'
                                    : p.status === 'PRACTICING'
                                      ? 'Practicing'
                                      : 'New'}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                              <div
                                className={`h-full transition-all duration-200 ${
                                  p.status === 'MASTERED'
                                    ? 'bg-[var(--color-mastery)]'
                                    : p.status === 'PROFICIENT'
                                      ? 'bg-[var(--color-warn)]'
                                      : 'bg-[var(--color-brand)]'
                                }`}
                                style={{ width: `${p.smartScore}%` }}
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onStartPractice(skill.code)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap transition-colors hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
                          >
                            Practice
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>

        {/* Sticky Live Question & Visual Preview Panel */}
        <aside className="rounded-lg border border-[var(--color-line)] bg-white p-5 lg:sticky lg:top-20">
          <div className="space-y-4">
            <div className="space-y-1 border-b border-[var(--color-line)] pb-3">
              <div className="text-xs text-[var(--color-ink-muted)]">
                <span className="font-mono font-semibold text-[var(--color-brand)]">
                  {previewSkill.code}
                </span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono">{getRegionCode(previewSkill)}</span>
              </div>
              <h3 className="text-base font-bold text-[var(--color-ink)]">{previewSkill.name}</h3>
              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {previewSkill.shortDescription}
              </p>
            </div>

            <div className="space-y-2 rounded-md bg-[var(--color-canvas)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums">
                  Live preview · seed {previewSeed}
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewSeed((s) => ((s * 31 + 17) % 89000) + 1000)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-brand)] hover:underline whitespace-nowrap"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Fresh variant
                </button>
              </div>
              <p className="text-sm font-medium text-[var(--color-ink)]">{sampleProblem.prompt}</p>
              {sampleProblem.promptLatex && (
                <div className="py-1 text-base font-medium text-[var(--color-ink)]">
                  <MathExpr latex={sampleProblem.promptLatex} display />
                </div>
              )}
              {sampleProblem.visualSpec && <ProblemVisual spec={sampleProblem.visualSpec} />}
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[var(--color-ink-muted)]">SmartScore</dt>
                <dd className="mt-0.5 font-semibold text-[var(--color-ink)] tabular-nums">
                  {previewProgress.smartScore} · {getTierLabel(previewProgress.smartScore)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-ink-muted)]">Grades</dt>
                <dd className="mt-0.5 font-mono text-[11px] font-medium text-[var(--color-ink)]">
                  {previewSkill.grades.join(', ')}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => onStartPractice(previewSkill.code)}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[var(--color-brand)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-strong)]"
              >
                Practice {previewSkill.code}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onInspectFamily(previewSkill.code)}
                className="inline-flex h-9 w-full items-center justify-center rounded-md border border-[var(--color-line)] bg-white px-4 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
              >
                Inspect seeds &amp; geometry variants
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
