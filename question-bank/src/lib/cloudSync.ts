import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { SKILLS, STRAND_ORDER } from '../data/skills';
import type { AttemptRecord, CustomQuestion, PracticeMeta, SkillProgress } from '../types/bank';
import { OperationType, db, handleFirestoreError } from './firebase';
import type { DrillBestRecord } from './storage';

export interface SharedSnapshotView {
  ownerId: string;
  shareCode: string;
  label: string;
  masteredCount: number;
  proficientCount: number;
  practicingCount: number;
  totalAttempts: number;
  totalCorrect: number;
  daysStreak: number;
  drillsPassed: number;
  troubleSkills: string[];
  strandSummary?: Record<string, number>;
}

export interface LinkedLearnerView {
  shareCode: string;
  note?: string;
  snapshot: SharedSnapshotView | null;
}

export interface AssignmentItem {
  id: string;
  title: string;
  skillCode: string;
  targetScore: number;
  dueDate?: string;
  assigneeLabel: string;
  status: 'ASSIGNED' | 'COMPLETED';
}

export interface HydratedCloudState {
  progressMap: Record<string, SkillProgress>;
  meta: PracticeMeta | null;
  attempts: AttemptRecord[];
  drillBests: Record<string, DrillBestRecord>;
  customQuestions: CustomQuestion[];
  assignments: AssignmentItem[];
  linkedLearners: LinkedLearnerView[];
  myShareSnapshot: SharedSnapshotView | null;
}

const clampInt = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : 0)));

const clip = (s: string | undefined, max: number) => (s ?? '').trim().slice(0, max);

const safeId = (s: string) => s.replace(/[^a-zA-Z0-9_.\-]/g, '_').slice(0, 128) || 'item';

const safeSkillCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9.]/g, '').slice(0, 24);

const safeDateStr = (s?: string) => (s && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s) ? s : undefined);

/** Ensure learner profile (non-PII) and isolated private account doc exist. */
export async function ensureUserDocs(user: User, meta: PracticeMeta): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const displayName = clip(user.displayName || 'Learner', 80) || 'Learner';
  try {
    const existing = await getDoc(doc(db, 'users', uid));
    if (!existing.exists()) {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        displayName,
        daysStreak: clampInt(meta.daysStreak, 0, 36500),
        totalTimeSeconds: clampInt(meta.totalTimeSeconds, 0, 100000000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const dateStr = safeDateStr(meta.lastPracticeDate);
      if (dateStr) payload.lastPracticeDate = dateStr;
      await setDoc(doc(db, 'users', uid), payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  if (user.email) {
    const piiPath = `users/${uid}/private/account`;
    try {
      await setDoc(doc(db, 'users', uid, 'private', 'account'), {
        ownerId: uid,
        email: clip(user.email, 200),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, piiPath);
    }
  }
}

export async function updateCloudMeta(uid: string, meta: PracticeMeta, displayName?: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const updatePayload: Record<string, unknown> = {
      daysStreak: clampInt(meta.daysStreak, 0, 36500),
      totalTimeSeconds: clampInt(meta.totalTimeSeconds, 0, 100000000),
      updatedAt: serverTimestamp(),
    };
    const dateStr = safeDateStr(meta.lastPracticeDate);
    if (dateStr) updatePayload.lastPracticeDate = dateStr;
    if (displayName) updatePayload.displayName = clip(displayName, 80) || 'Learner';
    await updateDoc(doc(db, 'users', uid), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function syncSkillProgress(uid: string, progress: SkillProgress): Promise<void> {
  const skillCode = safeSkillCode(progress.skillCode);
  const path = `users/${uid}/skillProgress/${skillCode}`;
  const attempts = clampInt(progress.attempts, 0, 1000000);
  const correct = clampInt(progress.correct, 0, attempts);
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      skillCode,
      smartScore: clampInt(progress.smartScore, 0, 100),
      attempts,
      correct,
      streak: clampInt(progress.streak, 0, 1000000),
      bestStreak: clampInt(progress.bestStreak, 0, 1000000),
      currentDifficulty: clampInt(progress.currentDifficulty, 1, 4),
      status: progress.status,
      updatedAt: serverTimestamp(),
    };
    if (progress.lastPracticed) payload.lastPracticed = clip(progress.lastPracticed, 40);
    await setDoc(doc(db, 'users', uid, 'skillProgress', skillCode), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncAttempt(uid: string, attempt: AttemptRecord): Promise<void> {
  const attemptId = safeId(attempt.id);
  const path = `users/${uid}/attempts/${attemptId}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      skillCode: safeSkillCode(attempt.skillCode),
      problemId: clip(attempt.problemId, 128) || attemptId,
      prompt: clip(attempt.prompt, 400),
      submitted: clip(attempt.submitted, 120),
      expected: clip(attempt.expected, 120),
      correct: Boolean(attempt.correct),
      assisted: Boolean(attempt.assisted),
      difficulty: clampInt(attempt.difficulty, 1, 4),
      scoreBefore: clampInt(attempt.scoreBefore, 0, 100),
      scoreAfter: clampInt(attempt.scoreAfter, 0, 100),
      timestamp: clip(attempt.timestamp, 40) || new Date().toISOString(),
      createdAt: serverTimestamp(),
    };
    if (attempt.misconceptionCode) {
      payload.misconceptionCode = clip(attempt.misconceptionCode, 64);
    }
    await setDoc(doc(db, 'users', uid, 'attempts', attemptId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function syncDrillBest(uid: string, best: DrillBestRecord): Promise<void> {
  const levelId = best.levelId.toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 16);
  const path = `users/${uid}/drillBests/${levelId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'drillBests', levelId), {
      ownerId: uid,
      levelId,
      bestAccuracy: clampInt(best.bestAccuracy, 0, 100),
      bestTimeSeconds: clampInt(best.bestTimeSeconds, 0, 86400),
      passed: Boolean(best.passed),
      lastDate: clip(best.lastDate, 40),
      sheetCount: clampInt(best.sheetCount, 1, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncCustomQuestion(uid: string, q: CustomQuestion): Promise<void> {
  const qid = safeId(q.id);
  const path = `users/${uid}/customQuestions/${qid}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      skillCode: safeSkillCode(q.skillCode),
      difficulty: clampInt(q.difficulty, 1, 4),
      prompt: clip(q.prompt, 600) || 'Custom problem',
      answerContract: q.answerContract,
      expectedAnswer: clip(q.expectedAnswer, 120) || '0',
      hint: clip(q.hint, 300),
      step1: clip(q.step1, 400),
      step2: clip(q.step2, 400),
      step3: clip(q.step3, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (q.promptLatex) payload.promptLatex = clip(q.promptLatex, 400);
    if (q.variable) payload.variable = clip(q.variable, 8);
    if (q.misconceptionCode) payload.misconceptionCode = clip(q.misconceptionCode, 64);
    if (q.misconceptionTrigger) payload.misconceptionTrigger = clip(q.misconceptionTrigger, 120);
    if (q.misconceptionFeedback) payload.misconceptionFeedback = clip(q.misconceptionFeedback, 400);
    await setDoc(doc(db, 'users', uid, 'customQuestions', qid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCustomQuestionCloud(uid: string, id: string): Promise<void> {
  const qid = safeId(id);
  const path = `users/${uid}/customQuestions/${qid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customQuestions', qid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/** One-time bounded hydration of all user collections after Google sign-in. */
export async function loadCloudState(uid: string): Promise<HydratedCloudState> {
  const progressMap: Record<string, SkillProgress> = {};
  let meta: PracticeMeta | null = null;
  const attempts: AttemptRecord[] = [];
  const drillBests: Record<string, DrillBestRecord> = {};
  const customQuestions: CustomQuestion[] = [];
  const assignments: AssignmentItem[] = [];
  const linkedLearners: LinkedLearnerView[] = [];
  let myShareSnapshot: SharedSnapshotView | null = null;

  try {
    const uSnap = await getDoc(doc(db, 'users', uid));
    if (uSnap.exists()) {
      const d = uSnap.data();
      meta = {
        daysStreak: Number(d.daysStreak ?? 0),
        lastPracticeDate: typeof d.lastPracticeDate === 'string' ? d.lastPracticeDate : undefined,
        totalTimeSeconds: Number(d.totalTimeSeconds ?? 0),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'skillProgress'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const x = d.data();
      progressMap[d.id] = {
        skillCode: String(x.skillCode ?? d.id),
        smartScore: Number(x.smartScore ?? 0),
        attempts: Number(x.attempts ?? 0),
        correct: Number(x.correct ?? 0),
        streak: Number(x.streak ?? 0),
        bestStreak: Number(x.bestStreak ?? 0),
        currentDifficulty: (clampInt(Number(x.currentDifficulty ?? 1), 1, 4) as 1 | 2 | 3 | 4),
        status: (x.status as SkillProgress['status']) ?? 'NOT_STARTED',
        lastPracticed: typeof x.lastPracticed === 'string' ? x.lastPracticed : undefined,
        recentProblemIds: [],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/skillProgress`);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'attempts'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const x = d.data();
      attempts.push({
        id: d.id,
        skillCode: String(x.skillCode),
        problemId: String(x.problemId),
        prompt: String(x.prompt),
        submitted: String(x.submitted),
        expected: String(x.expected),
        correct: Boolean(x.correct),
        assisted: Boolean(x.assisted),
        difficulty: clampInt(Number(x.difficulty ?? 1), 1, 4) as 1 | 2 | 3 | 4,
        misconceptionCode: typeof x.misconceptionCode === 'string' ? x.misconceptionCode : undefined,
        scoreBefore: Number(x.scoreBefore ?? 0),
        scoreAfter: Number(x.scoreAfter ?? 0),
        timestamp: String(x.timestamp ?? ''),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/attempts`);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'drillBests'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const x = d.data();
      drillBests[d.id] = {
        levelId: String(x.levelId ?? d.id),
        bestAccuracy: Number(x.bestAccuracy ?? 0),
        bestTimeSeconds: Number(x.bestTimeSeconds ?? 0),
        passed: Boolean(x.passed),
        lastDate: String(x.lastDate ?? ''),
        sheetCount: Number(x.sheetCount ?? 1),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/drillBests`);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'customQuestions'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const x = d.data();
      customQuestions.push({
        id: d.id,
        skillCode: String(x.skillCode),
        difficulty: clampInt(Number(x.difficulty ?? 1), 1, 4) as 1 | 2 | 3 | 4,
        prompt: String(x.prompt),
        promptLatex: typeof x.promptLatex === 'string' ? x.promptLatex : undefined,
        answerContract: x.answerContract as CustomQuestion['answerContract'],
        expectedAnswer: String(x.expectedAnswer),
        variable: typeof x.variable === 'string' ? x.variable : undefined,
        misconceptionCode: typeof x.misconceptionCode === 'string' ? x.misconceptionCode : undefined,
        misconceptionTrigger: typeof x.misconceptionTrigger === 'string' ? x.misconceptionTrigger : undefined,
        misconceptionFeedback: typeof x.misconceptionFeedback === 'string' ? x.misconceptionFeedback : undefined,
        hint: String(x.hint ?? ''),
        step1: String(x.step1 ?? ''),
        step2: String(x.step2 ?? ''),
        step3: String(x.step3 ?? ''),
        createdAt: new Date().toISOString(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/customQuestions`);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'assignments'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const x = d.data();
      assignments.push({
        id: d.id,
        title: String(x.title),
        skillCode: String(x.skillCode),
        targetScore: Number(x.targetScore ?? 85),
        dueDate: typeof x.dueDate === 'string' ? x.dueDate : undefined,
        assigneeLabel: String(x.assigneeLabel ?? 'Learner'),
        status: x.status === 'COMPLETED' ? 'COMPLETED' : 'ASSIGNED',
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/assignments`);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'linkedLearners'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const refs: { shareCode: string; note?: string }[] = [];
    snap.forEach((d) => {
      const x = d.data();
      refs.push({
        shareCode: String(x.shareCode ?? d.id),
        note: typeof x.note === 'string' ? x.note : undefined,
      });
    });
    for (const ref of refs) {
      try {
        const sDoc = await getDoc(doc(db, 'sharedSnapshots', ref.shareCode));
        linkedLearners.push({
          shareCode: ref.shareCode,
          note: ref.note,
          snapshot: sDoc.exists() ? (sDoc.data() as SharedSnapshotView) : null,
        });
      } catch {
        linkedLearners.push({ shareCode: ref.shareCode, note: ref.note, snapshot: null });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/linkedLearners`);
  }

  try {
    const q = query(
      collection(db, 'sharedSnapshots'),
      where('ownerId', '==', uid),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      myShareSnapshot = snap.docs[0].data() as SharedSnapshotView;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'sharedSnapshots');
  }

  return {
    progressMap,
    meta,
    attempts,
    drillBests,
    customQuestions,
    assignments,
    linkedLearners,
    myShareSnapshot,
  };
}

/** Explicit user-initiated merge upload of reconciled guest/local progress into Firestore. */
export async function uploadLocalToCloud(
  uid: string,
  progressMap: Record<string, SkillProgress>,
  drillBests: Record<string, DrillBestRecord>,
  meta: PracticeMeta,
  attemptsToSync: AttemptRecord[] = [],
  customQuestionsToSync: CustomQuestion[] = []
): Promise<number> {
  const entries = Object.values(progressMap).filter((p) => p.attempts > 0);
  const batch = writeBatch(db);
  let count = 0;

  for (const p of entries.slice(0, 80)) {
    const code = safeSkillCode(p.skillCode);
    const attempts = clampInt(p.attempts, 0, 1000000);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      skillCode: code,
      smartScore: clampInt(p.smartScore, 0, 100),
      attempts,
      correct: clampInt(p.correct, 0, attempts),
      streak: clampInt(p.streak, 0, 1000000),
      bestStreak: clampInt(p.bestStreak, 0, 1000000),
      currentDifficulty: clampInt(p.currentDifficulty, 1, 4),
      status: p.status,
      updatedAt: serverTimestamp(),
    };
    if (p.lastPracticed) payload.lastPracticed = clip(p.lastPracticed, 40);
    batch.set(doc(db, 'users', uid, 'skillProgress', code), payload);
    count++;
  }

  for (const b of Object.values(drillBests).slice(0, 12)) {
    const levelId = b.levelId.toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 16);
    batch.set(doc(db, 'users', uid, 'drillBests', levelId), {
      ownerId: uid,
      levelId,
      bestAccuracy: clampInt(b.bestAccuracy, 0, 100),
      bestTimeSeconds: clampInt(b.bestTimeSeconds, 0, 86400),
      passed: Boolean(b.passed),
      lastDate: clip(b.lastDate, 40),
      sheetCount: clampInt(b.sheetCount, 1, 200),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  for (const attempt of attemptsToSync.slice(0, 60)) {
    const attemptId = safeId(attempt.id);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      skillCode: safeSkillCode(attempt.skillCode),
      problemId: clip(attempt.problemId, 128) || attemptId,
      prompt: clip(attempt.prompt, 400),
      submitted: clip(attempt.submitted, 120),
      expected: clip(attempt.expected, 120),
      correct: Boolean(attempt.correct),
      assisted: Boolean(attempt.assisted),
      difficulty: clampInt(attempt.difficulty, 1, 4),
      scoreBefore: clampInt(attempt.scoreBefore, 0, 100),
      scoreAfter: clampInt(attempt.scoreAfter, 0, 100),
      timestamp: clip(attempt.timestamp, 40) || new Date().toISOString(),
      createdAt: serverTimestamp(),
    };
    if (attempt.misconceptionCode) {
      payload.misconceptionCode = clip(attempt.misconceptionCode, 64);
    }
    batch.set(doc(db, 'users', uid, 'attempts', attemptId), payload);
    count++;
  }

  for (const q of customQuestionsToSync.slice(0, 50)) {
    const qid = safeId(q.id);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      skillCode: safeSkillCode(q.skillCode),
      difficulty: clampInt(q.difficulty, 1, 4),
      prompt: clip(q.prompt, 600) || 'Custom problem',
      answerContract: q.answerContract,
      expectedAnswer: clip(q.expectedAnswer, 120) || '0',
      hint: clip(q.hint, 300),
      step1: clip(q.step1, 400),
      step2: clip(q.step2, 400),
      step3: clip(q.step3, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (q.promptLatex) payload.promptLatex = clip(q.promptLatex, 400);
    if (q.variable) payload.variable = clip(q.variable, 8);
    if (q.misconceptionCode) payload.misconceptionCode = clip(q.misconceptionCode, 64);
    if (q.misconceptionTrigger) payload.misconceptionTrigger = clip(q.misconceptionTrigger, 120);
    if (q.misconceptionFeedback) payload.misconceptionFeedback = clip(q.misconceptionFeedback, 400);
    batch.set(doc(db, 'users', uid, 'customQuestions', qid), payload);
    count++;
  }

  try {
    await batch.commit();
    await updateCloudMeta(uid, meta);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
  return count;
}

/** Cryptographically secure random token using Web Crypto (32-char alphabet => zero modulo bias with & 31). */
function secureRandomChars(length: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] & 31];
  }
  return out;
}

function generateShareCode(): string {
  return secureRandomChars(16);
}

export async function publishShareSnapshot(
  uid: string,
  label: string,
  progressMap: Record<string, SkillProgress>,
  drillBests: Record<string, DrillBestRecord>,
  meta: PracticeMeta,
  existingCode?: string
): Promise<SharedSnapshotView> {
  const code = existingCode && /^[A-Z0-9]{8,24}$/.test(existingCode) ? existingCode : generateShareCode();
  const vals = Object.values(progressMap);
  const masteredCount = vals.filter((p) => p.smartScore >= 85).length;
  const proficientCount = vals.filter((p) => p.smartScore >= 50 && p.smartScore < 85).length;
  const practicingCount = vals.filter((p) => p.attempts > 0 && p.smartScore < 50).length;
  const totalAttempts = vals.reduce((acc, p) => acc + p.attempts, 0);
  const totalCorrect = vals.reduce((acc, p) => acc + p.correct, 0);
  const drillsPassed = Object.values(drillBests).filter((b) => b.passed).length;

  const troubleSkills = vals
    .filter((p) => p.attempts >= 2 && p.smartScore < 70)
    .sort((a, b) => a.smartScore - b.smartScore)
    .slice(0, 5)
    .map((p) => safeSkillCode(p.skillCode));

  const strandSummary: Record<string, number> = {};
  for (const st of STRAND_ORDER) {
    const group = SKILLS.filter((s) => s.strand === st);
    const mast = group.filter((s) => (progressMap[s.code]?.smartScore ?? 0) >= 85).length;
    const shortKey = st.split(' ')[0];
    strandSummary[shortKey] = group.length > 0 ? Math.round((mast / group.length) * 100) : 0;
  }

  const safeAttempts = clampInt(totalAttempts, 0, 10000000);
  const safeCorrect = clampInt(totalCorrect, 0, safeAttempts);

  const path = `sharedSnapshots/${code}`;
  try {
    const ref = doc(db, 'sharedSnapshots', code);
    const prev = await getDoc(ref);
    const cleanLabel = clip(label, 60) || 'Learner';
    if (prev.exists()) {
      await updateDoc(ref, {
        label: cleanLabel,
        masteredCount: clampInt(masteredCount, 0, 500),
        proficientCount: clampInt(proficientCount, 0, 500),
        practicingCount: clampInt(practicingCount, 0, 500),
        totalAttempts: safeAttempts,
        totalCorrect: safeCorrect,
        daysStreak: clampInt(meta.daysStreak, 0, 36500),
        drillsPassed: clampInt(drillsPassed, 0, 100),
        troubleSkills,
        strandSummary,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        shareCode: code,
        label: cleanLabel,
        masteredCount: clampInt(masteredCount, 0, 500),
        proficientCount: clampInt(proficientCount, 0, 500),
        practicingCount: clampInt(practicingCount, 0, 500),
        totalAttempts: safeAttempts,
        totalCorrect: safeCorrect,
        daysStreak: clampInt(meta.daysStreak, 0, 36500),
        drillsPassed: clampInt(drillsPassed, 0, 100),
        troubleSkills,
        strandSummary,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  return {
    ownerId: uid,
    shareCode: code,
    label: clip(label, 60) || 'Learner',
    masteredCount,
    proficientCount,
    practicingCount,
    totalAttempts: safeAttempts,
    totalCorrect: safeCorrect,
    daysStreak: meta.daysStreak,
    drillsPassed,
    troubleSkills,
    strandSummary,
  };
}

export async function revokeShareSnapshot(code: string): Promise<void> {
  const path = `sharedSnapshots/${code}`;
  try {
    await deleteDoc(doc(db, 'sharedSnapshots', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function addLinkedLearner(uid: string, rawCode: string, note?: string): Promise<LinkedLearnerView> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 8 || code.length > 24) {
    throw new Error('Enter a valid 8–24 character share code.');
  }
  const snapRef = doc(db, 'sharedSnapshots', code);
  let snapshot: SharedSnapshotView | null = null;
  try {
    const sDoc = await getDoc(snapRef);
    snapshot = sDoc.exists() ? (sDoc.data() as SharedSnapshotView) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `sharedSnapshots/${code}`);
  }
  if (!snapshot) {
    throw new Error('No shared learner snapshot found for that code.');
  }

  const linkPath = `users/${uid}/linkedLearners/${code}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      shareCode: code,
      createdAt: serverTimestamp(),
    };
    if (note?.trim()) payload.note = clip(note, 60);
    await setDoc(doc(db, 'users', uid, 'linkedLearners', code), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, linkPath);
  }
  return { shareCode: code, note: note?.trim() ? clip(note, 60) : undefined, snapshot };
}

export async function removeLinkedLearner(uid: string, code: string): Promise<void> {
  const path = `users/${uid}/linkedLearners/${code}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'linkedLearners', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createAssignmentCloud(
  uid: string,
  input: { title: string; skillCode: string; targetScore: number; dueDate?: string; assigneeLabel: string }
): Promise<AssignmentItem> {
  const id = `asgn_${Date.now()}_${secureRandomChars(6).toLowerCase()}`;
  const path = `users/${uid}/assignments/${id}`;
  const title = clip(input.title, 100) || 'Practice target';
  const skillCode = safeSkillCode(input.skillCode);
  const targetScore = clampInt(input.targetScore, 10, 100);
  const assigneeLabel = clip(input.assigneeLabel, 60) || 'Learner';
  const dueDate = input.dueDate ? clip(input.dueDate, 16) : undefined;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title,
      skillCode,
      targetScore,
      assigneeLabel,
      status: 'ASSIGNED',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (dueDate) payload.dueDate = dueDate;
    await setDoc(doc(db, 'users', uid, 'assignments', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return { id, title, skillCode, targetScore, dueDate, assigneeLabel, status: 'ASSIGNED' };
}

export async function toggleAssignmentStatusCloud(uid: string, item: AssignmentItem): Promise<AssignmentItem['status']> {
  const nextStatus: AssignmentItem['status'] = item.status === 'COMPLETED' ? 'ASSIGNED' : 'COMPLETED';
  const path = `users/${uid}/assignments/${item.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'assignments', item.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return nextStatus;
}

export async function deleteAssignmentCloud(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/assignments/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'assignments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
