import { createFileRoute, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/app/states';
import { FilterBar, matchesFilter } from '@/components/app/filter-bar';
import { teacherSetsQuery } from '@/lib/catalog';
import { aiQualityQuery, improvementQuery } from '@/lib/improvement-queries';
import { editedRate, improvementValues } from '@/lib/improvement';
import { usePreviewState } from '@/lib/preview-state';

export const Route = createFileRoute('/_authenticated/teacher/improvement')({
  validateSearch: (s: Record<string, unknown>): { set?: string; q?: string; grade?: string; unit?: string } => ({
    ...(typeof s['set'] === 'string' ? { set: s['set'] } : {}),
    ...(typeof s['q'] === 'string' ? { q: s['q'] } : {}),
    ...(typeof s['grade'] === 'string' ? { grade: s['grade'] } : {}),
    ...(typeof s['unit'] === 'string' ? { unit: s['unit'] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(teacherSetsQuery()).then(() => {}),
  pendingComponent: () => <LoadingState label="개선 지표를 불러오는 중이에요" />,
  errorComponent: MetricsError,
  notFoundComponent: () => <EmptyState title="개선 지표를 찾을 수 없어요" />,
  head: () => ({ meta: [
    { title: '개선 지표 — 문콩 교사' },
    { name: 'description', content: '세트별 승인 문장 연결과 학생의 문장 빈칸 퀴즈 기록을 숫자로 확인하세요.' },
    { property: 'og:title', content: '개선 지표 — 문콩 교사' },
    { property: 'og:description', content: '저장된 연결·학생 답안 기록으로 계산하는 세트별 학습 지표입니다.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: ImprovementPage,
});
function MetricsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState title="개선 지표를 불러오지 못했어요" onRetry={() => { void router.invalidate(); reset(); }} />;
}
function ImprovementPage() {
  const { data: sets } = useSuspenseQuery(teacherSetsQuery());
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filter = { q: search.q ?? '', grade: search.grade ?? 'all', unit: search.unit ?? 'all' };
  const rows = sets.filter(s => matchesFilter(filter, s, [s.title, s.description]));
  const selected = rows.find(s => s.id === search.set);
  return <>
    <PageHeader title="개선 지표" description="승인된 문장 연결과 학생 답안 기록을 세트별 숫자로 확인해요." eyebrow={<span className="inline-flex items-center gap-2 text-sm font-bold text-primary"><TrendingUp className="size-4" /> 저장된 기록으로 계산</span>} />
    <FilterBar value={filter} placeholder="세트 이름으로 검색" onChange={f => void navigate({ search: { ...search, ...f } })} />
    <div className="mt-5 rounded-3xl border bg-card p-5">
      <label htmlFor="metric-set" className="mb-2 block text-sm font-bold">세트 선택</label>
      <select id="metric-set" value={selected?.id ?? ''} onChange={e => void navigate({ search: { ...search, set: e.target.value } })} className="h-12 w-full rounded-xl border bg-background px-3 text-sm">
        <option value="">지표를 확인할 세트를 선택하세요</option>
        {rows.map(s => <option key={s.id} value={s.id}>{s.title} · {s.grade}학년 {s.unit}단원</option>)}
      </select>
    </div>
    <div className="mt-6">
      {!sets.length ? <EmptyState title="아직 학생 기록이 없어요" description="단어 세트를 만들고 숙제를 내면 개선 지표를 확인할 수 있어요." /> : !rows.length ? <EmptyState title="조건에 맞는 세트가 없어요" /> : !selected ? <EmptyState title="세트를 선택해 주세요" description="선택한 세트의 승인 문장과 학생 기록을 모아 보여드려요." /> : <Metrics key={selected.id} setId={selected.id} />}
    </div>
  </>;
}
function MetricCard({ label, value, description }: { label: string; value: string; description: string }) {
  return <section aria-label={label} className="rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]"><h2 className="text-sm font-semibold text-muted-foreground">{label}</h2><p className="mt-3 text-3xl font-extrabold tracking-tight text-foreground">{value}</p><p className="mt-3 text-sm text-muted-foreground">{description}</p></section>;
}
function AIQuality({ setId }: { setId: string }) {
  const state = usePreviewState();
  const q = useQuery(aiQualityQuery(setId, state));
  if (q.isPending) return <LoadingState rows={1} label="AI 예문 지표를 계산하는 중이에요" />;
  if (q.isError) return <ErrorState title="AI 예문 지표를 불러오지 못했어요" onRetry={() => void q.refetch()} />;
  const d = q.data; const rate = editedRate(d);
  return <div className="grid gap-4 sm:grid-cols-2">
    <MetricCard label="범위 밖으로 걸러진 예문 수" value={`${d.filtered}개`} description={`'다른 쓰임 만들기'에서 허용 문법 밖이거나 배우지 않은 형태라 버린 예문이에요. 통과 ${d.generated}개 · 버린 예문 전체 ${d.discarded}개.`} />
    <MetricCard label="교사가 고친 예문 비율" value={rate === null ? '기록 없음' : `${rate}%`} description={`승인된 AI 예문 ${d.approvedAi}개 중 승인 전에 고친 ${d.editedApprovedAi}개예요. 고친 기록은 이번 업데이트부터 쌓여요.`} />
  </div>;
}
function Metrics({ setId }: { setId: string }) {
  const state = usePreviewState();
  const query = useQuery(improvementQuery(setId, state));
  if (query.isPending) return <LoadingState label="개선 지표를 계산하는 중이에요" />;
  if (query.isError) return <ErrorState title="개선 지표를 불러오지 못했어요" onRetry={() => void query.refetch()} />;
  if (!query.data) return <EmptyState title="아직 학생 기록이 없어요" />;
  const data = query.data;
  const values = improvementValues(data);
  const percent = (n: number | null) => n === null ? '기록 없음' : `${n}%`;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">문장 연결 지표</h2><Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? 'animate-spin' : ''} /> {query.isFetching ? '갱신 중' : '새로고침'}</Button></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <MetricCard label="단어당 평균 연결 문장 수" value={values.average === null ? '기록 없음' : `${values.average}개`} description={`승인 연결 ${data.approvedCount}개 ÷ 전체 단어 ${data.wordCount}개`} />
      <MetricCard label="문장이 하나도 없는 단어" value={`${data.unlinkedCount}개`} description="승인된 연결 문장이 없는 단어 수예요." />
      <MetricCard label="연결 작업 시간" value={values.minutes === null ? '기록 없음' : `${values.minutes}분`} description="처음 문장 찾기를 누른 시각부터 마지막 승인 연결까지의 경과 시간이에요. 휴식 시간도 포함돼요." />
      <MetricCard label="글자 일치" value={`${data.exactCount}개`} description="승인된 글자 일치 연결 수예요." />
      <MetricCard label="의미 검색" value={`${data.semanticCount}개`} description="교사가 선택하여 승인한 의미 검색 연결 수예요." />
      <MetricCard label="AI 예문" value={`${data.aiCount}개`} description="교사가 승인한 AI 예문 연결만 세어요." />
    </div>
    <AIQuality setId={setId} />
    {values.minutes === null && <p className="text-sm text-muted-foreground">최초 문장 찾기 기록과 그 이후의 승인 연결이 모두 있어야 시간이 표시돼요. 과거의 시작 시각은 추정하지 않아요.</p>}
    <h2 className="text-lg font-bold">학생 퀴즈 지표</h2>
    {!data.attempts ? <EmptyState title="아직 학생 기록이 없어요" description="이 세트의 문장 빈칸 퀴즈 제출 기록이 쌓이면 정답률이 표시돼요." /> : <>
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard label="힌트 없이 첫 시도 정답률" value={percent(values.noHintFirstTryRate)} description={`힌트를 보지 않고 첫 입력에서 맞힌 ${data.firstCorrectNoHint}개 ÷ 기록된 문제 ${data.attempts}개`} />
        <MetricCard label="첫 입력 정답률 (힌트 포함)" value={percent(values.firstTryRate)} description={`힌트를 봤더라도 원형 입력 없이 첫 입력에서 맞힌 ${data.firstCorrect}개 ÷ 기록된 문제 ${data.attempts}개. 힌트를 본 문제는 학생 기록의 첫 시도 정답으로 세지 않아요.`} />
        <MetricCard label="원형 입력 후 재시도 성공률" value={percent(values.retryRate)} description={`원형 입력 후 다시 써서 정답 ${data.retryCorrect}개 ÷ 성공 여부가 기록된 원형 재시도 ${data.retryAttempts}개. 오답 복습은 제외해요.`} />
      </div>
      <p className="text-sm text-muted-foreground">이 세트의 모든 퀴즈 제출 시도를 합산해요. 제출 {data.submissionCount}회 · 문제 {data.attempts}개. 새 제출은 서버가 채점한 기록이에요. 기존 제출은 새 채점 방식으로 다시 검증되지 않았어요.</p>
      {data.untrackedRetries > 0 && <p className="text-sm text-muted-foreground">과거 원형 재시도 {data.untrackedRetries}개는 최종 정답 여부가 기록되지 않아 재시도 성공률 계산에서 제외했어요.</p>}
    </>}
  </div>;
}
