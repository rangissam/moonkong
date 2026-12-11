export type Grade = 1 | 2 | 3;
export type SentenceSource = "textbook" | "ai";
export type LinkMethod = "exact" | "semantic" | "ai";
export type SentenceStatus = "pending" | "approved" | "rejected";

export interface WordSet {
  id: string;
  title: string;
  grade: Grade;
  unit: number;
  description: string;
}

export interface Word {
  id: string;
  setId: string;
  word: string;
  meaning: string;
  partOfSpeech: string;
}

export interface Sentence {
  id: string;
  wordId: string;
  text: string;
  translation: string;
  /** The exact form of the word as it appears in the sentence (e.g. "decided"). */
  answerForm: string;
  source: SentenceSource;
  /** Textbook unit the sentence comes from; null for AI sentences. */
  unit: number | null;
  status: SentenceStatus;
  /** 단어-문장 연결 방식 (실제 데이터) */
  method?: LinkMethod;
  score?: number;
  sentenceId?: string;
  /** Grammar form kind decided by rules (word-forms.ts); null when no rule applies. */
  formKind?: string | null;
  /** False when the form uses grammar the student has not learned yet. */
  formLearned?: boolean;
  /** Grammar items the AI reported for this example (allowed-list names). */
  grammarTags?: string[];
}

export interface Homework {
  id: string;
  title: string;
  setId: string;
  className: string;
  dueDate: string;
}

export interface QuizAnswerRecord {
  wordId: string;
  word: string;
  answer: string;
  firstTryCorrect: boolean;
  baseFormAttempt: boolean;
  hintUsed: boolean;
  /** 원형 재시도 후의 정답 여부. 과거 기록에는 없을 수 있다. */
  finalCorrect?: boolean;
}

export interface StudentResult {
  studentId?: string;
  cardsStudied?: number;
  studentName: string;
  homeworkId: string;
  score: number;
  total: number;
  submittedAt: string | null;
  wrongWordIds: string[];
  answers: QuizAnswerRecord[];
}
