import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { BookOpenCheck } from 'lucide-react';
import { allowedGrammarQuery } from '@/lib/grammar';
import { ErrorState, LoadingState } from './states';

/** Collapsible list of the grammar allowed for one set. */
export function AllowedGrammar({ setId }: { setId: string }) {
  const query = useQuery(allowedGrammarQuery(setId));
  return <details className="mb-6 rounded-3xl border bg-card p-5 shadow-[var(--shadow-soft)]">
    <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold"><BookOpenCheck className="size-4 text-primary" /> 이 세트에서 쓰는 문법 범위{query.data ? ` (${query.data.grammar.length}개)` : ''}</summary>
    <div className="mt-3">
      {query.isPending ? <LoadingState rows={1} label="문법 범위를 불러오는 중이에요" /> : query.isError ? <ErrorState title="문법 범위를 불러오지 못했어요" onRetry={() => void query.refetch()} /> : !query.data.grammar.length ? <p className="text-sm text-muted-foreground">정한 문법이 없어요.</p> : (
        <ul className="flex flex-wrap gap-2">{query.data.grammar.map(g => <li key={g.code} className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-accent-foreground">{g.name}</li>)}</ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">AI 예문은 이 범위 안에서만 만들어요. <Link to="/teacher/grammar" className="font-semibold text-primary">문법 범위 고치기</Link></p>
    </div>
  </details>;
}
