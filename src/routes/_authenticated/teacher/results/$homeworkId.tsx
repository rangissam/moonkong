import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LevelTag } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { ProgressRing } from "@/components/app/progress-ring";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { formatDate } from "@/lib/labels";
import { homeworkResultQuery } from "@/lib/homeworks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/teacher/results/$homeworkId")({
  head: () => ({
    meta: [
      { title: "숙제 결과 상세 — 문장단어 교사" },
      { name: "description", content: "학생별 점수와 많이 틀린 단어를 확인하세요." },
      { property: "og:title", content: "숙제 결과 상세 — 문장단어 교사" },
      { property: "og:description", content: "학생별 점수와 많이 틀린 단어를 확인하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResultDetail,
});

function ResultDetail() {
  const { homeworkId } = Route.useParams();
  const query = useQuery(homeworkResultQuery(homeworkId));
  const [q, setQ] = useState("");

  const back = (
    <Link to="/teacher/results" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> 숙제 결과
    </Link>
  );

  const missed = useMemo(() => {
    if (!query.data) return [];
    const counts = new Map<string, number>();
    query.data.results.forEach((r) => r.wrongWordIds.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1)));
    return query.data.words
      .map((w) => ({ word: w, count: counts.get(w.id) ?? 0 }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [query.data]);

  if (query.isPending) return <><div className="mb-6">{back}</div><LoadingState rows={3} /></>;
  if (query.isError) return <><div className="mb-6">{back}</div><ErrorState title="결과를 불러오지 못했어요" onRetry={() => void query.refetch()} /></>;
  if (!query.data) return <><div className="mb-6">{back}</div><EmptyState title="숙제를 찾을 수 없어요" action={<Button asChild variant="outline"><Link to="/teacher/results">목록으로</Link></Button>} /></>;

  const { homework, results, words } = query.data;
  const wordName = (id: string) => words.find((w) => w.id === id)?.word ?? "";
  const visible = results
    .filter((r) => r.studentName.includes(q.trim()))
    .sort((a, b) => (b.submittedAt ? 1 : 0) - (a.submittedAt ? 1 : 0) || b.score - a.score);
  const submitted = results.filter((r) => r.submittedAt).length;

  return (
    <>
      <PageHeader
        eyebrow={<div className="flex items-center gap-3">{back}<LevelTag grade={homework.set.grade} unit={homework.set.unit} /></div>}
        title={homework.title}
        description={`${homework.className} · ${homework.set.title} · ${homework.dueDate ? `${formatDate(homework.dueDate)}까지` : "기한 없음"}`}
      />

      <div className="grid gap-5 md:grid-cols-3">
        <div className="flex items-center gap-5 rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
          <ProgressRing value={submitted} max={results.length} size={84}>
            <span className="font-extrabold">{results.length ? Math.round((submitted / results.length) * 100) : 0}%</span>
          </ProgressRing>
          <div><div className="text-sm text-muted-foreground">제출률</div><div className="text-2xl font-extrabold">{submitted} / {results.length}명</div></div>
        </div>
        <div className="flex items-center gap-5 rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
          <ProgressRing value={homework.averagePercent} size={84} tone="gold">
            <span className="font-extrabold">{homework.averagePercent}</span>
          </ProgressRing>
          <div><div className="text-sm text-muted-foreground">평균 점수 (첫 시도)</div><div className="text-2xl font-extrabold">{homework.averagePercent}점</div></div>
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><TriangleAlert className="size-4 text-streak" /> 많이 틀린 단어</div>
          {missed.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">아직 틀린 단어가 없어요.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {missed.slice(0, 5).map((m) => (
                <li key={m.word.id} className="rounded-full bg-streak-soft px-3 py-1 text-sm">
                  <b lang="en" className="font-en">{m.word.word}</b> <span className="text-muted-foreground">{m.count}명</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-3xl border bg-card shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="px-2 font-bold">학생별 결과</h2>
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="학생 이름 검색" aria-label="학생 검색" className="h-10 rounded-2xl border-0 bg-muted pl-11 shadow-none" />
          </div>
        </div>
        {results.length === 0 ? (
          <div className="p-6"><EmptyState title="아직 학습 기록이 없어요" description="학생이 카드 학습이나 퀴즈를 마치면 기록이 보여요." /></div>
        ) : visible.length === 0 ? (
          <div className="p-6"><EmptyState title="검색한 학생이 없어요" /></div>
        ) : (
          <ul className="divide-y">
            {visible.map((r) => (
              <li key={r.studentId ?? r.studentName} className="grid items-center gap-3 px-6 py-4 sm:grid-cols-[160px_160px_1fr_140px]">
                <span className="font-semibold">{r.studentName}<span className="mt-1 block text-xs font-normal text-muted-foreground">카드 학습 {r.cardsStudied ?? 0}장</span></span>
                {r.submittedAt ? (
                  <div className="flex items-center gap-3">
                    <div className="h-2.5 w-20 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", r.score === r.total ? "bg-gold" : "bg-primary")} style={{ width: `${(r.score / Math.max(r.total, 1)) * 100}%` }} />
                    </div>
                    <span className="text-sm font-bold">{r.score}/{r.total}</span>
                  </div>
                ) : (
                  <span className="text-sm font-semibold text-muted-foreground">미제출</span>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {r.wrongWordIds.map((id) => (
                    <span key={id} lang="en" className="font-en rounded-full bg-muted px-2.5 py-0.5 text-xs">{wordName(id)}</span>
                  ))}
                  {r.submittedAt && r.wrongWordIds.length === 0 && <span className="text-xs font-semibold text-success">모두 정답</span>}
                </div>
                <span className="text-xs text-muted-foreground sm:text-right">
                  {r.submittedAt ? new Date(r.submittedAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "-"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
