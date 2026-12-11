import { z } from 'zod';
import { resolveSemanticForm } from './semantic';
import type { Sentence } from './types';
import { classifyForm, formKindLabel, generateForms, isFormAllowed } from './word-forms';

export const aiExampleSchema = z.object({
  text: z.string().trim().min(1).max(500).regex(/[A-Za-z]/),
  translation: z.string().trim().min(1).max(500).regex(/[가-힣]/),
  form: z.string().trim().min(1).max(100),
});

export function parseAIExamples(raw: string, word: string) {
  const parsed = z.object({ examples: z.array(aiExampleSchema).length(2) }).parse(JSON.parse(raw));
  if (parsed.examples[0]?.text.toLowerCase() === parsed.examples[1]?.text.toLowerCase()) throw new Error('예문이 서로 같아요.');
  return parsed.examples.map(e => ({ ...e, form: resolveSemanticForm(e.text, word, e.form) }));
}

/** Word forms are decided by rules, never by the model: reject examples whose form uses grammar outside the allowed list. */
export function assertExamplesInGrammar(examples: { form: string }[], word: string, partOfSpeech: string, allowedKinds: readonly string[]) {
  for (const e of examples) {
    const kind = classifyForm(word, e.form, partOfSpeech);
    if (!isFormAllowed(kind, allowedKinds)) throw new Error(`아직 배우지 않은 형태(${formKindLabel(kind) ?? e.form})예요.`);
  }
  return examples;
}

export function canEditAIExample(sentence: Pick<Sentence, 'source' | 'method' | 'status'>) {
  return sentence.source === 'ai' && sentence.method === 'ai' && sentence.status === 'pending';
}

export const usageExampleSchema = aiExampleSchema.extend({ grammar: z.array(z.string().trim().min(1).max(60)).max(8) });
export type UsageExample = z.infer<typeof usageExampleSchema>;
export type DiscardedExample = { text: string; reason: string };

/** Parses the model's '다른 쓰임' JSON. Bad entries are dropped individually (reported) instead of failing the whole batch. */
export function parseUsageExamples(raw: string): { examples: UsageExample[]; discarded: DiscardedExample[] } {
  const list = z.object({ examples: z.array(z.unknown()).max(6) }).parse(JSON.parse(raw)).examples;
  const examples: UsageExample[] = []; const discarded: DiscardedExample[] = [];
  for (const item of list) {
    const r = usageExampleSchema.safeParse(item);
    if (r.success) examples.push(r.data);
    else discarded.push({ text: String((item as { text?: unknown })?.text ?? ''), reason: '형식이 맞지 않아요' });
  }
  return { examples, discarded };
}

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

/**
 * Rule checks for one example (no AI): (1) every tagged grammar is in the allowed list,
 * (2) the grammar the checker AI listed is in the allowed list, (3) the form is a rule-made form of the word
 * whose grammar is learned, and the sentence is not a copy of a textbook/earlier sentence.
 * Returns a Korean reason, or null when it passes.
 */
export function checkUsageExample(e: UsageExample, opts: { word: string; partOfSpeech: string; allowedNames: readonly string[]; allowedKinds: readonly string[]; detectedGrammar: readonly string[]; existingTexts: readonly string[] }): string | null {
  const outTag = e.grammar.find(g => !opts.allowedNames.includes(g));
  if (outTag) return `허용 목록에 없는 문법 표시(${outTag})`;
  const outDetected = opts.detectedGrammar.find(g => !opts.allowedNames.includes(g));
  if (outDetected) return `검사에서 허용 밖 문법 발견(${outDetected})`;
  if (opts.existingTexts.some(t => norm(t) === norm(e.text))) return '교과서·기존 문장과 같아요';
  let form: string;
  try { form = resolveSemanticForm(e.text, opts.word, e.form); } catch { return '단어 형태가 문장에 없어요'; }
  const f = form.toLowerCase();
  const ruleForms = generateForms(opts.word, opts.partOfSpeech).map(x => x.form);
  const kind = classifyForm(opts.word, f, opts.partOfSpeech);
  if (!/\s/.test(opts.word.trim()) && !ruleForms.includes(f) && !kind) return `규칙에 없는 단어 형태(${form})`;
  if (!isFormAllowed(kind, opts.allowedKinds)) return `아직 배우지 않은 형태(${formKindLabel(kind) ?? form})`;
  return null;
}
