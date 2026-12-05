export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Consecutive study days ending today. If the student hasn't studied yet today,
 * a streak that ended yesterday is still alive.
 */
export function computeStreak(studyDays: string[], today: Date): number {
  const days = new Set(studyDays);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Number of study days in the 7 days ending today. */
export function daysThisWeek(studyDays: string[], today: Date): number {
  const days = new Set(studyDays);
  let count = 0;
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    if (days.has(dateKey(d))) count += 1;
  }
  return count;
}

export interface StudentStats {
  streak: number;
  completedHomework: number;
  perfectScores: number;
  cardsStudied: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earned: boolean;
  tone: "streak" | "primary" | "gold" | "ai";
}

export function computeBadges(s: StudentStats): Badge[] {
  return [
    { id: "first-homework", name: "첫 숙제", description: "숙제를 처음 끝냈어요", earned: s.completedHomework >= 1, tone: "primary" },
    { id: "streak-3", name: "3일 연속", description: "3일 연속 공부했어요", earned: s.streak >= 3, tone: "streak" },
    { id: "streak-7", name: "7일 연속", description: "일주일 내내 공부했어요", earned: s.streak >= 7, tone: "streak" },
    { id: "perfect", name: "만점왕", description: "숙제에서 만점을 받았어요", earned: s.perfectScores >= 1, tone: "gold" },
    { id: "collector", name: "단어 수집가", description: "카드를 50장 넘게 봤어요", earned: s.cardsStudied >= 50, tone: "ai" },
  ];
}
