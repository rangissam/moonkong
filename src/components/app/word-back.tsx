import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { generateForms, isFormAllowed, type FormKind } from '@/lib/word-forms';
import type { AllowedGrammar } from '@/lib/grammar';
import { cn } from '@/lib/utils';

/** One collapsible part of the card back. Long parts start folded. */
export function BackSection({ title, count, children, defaultOpen }: { title: string; count?: number; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? (count === undefined || count <= 2));
  return (
    <section className="rounded-2xl border bg-background/60">
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold">
          <span>{title}{count !== undefined && <span className="ml-1.5 text-xs font-semibold text-muted-foreground">{count}</span>}</span>
          <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
        </button>
      </h3>
      {open && <div className="space-y-3 px-4 pb-4">{children}</div>}
    </section>
  );
}

/** "현재완료 · 1과" — the unit where the set's teacher teaches that grammar. */
export function grammarBadgeLabel(name: string, allowed: AllowedGrammar | undefined, setGrade: number): string {
  const g = allowed?.grammar.find(x => x.name === name);
  if (!g || g.unit == null || g.unit === 0) return name;
  return g.grade === setGrade ? `${name} · ${g.unit}과` : `${name} · 중${g.grade} ${g.unit}과`;
}

export function GrammarBadges({ tags, allowed, setGrade }: { tags: string[] | undefined; allowed: AllowedGrammar | undefined; setGrade: number }) {
  if (!tags?.length) return null;
  return <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="쓴 문법">{tags.map(t => <li key={t} className="rounded-full bg-ai-soft px-2 py-0.5 text-xs font-semibold text-ai">{grammarBadgeLabel(t, allowed, setGrade)}</li>)}</ul>;
}

const PAREN: Partial<Record<FormKind, string>> = { past: '과거', past_participle: '과거분사', comparative: '비교급', superlative: '최상급' };

/** Rule-made forms on one line (spend · spent(과거) · spent(과거분사) · spending); unlearned forms are faded. Null when the word has no other forms. */
export function FormsSection({ word, partOfSpeech, allowedKinds }: { word: string; partOfSpeech: string; allowedKinds: readonly string[] | undefined }) {
  const forms = generateForms(word, partOfSpeech);
  if (forms.length <= 1) return null;
  const anyUnlearned = allowedKinds ? forms.some(f => !isFormAllowed(f.kind, allowedKinds)) : false;
  return (
    <BackSection title="형태" defaultOpen>
      <p lang="en" className="font-en text-base leading-relaxed">
        {forms.map((f, i) => {
          const learned = !allowedKinds || isFormAllowed(f.kind, allowedKinds);
          return <span key={`${f.kind}-${f.form}`}>{i > 0 && <span className="text-muted-foreground"> · </span>}
            <span className={cn(learned ? 'font-semibold' : 'text-muted-foreground/50')} title={learned ? f.label : `${f.label} · 아직 배우지 않은 형태예요`}>{f.form}{PAREN[f.kind] && <span lang="ko" className="text-xs">({PAREN[f.kind]})</span>}</span>
          </span>;
        })}
      </p>
      {anyUnlearned && <p className="text-xs font-semibold text-muted-foreground">흐린 형태는 아직 배우지 않은 형태예요</p>}
    </BackSection>
  );
}
