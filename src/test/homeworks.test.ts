import { describe, expect, it } from "vitest";

import { averagePercent, firstClassGrade, joinErrorMessage, latestSubmissions, parseQuizAnswers, studyDays, summarizeQuizAnswers, wordFirstTryAccuracy } from "@/lib/homeworks";

function submission(over: { id: string; homework_id: string; student_id: string; created_at: string; score?: number; total?: number; answers?: unknown }) {
  return { id: over.id, homework_id: over.homework_id, student_id: over.student_id, created_at: over.created_at, score: over.score ?? 0, total: over.total ?? 0, answers: over.answers ?? [] };
}

describe("숙제 제출 규칙", () => {
  it("제출 answers에서 틀린 단어와 복습 정답 수를 읽는다", () => {
    const a = parseQuizAnswers({ wrongWordIds: ["w1", "w2"], reviewCorrect: 1 });
    expect(a).toEqual({ wrongWordIds: ["w1", "w2"], reviewCorrect: 1, answers: [] });
  });

  it("모양이 이상한 answers는 빈 결과로 다룬다", () => {
    expect(parseQuizAnswers(null)).toEqual({ wrongWordIds: [], reviewCorrect: 0, answers: [] });
    expect(parseQuizAnswers([])).toEqual({ wrongWordIds: [], reviewCorrect: 0, answers: [] });
    expect(parseQuizAnswers("nope")).toEqual({ wrongWordIds: [], reviewCorrect: 0, answers: [] });
    expect(parseQuizAnswers({ wrongWordIds: "w1", reviewCorrect: "3" })).toEqual({ wrongWordIds: [], reviewCorrect: 0, answers: [] });
  });

  it("answers 속 문자열이 아닌 단어 id는 버린다", () => {
    expect(parseQuizAnswers({ wrongWordIds: ["w1", 7, null], reviewCorrect: 2 }).wrongWordIds).toEqual(["w1"]);
  });

  it("원형을 먼저 입력하고 고친 문제는 첫 시도 오답으로 기록한다", () => {
    const answers = [
      { wordId: "w-go", word: "go", answer: "went", firstTryCorrect: false, baseFormAttempt: true, hintUsed: false },
      { wordId: "w-play", word: "play", answer: "played", firstTryCorrect: true, baseFormAttempt: false, hintUsed: true },
    ];
    expect(summarizeQuizAnswers(answers)).toEqual({ total: 2, firstTryCorrect: 1, wrongWordIds: ["w-go"] });
    const parsed = parseQuizAnswers({ answers, wrongWordIds: ["ignored"], reviewCorrect: 0 });
    expect(parsed.answers).toEqual(answers);
    expect(parsed.wrongWordIds).toEqual(["w-go"]);
  });

  it("단어별 첫 시도 정답률을 낮은 순으로 계산한다", () => {
    const words = [
      { id: "w-go", setId: "set", word: "go", meaning: "가다", partOfSpeech: "동사" },
      { id: "w-play", setId: "set", word: "play", meaning: "놀다", partOfSpeech: "동사" },
    ];
    const go = (firstTryCorrect: boolean) => ({ wordId: "w-go", word: "go", answer: "went", firstTryCorrect, baseFormAttempt: !firstTryCorrect, hintUsed: false });
    const play = { wordId: "w-play", word: "play", answer: "played", firstTryCorrect: true, baseFormAttempt: false, hintUsed: false };
    const accuracy = wordFirstTryAccuracy([{ answers: [go(false), play] }, { answers: [go(true)] }], words);
    expect(accuracy.map((item) => [item.word.id, item.percent, item.correct, item.attempts])).toEqual([
      ["w-go", 50, 1, 2],
      ["w-play", 100, 1, 1],
    ]);
  });

  it("숙제·학생마다 가장 최근 제출만 남긴다", () => {
    const rows = [
      submission({ id: "a", homework_id: "h1", student_id: "s1", created_at: "2026-12-01T10:00:00Z", score: 2, total: 5 }),
      submission({ id: "b", homework_id: "h1", student_id: "s1", created_at: "2026-12-03T10:00:00Z", score: 5, total: 5 }),
      submission({ id: "c", homework_id: "h1", student_id: "s2", created_at: "2026-12-02T10:00:00Z", score: 3, total: 5 }),
      submission({ id: "d", homework_id: "h2", student_id: "s1", created_at: "2026-12-04T10:00:00Z", score: 1, total: 4 }),
    ];
    const latest = latestSubmissions(rows);
    expect(latest.size).toBe(3);
    expect(latest.get("h1:s1")?.id).toBe("b");
    expect(latest.get("h1:s1")?.score).toBe(5);
    expect(latest.get("h2:s1")?.id).toBe("d");
  });

  it("평균 점수는 제출한 학생만 세어 0~100으로 반올림한다", () => {
    expect(averagePercent([{ score: 5, total: 5 }, { score: 1, total: 5 }])).toBe(60);
    expect(averagePercent([{ score: 0, total: 0 }])).toBe(0);
    expect(averagePercent([])).toBe(0);
    expect(averagePercent([{ score: 2, total: 3 }])).toBe(67);
  });

  it("학습한 날은 중복 없이 YYYY-MM-DD로 모은다", () => {
    const days = studyDays([
      { created_at: "2026-12-05T01:00:00Z" },
      { created_at: "2026-12-05T09:00:00Z" },
      { created_at: "2026-12-04T23:00:00Z" },
    ]);
    expect(days.length).toBe(2);
    expect(days.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true);
  });

  it("첫 반 학년은 가장 최근 세트 학년, 세트가 없으면 1학년", () => {
    expect(firstClassGrade([2, 3])).toBe(2);
    expect(firstClassGrade([])).toBe(1);
  });

  it("틀린 참여 코드는 한국어 안내로 바뀐다", () => {
    expect(joinErrorMessage("참여 코드를 찾을 수 없어요")).toBe("참여 코드가 맞지 않아요. 선생님께 다시 확인해 주세요.");
    expect(joinErrorMessage("학생만 반에 참여할 수 있어요")).toBe("학생 계정만 반에 참여할 수 있어요.");
  });
});
