import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CheckCheck, Library, Plus, Trash2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EMPTY_FILTER, FilterBar, matchesFilter } from "@/components/app/filter-bar";
import { HighlightedSentence } from "@/components/app/highlighted-sentence";
import { LevelTag, SourceBadge, StatusBadge } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { ApproveButtons } from "@/components/app/sentence-actions";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { addTextbookSentences, deleteBankSentence, sentenceBankQuery, setLinkStatus } from "@/lib/catalog";
import { GRADES, gradeLabel } from "@/lib/labels";
import { describeErrors, parseSentenceLines } from "@/lib/paste-parse";
import type { Grade, SentenceStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/teacher/sentences")({
  head: () => ({
    meta: [
      { title: "문장 은행 — 문장단어 교사" },
      { name: "description", content: "모든 세트의 교과서 문장과 AI 예문을 한곳에서 검색하고 승인하세요." },
      { property: "og:title", content: "문장 은행 — 문장단어 교사" },
      { property: "og:description", content: "교과서 문장과 AI 예문을 한곳에서 관리하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SentenceBank,
});

const STATUS_TABS: { value: "all" | SentenceStatus | "unlinked"; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "pending", label: "승인 대기" },
  { value: "approved", label: "승인됨" },
  { value: "rejected", label: "거절됨" },
  { value: "unlinked", label: "연결 없음" },
];

function SentenceBank() {
  const queryClient = useQueryClient();
  const query = useQuery(sentenceBankQuery());
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [source, setSource] = useState<"all" | "textbook" | "ai">("all");
  const [status, setStatus] = useState<(typeof STATUS_TABS)[number]["value"]>("all");

  const base = useMemo(
    () =>
      (query.data ?? []).filter(
        (r) => matchesFilter(filter, { grade: r.grade, unit: r.unit ?? 0 }, [r.text, r.translation, r.link?.word.word ?? "", r.link?.word.meaning ?? ""]) && (source === "all" || r.source === source),
      ),
    [query.data, filter, source],
  );
  const statusOf = (r: (typeof base)[number]) => r.link?.status ?? "unlinked";
  const rows = base.filter((r) => status === "all" || statusOf(r) === status);
  const visiblePending = rows.filter((r) => r.link?.status === "pending");

  const approveAll = useMutation({
    mutationFn: () => setLinkStatus(visiblePending.map((r) => r.id), "approved"),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["catalog"] }); toast.success(`${visiblePending.length}개 연결을 승인했어요.`); },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteBankSentence(id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["catalog"] }); toast.success("문장을 지웠어요."); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader
        title="문장 은행"
        description="교과서 문장을 붙여넣으면 세트의 단어와 글자가 일치하는 문장을 자동으로 연결해요. AI 예문은 승인해야 학생에게 보여요."
        actions={visiblePending.length > 0 ? (
          <Button onClick={() => approveAll.mutate()} disabled={approveAll.isPending}><CheckCheck /> 보이는 대기 문장 {visiblePending.length}개 승인</Button>
        ) : undefined}
      />
      <AddSentencesForm />
      <div className="mt-8">
        <FilterBar value={filter} onChange={setFilter} placeholder="문장, 단어, 뜻으로 검색">
          <Select value={source} onValueChange={(v) => setSource(v as typeof source)}>
            <SelectTrigger className="col-span-2 h-11 rounded-2xl md:w-32" aria-label="출처"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 출처</SelectItem>
              <SelectItem value="textbook">교과서</SelectItem>
              <SelectItem value="ai">AI 생성</SelectItem>
            </SelectContent>
          </Select>
        </FilterBar>
      </div>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="승인 상태">
        {STATUS_TABS.map((t) => {
          const count = t.value === "all" ? base.length : base.filter((r) => statusOf(r) === t.value).length;
          return (
            <button key={t.value} role="tab" aria-selected={status === t.value} onClick={() => setStatus(t.value)}
              className={cn("flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors", status === t.value ? "bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground")}>
              {t.label}
              <span className={cn("rounded-full px-2 text-xs", status === t.value ? "bg-background/20" : "bg-muted", t.value === "pending" && count > 0 && status !== t.value && "bg-warning-soft text-warning")}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {query.isPending ? (
          <LoadingState rows={4} />
        ) : query.isError ? (
          <ErrorState title="문장을 불러오지 못했어요" onRetry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState icon={<Library className="size-7" />} title="문장 은행이 비어 있어요" description="위 칸에 '단원|문장|해석' 형식으로 교과서 문장을 붙여넣어 등록해 보세요." action={<Button asChild variant="outline"><Link to="/teacher/sets">단어 세트로 가기</Link></Button>} />
        ) : rows.length === 0 ? (
          <EmptyState title="조건에 맞는 문장이 없어요" action={<Button variant="outline" onClick={() => { setFilter(EMPTY_FILTER); setSource("all"); setStatus("all"); }}>필터 초기화</Button>} />
        ) : (
          <div className="overflow-hidden rounded-3xl border bg-card shadow-[var(--shadow-soft)]">
            <div className="hidden grid-cols-[minmax(0,1fr)_140px_150px_110px_190px] gap-4 border-b bg-muted/50 px-6 py-3 text-xs font-semibold text-muted-foreground lg:grid">
              <span>문장</span><span>단어</span><span>세트</span><span>상태</span><span className="text-right">관리</span>
            </div>
            <ul className="divide-y">
              {rows.map((r) => (
                <li key={r.id} className={cn("grid gap-3 px-6 py-5 lg:grid-cols-[minmax(0,1fr)_140px_150px_110px_190px] lg:items-center lg:gap-4", r.link?.status === "pending" && "bg-warning-soft/30")}>
                  <div className="min-w-0">
                    <SourceBadge source={r.source} unit={r.unit} />
                    {r.link ? <HighlightedSentence text={r.text} form={r.link.answerForm} className="mt-2 text-base" /> : <p lang="en" className="font-en mt-2 text-base">{r.text}</p>}
                    {r.translation && <p className="text-sm text-muted-foreground">{r.translation}</p>}
                  </div>
                  <div>
                    {r.link ? (<><div lang="en" className="font-en font-bold">{r.link.word.word}</div><div className="text-xs text-muted-foreground">{r.link.word.meaning}</div></>) : <span className="text-xs text-muted-foreground">연결된 단어 없음</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:block">
                    {r.link ? (<><LevelTag grade={r.link.set.grade} unit={r.link.set.unit} /><Link to="/teacher/sets/$setId" params={{ setId: r.link.set.id }} className="mt-1 block truncate text-xs text-muted-foreground hover:text-primary">{r.link.set.title}</Link></>) : <span className="text-xs text-muted-foreground">{gradeLabel(r.grade)}</span>}
                  </div>
                  <div>{r.link ? <StatusBadge status={r.link.status} /> : <span className="text-xs text-muted-foreground">—</span>}</div>
                  <div className="flex items-center gap-2 lg:justify-end">
                    {r.link && <ApproveButtons sentence={r.link} />}
                    <Button variant="ghost" size="sm" aria-label="문장 삭제" disabled={remove.isPending} onClick={() => remove.mutate(r.sentenceId)}><Trash2 /></Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}

function AddSentencesForm() {
  const queryClient = useQueryClient();
  const [raw, setRaw] = useState("");
  const [grade, setGrade] = useState("1");
  const [errors, setErrors] = useState<string[]>([]);
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = parseSentenceLines(raw);
      if (parsed.items.length === 0) return { added: 0, linked: 0, errors: parsed.errors };
      return { ...(await addTextbookSentences(Number(grade) as Grade, parsed.items)), errors: parsed.errors };
    },
    onSuccess: (r) => {
      setErrors(describeErrors(r.errors));
      if (r.added > 0) {
        void queryClient.invalidateQueries({ queryKey: ["catalog"] });
        toast.success(`교과서 문장 ${r.added}개를 등록했어요.`, { description: r.linked ? `단어 ${r.linked}곳과 자동 연결했어요.` : "글자가 일치하는 단어가 아직 없어요." });
        setRaw(r.errors.length ? raw.split(/\r?\n/).filter((_, i) => r.errors.some((e) => e.line === i + 1)).join("\n") : "");
      } else if (r.errors.length === 0) toast.error("등록할 문장을 붙여넣어 주세요.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "문장을 저장하지 못했어요."),
  });

  return (
    <section className="rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-bold">교과서 문장 등록</h2>
          <p className="mt-1 text-xs text-muted-foreground">한 줄에 하나씩 '단원|문장|해석' 형식으로 붙여넣어요. 해석은 비워도 돼요. 출처는 '교과서'로 저장돼요.</p>
        </div>
        <Select value={grade} onValueChange={setGrade}>
          <SelectTrigger className="h-10 w-28 rounded-xl" aria-label="학년"><SelectValue /></SelectTrigger>
          <SelectContent>{GRADES.map((g) => <SelectItem key={g} value={String(g)}>{gradeLabel(g)}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Label htmlFor="bulk-sentences" className="sr-only">교과서 문장 목록</Label>
      <Textarea id="bulk-sentences" lang="en" value={raw} onChange={(e) => setRaw(e.target.value)} rows={5} placeholder={"3|I decided to join the club.|나는 동아리에 가입하기로 했다.\n3|We should protect the planet.|우리는 지구를 보호해야 한다."} className="mt-4 rounded-xl font-mono text-sm" />
      {errors.length > 0 && (
        <div role="alert" className="mt-3 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
          <p className="font-semibold">형식이 틀린 줄은 빼고 등록했어요. 고쳐서 다시 등록해 주세요.</p>
          <ul className="mt-1 list-disc pl-4">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <div className="mt-3 flex justify-end">
        <Button disabled={mutation.isPending || !raw.trim()} onClick={() => mutation.mutate()}><Plus /> {mutation.isPending ? "등록하는 중…" : "등록"}</Button>
      </div>
    </section>
  );
}
