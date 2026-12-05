import { describe, expect, it } from "vitest";
import { sourceLabel } from "@/lib/labels";
import { findWordForm, gradeTypedAnswer, isAnswerCorrect, makeBlank } from "@/lib/blank";
import { buildQuizItems, pickSentenceForWord, visibleToStudents } from "@/lib/quiz";
import { computeStreak } from "@/lib/gamification";
import type { Sentence, Word } from "@/lib/types";

const s = (over: Partial<Sentence>): Sentence => ({
  id: "x",
  wordId: "w1",
  text: "Let me introduce myself.",
  translation: "",
  answerForm: "introduce",
  source: "textbook",
  unit: 1,
  status: "approved",
  ...over,
});

describe("문장 출처 라벨", () => {
  it("교과서 문장은 '교과서 n단원'", () => {
    expect(sourceLabel("textbook", 3)).toBe("교과서 3단원");
  });
  it("AI 문장은 'AI 생성'", () => {
    expect(sourceLabel("ai", null)).toBe("AI 생성");
  });
});

describe("AI 예문은 교사 승인 전에는 학생에게 보이지 않는다", () => {
  it("승인 대기·거절된 AI 문장은 학생 목록에서 빠진다", () => {
    const list = [
      s({ id: "tb" }),
      s({ id: "ai-pending", source: "ai", unit: null, status: "pending" }),
      s({ id: "ai-rejected", source: "ai", unit: null, status: "rejected" }),
      s({ id: "ai-ok", source: "ai", unit: null, status: "approved" }),
    ];
    expect(visibleToStudents(list).map((x) => x.id)).toEqual(["tb", "ai-ok"]);
  });
  it("승인 대기 AI 문장만 있는 단어는 퀴즈에 나오지 않는다", () => {
    expect(pickSentenceForWord([s({ source: "ai", unit: null, status: "pending" })])).toBeNull();
  });
});

describe("빈칸 만들기와 채점", () => {
  it("변화형을 찾아 빈칸으로 만든다", () => {
    expect(findWordForm("She introduced her friend.", "introduce")).toBe("introduced");
    expect(findWordForm("I skipped lunch.", "skip")).toBe("skipped");
    expect(findWordForm("He studies hard.", "study")).toBe("studies");
    expect(makeBlank("We planned our trip.", "planned")).toEqual({ before: "We ", answer: "planned", after: " our trip." });
  });
  it("대소문자와 앞뒤 공백은 무시하고 채점한다", () => {
    expect(isAnswerCorrect("  Planned ", "planned")).toBe(true);
    expect(isAnswerCorrect("plan", "planned")).toBe(false);
  });
  it("문장 형태 went가 필요할 때 원형 go를 쓰면 재시도로 판정한다", () => {
    expect(gradeTypedAnswer("  GO ", "went", "go")).toBe("base-form");
    expect(gradeTypedAnswer(" Went ", "went", "go")).toBe("correct");
    expect(gradeTypedAnswer("goed", "went", "go")).toBe("incorrect");
    expect(gradeTypedAnswer("go", "went", "go", true)).toBe("incorrect");
  });
  it("문장 속 형태가 원형과 같으면 원형 입력도 바로 정답이다", () => {
    expect(gradeTypedAnswer(" go ", "go", "go")).toBe("correct");
  });
});

describe("힌트 보기", () => {
  it("정답이 들어간 서로 다른 보기 4개를 만든다", () => {
    const words: Word[] = ["join", "club", "favorite", "subject", "friendly"].map((w, i) => ({
      id: `w${i}`, setId: "s", word: w, meaning: "", partOfSpeech: "",
    }));
    const sentences = words.map((w) => s({ id: `s-${w.id}`, wordId: w.id, text: `I like the ${w.word} a lot.`, answerForm: w.word }));
    const items = buildQuizItems(words, sentences, () => 0.42);
    for (const item of items) {
      expect(item.choices).toHaveLength(4);
      expect(new Set(item.choices).size).toBe(4);
      expect(item.choices).toContain(item.answer);
    }
  });
});

describe("연속 학습일", () => {
  const today = new Date(2026, 10, 21);
  it("오늘까지 이어진 날을 센다", () => {
    expect(computeStreak(["2026-11-21", "2026-11-20", "2026-11-19", "2026-11-17"], today)).toBe(3);
  });
  it("오늘 아직 안 했으면 어제까지의 기록을 유지한다", () => {
    expect(computeStreak(["2026-11-20", "2026-11-19"], today)).toBe(2);
  });
  it("이틀 이상 쉬면 0", () => {
    expect(computeStreak(["2026-11-18"], today)).toBe(0);
  });
});
