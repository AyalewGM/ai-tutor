import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Copy,
  Download,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { SKILL_MAP, SKILLS, STRAND_ORDER } from '../data/skills';
import type {
  AssignmentItem,
  LinkedLearnerView,
  SharedSnapshotView,
} from '../lib/cloudSync';
import type { DrillBestRecord } from '../lib/storage';
import type { AttemptRecord, PracticeMeta, SkillProgress } from '../types/bank';

interface DashboardViewProps {
  user: User | null;
  authReady: boolean;
  syncing: boolean;
  syncMessage: string;
  progressMap: Record<string, SkillProgress>;
  meta: PracticeMeta;
  attempts: AttemptRecord[];
  drillBests: Record<string, DrillBestRecord>;
  assignments: AssignmentItem[];
  linkedLearners: LinkedLearnerView[];
  myShareSnapshot: SharedSnapshotView | null;
  hasPendingGuestWork?: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUploadLocal: () => Promise<void>;
  onDiscardGuestWork?: () => void;
  onRefreshCloud: () => Promise<void>;
  onPublishShare: (label: string) => Promise<void>;
  onRevokeShare: () => Promise<void>;
  onAddLinkedLearner: (code: string, note: string) => Promise<void>;
  onRemoveLinkedLearner: (code: string) => Promise<void>;
  onCreateAssignment: (input: {
    title: string;
    skillCode: string;
    targetScore: number;
    dueDate?: string;
    assigneeLabel: string;
  }) => Promise<void>;
  onToggleAssignment: (item: AssignmentItem) => Promise<void>;
  onDeleteAssignment: (id: string) => Promise<void>;
  onStartPractice: (skillCode: string) => void;
}

function downloadCsv(filename: string, rows: string[][]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DashboardView({
  user,
  authReady,
  syncing,
  syncMessage,
  progressMap,
  meta,
  attempts,
  drillBests,
  assignments,
  linkedLearners,
  myShareSnapshot,
  hasPendingGuestWork,
  onSignIn,
  onSignOut,
  onUploadLocal,
  onDiscardGuestWork,
  onRefreshCloud,
  onPublishShare,
  onRevokeShare,
  onAddLinkedLearner,
  onRemoveLinkedLearner,
  onCreateAssignment,
  onToggleAssignment,
  onDeleteAssignment,
  onStartPractice,
}: DashboardViewProps) {
  const [tab, setTab] = useState<'overview' | 'roster' | 'assignments'>('overview');
  const [shareLabel, setShareLabel] = useState(user?.displayName || 'Student');
  const [linkCode, setLinkCode] = useState('');
  const [linkNote, setLinkNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const [asgnTitle, setAsgnTitle] = useState('');
  const [asgnSkill, setAsgnSkill] = useState('B.6');
  const [asgnTarget, setAsgnTarget] = useState(85);
  const [asgnDue, setAsgnDue] = useState('');
  const [asgnLearner, setAsgnLearner] = useState('Student');

  const stats = useMemo(() => {
    const vals = Object.values(progressMap);
    const mastered = vals.filter((p) => p.smartScore >= 85).length;
    const proficient = vals.filter((p) => p.smartScore >= 50 && p.smartScore < 85).length;
    const practicing = vals.filter((p) => p.attempts > 0 && p.smartScore < 50).length;
    const totalAttempts = vals.reduce((acc, p) => acc + p.attempts, 0);
    const totalCorrect = vals.reduce((acc, p) => acc + p.correct, 0);
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
    const drillsPassed = Object.values(drillBests).filter((b) => b.passed).length;
    return { mastered, proficient, practicing, totalAttempts, totalCorrect, accuracy, drillsPassed };
  }, [progressMap, drillBests]);

  // 7-day rolling accuracy & attempts chart from real attempts
  const weeklyBars = useMemo(() => {
    const days: { key: string; label: string; total: number; correct: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      days.push({ key, label, total: 0, correct: 0 });
    }
    const idxMap = new Map(days.map((d, i) => [d.key, i]));
    for (const a of attempts) {
      const k = a.timestamp.slice(0, 10);
      const idx = idxMap.get(k);
      if (idx !== undefined) {
        days[idx].total += 1;
        if (a.correct) days[idx].correct += 1;
      }
    }
    return days;
  }, [attempts]);

  const maxDaily = Math.max(1, ...weeklyBars.map((d) => d.total));

  // Misconception frequency breakdown
  const misconceptionStats = useMemo(() => {
    const map = new Map<string, { code: string; count: number; skills: Set<string> }>();
    for (const a of attempts) {
      if (!a.correct && a.misconceptionCode) {
        const entry = map.get(a.misconceptionCode) ?? {
          code: a.misconceptionCode,
          count: 0,
          skills: new Set<string>(),
        };
        entry.count += 1;
        entry.skills.add(a.skillCode);
        map.set(a.misconceptionCode, entry);
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [attempts]);

  // Cross-student trouble spots (from linked learners + self)
  const crossTrouble = useMemo(() => {
    const map = new Map<string, { skillCode: string; learners: string[] }>();
    const addLearner = (name: string, codes: string[]) => {
      for (const c of codes) {
        const row = map.get(c) ?? { skillCode: c, learners: [] };
        if (!row.learners.includes(name)) row.learners.push(name);
        map.set(c, row);
      }
    };
    const selfTrouble = Object.values(progressMap)
      .filter((p) => p.attempts >= 2 && p.smartScore < 70)
      .map((p) => p.skillCode);
    addLearner(user?.displayName || 'You', selfTrouble);
    for (const ll of linkedLearners) {
      if (ll.snapshot) addLearner(ll.note || ll.snapshot.label, ll.snapshot.troubleSkills);
    }
    return [...map.values()].sort((a, b) => b.learners.length - a.learners.length).slice(0, 8);
  }, [progressMap, linkedLearners, user]);

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Skill Code', 'Skill Name', 'Strand', 'SmartScore', 'Status', 'Attempts', 'Correct', 'Accuracy %', 'Last Practiced'],
    ];
    for (const s of SKILLS) {
      const p = progressMap[s.code];
      if (!p || p.attempts === 0) continue;
      rows.push([
        s.code,
        s.name,
        s.strand,
        String(p.smartScore),
        p.status,
        String(p.attempts),
        String(p.correct),
        String(Math.round((p.correct / p.attempts) * 100)),
        p.lastPracticed ?? '',
      ]);
    }
    downloadCsv(`mihur-progress-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const handleCopyCode = () => {
    if (!myShareSnapshot) return;
    navigator.clipboard?.writeText(myShareSnapshot.shareCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const runAction = async (fn: () => Promise<void>) => {
    setActionError('');
    try {
      await fn();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Account Card */}
      <header className="flex flex-col gap-5 border-b border-[var(--color-line)] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-ink)]">
            Progress &amp; Parent / Teacher Dashboard
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Track mastery, weekly accuracy, diagnostic trouble spots, assigned worksheets, and cross-device cloud sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[var(--color-line)] bg-white px-4 py-3">
          {!authReady ? (
            <span className="text-xs text-[var(--color-ink-muted)]">Checking account…</span>
          ) : user ? (
            <>
              <div className="mr-2 min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)]">
                  <Cloud className="h-3.5 w-3.5 text-[var(--color-mastery)]" aria-hidden="true" />
                  <span className="truncate max-w-[160px]">{user.displayName || 'Signed in'}</span>
                </div>
                <div className="truncate max-w-[180px] text-[11px] text-[var(--color-ink-muted)]">
                  {syncing ? 'Syncing…' : syncMessage || user.email}
                </div>
              </div>
              <button
                type="button"
                disabled={syncing}
                onClick={() => runAction(onUploadLocal)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold disabled:opacity-50 ${
                  hasPendingGuestWork
                    ? 'bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-strong)]'
                    : 'border border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:border-[var(--color-brand)]'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {hasPendingGuestWork ? 'Import guest work' : 'Sync local'}
              </button>
              {hasPendingGuestWork && onDiscardGuestWork && (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={onDiscardGuestWork}
                  className="inline-flex h-8 items-center rounded-md border border-[var(--color-line)] bg-white px-2.5 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] disabled:opacity-50"
                >
                  Discard guest
                </button>
              )}
              <button
                type="button"
                onClick={() => runAction(onSignOut)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[var(--color-ink-muted)]">Local mode · sign in to sync across devices</span>
              <button
                type="button"
                onClick={() => runAction(onSignIn)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Continue with Google
              </button>
            </div>
          )}
        </div>
      </header>

      {actionError && (
        <div className="rounded-md border border-[var(--color-err)]/40 bg-[var(--color-err-soft)] px-4 py-2.5 text-xs font-medium text-[var(--color-err)]" role="alert">
          {actionError}
        </div>
      )}

      {/* Tabs + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-surface-subtle)] p-1 text-xs font-semibold" role="tablist">
          {([
            ['overview', 'My Progress'],
            ['roster', `Linked Learners (${linkedLearners.length})`],
            ['assignments', `Assignments (${assignments.length})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 whitespace-nowrap transition-colors ${
                tab === id ? 'bg-white text-[var(--color-ink)] shadow-sm' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => runAction(onRefreshCloud)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-brand)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* TAB 1: Overview */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Mastered (85+)', value: `${stats.mastered}/${SKILLS.length}`, tone: 'text-[var(--color-mastery)]' },
              { label: 'Proficient (50–84)', value: `${stats.proficient}`, tone: 'text-[var(--color-warn)]' },
              { label: 'Total answered', value: `${stats.totalAttempts}`, tone: 'text-[var(--color-ink)]' },
              { label: 'Accuracy', value: stats.accuracy === null ? '—' : `${stats.accuracy}%`, tone: 'text-[var(--color-ink)]' },
              { label: 'Day streak', value: `${meta.daysStreak}d`, tone: 'text-[var(--color-brand)]' },
              { label: 'Drills passed', value: `${stats.drillsPassed}/7`, tone: 'text-[var(--color-ink)]' },
            ].map((k) => (
              <div key={k.label} className="rounded-lg border border-[var(--color-line)] bg-white p-4">
                <dt className="text-[11px] font-medium text-[var(--color-ink-muted)]">{k.label}</dt>
                <dd className={`mt-1 text-2xl font-bold tabular-nums ${k.tone}`}>{k.value}</dd>
              </div>
            ))}
          </dl>

          {/* Weekly Chart + Strand Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">Last 7 days activity &amp; accuracy</h2>
                <span className="text-[11px] text-[var(--color-ink-muted)]">Green = correct · Slate = missed</span>
              </div>
              <div className="grid h-44 grid-cols-7 items-end gap-2 pt-4">
                {weeklyBars.map((d) => {
                  const totalH = (d.total / maxDaily) * 100;
                  const correctH = d.total > 0 ? (d.correct / maxDaily) * 100 : 0;
                  const pct = d.total > 0 ? Math.round((d.correct / d.total) * 100) : null;
                  return (
                    <div key={d.key} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="text-[10px] font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {pct === null ? '' : `${pct}%`}
                      </span>
                      <div className="relative flex w-full max-w-[36px] flex-1 items-end overflow-hidden rounded-t bg-[var(--color-canvas)]">
                        {d.total > 0 && (
                          <div className="relative w-full rounded-t bg-slate-300" style={{ height: `${Math.max(8, totalH)}%` }}>
                            <div
                              className="absolute bottom-0 left-0 right-0 rounded-t bg-[var(--color-mastery)]"
                              style={{ height: `${(correctH / totalH) * 100}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-[var(--color-ink-muted)]">{d.label}</span>
                      <span className="text-[10px] font-mono tabular-nums text-[var(--color-ink)]">{d.total}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-3.5">
              <h2 className="text-sm font-bold text-[var(--color-ink)]">Mastery by strand</h2>
              <div className="space-y-3">
                {STRAND_ORDER.map((strand) => {
                  const group = SKILLS.filter((s) => s.strand === strand);
                  const mast = group.filter((s) => (progressMap[s.code]?.smartScore ?? 0) >= 85).length;
                  const pct = Math.round((mast / group.length) * 100);
                  return (
                    <div key={strand} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--color-ink)]">{strand}</span>
                        <span className="font-mono tabular-nums text-[var(--color-ink-muted)]">
                          {mast}/{group.length} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                        <div className="h-full rounded-full bg-[var(--color-brand)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Misconceptions + Recent Attempts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--color-ink)]">Frequent misconceptions</h2>
              {misconceptionStats.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  No diagnostic misconceptions recorded yet. As you practice, repeated error patterns appear here.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-line)] text-xs">
                  {misconceptionStats.map((m) => (
                    <li key={m.code} className="flex items-center justify-between gap-2 py-2.5">
                      <div>
                        <span className="font-mono font-semibold text-[var(--color-warn)]">{m.code}</span>
                        <span className="ml-2 text-[var(--color-ink-muted)]">
                          Skills: {[...m.skills].join(', ')}
                        </span>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-[var(--color-ink)]">{m.count}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--color-ink)]">Recent attempts</h2>
              {attempts.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)]">No graded attempts recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--color-line)] text-xs">
                  {attempts.slice(0, 8).map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {a.correct ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-mastery)]" aria-label="Correct" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-[var(--color-err)]" aria-label="Incorrect" />
                        )}
                        <span className="font-mono font-semibold text-[var(--color-brand)]">{a.skillCode}</span>
                        <span className="truncate font-mono text-[var(--color-ink)]">{a.submitted}</span>
                      </div>
                      <span className="shrink-0 font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {a.scoreBefore}→{a.scoreAfter}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Linked Learners (Parent / Teacher Roster) */}
      {tab === 'roster' && (
        <div className="space-y-6">
          {!user ? (
            <div className="rounded-lg border border-[var(--color-line)] bg-white p-6 text-center space-y-3">
              <Users className="mx-auto h-7 w-7 text-[var(--color-brand)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-ink)]">Sign in to use Parent / Teacher Roster</h2>
              <p className="mx-auto max-w-md text-xs text-[var(--color-ink-muted)]">
                Generate a private, revocable share code for a student or link children/students into one cross-student dashboard without exposing emails.
              </p>
              <button
                type="button"
                onClick={() => runAction(onSignIn)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Continue with Google
              </button>
            </div>
          ) : (
            <>
              {/* Share My Snapshot Card */}
              <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
                      <Share2 className="h-4 w-4 text-[var(--color-brand)]" aria-hidden="true" />
                      Share this learner&apos;s progress
                    </h2>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      Creates a read-only, non-PII summary snapshot (no email stored) that a parent or teacher can follow using the code. Revoke anytime.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={shareLabel}
                    onChange={(e) => setShareLabel(e.target.value)}
                    placeholder="Nickname (e.g. Maya — Grade 7)"
                    className="h-9 w-56 rounded-md border border-[var(--color-line)] px-3 text-xs"
                  />
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={() => runAction(() => onPublishShare(shareLabel))}
                    className="h-9 rounded-md bg-[var(--color-brand)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)] disabled:opacity-50"
                  >
                    {myShareSnapshot ? 'Update shared snapshot' : 'Generate share code'}
                  </button>
                  {myShareSnapshot && (
                    <>
                      <span className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--color-line)] bg-[var(--color-canvas)] px-3 font-mono text-sm font-bold tracking-wider text-[var(--color-ink)]">
                        {myShareSnapshot.shareCode}
                        <button type="button" onClick={handleCopyCode} className="text-[var(--color-brand)]" aria-label="Copy share code">
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </span>
                      {copiedCode && <span className="text-xs font-semibold text-[var(--color-mastery)]">Copied</span>}
                      <button
                        type="button"
                        onClick={() => runAction(onRevokeShare)}
                        className="h-9 rounded-md border border-[var(--color-err)]/40 px-3 text-xs font-semibold text-[var(--color-err)] hover:bg-[var(--color-err-soft)]"
                      >
                        Revoke
                      </button>
                    </>
                  )}
                </div>
              </section>

              {/* Add Learner Code */}
              <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-4">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">Link a student or child by share code</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(async () => {
                      await onAddLinkedLearner(linkCode, linkNote);
                      setLinkCode('');
                      setLinkNote('');
                    });
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={linkCode}
                    onChange={(e) => setLinkCode(e.target.value.toUpperCase())}
                    placeholder="Share code"
                    className="h-9 w-48 rounded-md border border-[var(--color-line)] px-3 font-mono text-xs uppercase"
                  />
                  <input
                    type="text"
                    value={linkNote}
                    onChange={(e) => setLinkNote(e.target.value)}
                    placeholder="Label (optional, e.g. Period 2)"
                    className="h-9 w-52 rounded-md border border-[var(--color-line)] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={syncing || !linkCode.trim()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-ink)] px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add to roster
                  </button>
                </form>

                {linkedLearners.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                    {linkedLearners.map((ll) => {
                      const s = ll.snapshot;
                      const acc = s && s.totalAttempts > 0 ? Math.round((s.totalCorrect / s.totalAttempts) * 100) : null;
                      return (
                        <div key={ll.shareCode} className="rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold text-[var(--color-ink)]">
                                {ll.note || s?.label || ll.shareCode}
                              </div>
                              <div className="font-mono text-[10px] text-[var(--color-ink-muted)]">{ll.shareCode}</div>
                            </div>
                            <button
                              type="button"
                              aria-label="Remove learner"
                              onClick={() => runAction(() => onRemoveLinkedLearner(ll.shareCode))}
                              className="text-[var(--color-ink-muted)] hover:text-[var(--color-err)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {!s ? (
                            <p className="text-xs text-[var(--color-ink-muted)]">Snapshot revoked or unavailable.</p>
                          ) : (
                            <dl className="grid grid-cols-3 gap-2 text-xs">
                              <div>
                                <dt className="text-[10px] text-[var(--color-ink-muted)]">Mastered</dt>
                                <dd className="font-mono font-bold text-[var(--color-mastery)] tabular-nums">{s.masteredCount}</dd>
                              </div>
                              <div>
                                <dt className="text-[10px] text-[var(--color-ink-muted)]">Accuracy</dt>
                                <dd className="font-mono font-bold text-[var(--color-ink)] tabular-nums">{acc === null ? '—' : `${acc}%`}</dd>
                              </div>
                              <div>
                                <dt className="text-[10px] text-[var(--color-ink-muted)]">Streak</dt>
                                <dd className="font-mono font-bold text-[var(--color-brand)] tabular-nums">{s.daysStreak}d</dd>
                              </div>
                            </dl>
                          )}
                          {s && s.troubleSkills.length > 0 && (
                            <p className="text-[11px] text-[var(--color-warn)]">
                              Review: <span className="font-mono font-semibold">{s.troubleSkills.join(', ')}</span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Cross-Student Trouble Spots */}
              <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-3">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">Cross-student trouble spots</h2>
                {crossTrouble.length === 0 ? (
                  <p className="text-xs text-[var(--color-ink-muted)]">No shared trouble spots flagged across your roster.</p>
                ) : (
                  <ul className="divide-y divide-[var(--color-line)] text-xs">
                    {crossTrouble.map((row) => {
                      const sk = SKILL_MAP.get(row.skillCode);
                      return (
                        <li key={row.skillCode} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                          <div>
                            <span className="font-mono font-bold text-[var(--color-brand)]">{row.skillCode}</span>
                            <span className="ml-2 font-medium text-[var(--color-ink)]">{sk?.name ?? row.skillCode}</span>
                            <span className="ml-2 text-[var(--color-ink-muted)]">({row.learners.join(', ')})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartPractice(row.skillCode)}
                            className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand)] hover:underline"
                          >
                            Open skill <ArrowRight className="h-3 w-3" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 3: Assignments */}
      {tab === 'assignments' && (
        <div className="space-y-6">
          {!user ? (
            <div className="rounded-lg border border-[var(--color-line)] bg-white p-6 text-center space-y-3">
              <ClipboardCheck className="mx-auto h-7 w-7 text-[var(--color-brand)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-ink)]">Sign in to manage assigned worksheets &amp; targets</h2>
              <button
                type="button"
                onClick={() => runAction(onSignIn)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Continue with Google
              </button>
            </div>
          ) : (
            <>
              <section className="rounded-lg border border-[var(--color-line)] bg-white p-5 space-y-4">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">Assign a skill target</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(async () => {
                      await onCreateAssignment({
                        title: asgnTitle.trim() || `${asgnSkill} mastery target`,
                        skillCode: asgnSkill,
                        targetScore: asgnTarget,
                        dueDate: asgnDue || undefined,
                        assigneeLabel: asgnLearner.trim() || 'Student',
                      });
                      setAsgnTitle('');
                    });
                  }}
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <input
                    type="text"
                    value={asgnTitle}
                    onChange={(e) => setAsgnTitle(e.target.value)}
                    placeholder="Title (e.g. Week 4 Equations)"
                    className="h-9 rounded-md border border-[var(--color-line)] px-3 text-xs"
                  />
                  <select
                    value={asgnSkill}
                    onChange={(e) => setAsgnSkill(e.target.value)}
                    className="h-9 rounded-md border border-[var(--color-line)] px-2 text-xs"
                  >
                    {SKILLS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} · {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={asgnLearner}
                    onChange={(e) => setAsgnLearner(e.target.value)}
                    placeholder="Assignee"
                    className="h-9 rounded-md border border-[var(--color-line)] px-3 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={asgnTarget}
                      onChange={(e) => setAsgnTarget(Number(e.target.value))}
                      className="h-9 w-20 rounded-md border border-[var(--color-line)] px-2 font-mono text-xs"
                      aria-label="Target SmartScore"
                    />
                    <input
                      type="date"
                      value={asgnDue}
                      onChange={(e) => setAsgnDue(e.target.value)}
                      className="h-9 flex-1 rounded-md border border-[var(--color-line)] px-2 text-xs"
                      aria-label="Due date"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={syncing}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[var(--color-brand)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)] disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Assign
                  </button>
                </form>
              </section>

              <section className="rounded-lg border border-[var(--color-line)] bg-white overflow-hidden">
                {assignments.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[var(--color-ink-muted)]">No assignments created yet.</p>
                ) : (
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--color-line)] bg-[var(--color-surface-subtle)] font-semibold text-[var(--color-ink-muted)]">
                        <th className="px-4 py-2.5">Assignment</th>
                        <th className="px-3 py-2.5">Skill</th>
                        <th className="px-3 py-2.5">Learner</th>
                        <th className="px-3 py-2.5">Target</th>
                        <th className="px-3 py-2.5">Due</th>
                        <th className="px-3 py-2.5 text-right">Status / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-line)]">
                      {assignments.map((a) => {
                        const currentScore = progressMap[a.skillCode]?.smartScore ?? 0;
                        return (
                          <tr key={a.id}>
                            <td className="px-4 py-3 font-semibold text-[var(--color-ink)]">{a.title}</td>
                            <td className="px-3 py-3 font-mono font-semibold text-[var(--color-brand)]">{a.skillCode}</td>
                            <td className="px-3 py-3 text-[var(--color-ink-muted)]">{a.assigneeLabel}</td>
                            <td className="px-3 py-3 font-mono tabular-nums">
                              {currentScore}/{a.targetScore}
                            </td>
                            <td className="px-3 py-3 font-mono text-[var(--color-ink-muted)]">{a.dueDate || '—'}</td>
                            <td className="px-3 py-3 text-right">
                              <div className="inline-flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => onStartPractice(a.skillCode)}
                                  className="font-semibold text-[var(--color-brand)] hover:underline"
                                >
                                  Open
                                </button>
                                <button
                                  type="button"
                                  onClick={() => runAction(() => onToggleAssignment(a))}
                                  className={`font-semibold ${
                                    a.status === 'COMPLETED' ? 'text-[var(--color-mastery)]' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                                  }`}
                                >
                                  {a.status === 'COMPLETED' ? 'Completed' : 'Mark done'}
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete assignment"
                                  onClick={() => runAction(() => onDeleteAssignment(a.id))}
                                  className="text-[var(--color-ink-muted)] hover:text-[var(--color-err)]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
}
