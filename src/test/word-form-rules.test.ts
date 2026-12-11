import { describe, expect, it } from 'vitest';
import { FORM_GRAMMAR, FORM_KIND_LABELS, IRREGULAR_VERBS, generateForms, regularEd, regularIng, regularS } from '@/lib/word-forms';
import { findWordForm } from '@/lib/blank';
import { exactMatchLinks } from '@/lib/paste-parse';

const form = (w: string, pos: string, kind: string) => generateForms(w, pos).filter((f) => f.kind === kind).map((f) => f.form);

describe('불규칙 동사 목록', () => {
  it('원형·과거형·과거분사를 담는다', () => {
    for (const t of [['go','went','gone'],['spend','spent','spent'],['hold','held','held']]) expect(IRREGULAR_VERBS).toContainEqual(t);
  });
  it('불규칙 동사는 목록의 과거형과 과거분사를 쓴다', () => {
    expect(form('go','v','past')).toEqual(['went']);
    expect(form('go','v','past_participle')).toEqual(['gone']);
  });
});

describe('규칙 변화', () => {
  it('-s/-es', () => { expect(regularS('play')).toBe('plays'); expect(regularS('watch')).toBe('watches'); expect(regularS('study')).toBe('studies'); expect(regularS('go')).toBe('goes'); });
  it('-ed', () => { expect(regularEd('play')).toBe('played'); expect(regularEd('like')).toBe('liked'); expect(regularEd('study')).toBe('studied'); expect(regularEd('stop')).toBe('stopped'); });
  it('-ing', () => { expect(regularIng('play')).toBe('playing'); expect(regularIng('make')).toBe('making'); expect(regularIng('run')).toBe('running'); expect(regularIng('lie')).toBe('lying'); });
  it('복수형', () => { expect(form('box','n','plural')).toEqual(['boxes']); expect(form('city','n','plural')).toEqual(['cities']); });
  it('비교급·최상급', () => {
    expect(form('tall','adj','comparative')).toEqual(['taller']);
    expect(form('big','adj','superlative')).toEqual(['biggest']);
    expect(form('happy','adj','comparative')).toEqual(['happier']);
    expect(form('good','adj','superlative')).toEqual(['best']);
  });
});

describe('형태 이름과 문법 연결', () => {
  it('형태 이름', () => {
    expect(FORM_KIND_LABELS).toMatchObject({ base:'현재형', third_s:'3인칭 단수', past:'과거형', past_participle:'과거분사', ing:'-ing', plural:'복수형', comparative:'비교급', superlative:'최상급' });
  });
  it('과거형→일반동사 과거, -ing→진행형, 과거분사→현재완료', () => {
    expect(FORM_GRAMMAR.past[0]!.name).toBe('일반동사 과거');
    expect(FORM_GRAMMAR.ing[0]!.name).toBe('진행형');
    expect(FORM_GRAMMAR.past_participle[0]!.name).toBe('현재완료');
  });
});

describe('글자 일치 연결의 불규칙 형태', () => {
  it('went/spent/held를 찾는다', () => {
    expect(findWordForm('She went home.', 'go')).toBe('went');
    expect(findWordForm('I spent all my money.', 'spend')).toBe('spent');
    expect(findWordForm('He held my hand.', 'hold')).toBe('held');
  });
  it('불규칙 형태로 연결하고 form을 채운다', () => {
    expect(exactMatchLinks([{ id: 'w', word: 'go' }], [{ id: 's', text: 'We went to the park.' }])).toEqual([{ wordId: 'w', sentenceId: 's', form: 'went', score: 0.8 }]);
  });
});
