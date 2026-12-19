/**
 * Shared helpers for medicine schedule duration & Bangladesh Standard Time (UTC+6) date calculations.
 */

export function getBdDateStr(nowMs: number = Date.now()): string {
  const bdNow = new Date(nowMs + 6 * 60 * 60 * 1000);
  return bdNow.toISOString().split('T')[0];
}

export interface ScheduleDayProgress {
  currentDay: number;
  totalDays: number;
  remainingDays: number;
  isExpired: boolean;
}

/**
 * Computes whether a medicine schedule has completed its prescribed durationDays.
 * Example: startDate = "2026-12-19", durationDays = 7 -> active on Dec 19 (Day 1) .. Dec 25 (Day 7),
 * expired on Dec 26 (daysElapsed = 7 >= 7).
 */
export function getScheduleDayProgress(
  startDate: string,
  durationDays: number,
  todayStr: string = getBdDateStr()
): ScheduleDayProgress {
  const totalDays = typeof durationDays === 'number' && durationDays > 0 ? Math.floor(durationDays) : 7;
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);

  if (Number.isNaN(startMs) || Number.isNaN(todayMs)) {
    return {
      currentDay: 1,
      totalDays,
      remainingDays: totalDays,
      isExpired: false,
    };
  }

  const daysElapsed = Math.floor((todayMs - startMs) / 86400000);
  if (daysElapsed >= totalDays) {
    return {
      currentDay: totalDays,
      totalDays,
      remainingDays: 0,
      isExpired: true,
    };
  }

  const currentDay = Math.max(1, daysElapsed + 1);
  return {
    currentDay,
    totalDays,
    remainingDays: Math.max(0, totalDays - currentDay + 1),
    isExpired: false,
  };
}
