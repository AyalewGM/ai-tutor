import { ArrowRight, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALL_GRADES, JURISDICTION_ORDER, SKILLS } from '../data/skills';
import { COURSE_PATHWAYS, JURISDICTION_SOURCES, getMappingVerification } from '../data/standardsRegistry';
import { createInitialProgress } from '../lib/smartscore';
import type { CustomQuestion, GradeLevel, MappingVerification, SkillProgress } from '../types/bank';

interface StandardsViewProps {
  progressMap: Record<string, SkillProgress>;
  customQuestions: CustomQuestion[];
  onStartPractice: (skillCode: string) => void;
  onInspectFamily: (skillCode: string) => void;
}

function verificationLabel(status: MappingVerification): string {
  if (status === 'VERIFIED') return 'Verified';
  if (status === 'PARTIAL') return 'Partial';
  return 'Draft';
}

function verificationClass(status: MappingVerification): string {
  if (status === 'VERIFIED') return 'text-[var(--color-mastery)] font-semibold';
  if (status === 'PARTIAL') return 'text-[var(--color-warn)] font-medium';
  return 'text-[var(--color-ink-muted)]';
}

export default function StandardsView({
  progressMap,
  customQuestions,
  onStartPractice,
  onInspectFamily,
}: StandardsViewProps) {
  const [gradeFilter, setGradeFilter] = useState<'ALL' | GradeLevel>('ALL');
  const [statusOnly, setStatusOnly] = useState<'ALL' | 'VERIFIED' | 'PARTIAL' | 'DRAFT'>('ALL');
  const [activePathwayId, setActivePathwayId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let verified = 0;
    let partial = 0;
    let draft = 0;
    for (const s of SKILLS) {
      for (const j of JURISDICTION_ORDER) {
        const st = getMappingVerification(s.code, j);
        if (st === 'VERIFIED') verified += 1;
        else if (st === 'PARTIAL') partial += 1;
        else draft += 1;
      }
    }
    return { verified, partial, draft, total: verified + partial + draft };
  }, []);

  const activePathway = COURSE_PATHWAYS.find((pw) => pw.id === activePathwayId) ?? null;

  const visibleSkills = SKILLS.filter((s) => {
    if (activePathway && !activePathway.skills.includes(s.code)) return false;
    if (gradeFilter !== 'ALL' && !s.grades.includes(gradeFilter)) return false;
    if (statusOnly === 'ALL') return true;
    return JURISDICTION_ORDER.some((j) => getMappingVerification(s.code, j) === statusOnly);
  });

  return (
    <div className="space-y-8">
      <header className="space-y-4 border-b border-[var(--color-line)] pb-6">
        <div className="max-w-3xl space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-ink)]">
            Reusable canonical bank &amp; official standards crosswalk
          </h1>
          <p className="text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
            One library of {SKILLS.length} curriculum-neutral question families mapped across 8 jurisdictions from KG to Grade 12. Each regional code shows its honest verification level against official education department documentation.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Reusable families</dt>
            <dd className="text-2xl font-bold text-[var(--color-ink)] tabular-nums">{SKILLS.length}</dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Verified mappings</dt>
            <dd className="text-2xl font-bold text-[var(--color-mastery)] tabular-nums">
              {counts.verified}
              <span className="ml-1 text-xs font-normal text-[var(--color-ink-muted)]">/ {counts.total}</span>
            </dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Partial (subset verified)</dt>
            <dd className="text-2xl font-bold text-[var(--color-warn)] tabular-nums">{counts.partial}</dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Draft (awaiting PDF audit)</dt>
            <dd className="text-2xl font-bold text-[var(--color-ink-muted)] tabular-nums">{counts.draft}</dd>
          </div>
        </dl>
      </header>

      {/* Authoritative Official Source Registry */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[var(--color-ink)]">Official curriculum authorities</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {JURISDICTION_ORDER.map((jid) => {
            const src = JURISDICTION_SOURCES[jid];
            const verifiedCount = SKILLS.filter((s) => getMappingVerification(s.code, jid) === 'VERIFIED').length;
            return (
              <div key={jid} className="flex flex-col justify-between rounded-lg border border-[var(--color-line)] bg-white p-4 space-y-2">
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--color-ink)]">{src.label}</h3>
                    <span className="font-mono text-[10px] font-semibold text-[var(--color-brand)]">
                      {src.version}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[var(--color-ink-muted)]">{src.authority}</p>
                  <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">{src.grade9Note}</p>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--color-line)] pt-2 text-[11px]">
                  <span className="font-mono tabular-nums text-[var(--color-mastery)] font-medium">
                    {verifiedCount} verified
                  </span>
                  <a
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand)] hover:underline"
                  >
                    Official doc
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* High-School Course Pathway Tracks */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--color-ink)]">High-school course pathways</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Filter the crosswalk to curated course tracks (Ontario MTH1W–MCV4U, CA Integrated Math I–III, Texas, and New York Regents).
            </p>
          </div>
          {activePathway && (
            <button
              type="button"
              onClick={() => setActivePathwayId(null)}
              className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              Clear pathway filter
            </button>
          )}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {COURSE_PATHWAYS.map((pw) => {
            const isSelected = activePathwayId === pw.id;
            const mastered = pw.skills.filter((c) => (progressMap[c]?.smartScore ?? 0) >= 85).length;
            return (
              <button
                key={pw.id}
                type="button"
                onClick={() => {
                  setActivePathwayId(isSelected ? null : pw.id);
                  setGradeFilter('ALL');
                }}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-[var(--color-brand)] bg-[var(--color-surface-subtle)]'
                    : 'border-[var(--color-line)] bg-white hover:border-[var(--color-brand)]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--color-brand)]">{pw.code}</span>
                  <span className="text-[10px] font-semibold text-[var(--color-ink-muted)]">{pw.gradeBand}</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[var(--color-ink)]">{pw.title}</div>
                <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[var(--color-ink-muted)] tabular-nums">
                  <span>{pw.skills.length} skills</span>
                  <span className={mastered > 0 ? 'font-semibold text-[var(--color-mastery)]' : ''}>
                    {mastered}/{pw.skills.length} mastered
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGradeFilter('ALL')}
            className={`h-8 rounded-md px-3 text-xs font-semibold ${
              gradeFilter === 'ALL'
                ? 'bg-[var(--color-ink)] text-white'
                : 'border border-[var(--color-line)] bg-white text-[var(--color-ink-muted)]'
            }`}
          >
            All Grades
          </button>
          {ALL_GRADES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`h-8 min-w-[34px] rounded-md px-2 text-xs font-semibold tabular-nums ${
                gradeFilter === g
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'border border-[var(--color-line)] bg-white text-[var(--color-ink-muted)]'
              }`}
            >
              {g === 'K' ? 'KG' : g}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-surface-subtle)] p-1 text-xs font-semibold">
          {(['ALL', 'VERIFIED', 'PARTIAL', 'DRAFT'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusOnly(st)}
              className={`rounded-md px-2.5 py-1 whitespace-nowrap ${
                statusOnly === st ? 'bg-white text-[var(--color-ink)] shadow-sm' : 'text-[var(--color-ink-muted)]'
              }`}
            >
              {st === 'ALL' ? 'All mappings' : verificationLabel(st)}
            </button>
          ))}
        </div>
      </section>

      {/* 8-Jurisdiction Mapping Table */}
      <section className="overflow-hidden rounded-lg border border-[var(--color-line)] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1160px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-line)] bg-[var(--color-surface-subtle)] font-semibold text-[var(--color-ink-muted)]">
                <th className="px-3.5 py-3">Reusable canonical family</th>
                <th className="px-2.5 py-3">ON</th>
                <th className="px-2.5 py-3">MD</th>
                <th className="px-2.5 py-3">VA</th>
                <th className="px-2.5 py-3">DC</th>
                <th className="px-2.5 py-3">TX</th>
                <th className="px-2.5 py-3">CA</th>
                <th className="px-2.5 py-3">WA</th>
                <th className="px-2.5 py-3">NY</th>
                <th className="px-3 py-3 text-right">Score</th>
                <th className="px-3 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              {visibleSkills.map((skill) => {
                const p = progressMap[skill.code] ?? createInitialProgress(skill.code);
                const customCount = customQuestions.filter((q) => q.skillCode === skill.code).length;
                return (
                  <tr key={skill.code} className="hover:bg-[var(--color-canvas)]">
                    <td className="px-3.5 py-3 min-w-[240px]">
                      <div className="font-semibold text-[var(--color-ink)]">
                        <span className="mr-1.5 font-mono text-[var(--color-brand)]">{skill.code}</span>
                        {skill.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                        <span className="font-mono">{skill.familyCode}</span>
                        <span className="mx-1" aria-hidden="true">·</span>
                        <span>G{skill.grades[0]}–{skill.grades[skill.grades.length - 1]}</span>
                        {customCount > 0 ? ` · ${customCount} custom` : ''}
                      </div>
                    </td>
                    {JURISDICTION_ORDER.map((jid) => {
                      const v = getMappingVerification(skill.code, jid);
                      return (
                        <td key={jid} className="px-2.5 py-3 whitespace-nowrap">
                          <div className="font-mono text-[10.5px] text-[var(--color-ink)]">
                            {skill.jurisdictionStandards[jid]}
                          </div>
                          <div className={`text-[10px] ${verificationClass(v)}`}>
                            {verificationLabel(v)}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[var(--color-ink)] whitespace-nowrap">
                      {p.attempts > 0 ? p.smartScore : '—'}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5 font-semibold">
                        <button
                          type="button"
                          onClick={() => onInspectFamily(skill.code)}
                          className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                        >
                          Seeds
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartPractice(skill.code)}
                          className="inline-flex items-center gap-1 text-[var(--color-brand)] hover:underline"
                        >
                          Practice
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
