import type { Grade, SentenceSource, SentenceStatus } from "./types";

export const GRADES: Grade[] = [1, 2, 3];
export const UNITS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Every sentence shows where it came from: "교과서 n단원" or "AI 생성". */
export function sourceLabel(source: SentenceSource, unit: number | null): string {
  if (source === "ai") return "AI 생성";
  return unit != null ? `교과서 ${unit}단원` : "교과서";
}

export function gradeLabel(grade: Grade | number): string {
  return `중${grade}`;
}

export function unitLabel(unit: number): string {
  return `${unit}단원`;
}

export function statusLabel(status: SentenceStatus): string {
  if (status === "approved") return "승인됨";
  if (status === "rejected") return "거절됨";
  return "승인 대기";
}

export function partOfSpeechLabel(pos: string): string {
  const map: Record<string, string> = { n: "명사", v: "동사", adj: "형용사", adv: "부사", prep: "전치사" };
  return map[pos] ?? pos;
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
