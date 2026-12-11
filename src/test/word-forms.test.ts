import { describe, expect, it } from 'vitest';
import { classifyForm, isFormAllowed } from '@/lib/word-forms';
import { allowedGrammarCodes } from '@/lib/grammar';
import { assertExamplesInGrammar } from '@/lib/ai-examples';

describe('word form rules', () => {
  it('uses the irregular verb list', () => {
    expect(classifyForm('go', 'went', 'v')).toBe('past');
    expect(classifyForm('go', 'gone', 'v')).toBe('past_participle');
  });
  it('uses regular rules', () => {
    expect(classifyForm('study', 'studied', 'v')).toBe('past');
    expect(classifyForm('run', 'running', 'v')).toBe('ing');
    expect(classifyForm('play', 'plays', 'v')).toBe('third_s');
    expect(classifyForm('book', 'books', 'n')).toBe('plural');
    expect(classifyForm('tall', 'taller', 'adj')).toBe('comparative');
  });
  it('returns null for unknown forms', () => {
    expect(classifyForm('go', 'banana', 'v')).toBeNull();
  });
  it('dims only forms whose grammar is not allowed', () => {
    expect(isFormAllowed('past', ['ing'])).toBe(false);
    expect(isFormAllowed('past', ['past'])).toBe(true);
    expect(isFormAllowed('base', [])).toBe(true);
  });
});

describe('allowed grammar range', () => {
  const units = [
    { grade: 1, unit: 0, code: 'present' }, { grade: 1, unit: 2, code: 'past' },
    { grade: 2, unit: 1, code: 'present_perfect' }, { grade: 2, unit: 2, code: 'passive' }, { grade: 2, unit: 3, code: 'relative_pronoun' },
  ];
  it('grade 2 unit 2 includes unit 0, all of grade 1 and grade 2 units 1-2', () => {
    const codes = allowedGrammarCodes(units, 2, 2);
    expect(codes).toEqual(expect.arrayContaining(['present', 'past', 'present_perfect', 'passive']));
    expect(codes).not.toContain('relative_pronoun');
  });
  it('grade 1 unit 1 does not include past', () => {
    expect(allowedGrammarCodes(units, 1, 1)).toEqual(['present']);
  });
});

describe('AI example grammar check', () => {
  it('rejects a past form when past is not learned', () => {
    expect(() => assertExamplesInGrammar([{ form: 'went' }], 'go', 'v', ['ing'])).toThrow();
    expect(assertExamplesInGrammar([{ form: 'went' }], 'go', 'v', ['past'])).toHaveLength(1);
  });
});
