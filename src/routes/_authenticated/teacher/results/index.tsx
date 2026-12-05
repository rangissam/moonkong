import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BarChart3, CalendarDays, ChevronRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EMPTY_FILTER, FilterBar, matchesFilter } from "@/components/app/filter-bar";
import { LevelTag } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { ProgressRing } from "@/components/app/progress-ring";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { formatDate } from "@/lib/labels";
import { teacherHomeworksQuery } from "@/lib/homeworks";
import { NewHomeworkDialog } from "@/components/app/assign-homework";

export const Route = createFileRoute("/_authenticated/teacher/results/")({
  head: () => ({
    meta: [
      { title: "숙제 결과 — 문장단어 교사" },
      { name: "description", content: "반별 문장 빈칸 숙제의 제출률과 평균 점수를 확인하세요." },
      { property: "og:title", content: "숙제 결과 — 문장단어 교사" },
      { property: "og:description", content: "반별 숙제 제출률과 평균 점수를 확인하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const query = useQuery(teacherHomeworksQuery());
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const rows = useMemo(
    () => (query.data ?? []).filter((h) => matchesFilter(filter, h.set, [h.title, h.className, h.set.title])),
    [query.data, filter],
  );

  return (
    <>
      <PageHeader title="숙제 결과" description="반마다 낸 문장 빈칸 숙제의 제출률과 점수를 봐요." actions={<NewHomeworkDialog />} />
      <FilterBar value={filter} onChange={setFilter} placeholder="숙제, 반, 세트 이름으로 검색" />
      <div className="mt-6">
        {query.isPending ? (
          <LoadingState rows={3} />
        ) : query.isError ? (
          <ErrorState title="숙제 결과를 불러오지 못했어요" onRetry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState icon={<BarChart3 className="size-7" />} title="아직 낸 숙제가 없어요" description="단어 세트를 반에 내면 학생들의 결과가 여기에 모여요." action={<NewHomeworkDialog />} />
        ) : rows.length === 0 ? (
          <EmptyState title="조건에 맞는 숙제가 없어요" action={<Button variant="outline" onClick={() => setFilter(EMPTY_FILTER)}>필터 초기화</Button>} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {rows.map((h) => (
              <Link
                key={h.id}
                to="/teacher/results/$homeworkId"
                params={{ homeworkId: h.id }}
                className="group flex items-center gap-6 rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 hover:border-primary/40"
              >
                <ProgressRing value={h.submittedCount} max={h.studentCount} size={92} label={`제출 ${h.submittedCount}/${h.studentCount}`}>
                  <span className="text-lg font-extrabold">{h.submittedCount}<span className="text-sm text-muted-foreground">/{h.studentCount}</span></span>
                  <span className="text-[10px] text-muted-foreground">제출</span>
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <LevelTag grade={h.set.grade} unit={h.set.unit} />
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground"><Users className="size-3.5" />{h.className}</span>
                  </div>
                  <h2 className="mt-2 truncate text-lg font-bold group-hover:text-primary">{h.title}</h2>
                  <p lang="en" className="font-en truncate text-sm text-muted-foreground">{h.set.title}</p>
                  <div className="mt-3 flex items-center gap-4 text-sm">
                    <span className="inline-flex items-center gap-1 text-muted-foreground"><CalendarDays className="size-4" /> {h.dueDate ? `${formatDate(h.dueDate)}까지` : "기한 없음"}</span>
                    <span className="font-semibold">평균 {h.averagePercent}점</span>
                  </div>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
