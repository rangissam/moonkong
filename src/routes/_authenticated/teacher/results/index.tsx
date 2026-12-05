import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BarChart3, CalendarDays, ChevronRight, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EMPTY_FILTER, FilterBar, matchesFilter } from "@/components/app/filter-bar";
import { LevelTag } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { ProgressRing } from "@/components/app/progress-ring";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { formatDate } from "@/lib/labels";
import { teacherSetsQuery } from "@/lib/catalog";
import { createHomework, homeworkKeys, teacherClassesQuery, teacherHomeworksQuery } from "@/lib/homeworks";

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

function NewHomeworkDialog() {
  const queryClient = useQueryClient();
  const classes = useQuery(teacherClassesQuery());
  const sets = useQuery(teacherSetsQuery());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState("");
  const [setId, setSetId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);

  const classRows = classes.data ?? [];
  const setRows = sets.data ?? [];
  const chosenClass = classId || classRows[0]?.id || "";
  const chosenSet = setId || setRows[0]?.id || "";
  const ready = classRows.length > 0 && setRows.length > 0;

  async function submit() {
    if (!title.trim()) return void toast.error("숙제 이름을 입력해 주세요.");
    setBusy(true);
    try {
      await createHomework({ title: title.trim(), classId: chosenClass, setId: chosenSet, dueDate });
    } catch (e) {
      setBusy(false);
      return void toast.error(e instanceof Error ? e.message : "숙제를 내지 못했어요.");
    }
    setBusy(false);
    void queryClient.invalidateQueries({ queryKey: homeworkKeys.all });
    toast.success("숙제를 냈어요. 학생 화면에 바로 보여요.");
    setOpen(false);
    setTitle("");
    setDueDate("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> 숙제 내기
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>숙제 내기</DialogTitle>
          <DialogDescription>반과 단어 세트를 고르면 학생 화면에 숙제가 바로 보여요.</DialogDescription>
        </DialogHeader>
        {classes.isPending || sets.isPending ? (
          <LoadingState rows={2} />
        ) : !ready ? (
          <div className="rounded-2xl bg-muted/60 p-5 text-sm">
            <p className="font-bold">먼저 준비할 게 있어요</p>
            <ul className="mt-2 space-y-1 text-muted-foreground">
              {classRows.length === 0 && <li>· 반을 만들고 참여 코드를 학생에게 알려 주세요.</li>}
              {setRows.length === 0 && <li>· 단어 세트를 만들고 단어를 넣어 주세요.</li>}
            </ul>
            <div className="mt-4 flex gap-2">
              {classRows.length === 0 && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/teacher/classes">반 만들기</Link>
                </Button>
              )}
              {setRows.length === 0 && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/teacher/sets">세트 만들기</Link>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hw-title">숙제 이름</Label>
              <Input id="hw-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="1단원 단어 숙제" className="h-11 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>반</Label>
                <Select value={chosenClass} onValueChange={setClassId}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {classRows.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="hw-due">마감일 (선택)</Label>
                <Input id="hw-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>단어 세트</Label>
              <Select value={chosenSet} onValueChange={setSetId}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {setRows.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.title} · {s.wordCount}단어
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !ready}>
            {busy ? "내는 중…" : "숙제 내기"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
