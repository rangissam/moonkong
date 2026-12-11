import { irregularFormsOf } from "./word-forms";
const TOKEN_RE = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
const SUFFIXES = ["s", "es", "d", "ed", "ing", "er", "est", "ly", "ies", "ied", "ier", "iest"];

function matchesInflection(lower: string, stem: string, lastChar: string): boolean {
  if (!lower.startsWith(stem)) return false;
  const rest = lower.slice(stem.length);
  if (SUFFIXES.includes(rest)) return true;
  // doubled final consonant: stop -> stopped, plan -> planning
  return rest.length >= 3 && rest[0] === lastChar && SUFFIXES.includes(rest.slice(1));
}

/**
 * Finds the form of `word` used in `sentence` (e.g. "decide" -> "decided").
 * Returns null when no regular form is found (irregular forms must be typed by the teacher).
 */
export function findWordForm(sentence: string, word: string): string | null {
  const target = word.trim().toLowerCase();
  if (!target) return null;
  if (/\s/.test(target)) {
    const idx = sentence.toLowerCase().indexOf(target);
    return idx >= 0 ? sentence.slice(idx, idx + target.length) : null;
  }
  const tokens = sentence.match(TOKEN_RE) ?? [];
  const exact = tokens.find((t) => t.toLowerCase() === target);
  if (exact) return exact;
  const irregular = irregularFormsOf(target);
  const irr = tokens.find((t) => irregular.includes(t.toLowerCase()));
  if (irr) return irr;
  const lastChar = target.slice(-1);
  const stems = [target];
  if (target.endsWith("e")) stems.push(target.slice(0, -1));
  if (target.endsWith("y")) stems.push(`${target.slice(0, -1)}i`);
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (stems.some((s) => matchesInflection(lower, s, lastChar))) return token;
  }
  return null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface BlankParts {
  before: string;
  answer: string;
  after: string;
}

/** Splits a sentence around the first whole-word occurrence of `form`. */
export function makeBlank(sentence: string, form: string): BlankParts | null {
  const f = form.trim();
  if (!f) return null;
  const re = new RegExp(`(^|[^A-Za-z])(${escapeRegExp(f)})(?![A-Za-z])`, "i");
  const m = re.exec(sentence);
  if (!m || m[1] === undefined || m[2] === undefined) return null;
  const start = m.index + m[1].length;
  return {
    before: sentence.slice(0, start),
    answer: sentence.slice(start, start + m[2].length),
    after: sentence.slice(start + m[2].length),
  };
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ");
}

export function isAnswerCorrect(input: string, answer: string): boolean {
  return normalizeAnswer(input) !== "" && normalizeAnswer(input) === normalizeAnswer(answer);
}

export type TypedAnswerGrade = "correct" | "base-form" | "incorrect";

/** 문장 속 형태가 정답이며, 원형만 쓴 경우에는 오답 공개 없이 한 번 더 입력하게 한다. */
export function gradeTypedAnswer(input: string, answerForm: string, baseWord: string, baseFormAlreadyAttempted = false): TypedAnswerGrade {
  if (isAnswerCorrect(input, answerForm)) return "correct";
  if (
    !baseFormAlreadyAttempted &&
    normalizeAnswer(input) !== "" &&
    normalizeAnswer(input) === normalizeAnswer(baseWord) &&
    normalizeAnswer(answerForm) !== normalizeAnswer(baseWord)
  ) {
    return "base-form";
  }
  return "incorrect";
}

/** "d _ _ _ _ _ _ _" style hint: first letter plus one underscore per remaining letter. */
export function letterHint(answer: string): string {
  return answer
    .split("")
    .map((ch, i) => (i === 0 ? ch.toLowerCase() : /[A-Za-z]/.test(ch) ? "_" : ch))
    .join(" ");
}
