import { makeBlank } from "./blank";
import type { Sentence, SentenceSource, Word } from "./types";

/** AI sentences stay hidden from students until a teacher approves them. */
export function visibleToStudents(sentences: Sentence[]): Sentence[] {
  return sentences.filter((s) => s.status === "approved");
}

/** One sentence per word for the quiz: approved only, textbook first. */
export function pickSentenceForWord(sentences: Sentence[]): Sentence | null {
  const visible = visibleToStudents(sentences);
  return visible.find((s) => s.source === "textbook") ?? visible[0] ?? null;
}

export interface QuizItem {
  id: string;
  wordId: string;
  word: string;
  meaning: string;
  before: string;
  answer: string;
  after: string;
  translation: string;
  source: SentenceSource;
  unit: number | null;
  choices: string[];
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i] as T;
    arr[i] = arr[j] as T;
    arr[j] = tmp;
  }
  return arr;
}

export function buildQuizItems(words: Word[], sentences: Sentence[], rng: () => number = Math.random): QuizItem[] {
  const base: Omit<QuizItem, "choices">[] = [];
  for (const w of words) {
    const sentence = pickSentenceForWord(sentences.filter((s) => s.wordId === w.id));
    if (!sentence) continue;
    const parts = makeBlank(sentence.text, sentence.answerForm);
    if (!parts) continue;
    base.push({
      id: sentence.id,
      wordId: w.id,
      word: w.word,
      meaning: w.meaning,
      ...parts,
      translation: sentence.translation,
      source: sentence.source,
      unit: sentence.unit,
    });
  }
  return base.map((item) => {
    const seen = new Set([item.answer.toLowerCase()]);
    const pool: string[] = [];
    for (const other of shuffle(base, rng)) {
      const key = other.answer.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      pool.push(other.answer);
      if (pool.length === 3) break;
    }
    return { ...item, choices: shuffle([item.answer, ...pool], rng) };
  });
}
