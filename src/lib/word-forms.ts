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
  base: '원형', plural: '복수형', third_s: '3인칭 단수 -s', ing: '-ing형', past: '과거형', past_participle: '과거분사', comparative: '비교급', superlative: '최상급', adverb_ly: '부사 -ly',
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
