import { z } from 'zod';
import { resolveSemanticForm } from './semantic';
import type { Sentence } from './types';
import { classifyForm, formKindLabel, isFormAllowed } from './word-forms';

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
