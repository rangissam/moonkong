import { findWordForm } from './blank';
import { partOfSpeechLabel } from './labels';

export function semanticQuery(word: string, meaning: string, pos: string) {
  return `단어: ${word.trim()}, 뜻: ${meaning.trim()}, 품사: ${pos ? partOfSpeechLabel(pos) : '미지정'}`;
}

export function resolveSemanticForm(text: string, word: string, entered: string) {
  const form = findWordForm(text, word) ?? entered.trim();
  if (!form) throw new Error('문장 속 단어 형태를 입력해 주세요.');
  const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = text.match(new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z])`, 'i'));
  if (!match) throw new Error('입력한 형태가 문장 안에 없어요.');
  return match[0];
}

export function semanticLinkValues(status: 'approved' | 'rejected', form: string, score: number) {
  return { method: 'semantic' as const, status, form: status === 'rejected' ? '' : form, score };
}

export function selectSemanticCandidates<T extends { id: string; score: number }>(rows: T[], excluded: string[]) {
  const ids = new Set(excluded);
  return rows.filter(r => !ids.has(r.id)).sort((a,b) => b.score-a.score).slice(0,5);
}
