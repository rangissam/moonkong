import { queryOptions } from "@tanstack/react-query";
import { mockFetch } from "./preview-state";
import {
  SAMPLE_HOMEWORKS,
  SAMPLE_SENTENCES,
  SAMPLE_SETS,
  SAMPLE_STUDENT_CLASS,
  SAMPLE_WORDS,
} from "./mock-data";
import { latestQuizzes, ownLearningRecords, teacherLearningRecords, writeLearningRecord } from "./learning-records";
import { visibleToStudents } from "./quiz";
import type { Grade, Homework, Sentence, SentenceStatus, StudentResult, Word, WordSet } from "./types";

// 메모리 안의 예시 저장소. 새로고침하면 처음 상태로 돌아갑니다.
const db = {
  sets: SAMPLE_SETS.map((s) => ({ ...s })),
  words: SAMPLE_WORDS.map((w) => ({ ...w })),
  sentences: SAMPLE_SENTENCES.map((s) => ({ ...s })),
  homeworks: SAMPLE_HOMEWORKS.map((h) => ({ ...h })),
  results: [] as StudentResult[],
};

let seq = 100;
const nextId = (prefix: string) => `${prefix}-${(seq += 1)}`;

export interface SetSummary extends WordSet {
  wordCount: number;
  textbookCount: number;
  aiCount: number;
  pendingCount: number;
}

export interface SentenceRow extends Sentence {
  word: Word;
  set: WordSet;
}

export interface HomeworkSummary extends Homework {
  set: WordSet;
  wordCount: number;
  studentCount: number;
  submittedCount: number;
  averagePercent: number;
}

function sentencesOfSet(setId: string) {
  const ids = new Set(db.words.filter((w) => w.setId === setId).map((w) => w.id));
  return db.sentences.filter((s) => ids.has(s.wordId));
}

function summarizeSet(set: WordSet): SetSummary {
  const sentences = sentencesOfSet(set.id);
  return {
    ...set,
    wordCount: db.words.filter((w) => w.setId === set.id).length,
    textbookCount: sentences.filter((s) => s.source === "textbook").length,
    aiCount: sentences.filter((s) => s.source === "ai").length,
    pendingCount: sentences.filter((s) => s.status === "pending").length,
  };
}

function summarizeHomework(hw: Homework, allResults: StudentResult[] = []): HomeworkSummary {
  const set = db.sets.find((s) => s.id === hw.setId) as WordSet;
  const results = allResults.filter((r) => r.homeworkId === hw.id);
  const submitted = results.filter((r) => r.submittedAt);
  const avg = submitted.length
    ? Math.round((submitted.reduce((a, r) => a + r.score / Math.max(r.total, 1), 0) / submitted.length) * 100)
    : 0;
  return {
    ...hw,
    set,
    wordCount: db.words.filter((w) => w.setId === hw.setId).length,
    studentCount: results.length,
    submittedCount: submitted.length,
    averagePercent: avg,
  };
}

export const mockKeys = { all: ["mock"] as const };

// ---------- Teacher ----------
export const teacherSetsQuery = () =>
  queryOptions({
    retry: false,
    queryKey: ["mock", "teacher", "sets"],
    queryFn: () => mockFetch<SetSummary[]>(() => db.sets.map(summarizeSet), []),
  });

export interface SetDetail {
  set: WordSet;
  words: (Word & { sentences: Sentence[] })[];
}

export const teacherSetDetailQuery = (setId: string) =>
  queryOptions({
    retry: false,
    queryKey: ["mock", "teacher", "set", setId],
    queryFn: () =>
      mockFetch<SetDetail | null>(() => {
        const set = db.sets.find((s) => s.id === setId);
        if (!set) return null;
        return {
          set: { ...set },
          words: db.words
            .filter((w) => w.setId === setId)
            .map((w) => ({ ...w, sentences: db.sentences.filter((s) => s.wordId === w.id).map((s) => ({ ...s })) })),
        };
      }, db.sets.find((s) => s.id === setId) ? { set: db.sets.find((s) => s.id === setId) as WordSet, words: [] } : null),
  });

export const sentenceBankQuery = () =>
  queryOptions({
    retry: false,
    queryKey: ["mock", "teacher", "sentences"],
    queryFn: () =>
      mockFetch<SentenceRow[]>(
        () =>
          db.sentences.map((s) => {
            const word = db.words.find((w) => w.id === s.wordId) as Word;
            const set = db.sets.find((x) => x.id === word.setId) as WordSet;
            return { ...s, word, set };
          }),
        [],
      ),
  });

async function savedStudentResults(): Promise<StudentResult[]> {
  const records = await teacherLearningRecords();
  const latest = new Map<string, StudentResult>();
  for (const r of records) {
    const key = `${r.student_id}:${r.homework_key}`;
    const existing = latest.get(key);
    if (!existing) latest.set(key, { studentId: r.student_id, studentName: r.studentName, homeworkId: r.homework_key, score: r.kind === "quiz" ? r.score : 0, total: r.kind === "quiz" ? r.total : 0, submittedAt: r.kind === "quiz" ? r.created_at : null, wrongWordIds: r.kind === "quiz" ? r.wrong_word_ids : [], cardsStudied: r.cards });
    else {
      existing.cardsStudied = (existing.cardsStudied ?? 0) + r.cards;
      if (r.kind === "quiz" && !existing.submittedAt) { existing.score = r.score; existing.total = r.total; existing.submittedAt = r.created_at; existing.wrongWordIds = r.wrong_word_ids; }
    }
  }
  return [...latest.values()];
}

export const teacherHomeworkQuery = () => queryOptions({
  retry: false, queryKey: ["mock", "teacher", "homeworks"],
  queryFn: () => mockFetch<HomeworkSummary[]>(async () => {
    const results = await savedStudentResults();
    return db.homeworks.map((h) => summarizeHomework(h, results));
  }, []),
});

export interface HomeworkResultDetail { homework: HomeworkSummary; results: StudentResult[]; words: Word[]; }
export const homeworkResultQuery = (homeworkId: string) => queryOptions({
  retry: false, queryKey: ["mock", "teacher", "homework", homeworkId],
  queryFn: () => mockFetch<HomeworkResultDetail | null>(async () => {
    const hw = db.homeworks.find((h) => h.id === homeworkId);
    if (!hw) return null;
    const results = await savedStudentResults();
    return { homework: summarizeHomework(hw, results), results: results.filter((r) => r.homeworkId === homeworkId), words: db.words.filter((w) => w.setId === hw.setId) };
  }, null),
});

export function setSentenceStatus(ids: string[], status: SentenceStatus) {
  const target = new Set(ids);
  db.sentences.forEach((s) => {
    if (target.has(s.id) && s.source === "ai") s.status = status;
  });
}

export function addTextbookSentence(input: { wordId: string; text: string; translation: string; answerForm: string; unit: number }) {
  // 교과서 문장은 바로 승인됩니다.
  db.sentences.push({ id: nextId("tb"), source: "textbook", status: "approved", ...input });
}

export function deleteSentence(id: string) {
  db.sentences = db.sentences.filter((s) => s.id !== id);
}

export function addWord(input: { setId: string; word: string; meaning: string; partOfSpeech: string }) {
  db.words.push({ id: nextId("w"), ...input });
}

export function deleteWord(id: string) {
  db.words = db.words.filter((w) => w.id !== id);
  db.sentences = db.sentences.filter((s) => s.wordId !== id);
}

export function addSet(input: { title: string; grade: Grade; unit: number; description: string }): string {
  const id = nextId("s");
  db.sets.unshift({ id, ...input });
  return id;
}

// ---------- Student ----------
export interface StudentHomework extends Homework {
  set: WordSet;
  wordCount: number;
  completed: boolean;
  lastScore: { score: number; total: number } | null;
}

export interface StudentHome {
  homeworks: StudentHomework[];
  studyDays: string[];
  cardsStudied: number;
  perfectScores: number;
}

export const studentHomeQuery = () => queryOptions({
  retry: false, queryKey: ["mock", "student", "home"],
  queryFn: () => mockFetch<StudentHome>(async () => {
    const records = await ownLearningRecords();
    const quizzes = latestQuizzes(records);
    return {
      homeworks: db.homeworks.filter((h) => h.className === SAMPLE_STUDENT_CLASS).map((h) => {
        const score = quizzes.get(h.id);
        return { ...h, set: db.sets.find((s) => s.id === h.setId) as WordSet, wordCount: db.words.filter((w) => w.setId === h.setId).length, completed: !!score, lastScore: score ? { score: score.score, total: score.total } : null };
      }),
      studyDays: [...new Set(records.map((r) => { const d = new Date(r.created_at); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }))],
      cardsStudied: records.reduce((n,r) => n+r.cards,0),
      perfectScores: [...quizzes.values()].filter((r) => r.total > 0 && r.score === r.total).length,
    };
  }, { homeworks: [], studyDays: [], cardsStudied: 0, perfectScores: 0 }),
});

export interface StudentHomeworkDetail {
  homework: Homework;
  set: WordSet;
  words: Word[];
  /** 학생에게는 승인된 문장만 전달됩니다. */
  sentences: Sentence[];
}

export const studentHomeworkQuery = (homeworkId: string) =>
  queryOptions({
    retry: false,
    queryKey: ["mock", "student", "homework", homeworkId],
    queryFn: () =>
      mockFetch<StudentHomeworkDetail | null>(() => {
        const hw = db.homeworks.find((h) => h.id === homeworkId && h.className === SAMPLE_STUDENT_CLASS);
        if (!hw) return null;
        const words = db.words.filter((w) => w.setId === hw.setId);
        const wordIds = new Set(words.map((w) => w.id));
        return {
          homework: hw,
          set: db.sets.find((s) => s.id === hw.setId) as WordSet,
          words,
          sentences: visibleToStudents(db.sentences.filter((s) => wordIds.has(s.wordId))),
        };
      }, (() => {
        const hw = db.homeworks.find((h) => h.id === homeworkId);
        return hw ? { homework: hw, set: db.sets.find((s) => s.id === hw.setId) as WordSet, words: [], sentences: [] } : null;
      })()),
  });

export interface QuizResult {
  homeworkId: string;
  total: number;
  firstTryCorrect: number;
  reviewCorrect: number;
  wrongWordIds: string[];
  finishedAt: string;
}

export async function saveQuizResult(result: QuizResult) {
  await writeLearningRecord({ homeworkId: result.homeworkId, kind: "quiz", total: result.total, score: result.firstTryCorrect, reviewCorrect: result.reviewCorrect, wrongWordIds: result.wrongWordIds });
}

export async function recordCardsStudied(homeworkId: string, count: number) {
  await writeLearningRecord({ homeworkId, kind: "cards", cards: count });
}

export interface StudentResultDetail {
  homework: Homework;
  set: WordSet;
  result: QuizResult | null;
  words: Word[];
}

export const studentResultQuery = (homeworkId: string) => queryOptions({
  retry: false, queryKey: ["mock", "student", "result", homeworkId],
  queryFn: () => mockFetch<StudentResultDetail | null>(async () => {
    const hw = db.homeworks.find((h) => h.id === homeworkId && h.className === SAMPLE_STUDENT_CLASS);
    if (!hw) return null;
    const saved = latestQuizzes(await ownLearningRecords()).get(homeworkId);
    const result: QuizResult | null = saved ? { homeworkId, total: saved.total, firstTryCorrect: saved.score, reviewCorrect: saved.review_correct, wrongWordIds: saved.wrong_word_ids, finishedAt: saved.created_at } : null;
    return { homework: hw, set: db.sets.find((s) => s.id === hw.setId) as WordSet, result, words: db.words.filter((w) => w.setId === hw.setId) };
  }, null),
});
