import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LevelTag } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { ProgressRing } from "@/components/app/progress-ring";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { formatDate } from "@/lib/labels";
import { homeworkResultQuery, wordFirstTryAccuracy } from "@/lib/homeworks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/teacher/results/$homeworkId")({
  head: () => ({
    meta: [
      { title: "숙제 결과 상세 — 문장단어 교사" },
      { name: "description", content: "학생별 점수와 단어별 첫 시도 정답률을 확인하세요." },
      { property: "og:title", content: "숙제 결과 상세 — 문장단어 교사" },
      { property: "og:description", content: "학생별 점수와 단어별 첫 시도 정답률을 확인하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResultDetail,
});

type ResultSort = "score-desc" | "score-asc" | "name" | "recent";

function ResultDetail() {
  const { homeworkId } = Route.useParams();
  const query = useQuery(homeworkResultQuery(homeworkId));
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<ResultSort>("score-desc");

  const back = (
    <Link to="/teacher/results" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> 숙제 결과
    </Link>
  );

  const accuracy = useMemo(
    () => query.data ? wordFirstTryAccuracy(query.data.results, query.data.words) : [],
    [query.data],
  );

  if (query.isPending) return <><div className="mb-6">{back}</div><LoadingState rows={3} /></>;
  if (query.isError) return <><div className="mb-6">{back}</div><ErrorState title="결과를 불러오지 못했어요" onRetry={() => void query.refetch()} /></>;
  if (!query.data) return <><div className="mb-6">{back}</div><EmptyState title="숙제를 찾을 수 없어요" action={<Button asChild variant="outline"><Link to="/teacher/results">목록으로</Link></Button>} /></>;

  const { homework, results, words } = query.data;
  const wordName = (id: string) => words.find((w) => w.id === id)?.word ?? "";
  const visible = results
    .filter((r) => r.studentName.includes(q.trim()))
    .sort((a, b) => {
      if (sort === "name") return a.studentName.localeCompare(b.studentName, "ko");
      if (sort === "recent") return (b.submittedAt ? Date.parse(b.submittedAt) : 0) - (a.submittedAt ? Date.parse(a.submittedAt) : 0);
      const unsubmittedLast = Number(Boolean(b.submittedAt)) - Number(Boolean(a.submittedAt));
      if (unsubmittedLast) return unsubmittedLast;
      return (sort === "score-desc" ? b.score - a.score : a.score - b.score) || a.studentName.localeCompare(b.studentName, "ko");
    });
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
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><TriangleAlert className="size-4 text-streak" /> 첫 시도 정답률이 낮은 단어</div>
          {accuracy.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">아직 문제별 기록이 없어요.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {accuracy.slice(0, 5).map((item) => (
                <li key={item.word.id} className="rounded-full bg-streak-soft px-3 py-1 text-sm">
                  <b lang="en" className="font-en">{item.word.word}</b> <span className="text-muted-foreground">{item.percent}%</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-3xl border bg-card shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="px-2 font-bold">학생별 결과</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="학생 이름 검색" aria-label="학생 검색" className="h-10 rounded-2xl border-0 bg-muted pl-11 shadow-none" />
            </div>
            <Select value={sort} onValueChange={(value) => setSort(value as ResultSort)}>
              <SelectTrigger aria-label="학생 결과 정렬" className="h-10 rounded-2xl border-0 bg-muted sm:w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="score-desc">점수 높은 순</SelectItem>
                <SelectItem value="score-asc">점수 낮은 순</SelectItem>
                <SelectItem value="name">이름 가나다순</SelectItem>
                <SelectItem value="recent">최근 제출순</SelectItem>
              </SelectContent>
            </Select>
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

      <section className="mt-8 rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
        <h2 className="font-bold">단어별 첫 시도 정답률</h2>
        <p className="mt-1 text-sm text-muted-foreground">원형을 먼저 입력한 경우도 첫 시도 오답으로 계산해요.</p>
        {accuracy.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">학생이 새 퀴즈를 제출하면 단어별 정답률이 보여요.</p>
        ) : (
          <ol className="mt-5 space-y-4">
            {accuracy.map((item) => (
              <li key={item.word.id} className="grid gap-2 sm:grid-cols-[140px_1fr_110px] sm:items-center">
                <div><b lang="en" className="font-en">{item.word.word}</b><span className="ml-2 text-sm text-muted-foreground">{item.word.meaning}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", item.percent === 100 ? "bg-success" : item.percent < 50 ? "bg-streak" : "bg-primary")} style={{ width: `${item.percent}%` }} />
                </div>
                <span className="text-sm font-semibold sm:text-right">{item.percent}% <span className="font-normal text-muted-foreground">({item.correct}/{item.attempts})</span></span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
