import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Cloud, LogIn } from 'lucide-react';
import AuthoringView from './components/AuthoringView';
import CatalogView from './components/CatalogView';
import DashboardView from './components/DashboardView';
import DiagnosticView from './components/DiagnosticView';
import DrillView from './components/DrillView';
import ErrorBoundary from './components/ErrorBoundary';
import PracticeView from './components/PracticeView';
import StandardsView from './components/StandardsView';
import {
  addLinkedLearner,
  createAssignmentCloud,
  deleteAssignmentCloud,
  deleteCustomQuestionCloud,
  ensureUserDocs,
  loadCloudState,
  publishShareSnapshot,
  removeLinkedLearner,
  revokeShareSnapshot,
  syncAttempt,
  syncCustomQuestion,
  syncDrillBest,
  syncSkillProgress,
  toggleAssignmentStatusCloud,
  updateCloudMeta,
  uploadLocalToCloud,
  type AssignmentItem,
  type LinkedLearnerView,
  type SharedSnapshotView,
} from './lib/cloudSync';
import { auth, signInWithGoogle, signOutAccount, testConnection } from './lib/firebase';
import { createInitialProgress } from './lib/smartscore';
import {
  bumpDayStreak,
  clearAllProgress,
  loadAttempts,
  loadCustomQuestions,
  loadDrillBests,
  loadPracticeMeta,
  loadProgressMap,
  saveAttempts,
  saveCustomQuestions,
  saveDrillBests,
  savePracticeMeta,
  saveProgressMap,
  type DrillBestRecord,
} from './lib/storage';
import type { AttemptRecord, CustomQuestion, PracticeMeta, SkillProgress } from './types/bank';

type RouteView = 'skills' | 'practice' | 'drill' | 'diagnostic' | 'authoring' | 'standards' | 'dashboard';

export default function App() {
  const [view, setView] = useState<RouteView>('skills');
  const [activeSkillCode, setActiveSkillCode] = useState<string>('B.1');
  const [authoringSkillCode, setAuthoringSkillCode] = useState<string>('B.1');
  const [progressMap, setProgressMap] = useState<Record<string, SkillProgress>>(() => loadProgressMap());
  const [meta, setMeta] = useState<PracticeMeta>(() => loadPracticeMeta());
  const [customQuestions, setCustomQuestions] = useState<CustomQuestion[]>(() => loadCustomQuestions());
  const [attempts, setAttempts] = useState<AttemptRecord[]>(() => loadAttempts());
  const [drillBests, setDrillBests] = useState<Record<string, DrillBestRecord>>(() => loadDrillBests());
  const [confirmGlobalReset, setConfirmGlobalReset] = useState(false);

  // Firebase Auth & Cloud Dashboard state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [linkedLearners, setLinkedLearners] = useState<LinkedLearnerView[]>([]);
  const [myShareSnapshot, setMyShareSnapshot] = useState<SharedSnapshotView | null>(null);

  useEffect(() => {
    saveProgressMap(progressMap);
  }, [progressMap]);

  useEffect(() => {
    savePracticeMeta(meta);
  }, [meta]);

  useEffect(() => {
    saveCustomQuestions(customQuestions);
  }, [customQuestions]);

  useEffect(() => {
    saveAttempts(attempts);
  }, [attempts]);

  useEffect(() => {
    saveDrillBests(drillBests);
  }, [drillBests]);

  const hydrateFromCloud = useCallback(async (u: User) => {
    setSyncing(true);
    try {
      await ensureUserDocs(u, loadPracticeMeta());
      const state = await loadCloudState(u.uid);
      if (Object.keys(state.progressMap).length > 0) {
        setProgressMap((prev) => ({ ...prev, ...state.progressMap }));
      }
      if (state.meta) {
        setMeta((prev) => ({
          daysStreak: Math.max(prev.daysStreak, state.meta!.daysStreak),
          lastPracticeDate: state.meta!.lastPracticeDate || prev.lastPracticeDate,
          totalTimeSeconds: Math.max(prev.totalTimeSeconds, state.meta!.totalTimeSeconds),
        }));
      }
      if (state.attempts.length > 0) {
        setAttempts((prev) => {
          const seen = new Set(state.attempts.map((a) => a.id));
          return [...state.attempts, ...prev.filter((a) => !seen.has(a.id))].slice(0, 80);
        });
      }
      if (Object.keys(state.drillBests).length > 0) {
        setDrillBests((prev) => ({ ...prev, ...state.drillBests }));
      }
      if (state.customQuestions.length > 0) {
        setCustomQuestions((prev) => {
          const seen = new Set(state.customQuestions.map((q) => q.id));
          return [...state.customQuestions, ...prev.filter((q) => !seen.has(q.id))];
        });
      }
      setAssignments(state.assignments);
      setLinkedLearners(state.linkedLearners);
      setMyShareSnapshot(state.myShareSnapshot);
      setSyncMessage('Cloud synced');
    } catch {
      setSyncMessage('Offline / sync paused');
    } finally {
      setSyncing(false);
    }
  }, []);

  // Auth Readiness Gate + startup connection check
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        hydrateFromCloud(u);
      } else {
        setAssignments([]);
        setLinkedLearners([]);
        setMyShareSnapshot(null);
        setSyncMessage('');
      }
    });
    return unsub;
  }, [hydrateFromCloud]);

  const handleStartPractice = useCallback((skillCode: string) => {
    setActiveSkillCode(skillCode);
    setView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleInspectFamily = useCallback((skillCode: string) => {
    setAuthoringSkillCode(skillCode);
    setView('authoring');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRecordAttempt = useCallback(
    (attempt: AttemptRecord, nextProgress: SkillProgress) => {
      const nextMeta = bumpDayStreak(meta);
      setProgressMap((prev) => ({
        ...prev,
        [nextProgress.skillCode]: nextProgress,
      }));
      setAttempts((prev) => [attempt, ...prev].slice(0, 80));
      setMeta(nextMeta);
      if (user) {
        syncSkillProgress(user.uid, nextProgress).catch(() => {});
        syncAttempt(user.uid, attempt).catch(() => {});
        updateCloudMeta(user.uid, nextMeta).catch(() => {});
      }
    },
    [meta, user]
  );

  const handleDrillRecorded = useCallback(
    (record: DrillBestRecord) => {
      setDrillBests((prev) => ({ ...prev, [record.levelId]: record }));
      if (user) {
        syncDrillBest(user.uid, record).catch(() => {});
      }
    },
    [user]
  );

  const handleResetSkill = useCallback((skillCode: string) => {
    const fresh = createInitialProgress(skillCode);
    setProgressMap((prev) => ({ ...prev, [skillCode]: fresh }));
    setAttempts((prev) => prev.filter((a) => a.skillCode !== skillCode));
    if (user) {
      syncSkillProgress(user.uid, fresh).catch(() => {});
    }
  }, [user]);

  const handleAddCustomQuestion = useCallback(
    (q: CustomQuestion) => {
      setCustomQuestions((prev) => [q, ...prev]);
      if (user) {
        syncCustomQuestion(user.uid, q).catch(() => {});
      }
    },
    [user]
  );

  const handleDeleteCustomQuestion = useCallback(
    (id: string) => {
      setCustomQuestions((prev) => prev.filter((q) => q.id !== id));
      if (user) {
        deleteCustomQuestionCloud(user.uid, id).catch(() => {});
      }
    },
    [user]
  );

  const handleGlobalReset = useCallback(() => {
    clearAllProgress();
    setProgressMap({});
    setAttempts([]);
    setDrillBests({});
    setMeta({ daysStreak: 0, totalTimeSeconds: 0 });
    setConfirmGlobalReset(false);
  }, []);

  const handleUploadLocal = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const count = await uploadLocalToCloud(user.uid, progressMap, drillBests, meta);
      setSyncMessage(`Synced ${count} records`);
    } finally {
      setSyncing(false);
    }
  };

  const handlePublishShare = async (label: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      const snap = await publishShareSnapshot(
        user.uid,
        label,
        progressMap,
        drillBests,
        meta,
        myShareSnapshot?.shareCode
      );
      setMyShareSnapshot(snap);
      setSyncMessage('Share code updated');
    } finally {
      setSyncing(false);
    }
  };

  const handleRevokeShare = async () => {
    if (!myShareSnapshot) return;
    setSyncing(true);
    try {
      await revokeShareSnapshot(myShareSnapshot.shareCode);
      setMyShareSnapshot(null);
      setSyncMessage('Share code revoked');
    } finally {
      setSyncing(false);
    }
  };

  const handleAddLinkedLearner = async (code: string, note: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      const linked = await addLinkedLearner(user.uid, code, note);
      setLinkedLearners((prev) => [linked, ...prev.filter((l) => l.shareCode !== linked.shareCode)]);
    } finally {
      setSyncing(false);
    }
  };

  const handleRemoveLinkedLearner = async (code: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      await removeLinkedLearner(user.uid, code);
      setLinkedLearners((prev) => prev.filter((l) => l.shareCode !== code));
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateAssignment = async (input: {
    title: string;
    skillCode: string;
    targetScore: number;
    dueDate?: string;
    assigneeLabel: string;
  }) => {
    if (!user) return;
    setSyncing(true);
    try {
      const created = await createAssignmentCloud(user.uid, input);
      setAssignments((prev) => [created, ...prev]);
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleAssignment = async (item: AssignmentItem) => {
    if (!user) return;
    const nextStatus = await toggleAssignmentStatusCloud(user.uid, item);
    setAssignments((prev) => prev.map((a) => (a.id === item.id ? { ...a, status: nextStatus } : a)));
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!user) return;
    await deleteAssignmentCloud(user.uid, id);
    setAssignments((prev) => prev.filter((a) => a.id !== id));
  };

  const activeProgress =
    progressMap[activeSkillCode] ?? createInitialProgress(activeSkillCode);

  const navItems: { id: RouteView; label: string }[] = [
    { id: 'skills', label: 'Skills' },
    { id: 'practice', label: 'Practice' },
    { id: 'drill', label: 'Drill' },
    { id: 'authoring', label: 'Authoring' },
    { id: 'standards', label: 'Standards' },
  ];

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
        {/* Strict 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-30 border-b border-[var(--color-line)] bg-white/95 backdrop-blur-sm print:hidden">
          <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
            {/* Zone 1: Single text element wordmark */}
            <button
              type="button"
              onClick={() => setView('skills')}
              className="text-xl font-extrabold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Mihur
            </button>

            {/* Zone 2: 5 concise single-line nav links */}
            <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto" aria-label="Primary navigation">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    view === item.id
                      ? 'border-[var(--color-brand)] text-[var(--color-ink)] font-semibold'
                      : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: 1 primary action (Dashboard / Sign in) */}
            <button
              type="button"
              onClick={() => {
                setView('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hidden h-9 items-center justify-center gap-1.5 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:inline-flex ${
                view === 'dashboard'
                  ? 'bg-[var(--color-ink)] text-white'
                  : user
                    ? 'border border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:border-[var(--color-brand)]'
                    : 'bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-strong)]'
              }`}
            >
              {user ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-[var(--color-mastery)]" aria-hidden="true" />
                  Dashboard
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign in
                </>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {view === 'skills' && (
            <CatalogView
              progressMap={progressMap}
              meta={meta}
              customQuestions={customQuestions}
              attempts={attempts}
              onStartPractice={handleStartPractice}
              onInspectFamily={handleInspectFamily}
              onOpenDiagnostic={() => {
                setView('diagnostic');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {view === 'diagnostic' && (
            <DiagnosticView
              onBackToSkills={() => setView('skills')}
              onStartPractice={handleStartPractice}
              onOpenDrill={() => {
                setView('drill');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {view === 'practice' && (
            <PracticeView
              skillCode={activeSkillCode}
              progress={activeProgress}
              customQuestions={customQuestions}
              recentAttempts={attempts}
              onBackToCatalog={() => setView('skills')}
              onStartSkill={handleStartPractice}
              onRecordAttempt={handleRecordAttempt}
              onResetSkill={handleResetSkill}
            />
          )}

          {view === 'drill' && <DrillView onDrillRecorded={handleDrillRecorded} />}

          {view === 'authoring' && (
            <AuthoringView
              initialSkillCode={authoringSkillCode}
              customQuestions={customQuestions}
              onAddCustomQuestion={handleAddCustomQuestion}
              onDeleteCustomQuestion={handleDeleteCustomQuestion}
              onStartPractice={handleStartPractice}
            />
          )}

          {view === 'standards' && (
            <StandardsView
              progressMap={progressMap}
              customQuestions={customQuestions}
              onStartPractice={handleStartPractice}
              onInspectFamily={handleInspectFamily}
            />
          )}

          {view === 'dashboard' && (
            <DashboardView
              user={user}
              authReady={authReady}
              syncing={syncing}
              syncMessage={syncMessage}
              progressMap={progressMap}
              meta={meta}
              attempts={attempts}
              drillBests={drillBests}
              assignments={assignments}
              linkedLearners={linkedLearners}
              myShareSnapshot={myShareSnapshot}
              onSignIn={async () => {
                await signInWithGoogle();
              }}
              onSignOut={async () => {
                await signOutAccount();
              }}
              onUploadLocal={handleUploadLocal}
              onRefreshCloud={async () => {
                if (user) await hydrateFromCloud(user);
              }}
              onPublishShare={handlePublishShare}
              onRevokeShare={handleRevokeShare}
              onAddLinkedLearner={handleAddLinkedLearner}
              onRemoveLinkedLearner={handleRemoveLinkedLearner}
              onCreateAssignment={handleCreateAssignment}
              onToggleAssignment={handleToggleAssignment}
              onDeleteAssignment={handleDeleteAssignment}
              onStartPractice={handleStartPractice}
            />
          )}
        </main>

        <footer className="mt-12 border-t border-[var(--color-line)] bg-white print:hidden">
          <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-[var(--color-ink-muted)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <p>
              Mihur Question Bank ·{' '}
              {user ? `Signed in and syncing to cloud (${user.displayName || 'Account'}).` : 'Saved locally in your browser · Sign in to sync across devices.'}
            </p>
            {confirmGlobalReset ? (
              <div className="flex items-center gap-2">
                <span className="text-[var(--color-ink)]">Clear local SmartScores?</span>
                <button
                  type="button"
                  onClick={() => setConfirmGlobalReset(false)}
                  className="font-medium hover:text-[var(--color-ink)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGlobalReset}
                  className="font-semibold text-[var(--color-err)] hover:underline"
                >
                  Confirm reset
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmGlobalReset(true)}
                className="font-medium hover:text-[var(--color-ink)]"
              >
                Reset local progress
              </button>
            )}
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
