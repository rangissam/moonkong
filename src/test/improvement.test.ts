import { describe, expect, it } from 'vitest';
import { improvementValues, type ImprovementCounts } from '@/lib/improvement';
import { parseQuizAnswers } from '@/lib/homeworks';
const counts: ImprovementCounts = { wordCount: 3, approvedCount: 4, unlinkedCount: 1, exactCount: 2, semanticCount: 1, aiCount: 1, submissionCount: 2, attempts: 6, firstCorrect: 4, firstCorrectNoHint: 3, retryAttempts: 2, retryCorrect: 1, untrackedRetries: 1, firstSearchAt: '2026-12-09T03:00:00Z', lastLinkAt: '2026-12-09T03:02:30Z' };
describe('개선 지표 계산', () => {
  it('승인 문장 수를 문장 없는 단어까지 포함한 전체 단어 수로 나눈다', () => expect(improvementValues(counts).average).toBe(1.3));
  it('힌트를 본 문제는 힌트 없이 첫 시도 정답률에서 빠진다', () => expect(improvementValues(counts).noHintFirstTryRate).toBe(50));
  it('문제 수 기준으로 첫 시도 정답률을 계산한다', () => expect(improvementValues(counts).firstTryRate).toBe(66.7));
  it('최종 정답 여부가 있는 원형 재시도만 분모로 사용한다', () => expect(improvementValues(counts).retryRate).toBe(50));
  it('첫 검색부터 마지막 연결까지 분으로 계산한다', () => expect(improvementValues(counts).minutes).toBe(2.5));
  it('첫 검색 전에 연결한 문장은 경과 시간으로 추정하지 않는다', () => expect(improvementValues({ ...counts, lastLinkAt: '2026-12-09T02:59:00Z' }).minutes).toBeNull());
  it('기록 없음은 0%나 0분으로 만들지 않는다', () => expect(improvementValues({ ...counts, wordCount: 0, attempts: 0, retryAttempts: 0, firstSearchAt: null })).toEqual({ average: null, firstTryRate: null, noHintFirstTryRate: null, retryRate: null, minutes: null }));
  it('관측된 오답과 성공 0%는 기록 없음과 다르다', () => expect(improvementValues({ ...counts, firstCorrect: 0, retryCorrect: 0 }).retryRate).toBe(0));
  it('최종 재시도 정답을 읽고 과거에는 값을 만들어 넣지 않는다', () => {
    const answer = { wordId: 'go', word: 'go', answer: 'went', firstTryCorrect: false, baseFormAttempt: true, hintUsed: false };
    expect(parseQuizAnswers({ answers: [{ ...answer, finalCorrect: true }] }).answers[0]?.finalCorrect).toBe(true);
    expect(parseQuizAnswers({ answers: [answer] }).answers[0]?.finalCorrect).toBeUndefined();
  });
});

import { editedRate } from '@/lib/improvement';
describe('교사가 고친 예문 비율', () => {
  it('승인된 AI 예문 중 고친 비율', () => { expect(editedRate({ approvedAi: 4, editedApprovedAi: 1 })).toBe(25); });
  it('승인된 AI 예문이 없으면 기록 없음', () => { expect(editedRate({ approvedAi: 0, editedApprovedAi: 0 })).toBeNull(); });
});
