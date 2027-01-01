import { useCallback, useEffect, useRef, useState } from 'react';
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
  clearAllLocalData,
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

interface PendingGuestData {
  progressMap: Record<string, SkillProgress>;
  meta: PracticeMeta;
  attempts: AttemptRecord[];
  drillBests: Record<string, DrillBestRecord>;
  customQuestions: CustomQuestion[];
  skillCount: number;
  attemptCount: number;
  customCount: number;
}

const EMPTY_META: PracticeMeta = { daysStreak: 0, totalTimeSeconds: 0 };

function readGuestDataIfPresent(): PendingGuestData | null {
  const progressMap = loadProgressMap();
  const meta = loadPracticeMeta();
  const attempts = loadAttempts();
  const drillBests = loadDrillBests();
  const customQuestions = loadCustomQuestions();
  const skillCount = Object.values(progressMap).filter((p) => p.attempts > 0).length;
  const drillCount = Object.keys(drillBests).length;
  if (skillCount === 0 && attempts.length === 0 && drillCount === 0 && customQuestions.length === 0) {
    return null;
  }
  return {
    progressMap,
    meta,
    attempts,
    drillBests,
    customQuestions,
    skillCount,
    attemptCount: attempts.length || Object.values(progressMap).reduce((s, p) => s + p.attempts, 0),
    customCount: customQuestions.length,
  };
}

function mergeSkillRecords(
  cloud: SkillProgress | undefined,
  guest: SkillProgress,
  cloudAttemptIds: Set<string>,
  guestAttemptsForSkill: AttemptRecord[]
): SkillProgress {
  if (!cloud || cloud.attempts === 0) return guest;
  if (guest.attempts === 0) return cloud;

  const newGuestAttempts = guestAttemptsForSkill.filter((a) => !cloudAttemptIds.has(a.id));
  const addedAttempts =
    guestAttemptsForSkill.length > 0 ? newGuestAttempts.length : guest.attempts;
  const addedCorrect =
    guestAttemptsForSkill.length > 0
      ? newGuestAttempts.filter((a) => a.correct).length
      : guest.correct;

  const totalAttempts = cloud.attempts + addedAttempts;
  const totalCorrect = Math.min(totalAttempts, cloud.correct + addedCorrect);
  const guestIsNewer = (guest.lastPracticed ?? '') > (cloud.lastPracticed ?? '');
  const smartScore = Math.max(cloud.smartScore, guest.smartScore);
  const status: SkillProgress['status'] =
    smartScore >= 85
      ? 'MASTERED'
      : smartScore >= 50
        ? 'PROFICIENT'
        : totalAttempts > 0
          ? 'PRACTICING'
          : 'NOT_STARTED';

  return {
    skillCode: cloud.skillCode,
    smartScore,
    attempts: totalAttempts,
    correct: totalCorrect,
    streak: guestIsNewer ? guest.streak : cloud.streak,
    bestStreak: Math.max(cloud.bestStreak, guest.bestStreak),
    currentDifficulty: Math.max(cloud.currentDifficulty, guest.currentDifficulty) as 1 | 2 | 3 | 4,
    status,
    lastPracticed: guestIsNewer ? guest.lastPracticed : cloud.lastPracticed,
    recentProblemIds: [...new Set([...guest.recentProblemIds, ...cloud.recentProblemIds])].slice(0, 12),
  };
}

function mergeDrillBest(
  cloud: DrillBestRecord | undefined,
  guest: DrillBestRecord
): DrillBestRecord {
  if (!cloud) return guest;
  const guestBetter =
    guest.bestAccuracy > cloud.bestAccuracy ||
    (guest.bestAccuracy === cloud.bestAccuracy && guest.bestTimeSeconds < cloud.bestTimeSeconds);
  return {
    levelId: cloud.levelId,
    bestAccuracy: Math.max(cloud.bestAccuracy, guest.bestAccuracy),
    bestTimeSeconds: guestBetter ? guest.bestTimeSeconds : cloud.bestTimeSeconds,
    passed: cloud.passed || guest.passed,
    lastDate: (guest.lastDate || '') > (cloud.lastDate || '') ? guest.lastDate : cloud.lastDate,
    sheetCount: cloud.sheetCount + guest.sheetCount,
  };
}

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
  const [pendingGuestData, setPendingGuestData] = useState<PendingGuestData | null>(null);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [linkedLearners, setLinkedLearners] = useState<LinkedLearnerView[]>([]);
  const [myShareSnapshot, setMyShareSnapshot] = useState<SharedSnapshotView | null>(null);
  const wasSignedInRef = useRef(false);

  // Only persist to browser localStorage when operating in guest mode (never write signed-in account data to shared browser storage)
  useEffect(() => {
    if (authReady && !user) saveProgressMap(progressMap);
  }, [authReady, user, progressMap]);

  useEffect(() => {
    if (authReady && !user) savePracticeMeta(meta);
  }, [authReady, user, meta]);

  useEffect(() => {
    if (authReady && !user) saveCustomQuestions(customQuestions);
  }, [authReady, user, customQuestions]);

  useEffect(() => {
    if (authReady && !user) saveAttempts(attempts);
  }, [authReady, user, attempts]);

  useEffect(() => {
    if (authReady && !user) saveDrillBests(drillBests);
  }, [authReady, user, drillBests]);

  const clearPrivateSessionState = useCallback(() => {
    clearAllLocalData();
    setProgressMap({});
    setMeta(EMPTY_META);
    setAttempts([]);
    setDrillBests({});
    setCustomQuestions([]);
    setPendingGuestData(null);
    setAssignments([]);
    setLinkedLearners([]);
    setMyShareSnapshot(null);
    setSyncMessage('');
  }, []);

  const hydrateFromCloud = useCallback(async (u: User) => {
    setSyncing(true);
    try {
      const unsyncedGuest = readGuestDataIfPresent();
      await ensureUserDocs(u, EMPTY_META);
      const state = await loadCloudState(u.uid);
      // Hydrate strictly from cloud account state so unsynced guest work stays untouched until explicitly imported or discarded
      setProgressMap(state.progressMap);
      setMeta(state.meta ?? EMPTY_META);
      setAttempts(state.attempts);
      setDrillBests(state.drillBests);
      setCustomQuestions(state.customQuestions);
      setAssignments(state.assignments);
      setLinkedLearners(state.linkedLearners);
      setMyShareSnapshot(state.myShareSnapshot);
      setPendingGuestData(unsyncedGuest);
      setSyncMessage(unsyncedGuest ? 'Cloud synced · guest work waiting' : 'Cloud synced');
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
      if (u) {
        wasSignedInRef.current = true;
        setUser(u);
        setAuthReady(true);
        hydrateFromCloud(u);
      } else {
        setUser(null);
        setAuthReady(true);
        if (wasSignedInRef.current) {
          // Signed out on a shared browser: wipe all private learner data from memory & localStorage
          wasSignedInRef.current = false;
          clearPrivateSessionState();
        } else {
          setAssignments([]);
          setLinkedLearners([]);
          setMyShareSnapshot(null);
          setPendingGuestData(null);
          setSyncMessage('');
        }
      }
    });
    return unsub;
  }, [hydrateFromCloud, clearPrivateSessionState]);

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
      if (pendingGuestData) {
        const cloudAttemptIds = new Set(attempts.map((a) => a.id));
        const mergedProgress: Record<string, SkillProgress> = { ...progressMap };
        for (const [code, guestProg] of Object.entries(pendingGuestData.progressMap)) {
          if (guestProg.attempts <= 0) continue;
          const guestSkillAttempts = pendingGuestData.attempts.filter((a) => a.skillCode === code);
          mergedProgress[code] = mergeSkillRecords(
            mergedProgress[code],
            guestProg,
            cloudAttemptIds,
            guestSkillAttempts
          );
        }

        const mergedDrills: Record<string, DrillBestRecord> = { ...drillBests };
        for (const [lvl, guestDrill] of Object.entries(pendingGuestData.drillBests)) {
          mergedDrills[lvl] = mergeDrillBest(mergedDrills[lvl], guestDrill);
        }

        const mergedMeta: PracticeMeta = {
          daysStreak: Math.max(meta.daysStreak, pendingGuestData.meta.daysStreak),
          lastPracticeDate:
            (pendingGuestData.meta.lastPracticeDate ?? '') > (meta.lastPracticeDate ?? '')
              ? pendingGuestData.meta.lastPracticeDate
              : meta.lastPracticeDate,
          totalTimeSeconds: meta.totalTimeSeconds + pendingGuestData.meta.totalTimeSeconds,
        };

        const newAttempts = pendingGuestData.attempts.filter((a) => !cloudAttemptIds.has(a.id));
        const existingCustomIds = new Set(customQuestions.map((q) => q.id));
        const newCustomQuestions = pendingGuestData.customQuestions.filter(
          (q) => !existingCustomIds.has(q.id)
        );

        const count = await uploadLocalToCloud(
          user.uid,
          mergedProgress,
          mergedDrills,
          mergedMeta,
          newAttempts,
          newCustomQuestions
        );

        setProgressMap(mergedProgress);
        setDrillBests(mergedDrills);
        setMeta(mergedMeta);
        setAttempts((prev) =>
          [...newAttempts, ...prev]
            .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
            .slice(0, 80)
        );
        setCustomQuestions((prev) => [...newCustomQuestions, ...prev]);
        clearAllLocalData();
        setPendingGuestData(null);
        setSyncMessage(`Imported ${count} guest records`);
      } else {
        const count = await uploadLocalToCloud(user.uid, progressMap, drillBests, meta);
        setSyncMessage(`Synced ${count} records`);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDiscardGuestData = () => {
    clearAllLocalData();
    setPendingGuestData(null);
    setSyncMessage('Cloud synced');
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
          {user && pendingGuestData && (
            <div
              role="region"
              aria-label="Unsynced guest work"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-brand)]/35 bg-[var(--color-brand-soft)] px-4 py-3 text-xs print:hidden"
            >
              <p className="text-[var(--color-ink)]">
                <span className="font-semibold">Unsynced guest progress found in this browser</span>{' '}
                ({pendingGuestData.skillCount} skill{pendingGuestData.skillCount === 1 ? '' : 's'} ·{' '}
                {pendingGuestData.attemptCount} attempt{pendingGuestData.attemptCount === 1 ? '' : 's'}
                {pendingGuestData.customCount > 0 ? ` · ${pendingGuestData.customCount} custom` : ''}).
                Your cloud account is loaded cleanly—choose whether to merge or discard the guest work.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => handleUploadLocal().catch(() => {})}
                  className="inline-flex h-8 items-center rounded-md bg-[var(--color-brand)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)] disabled:opacity-50"
                >
                  Import into account
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleDiscardGuestData}
                  className="inline-flex h-8 items-center rounded-md border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] disabled:opacity-50"
                >
                  Discard guest work
                </button>
              </div>
            </div>
          )}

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
              hasPendingGuestWork={Boolean(pendingGuestData)}
              onSignIn={async () => {
                await signInWithGoogle();
              }}
              onSignOut={async () => {
                clearPrivateSessionState();
                await signOutAccount();
              }}
              onUploadLocal={handleUploadLocal}
              onDiscardGuestWork={handleDiscardGuestData}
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
