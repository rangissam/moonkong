import { z } from 'zod';
import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { mockFetch } from './preview-state';

export const secureAnswerSchema = z.object({
  wordId: z.string(), word: z.string(), answer: z.string(), firstTryCorrect: z.boolean(), baseFormAttempt: z.boolean(), hintUsed: z.boolean(), finalCorrect: z.boolean(),
});
const itemSchema = z.object({ id: z.string(), wordId: z.string(), word: z.string(), meaning: z.string(), before: z.string(), answer: z.string(), after: z.string(), translation: z.string(), source: z.enum(['textbook','ai']), unit: z.number().nullable(), choices: z.array(z.string()) });
const attemptSchema = z.object({ attemptId: z.string().uuid(), items: z.array(itemSchema) });
export const actionSchema = z.object({ grade: z.enum(['correct','base-form','incorrect']).optional(), record: secureAnswerSchema.optional(), correct: z.boolean().optional(), hintUsed: z.boolean().optional() });
export const actionInputSchema = z.object({ attemptId: z.string().uuid(), questionId: z.string().uuid(), action: z.enum(['answer','hint','review']), answer: z.string().max(200).default(''), requestId: z.string().uuid() }).strict();
export type SecureAction = z.input<typeof actionInputSchema>;
export async function startQuizAttempt(homeworkId: string) {
  const { data, error } = await supabase.rpc('start_quiz_attempt', { target_homework_id: z.string().uuid().parse(homeworkId) });
  if (error) throw new Error('퀴즈를 시작하지 못했어요. 다시 시도해 주세요.');
  const attempt = attemptSchema.parse(data);
  const pool = [...new Set(attempt.items.map(i => i.answer))];
  return { ...attempt, items: attempt.items.map(i => {
    const choices = [i.answer, ...pool.filter(v => v.toLowerCase() !== i.answer.toLowerCase()).slice(0,3)];
    for (let index = choices.length - 1; index > 0; index--) {
      const target = Math.floor(Math.random() * (index + 1));
      const current = choices[index]; const other = choices[target];
      if (current !== undefined && other !== undefined) { choices[index] = other; choices[target] = current; }
    }
    return { ...i, choices };
  }) };
}
export const secureQuizQuery = (homeworkId: string) => queryOptions({
  queryKey: ['homework', 'secure-quiz', homeworkId], retry: false, staleTime: Infinity, gcTime: 0,
  queryFn: () => mockFetch(() => startQuizAttempt(homeworkId), null),
});
export async function sendQuizAction(input: SecureAction) {
  const parsed = actionInputSchema.parse(input);
  const { data, error } = await supabase.rpc('quiz_attempt_action', {
    target_attempt_id: parsed.attemptId, target_question_id: parsed.questionId,
    action: parsed.action, typed_answer: parsed.answer, request_id: parsed.requestId,
  });
  if (error) throw new Error('답안 기록을 처리하지 못했어요. 다시 시도해 주세요.');
  return actionSchema.parse(data);
}
export async function finishQuizAttempt(attemptId: string) {
  const { error } = await supabase.rpc('finish_quiz_attempt', { target_attempt_id: z.string().uuid().parse(attemptId) });
  if (error) throw new Error('결과를 저장하지 못했어요. 모든 문제를 마친 뒤 다시 시도해 주세요.');
}
export async function recordCardSeen(homeworkId: string, wordId: string) {
  const { error } = await supabase.rpc('record_card_seen', { target_homework_id: z.string().uuid().parse(homeworkId), target_word_id: z.string().uuid().parse(wordId) });
  if (error) throw new Error('카드 기록을 저장하지 못했어요. 다시 시도해 주세요.');
}
export async function finishCardStudy(homeworkId: string) {
  const { error } = await supabase.rpc('finish_card_study', { target_homework_id: z.string().uuid().parse(homeworkId) });
  if (error) throw new Error('모든 카드를 확인한 뒤 다시 시도해 주세요.');
}
