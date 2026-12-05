import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { BookOpen, Clock, Layers, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_FILTER, FilterBar, matchesFilter } from "@/components/app/filter-bar";
import { LevelTag } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { GRADES, UNITS, gradeLabel, unitLabel } from "@/lib/labels";
import { createSet, teacherSetsQuery } from "@/lib/catalog";
import type { Grade } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/teacher/sets/")({
  head: () => ({
    meta: [
      { title: "단어 세트 — 문장단어 교사" },
      { name: "description", content: "학년·단원별 단어 세트를 관리하세요." },
      { property: "og:title", content: "단어 세트 — 문장단어 교사" },
      { property: "og:description", content: "학년·단원별 단어 세트를 관리하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SetsPage,
});

function SetsPage() {
  const query = useQuery(teacherSetsQuery());
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const filtered = useMemo(
    () => (query.data ?? []).filter((s) => matchesFilter(filter, s, [s.title, s.description])),
    [query.data, filter],
  );

  return (
    <>
      <PageHeader title="단어 세트" description="단원별로 단어를 묶고, 단어마다 교과서 문장과 예문을 연결해요." actions={<NewSetDialog />} />
      <FilterBar value={filter} onChange={setFilter} placeholder="세트 이름으로 검색" />
      <div className="mt-6">
        {query.isPending ? (
          <LoadingState rows={3} />
        ) : query.isError ? (
          <ErrorState title="단어 세트를 불러오지 못했어요" onRetry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState icon={<Layers className="size-7" />} title="아직 단어 세트가 없어요" description="첫 세트를 만들고 교과서 단원의 단어를 넣어 보세요." action={<NewSetDialog />} />
        ) : filtered.length === 0 ? (
          <EmptyState title="조건에 맞는 세트가 없어요" description="검색어나 학년·단원을 바꿔 보세요." action={<Button variant="outline" onClick={() => setFilter(EMPTY_FILTER)}>필터 초기화</Button>} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((s) => (
              <Link
                key={s.id}
                to="/teacher/sets/$setId"
                params={{ setId: s.id }}
                className="group flex flex-col rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <LevelTag grade={s.grade} unit={s.unit} />
                  {s.pendingCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-bold text-warning">
                      <Clock className="size-3.5" /> 승인 대기 {s.pendingCount}
                    </span>
                  )}
                </div>
                <h2 lang="en" className="font-en mt-4 text-xl font-bold group-hover:text-primary">{s.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
                <div className="mt-6 grid grid-cols-3 gap-2 border-t pt-4 text-center">
                  <Stat label="단어" value={s.wordCount} />
                  <Stat label="교과서 문장" value={s.textbookCount} icon={<BookOpen className="size-3.5 text-textbook" />} />
                  <Stat label="AI 예문" value={s.aiCount} icon={<Sparkles className="size-3.5 text-ai" />} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-center gap-1 text-xl font-extrabold">
        {icon}
        {value}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function NewSetDialog() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState("1");
  const [unit, setUnit] = useState("1");
  const [description, setDescription] = useState("");

  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!title.trim()) return void toast.error("세트 이름을 입력해 주세요.");
    if (title.trim().length > 100) return void toast.error("세트 이름은 100자 이내로 입력해 주세요.");
    setBusy(true);
    let id: string;
    try {
      id = await createSet({ title: title.trim(), grade: Number(grade) as Grade, unit: Number(unit), description: description.trim().slice(0, 500) });
    } catch (e) {
      setBusy(false);
      return void toast.error(e instanceof Error ? e.message : "세트를 만들지 못했어요.");
    }
    setBusy(false);
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
    toast.success("세트를 만들었어요.");
    setOpen(false);
    setTitle("");
    setDescription("");
    void navigate({ to: "/teacher/sets/$setId", params: { setId: id } });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> 새 세트
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>새 단어 세트</DialogTitle>
          <DialogDescription>교과서 단원에 맞춰 세트를 만들어요.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="set-title">세트 이름</Label>
            <Input id="set-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lesson 6 · Our Planet" className="h-11 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>학년</Label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{GRADES.map((g) => <SelectItem key={g} value={String(g)}>{gradeLabel(g)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>단원</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{UNITS.map((u) => <SelectItem key={u} value={String(u)}>{unitLabel(u)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-desc">설명 (선택)</Label>
            <Textarea id="set-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>취소</Button>
          <Button onClick={() => void submit()} disabled={busy}>{busy ? "만드는 중…" : "만들기"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
