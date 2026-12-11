import { describe, expect, it } from 'vitest';
import { checkUsageExample, parseUsageExamples } from '@/lib/ai-examples';

const base = { word: 'go', partOfSpeech: 'v', allowedNames: ['현재형', '일반동사 과거'], allowedKinds: ['past'], detectedGrammar: ['일반동사 과거'], existingTexts: ['I go to school every day.'] };
const ex = (text: string, form: string, grammar = ['일반동사 과거']) => ({ text, translation: '해석', form, grammar });

describe('다른 쓰임 예문 검사', () => {
  it('허용 문법·규칙 형태면 통과', () => { expect(checkUsageExample(ex('We went to the park yesterday.', 'went'), base)).toBeNull(); });
  it('표시된 문법이 허용 목록 밖이면 버린다', () => { expect(checkUsageExample(ex('We have gone there.', 'gone', ['현재완료']), base)).toMatch('허용 목록'); });
  it('검사 AI가 허용 밖 문법을 찾으면 버린다', () => { expect(checkUsageExample(ex('We went to the park yesterday.', 'went'), { ...base, detectedGrammar: ['수동태'] })).toMatch('검사'); });
  it('교과서 문장과 같으면 버린다', () => { expect(checkUsageExample(ex('I go to school every day!', 'go', ['현재형']), base)).toMatch('같아요'); });
  it('배우지 않은 형태면 버린다', () => { expect(checkUsageExample(ex('They are going home now.', 'going', ['현재형']), base)).toMatch('배우지 않은'); });
  it('문장에 없는 형태면 버린다', () => { expect(checkUsageExample(ex('We went home.', 'gone'), base)).toMatch('없어요'); });
  it('형식이 틀린 항목만 따로 버린다', () => {
    const r = parseUsageExamples(JSON.stringify({ examples: [ex('We went home.', 'went'), { text: 'bad' }] }));
    expect(r.examples).toHaveLength(1); expect(r.discarded).toHaveLength(1);
  });
});
