import type { SkillProgress } from '../types/bank';

export function deriveSkillStatus(score: number, attempts: number): SkillProgress['status'] {
  if (attempts === 0) return 'NOT_STARTED';
  if (score >= 85) return 'MASTERED';
  if (score >= 50) return 'PROFICIENT';
  return 'PRACTICING';
}

export function createInitialProgress(skillCode: string): SkillProgress {
  return {
    skillCode,
    smartScore: 0,
    attempts: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    currentDifficulty: 1,
    status: 'NOT_STARTED',
    recentProblemIds: [],
  };
}

/**
 * Compute IXL-style SmartScore update.
 * - Mastery threshold mirrors Mihur's 85 boundary.
 * - Challenge zone (85–100) advances in smaller steps and drops more noticeably on error.
 * - Assistance-aware: using a hint caps the gain on that item (matches Mihur pedagogy rule).
 */
export function updateSmartScore(
  prev: SkillProgress,
  correct: boolean,
  assisted: boolean,
  problemId: string,
  minDifficulty: 1 | 2 | 3 | 4,
  maxDifficulty: 1 | 2 | 3 | 4
): { next: SkillProgress; delta: number } {
  const score = prev.smartScore;
  let nextScore = score;
  let nextStreak = prev.streak;
  let nextDiff = prev.currentDifficulty;

  if (correct) {
    nextStreak += 1;
    let gain: number;
    if (score < 35) gain = 11;
    else if (score < 60) gain = 9;
    else if (score < 85) gain = 7;
    else gain = 4;

    if (nextStreak >= 3) gain += 1;
    if (assisted) gain = Math.max(2, Math.floor(gain * 0.45));

    nextScore = Math.min(100, score + gain);

    // Promote difficulty tier as SmartScore climbs
    const targetDiff =
      nextScore >= 85 ? 4 : nextScore >= 60 ? 3 : nextScore >= 30 ? 2 : 1;
    nextDiff = Math.min(maxDifficulty, Math.max(minDifficulty, targetDiff)) as 1 | 2 | 3 | 4;
  } else {
    nextStreak = 0;
    let penalty: number;
    if (score < 20) penalty = 2;
    else if (score < 50) penalty = 4;
    else if (score < 85) penalty = 6;
    else penalty = 8;

    nextScore = Math.max(0, score - penalty);

    if (nextDiff > minDifficulty) {
      nextDiff = (nextDiff - 1) as 1 | 2 | 3 | 4;
    }
  }

  const attempts = prev.attempts + 1;
  const correctCount = prev.correct + (correct ? 1 : 0);
  const recent = [problemId, ...prev.recentProblemIds.filter((id) => id !== problemId)].slice(0, 12);

  const next: SkillProgress = {
    skillCode: prev.skillCode,
    smartScore: nextScore,
    attempts,
    correct: correctCount,
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    currentDifficulty: nextDiff,
    status: deriveSkillStatus(nextScore, attempts),
    lastPracticed: new Date().toISOString(),
    recentProblemIds: recent,
  };

  return { next, delta: nextScore - score };
}

export function getTierLabel(score: number): string {
  if (score >= 85) return 'Challenge Zone';
  if (score >= 50) return 'Proficient';
  if (score > 0) return 'Practicing';
  return 'Not Started';
}
