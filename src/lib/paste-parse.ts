import { findWordForm } from "./blank";

export interface LineError { line: number; reason: string }
export interface ParseResult<T> { items: T[]; errors: LineError[] }

export interface ParsedWord { word: string; meaning: string; partOfSpeech: string }
export interface ParsedSentence { unit: number; text: string; translation: string }

const POS = new Set(["n", "v", "adj", "adv", "prep", "conj", "pron", "int", "phr"]);
const POS_KO: Record<string, string> = { 명사: "n", 동사: "v", 형용사: "adj", 부사: "adv", 전치사: "prep", 접속사: "conj", 대명사: "pron", 감탄사: "int", 숙어: "phr" };

function lines(raw: string) {
  return raw.split(/\r?\n/).map((text, i) => ({ text: text.trim(), line: i + 1 })).filter((l) => l.text !== "");
}

/** '단어,뜻,품사' 한 줄씩. 품사는 비워도 된다. */
export function parseWordLines(raw: string): ParseResult<ParsedWord> {
  const items: ParsedWord[] = [];
  const errors: LineError[] = [];
  for (const { text, line } of lines(raw)) {
    const parts = text.split(",").map((p) => p.trim());
    if (parts.length < 2 || parts.length > 3) { errors.push({ line, reason: "'단어,뜻,품사' 형식이 아니에요" }); continue; }
    const [word = "", meaning = "", posRaw = ""] = parts;
    if (!/^[A-Za-z][A-Za-z '’-]*$/.test(word) || word.length > 100) { errors.push({ line, reason: "단어는 영어로 적어 주세요" }); continue; }
    if (!meaning || meaning.length > 200) { errors.push({ line, reason: "뜻이 비어 있어요" }); continue; }
    const pos = POS_KO[posRaw] ?? posRaw.toLowerCase().replace(/\.$/, "");
    if (pos && !POS.has(pos)) { errors.push({ line, reason: "품사를 알 수 없어요 (예: n, v, adj, 명사)" }); continue; }
    items.push({ word, meaning, partOfSpeech: pos });
  }
  return { items, errors };
}

/** '단원|문장|해석' 한 줄씩. 해석은 비워도 된다. */
export function parseSentenceLines(raw: string): ParseResult<ParsedSentence> {
  const items: ParsedSentence[] = [];
  const errors: LineError[] = [];
  for (const { text, line } of lines(raw)) {
    const parts = text.split("|").map((p) => p.trim());
    if (parts.length < 2 || parts.length > 3) { errors.push({ line, reason: "'단원|문장|해석' 형식이 아니에요" }); continue; }
    const [unitRaw = "", sentence = "", translation = ""] = parts;
    const unit = Number(unitRaw.replace(/단원$/, ""));
    if (!Number.isInteger(unit) || unit < 1 || unit > 12) { errors.push({ line, reason: "단원은 1~12 숫자로 적어 주세요" }); continue; }
    if (!/[A-Za-z]/.test(sentence) || sentence.length > 500) { errors.push({ line, reason: "영어 문장이 비어 있어요" }); continue; }
    if (translation.length > 500) { errors.push({ line, reason: "해석이 너무 길어요" }); continue; }
    items.push({ unit, text: sentence, translation });
  }
  return { items, errors };
}

export interface LinkCandidate { wordId: string; sentenceId: string; form: string; score: number }

/** 글자 일치 연결: 원형 그대로면 1점, 규칙·불규칙 변화형(went 등)이면 0.8점. */
export function exactMatchLinks(
  words: { id: string; word: string }[],
  sentences: { id: string; text: string }[],
): LinkCandidate[] {
  const out: LinkCandidate[] = [];
  for (const w of words) for (const s of sentences) {
    const form = findWordForm(s.text, w.word);
    if (form) out.push({ wordId: w.id, sentenceId: s.id, form, score: form.toLowerCase() === w.word.trim().toLowerCase() ? 1 : 0.8 });
  }
  return out;
}

export function describeErrors(errors: LineError[]) {
  return errors.map((e) => `${e.line}번째 줄: ${e.reason}`);
}
