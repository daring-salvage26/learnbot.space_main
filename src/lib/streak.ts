// Study streak: increments when a user logs in on consecutive calendar days,
// stays put for multiple logins the same day, and resets after a gap.

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

const DAY_MS = 24 * 60 * 60 * 1000;

export type StreakResult = { streak: number; longestStreak: number };

/**
 * Given the previous login time and current streak values, compute the
 * updated streak for a login happening `now`.
 */
export function computeStreak(
  lastLoginAt: Date | null,
  currentStreak: number,
  longestStreak: number,
  now: Date = new Date(),
): StreakResult {
  if (!lastLoginAt) {
    return { streak: 1, longestStreak: Math.max(longestStreak, 1) };
  }

  const dayDiff = Math.round((startOfDay(now) - startOfDay(lastLoginAt)) / DAY_MS);

  let streak: number;
  if (dayDiff <= 0) {
    // Same calendar day — no change.
    streak = Math.max(currentStreak, 1);
  } else if (dayDiff === 1) {
    // Consecutive day — extend the streak.
    streak = currentStreak + 1;
  } else {
    // Missed at least one day — reset.
    streak = 1;
  }

  return { streak, longestStreak: Math.max(longestStreak, streak) };
}
