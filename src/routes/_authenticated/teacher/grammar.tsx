import { createFileRoute, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpenCheck, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/app/page-header';
import { FilterBar } from '@/components/app/filter-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/app/states';
import { grammarKeys, grammarPointsQuery, setTeacherGrammar, teacherGrammarQuery, type TeacherGrammarUnit } from '@/lib/grammar';
import { GRADES, UNITS } from '@/lib/labels';

export const Route = createFileRoute('/_authenticated/teacher/grammar')({
  validateSearch: (s: Record<string, unknown>): { q?: string; grade?: string; unit?: string } => ({
    ...(typeof s['q'] === 'string' ? { q: s['q'] } : {}),
    ...(typeof s['grade'] === 'string' ? { grade: s['grade'] } : {}),
    ...(typeof s['unit'] === 'string' ? { unit: s['unit'] } : {}),
  }),
  errorComponent: GrammarError,
  notFoundComponent: () => <EmptyState title="문법 범위를 찾을 수 없어요" />,
  head: () => ({ meta: [
    { title: '문법 범위 — 문콩 교사' },
    { name: 'description', content: '단원마다 배우는 문법을 정해 AI 예문과 학생에게 보이는 단어 형태를 배운 범위로 맞춰요.' },
    { property: 'og:title', content: '문법 범위 — 문콩 교사' },
    { property: 'og:description', content: '단원별 문법 범위를 정해요.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: GrammarPage,
});

function GrammarError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState title="문법 범위를 불러오지 못했어요" onRetry={() => { void router.invalidate(); reset(); }} />;
}

function GrammarPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filter = { q: search.q ?? '', grade: search.grade ?? 'all', unit: search.unit ?? 'all' };
  const points = useQuery(grammarPointsQuery());
  const units = useQuery(teacherGrammarQuery());
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: setTeacherGrammar,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: grammarKeys.all }),
    onError: (e) => toast.error(e instanceof Error ? e.message : '문법 범위를 저장하지 못했어요.'),
  });

  const header = <>
    <PageHeader title="문법 범위" description="단원마다 배우는 문법을 정해요. AI 예문은 이 범위 안에서만 만들고, 아직 배우지 않은 형태는 학생에게 흐리게 보여요." eyebrow={<span className="inline-flex items-center gap-2 text-sm font-bold text-primary"><BookOpenCheck className="size-4" /> 단원 0은 이전 학년까지의 기본 문법이에요</span>} />
    <FilterBar value={filter} placeholder="문법 이름으로 검색" onChange={f => void navigate({ search: { ...search, ...f } })} />
  </>;
  if (points.isPending || units.isPending) return <>{header}<div className="mt-6"><LoadingState rows={3} label="문법 범위를 불러오는 중이에요" /></div></>;
  if (points.isError || units.isError) return <>{header}<div className="mt-6"><ErrorState title="문법 범위를 불러오지 못했어요" onRetry={() => { void points.refetch(); void units.refetch(); }} /></div></>;

  const nameOf = new Map(points.data.map(p => [p.code, p.name]));
  const q = filter.q.trim().toLowerCase();
  const rows: { grade: number; unit: number; items: TeacherGrammarUnit[] }[] = [];
  for (const grade of GRADES) {
    if (filter.grade !== 'all' && String(grade) !== filter.grade) continue;
    for (const unit of grade === 1 ? [0, ...UNITS] : UNITS) {
      if (filter.unit !== 'all' && String(unit) !== filter.unit) continue;
      const items = units.data.filter(u => u.grade === grade && u.unit === unit);
      if (q && !items.some(i => (nameOf.get(i.code) ?? '').toLowerCase().includes(q))) continue;
      rows.push({ grade, unit, items });
    }
  }

  return <>{header}
    <div className="mt-6 space-y-3">
      {!rows.length ? <EmptyState title="조건에 맞는 문법이 없어요" description="검색어나 학년·단원을 바꿔 보세요." /> : rows.map(r => (
        <section key={`${r.grade}-${r.unit}`} aria-label={`${r.grade}학년 ${r.unit}단원`} className="rounded-3xl border bg-card p-5 shadow-[var(--shadow-soft)]">
          <h2 className="text-sm font-bold">{r.unit === 0 ? '단원 0 · 기본 문법' : `${r.grade}학년 ${r.unit}단원`}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {r.items.length === 0 && <li className="text-sm text-muted-foreground">정한 문법이 없어요.</li>}
            {r.items.map(i => <li key={i.code} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-accent-foreground">
              {nameOf.get(i.code) ?? i.code}
              <button type="button" aria-label={`${nameOf.get(i.code) ?? i.code} 빼기`} disabled={mutation.isPending} onClick={() => mutation.mutate({ ...i, enabled: false })} className="rounded-full p-0.5 hover:bg-background/60"><X className="size-3.5" /></button>
            </li>)}
          </ul>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <Plus className="size-4 text-muted-foreground" /><span className="sr-only">{r.grade}학년 {r.unit}단원 문법 추가</span>
            <select value="" disabled={mutation.isPending} onChange={e => e.target.value && mutation.mutate({ grade: r.grade, unit: r.unit, code: e.target.value, enabled: true })} className="h-10 rounded-xl border bg-background px-3 text-sm">
              <option value="">문법 추가</option>
              {points.data.filter(p => !r.items.some(i => i.code === p.code)).map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          </label>
        </section>
      ))}
    </div>
  </>;
}
