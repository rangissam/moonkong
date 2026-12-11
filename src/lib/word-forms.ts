/**
 * Word-form rules (rules + irregular verb list, never AI).
 * The same IRREGULAR_VERBS list and classification are mirrored in the DB function
 * public.classify_word_form; keep both in sync.
 */
export type FormKind = 'base' | 'plural' | 'third_s' | 'ing' | 'past' | 'past_participle' | 'comparative' | 'superlative' | 'adverb_ly';

/** [base, past, past participle] */
export const IRREGULAR_VERBS: [string, string, string][] = [
  ['be','was','been'],['be','were','been'],['become','became','become'],['begin','began','begun'],['bite','bit','bitten'],['blow','blew','blown'],
  ['break','broke','broken'],['bring','brought','brought'],['build','built','built'],['buy','bought','bought'],['catch','caught','caught'],
  ['choose','chose','chosen'],['come','came','come'],['cost','cost','cost'],['cut','cut','cut'],['dig','dug','dug'],['do','did','done'],
  ['draw','drew','drawn'],['dream','dreamt','dreamt'],['drink','drank','drunk'],['drive','drove','driven'],['eat','ate','eaten'],['fall','fell','fallen'],
  ['feed','fed','fed'],['feel','felt','felt'],['fight','fought','fought'],['find','found','found'],['fly','flew','flown'],['forget','forgot','forgotten'],
  ['forgive','forgave','forgiven'],['freeze','froze','frozen'],['get','got','gotten'],['give','gave','given'],['go','went','gone'],['grow','grew','grown'],
  ['hang','hung','hung'],['have','had','had'],['hear','heard','heard'],['hide','hid','hidden'],['hit','hit','hit'],['hold','held','held'],
  ['hurt','hurt','hurt'],['keep','kept','kept'],['know','knew','known'],['lay','laid','laid'],['lead','led','led'],['learn','learnt','learnt'],
  ['leave','left','left'],['lend','lent','lent'],['let','let','let'],['lie','lay','lain'],['lose','lost','lost'],['make','made','made'],
  ['mean','meant','meant'],['meet','met','met'],['pay','paid','paid'],['put','put','put'],['quit','quit','quit'],['read','read','read'],
  ['ride','rode','ridden'],['ring','rang','rung'],['rise','rose','risen'],['run','ran','run'],['say','said','said'],['see','saw','seen'],
  ['sell','sold','sold'],['send','sent','sent'],['set','set','set'],['shake','shook','shaken'],['shine','shone','shone'],['shoot','shot','shot'],
  ['show','showed','shown'],['shut','shut','shut'],['sing','sang','sung'],['sink','sank','sunk'],['sit','sat','sat'],['sleep','slept','slept'],
  ['slide','slid','slid'],['speak','spoke','spoken'],['spend','spent','spent'],['stand','stood','stood'],['steal','stole','stolen'],['stick','stuck','stuck'],
  ['swim','swam','swum'],['take','took','taken'],['teach','taught','taught'],['tear','tore','torn'],['tell','told','told'],['think','thought','thought'],
  ['throw','threw','thrown'],['understand','understood','understood'],['wake','woke','woken'],['wear','wore','worn'],['win','won','won'],['write','wrote','written'],
];

const IRREGULAR_COMPARE: [string, string, string][] = [['good','better','best'],['well','better','best'],['bad','worse','worst'],['many','more','most'],['much','more','most'],['little','less','least']];

export const FORM_KIND_LABELS: Record<FormKind, string> = {
  base: '현재형', plural: '복수형', third_s: '3인칭 단수', ing: '-ing', past: '과거형', past_participle: '과거분사', comparative: '비교급', superlative: '최상급', adverb_ly: '부사 -ly',
};

/** Classifies `form` as a form of `base`. Returns null when no rule applies (treated as always allowed). */
export function classifyForm(base: string, form: string, partOfSpeech = ''): FormKind | null {
  const b = base.trim().toLowerCase();
  const f = form.trim().toLowerCase();
  if (!b || !f) return null;
  if (f === b) return 'base';
  if (/\s/.test(b)) return null;
  for (const [vb, past, pp] of IRREGULAR_VERBS) {
    if (vb !== b) continue;
    if (f === past) return 'past';
    if (f === pp) return 'past_participle';
  }
  for (const [ab, comp, sup] of IRREGULAR_COMPARE) {
    if (ab !== b) continue;
    if (f === comp) return 'comparative';
    if (f === sup) return 'superlative';
  }
  const pos = partOfSpeech.trim().toLowerCase();
  const stems = [b];
  if (b.endsWith('e')) stems.push(b.slice(0, -1));
  if (b.endsWith('y')) stems.push(`${b.slice(0, -1)}i`);
  stems.push(b + b.slice(-1));
  for (const stem of stems) {
    if (!f.startsWith(stem)) continue;
    const rest = f.slice(stem.length);
    if (rest === 'ing') return 'ing';
    if (rest === 'ed' || (rest === 'd' && b.endsWith('e'))) return 'past';
    if (rest === 's' || rest === 'es') return pos === 'n' ? 'plural' : pos === 'v' ? 'third_s' : (pos === '' ? 'plural' : null);
    if (rest === 'er' || (rest === 'r' && b.endsWith('e'))) return pos === 'adj' || pos === 'adv' ? 'comparative' : null;
    if (rest === 'est' || (rest === 'st' && b.endsWith('e'))) return pos === 'adj' || pos === 'adv' ? 'superlative' : null;
    if (rest === 'ly') return pos === 'adj' ? 'adverb_ly' : null;
  }
  return null;
}

/** A form is shown normally when no rule applies, it is the base form, or its grammar is in the allowed list. */
export function isFormAllowed(kind: string | null | undefined, allowedKinds: readonly string[]): boolean {
  return !kind || kind === 'base' || allowedKinds.includes(kind);
}

export function formKindLabel(kind: string | null | undefined): string | null {
  return kind && kind in FORM_KIND_LABELS ? FORM_KIND_LABELS[kind as FormKind] : null;
}

/** Grammar that teaches each form; names match the textbook grammar items (grammar_points). Mirrors grammar_points.unlocks. */
export const FORM_GRAMMAR: Record<FormKind, { code: string; name: string }[]> = {
  base: [{ code: 'present', name: '현재형' }],
  third_s: [{ code: 'third_s', name: '일반동사 3인칭 단수 -s' }],
  past: [{ code: 'past', name: '일반동사 과거' }, { code: 'subjunctive', name: '가정법 과거' }],
  past_participle: [{ code: 'present_perfect', name: '현재완료' }, { code: 'passive', name: '수동태' }, { code: 'participle_modifier', name: '분사 수식' }],
  ing: [{ code: 'progressive', name: '진행형' }, { code: 'gerund', name: '동명사' }, { code: 'participle_modifier', name: '분사 수식' }],
  plural: [{ code: 'plural', name: '명사 복수형 -s' }],
  comparative: [{ code: 'comparison', name: '비교급·최상급' }],
  superlative: [{ code: 'comparison', name: '비교급·최상급' }],
  adverb_ly: [{ code: 'adverb_ly', name: '부사 -ly' }],
};

function doublesFinal(w: string): boolean {
  // short CVC words (stop, run, big) double the final consonant; w/x/y never double
  return w.length <= 4 && /[^aeiou][aeiou][^aeiouwxy]$/.test(w) && !/[aeiou]{2}[^aeiou]$/.test(w);
}
export function regularS(w: string): string {
  if (/(s|x|z|ch|sh|o)$/.test(w)) return w + 'es';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
export function regularEd(w: string): string {
  if (w.endsWith('e')) return w + 'd';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied';
  if (doublesFinal(w)) return w + w.slice(-1) + 'ed';
  return w + 'ed';
}
export function regularIng(w: string): string {
  if (w.endsWith('ie')) return w.slice(0, -2) + 'ying';
  if (w.endsWith('e') && !w.endsWith('ee') && w.length > 2) return w.slice(0, -1) + 'ing';
  if (doublesFinal(w)) return w + w.slice(-1) + 'ing';
  return w + 'ing';
}
function regularComp(w: string, suf: 'er' | 'est'): string {
  if (w.endsWith('e')) return w + suf.slice(1);
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'i' + suf;
  if (doublesFinal(w)) return w + w.slice(-1) + suf;
  return w + suf;
}

export interface WordFormEntry { kind: FormKind; label: string; form: string }

/** Builds every form of a word by rules + irregular lists (never AI). pos: 'v' | 'n' | 'adj' | 'adv'. */
export function generateForms(base: string, partOfSpeech = ''): WordFormEntry[] {
  const b = base.trim().toLowerCase();
  if (!b || /\s/.test(b)) return b ? [{ kind: 'base', label: FORM_KIND_LABELS.base, form: b }] : [];
  const pos = partOfSpeech.trim().toLowerCase();
  const out: [FormKind, string][] = [['base', b]];
  if (pos === 'v' || pos === '') {
    const irr = IRREGULAR_VERBS.filter(([v]) => v === b);
    out.push(['third_s', b === 'have' ? 'has' : b === 'be' ? 'is' : regularS(b)]);
    if (irr.length) { for (const [, p] of irr) out.push(['past', p]); out.push(['past_participle', irr[0]![2]]); }
    else { out.push(['past', regularEd(b)], ['past_participle', regularEd(b)]); }
    out.push(['ing', regularIng(b)]);
  }
  if (pos === 'n') out.push(['plural', regularS(b)]);
  if (pos === 'adj' || pos === 'adv') {
    const irr = IRREGULAR_COMPARE.find(([a]) => a === b);
    out.push(['comparative', irr ? irr[1] : regularComp(b, 'er')], ['superlative', irr ? irr[2] : regularComp(b, 'est')]);
  }
  return out.map(([kind, form]) => ({ kind, label: FORM_KIND_LABELS[kind], form }));
}

/** Irregular forms of a base word (went, gone, better…) for exact-match linking. */
export function irregularFormsOf(base: string): string[] {
  const b = base.trim().toLowerCase();
  return [...IRREGULAR_VERBS.filter(([v]) => v === b).flatMap(([, p, pp]) => [p, pp]), ...IRREGULAR_COMPARE.filter(([a]) => a === b).flatMap(([, c, s]) => [c, s])];
}
