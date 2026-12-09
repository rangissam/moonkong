import { describe, expect, it } from 'vitest';
import { actionInputSchema } from '@/lib/secure-learning';
const answer = { attemptId: '06303a89-0be1-4f78-b766-b5bccf9d694c', questionId: '61937c4c-45e0-41c1-8a97-8f6224327382', requestId: '1556b68e-8557-4901-817a-3ac04c760409', action: 'answer', answer: ' WENT ' };
describe('서버 퀴즈 입력 계약', () => {
  it('원시 답안을 보내며 클라이언트에서 점수를 계산하지 않는다', () => expect(actionInputSchema.parse(answer).answer).toBe(' WENT '));
  it('점수와 정답 판정 값을 입력에 넣을 수 없다', () => {
    for (const key of ['score','total','firstTryCorrect','finalCorrect','reviewCorrect','hintUsed','studentId']) expect(actionInputSchema.safeParse({ ...answer, [key]: 999 }).success).toBe(false);
  });
  it('실제 시도와 문제 번호를 검증한다', () => expect(actionInputSchema.safeParse({ ...answer, questionId: 'other' }).success).toBe(false));
  it('너무 긴 답안은 거절한다', () => expect(actionInputSchema.safeParse({ ...answer, answer: 'x'.repeat(201) }).success).toBe(false));
  it('힌트는 사용 여부 값을 보내는 대신 동작으로 기록한다', () => expect(actionInputSchema.parse({ ...answer, action: 'hint', answer: '' }).action).toBe('hint'));
});
