import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, EyeOff, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HighlightedSentence } from "@/components/app/highlighted-sentence";
import { LevelTag, SourceBadge, StatusBadge } from "@/components/app/labels";
import { PageHeader } from "@/components/app/page-header";
import { AllowedGrammar } from "@/components/app/allowed-grammar";
import { ApproveButtons } from "@/components/app/sentence-actions";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { partOfSpeechLabel } from "@/lib/labels";
import { describeErrors, parseWordLines } from "@/lib/paste-parse";
import type { Sentence, WordSet } from "@/lib/types";
import { addWords, deleteLink, deleteWord, teacherSetDetailQuery, type SetDetail } from "@/lib/catalog";
import { AIExampleEditor, AIExampleGenerator } from "@/components/app/ai-examples";
import { BackSection, FormsSection, GrammarBadges } from "@/components/app/word-back";
import { allowedGrammarQuery, type AllowedGrammar as AllowedGrammarData } from "@/lib/grammar";
import { NewHomeworkDialog } from "@/components/app/assign-homework";
import { SentenceFinder } from "@/components/app/sentence-finder";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/teacher/sets/$setId")({
  head: () => ({
    meta: [
      { title: "세트 상세 — 문콩 교사" },
      { name: "description", content: "단어 목록과 단어별 교과서 문장·AI 예문을 관리하세요." },
      { property: "og:title", content: "세트 상세 — 문콩 교사" },
      { property: "og:description", content: "단어 목록과 단어별 연결 문장을 관리하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SetDetailPage,
});

type WordFilter = "all" | "pending" | "no-sentence";

function SetDetailPage() {
  const { setId } = Route.useParams();
  const query = useQuery(teacherSetDetailQuery(setId));
  const [q, setQ] = useState("");
  const [wf, setWf] = useState<WordFilter>("all");

  const words = useMemo(() => {
    const list = query.data?.words ?? [];
    const needle = q.trim().toLowerCase();
    return list.filter((w) => {
      if (needle && !w.word.toLowerCase().includes(needle) && !w.meaning.includes(needle)) return false;
      if (wf === "pending") return w.sentences.some((s) => s.status === "pending");
      if (wf === "no-sentence") return !w.sentences.some((s) => s.status === "approved");
      return true;
    });
  }, [query.data, q, wf]);

  const back = (
    <Link to="/teacher/sets" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> 단어 세트
    </Link>
  );

  if (query.isPending) return <><div className="mb-6">{back}</div><LoadingState rows={4} /></>;
  if (query.isError) return <><div className="mb-6">{back}</div><ErrorState title="세트를 불러오지 못했어요" onRetry={() => void query.refetch()} /></>;
  if (!query.data) return <><div className="mb-6">{back}</div><EmptyState title="세트를 찾을 수 없어요" description="삭제되었거나 주소가 잘못되었어요." action={<Button asChild variant="outline"><Link to="/teacher/sets">목록으로</Link></Button>} /></>;

  const { set } = query.data;
  const all = query.data.words;
  const pending = all.reduce((n, w) => n + w.sentences.filter((s) => s.status === "pending").length, 0);

  return (
    <>
      <PageHeader
        eyebrow={<div className="flex items-center gap-3">{back}<LevelTag grade={set.grade} unit={set.unit} /></div>}
        title={set.title}
        description={set.description}
        actions={<NewHomeworkDialog fixedSetId={set.id} defaultTitle={`${set.title} 숙제`} />}
      />
      <AllowedGrammar setId={set.id} />

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="flex flex-col gap-3 rounded-3xl border bg-card p-3 shadow-[var(--shadow-soft)] sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="단어나 뜻으로 검색" aria-label="단어 검색" className="h-11 rounded-2xl border-0 bg-muted pl-11 shadow-none" />
            </div>
            <Select value={wf} onValueChange={(v) => setWf(v as WordFilter)}>
              <SelectTrigger className="h-11 rounded-2xl sm:w-44" aria-label="문장 상태"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">모든 단어</SelectItem>
                <SelectItem value="pending">승인 대기 있음</SelectItem>
                <SelectItem value="no-sentence">공개 문장 없음</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="mt-6 space-y-5">
            {all.length === 0 ? (
              <EmptyState title="아직 단어가 없어요" description="오른쪽에 '단어,뜻,품사' 형식으로 여러 줄을 붙여넣어 한 번에 등록하세요." />
            ) : words.length === 0 ? (
              <EmptyState title="조건에 맞는 단어가 없어요" action={<Button variant="outline" onClick={() => { setQ(""); setWf("all"); }}>필터 초기화</Button>} />
            ) : (
              words.map((w) => <WordCard key={w.id} word={w} grade={set.grade} />)
            )}
          </div>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div><div className="text-3xl font-extrabold">{all.length}</div><div className="text-xs text-muted-foreground">단어</div></div>
              <div><div className="text-3xl font-extrabold text-warning">{pending}</div><div className="text-xs text-muted-foreground">승인 대기</div></div>
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-muted p-3 text-xs text-muted-foreground">
              <EyeOff className="mt-0.5 size-4 shrink-0" /> AI 예문은 승인하기 전까지 학생에게 보이지 않아요.
            </p>
          </div>
          <AddWordForm set={set} />
        </aside>
      </div>
    </>
  );
}

const METHOD_LABEL: Record<string, string> = { exact: "글자 일치", semantic: "의미 검색", ai: "AI 예문" };

function WordCard({ word, grade }: { word: SetDetail["words"][number]; grade: WordSet["grade"] }) {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["catalog"] });
  const onError = (e: Error) => toast.error(e.message);
  const removeWord = useMutation({ mutationFn: () => deleteWord(word.id), onSuccess: () => { refresh(); toast.success("단어를 지웠어요."); }, onError });
  const removeLink = useMutation({ mutationFn: (id: string) => deleteLink(id), onSuccess: refresh, onError });

  const allowed = useQuery(allowedGrammarQuery(word.setId));
  const textbookLinks = word.sentences.filter((s) => s.source === "textbook");
  const usageLinks = word.sentences.filter((s) => s.source === "ai");
  return (
    <article className="rounded-3xl border bg-card p-4 sm:p-6 shadow-[var(--shadow-soft)]">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 lang="en" className="font-en text-2xl font-bold">{word.word}</h2>
            {word.partOfSpeech && <span className="text-xs font-semibold text-muted-foreground">{partOfSpeechLabel(word.partOfSpeech)}</span>}
          </div>
          <p className="mt-1 text-muted-foreground">{word.meaning}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label={`${word.word} 삭제`} disabled={removeWord.isPending} onClick={() => removeWord.mutate()}>
          <Trash2 />
        </Button>
      </header>

      <div className="mt-5 space-y-3">
        <BackSection title="교과서 문장" count={textbookLinks.length}>
          {textbookLinks.length === 0 ? (
            <p className="text-sm text-muted-foreground">연결된 교과서 문장이 없어요. 문장 은행에 이 단어가 들어간 교과서 문장을 등록하면 자동으로 연결돼요.</p>
          ) : <ul className="space-y-3">{textbookLinks.map((s) => <LinkItem key={s.id} s={s} setGrade={grade} allowed={allowed.data} onDelete={() => removeLink.mutate(s.id)} />)}</ul>}
        </BackSection>
        {usageLinks.length > 0 && (
          <BackSection title="다른 쓰임" count={usageLinks.length}>
            <p className="text-xs text-muted-foreground">학생에게는 승인된 예문 중 최대 3개가 보여요.</p>
            <ul className="space-y-3">{usageLinks.map((s) => <LinkItem key={s.id} s={s} setGrade={grade} allowed={allowed.data} onDelete={() => removeLink.mutate(s.id)} />)}</ul>
          </BackSection>
        )}
        <FormsSection word={word.word} partOfSpeech={word.partOfSpeech} allowedKinds={allowed.data?.kinds} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <SentenceFinder word={word} />
        <Button asChild variant="outline" size="sm">
          <Link to="/teacher/sentences"><BookOpen /> 문장 은행에서 교과서 문장 등록</Link>
        </Button>
        <AIExampleGenerator word={word} grade={grade} />
      </div>
    </article>
  );
}

function LinkItem({ s, onDelete, setGrade, allowed }: { s: Sentence; onDelete: () => void; setGrade: number; allowed: AllowedGrammarData | undefined }) {
  return (
    <li className={cn("rounded-2xl border p-4", s.status === "pending" && "border-warning/40 bg-warning-soft/40", s.status === "rejected" && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge source={s.source} unit={s.unit} />
        <StatusBadge status={s.status} />
        {s.method && <span className="text-xs text-muted-foreground">{METHOD_LABEL[s.method]} · 점수 {Math.round((s.score ?? 0) * 100)}</span>}
      </div>
      <HighlightedSentence text={s.text} form={s.answerForm} className="mt-3" />
      <GrammarBadges tags={s.grammarTags} allowed={allowed} setGrade={setGrade} />
      {s.translation && <p className="mt-1 text-sm text-muted-foreground">{s.translation}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">문장 속 형태: <b lang="en" className="font-en text-foreground">{s.answerForm}</b></span>
        <div className="flex items-center gap-2">
          <AIExampleEditor sentence={s} />
          <ApproveButtons sentence={s} />
          <Button variant="ghost" size="sm" aria-label="연결 삭제" onClick={onDelete}><Trash2 /></Button>
        </div>
      </div>
    </li>
  );
}

function AddWordForm({ set }: { set: WordSet }) {
  const queryClient = useQueryClient();
  const [raw, setRaw] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = parseWordLines(raw);
      if (parsed.items.length === 0) return { added: 0, linked: 0, errors: parsed.errors };
      const r = await addWords(set, parsed.items);
      return { ...r, errors: parsed.errors };
    },
    onSuccess: (r) => {
      setErrors(describeErrors(r.errors));
      if (r.added > 0) {
        void queryClient.invalidateQueries({ queryKey: ["catalog"] });
        toast.success(`단어 ${r.added}개를 등록했어요.`, { description: r.linked ? `문장 은행의 문장 ${r.linked}개와 자동 연결했어요.` : undefined });
        setRaw(r.errors.length ? raw.split(/\r?\n/).filter((_, i) => r.errors.some((e) => e.line === i + 1)).join("\n") : "");
      } else if (r.errors.length === 0) toast.error("등록할 단어를 붙여넣어 주세요.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "단어를 저장하지 못했어요."),
  });

  return (
    <div className="rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
      <h3 className="flex items-center gap-2 font-bold"><Sparkles className="size-4 text-primary" /> 단어 한 번에 등록</h3>
      <p className="mt-1 text-xs text-muted-foreground">한 줄에 하나씩 '단어,뜻,품사' 형식으로 붙여넣어요. 품사는 비워도 돼요.</p>
      <div className="mt-4 space-y-3">
        <Label htmlFor="bulk-words" className="sr-only">단어 목록</Label>
        <Textarea id="bulk-words" lang="en" value={raw} onChange={(e) => setRaw(e.target.value)} rows={7} placeholder={"decide,결정하다,v\nplanet,행성,n\nprotect,보호하다,동사"} className="rounded-xl font-mono text-sm" />
        {errors.length > 0 && (
          <div role="alert" className="rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
            <p className="font-semibold">형식이 틀린 줄은 빼고 등록했어요. 고쳐서 다시 등록해 주세요.</p>
            <ul className="mt-1 list-disc pl-4">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
          </div>
        )}
        <Button className="w-full" disabled={mutation.isPending || !raw.trim()} onClick={() => mutation.mutate()}>
          <Plus /> {mutation.isPending ? "등록하는 중…" : "등록"}
        </Button>
      </div>
    </div>
  );
}
