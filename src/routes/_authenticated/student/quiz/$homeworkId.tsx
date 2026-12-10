import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ChevronRight, Keyboard, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SourceBadge } from "@/components/app/labels";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { letterHint } from "@/lib/blank";
import { homeworkKeys } from "@/lib/homeworks";
import { type QuizItem } from "@/lib/quiz";
import { secureQuizQuery, sendQuizAction, finishQuizAttempt } from "@/lib/secure-learning";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/student/quiz/$homeworkId")({
  head: () => ({
    meta: [
      { title: "문장 빈칸 퀴즈 — 문콩" },
      { name: "description", content: "교과서 문장 속 빈칸에 알맞은 형태를 직접 입력해요. 필요하면 보기 힌트를 열 수 있어요." },
      { property: "og:title", content: "문장 빈칸 퀴즈 — 문콩" },
      { property: "og:description", content: "문장에 맞는 단어 형태를 직접 입력하고, 원형을 쓰면 한 번 더 생각해 봐요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizPage,
});

type Phase = "first" | "review-intro" | "review";
type FirstFeedback = "correct" | "wrong" | "base-form" | null;

function Blank({ value, state }: { value?: string | undefined; state?: "correct" | "wrong" | null | undefined }) {
  return (
    <span
      className={cn(
        "mx-1 inline-block min-w-20 rounded-lg border-b-4 px-2 text-center align-baseline",
        state === "correct" && "border-success bg-success-soft text-success",
        state === "wrong" && "border-destructive bg-destructive/10 text-destructive",
        !state && "border-highlight bg-highlight/30 text-muted-foreground",
      )}
    >
      {value || "?"}
    </span>
  );
}

function SentenceCard({ item, fill, state, showTranslation }: { item: QuizItem; fill?: string | undefined; state?: "correct" | "wrong" | null | undefined; showTranslation: boolean }) {
  return (
    <div className="rounded-[2rem] border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
      <SourceBadge source={item.source} unit={item.unit} />
      <p lang="en" className="font-en mt-5 text-2xl leading-relaxed sm:text-3xl">
        {item.before}
        <Blank value={fill} state={state ?? null} />
        {item.after}
      </p>
      {showTranslation && item.translation && <p className="mt-4 text-muted-foreground">{item.translation}</p>}
    </div>
  );
}

function QuizPage() {
  const { homeworkId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({ ...secureQuizQuery(homeworkId), staleTime: Infinity, refetchOnWindowFocus: false });
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [hintChoices, setHintChoices] = useState<Record<string, string[]>>({});
  const items: QuizItem[] = (query.data?.items ?? []).map((i) => ({ ...i, answer: revealed[i.id] ?? "", choices: hintChoices[i.id] ?? [] }));

  const [saving, setSaving] = useState(false);
  const [phase, setPhase] = useState<Phase>("first");
  const [index, setIndex] = useState(0);

  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<FirstFeedback>(null);

  const [showHints, setShowHints] = useState(false);

  // 오답 타이핑 복습
  const [rIndex, setRIndex] = useState(0);
  const [checked, setChecked] = useState<null | boolean>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const actionMutation = useMutation({ mutationFn: sendQuizAction });
  const busy = saving || actionMutation.isPending;

  const back = (
    <Link to="/student" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground">
      <ArrowLeft className="size-4" /> 그만하기
    </Link>
  );

  if (query.isPending) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><LoadingState rows={2} /></div>;
  if (query.isError) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><ErrorState title="퀴즈를 불러오지 못했어요" onRetry={() => void query.refetch()} /></div>;
  if (!query.data) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><EmptyState title="숙제를 찾을 수 없어요" action={<Button asChild variant="outline"><Link to="/student">내 숙제로</Link></Button>} /></div>;
  if (items.length === 0)
    return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><EmptyState title="풀 수 있는 문장이 아직 없어요" description="선생님이 문장을 공개하면 퀴즈가 열려요." /></div>;

  const wrongItems = items.filter((i) => wrongIds.includes(i.id));

  async function finish() {
    if (saving) return;
    setSaving(true);
    try {
      if (!query.data) return;
      await finishQuizAttempt(query.data.attemptId);
      queryClient.removeQueries({ queryKey: ['homework', 'secure-quiz', homeworkId] });
      void queryClient.invalidateQueries({ queryKey: homeworkKeys.all });
      void navigate({ to: "/student/result/$homeworkId", params: { homeworkId }, replace: true });
    } catch {
      toast.error("결과를 저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  if (phase === "first") {
    const item = items[index];
    if (!item) return null;
    const answered = feedback === "correct" || feedback === "wrong";

    const resetFirstQuestion = () => {
      setTyped("");
      setFeedback(null);
      setShowHints(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    };

    const next = () => {
      if (index < items.length - 1) {
        setIndex(index + 1);
        resetFirstQuestion();
        return;
      }
      if (wrongIds.length === 0) {
        void finish();
        return;
      }
      setPhase("review-intro");
    };

    const submitFirst = async (e: FormEvent) => {
      e.preventDefault();
      if (busy) return;
      if (answered) { next(); return; }
      if (!typed.trim() || !query.data) return;
      try {
        const response = await actionMutation.mutateAsync({ attemptId: query.data.attemptId, questionId: item.id, action: 'answer', answer: typed, requestId: crypto.randomUUID() });
        if (response.grade === 'base-form') {
          setFeedback('base-form');
          inputRef.current?.focus(); inputRef.current?.select();
          return;
        }
        if (!response.record || response.correctAnswer === undefined) throw new Error('답안 기록을 확인하지 못했어요.');
        const correctAnswer = response.correctAnswer;
        setRevealed(current => ({ ...current, [item.id]: correctAnswer }));
        const correct = response.record.finalCorrect;
        setFeedback(correct ? 'correct' : 'wrong');
        if (!correct) setWrongIds(current => [...new Set([...current,item.id])]);
      } catch (error) { toast.error(error instanceof Error ? error.message : '답안을 확인하지 못했어요.'); }
    };

    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center justify-between">{back}<span className="text-sm font-bold">빈칸 입력 {index + 1} / {items.length}</span></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((index + (answered ? 1 : 0)) / items.length) * 100}%` }} />
        </div>
        <p className="mt-6 text-sm font-semibold text-muted-foreground">문장에 맞는 단어 형태를 직접 써요</p>
        <div className="mt-3">
          <SentenceCard item={item} fill={answered ? item.answer : typed} state={answered ? feedback : null} showTranslation={answered} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-accent-foreground">뜻: {item.meaning}</span>
          {!answered && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (busy || !query.data) return;
                if (showHints) { setShowHints(false); return; }
                try {
                  const response = await actionMutation.mutateAsync({ attemptId: query.data.attemptId, questionId: item.id, action: 'hint', requestId: crypto.randomUUID() });
                  if (!response.choices) throw new Error('힌트를 열지 못했어요.');
                  const choices = response.choices;
                  setHintChoices(current => ({ ...current, [item.id]: choices }));
                  setShowHints(true);
                } catch (error) { toast.error(error instanceof Error ? error.message : '힌트를 열지 못했어요.'); }
              }}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
            >
              <Lightbulb className="size-4" /> {showHints ? "힌트 숨기기" : "힌트 보기"}
            </button>
          )}
        </div>
        {showHints && !answered && (
          <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="단어 보기">
            {item.choices.map((choice, choiceIndex) => (
              <li key={choice} lang="en" className="font-en rounded-2xl border bg-card px-4 py-3 text-center text-lg">
                <span className="mr-2 text-xs text-muted-foreground">{choiceIndex + 1}</span>{choice}
              </li>
            ))}
          </ol>
        )}
        <form onSubmit={submitFirst} className="mt-6 space-y-3">
          <Input
            ref={inputRef}
            lang="en"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={answered || busy}
            placeholder="빈칸에 들어갈 형태 입력"
            aria-label="문장 속 단어 형태 입력"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            autoFocus
            className="font-en h-14 rounded-2xl text-center text-xl"
          />
          {feedback === "base-form" && (
            <div className="flex items-start gap-2 rounded-2xl bg-highlight/20 p-4 text-sm font-semibold text-foreground" role="status">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
              단어는 맞아요. 문장에 맞는 형태로 써 볼까요?
            </div>
          )}
          {answered && (
            <div className={cn("rounded-2xl p-4", feedback === "correct" ? "bg-success-soft" : "bg-destructive/10")}>
              <div className={cn("font-bold", feedback === "correct" ? "text-success" : "text-destructive")}>
                {feedback === "correct" ? "정답이에요!" : <>정답은 <span lang="en" className="font-en">{item.answer}</span> 이에요</>}
              </div>
              <div className="mt-1 text-sm text-muted-foreground"><b lang="en" className="font-en text-foreground">{item.word}</b> · {item.meaning}</div>
            </div>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={busy || (!answered && !typed.trim())}>
            {saving ? "저장 중이에요" : answered ? (index < items.length - 1 ? "다음" : wrongIds.length > 0 ? "다음 단계" : "결과 보기") : feedback === "base-form" ? "다시 확인" : "확인"}
            {answered && <ChevronRight />}
          </Button>
        </form>
      </div>
    );
  }

  if (phase === "review-intro") {
    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-4">{back}</div>
        <div className="rounded-[2rem] border bg-card p-8 text-center shadow-[var(--shadow-soft)]">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-streak-soft text-streak"><Keyboard className="size-8" /></div>
          <h1 className="mt-5 text-2xl font-extrabold">틀린 단어 {wrongItems.length}개, 직접 써 볼까요?</h1>
          <p className="mt-2 text-muted-foreground">이번에는 보기 없이 문장 속 형태 그대로 입력해요.</p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {wrongItems.map((w) => <li key={w.id} lang="en" className="font-en rounded-full bg-muted px-3 py-1">{w.word}</li>)}
          </ul>
          <Button size="lg" className="mt-8 w-full" onClick={() => { setTyped(""); setPhase("review"); setTimeout(() => inputRef.current?.focus(), 50); }}>
            복습 시작
          </Button>
        </div>
      </div>
    );
  }

  const item = wrongItems[rIndex];
  if (!item) return null;
  const submitReview = async (e: FormEvent) => {
    if (busy) return;
    e.preventDefault();
    if (checked !== null) {
      if (rIndex < wrongItems.length - 1) {
        setRIndex(rIndex + 1);
        setTyped("");
        setChecked(null);
        setTimeout(() => inputRef.current?.focus(), 50);
      } else {
        void finish();
      }
      return;
    }
    if (!typed.trim()) return;
    if (!query.data) return;
    try {
      const response = await actionMutation.mutateAsync({ attemptId: query.data.attemptId, questionId: item.id, action: 'review', answer: typed, requestId: crypto.randomUUID() });
      if (typeof response.correct !== 'boolean') throw new Error('복습 답안을 확인하지 못했어요.');
      setChecked(response.correct);
    } catch (error) { toast.error(error instanceof Error ? error.message : '복습 답안을 확인하지 못했어요.'); }
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between">{back}<span className="text-sm font-bold">타이핑 복습 {rIndex + 1} / {wrongItems.length}</span></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-streak transition-all" style={{ width: `${((rIndex + (checked !== null ? 1 : 0)) / wrongItems.length) * 100}%` }} />
      </div>
      <p className="mt-6 text-sm font-semibold text-muted-foreground">빈칸에 들어갈 단어를 직접 써요</p>
      <div className="mt-3">
        <SentenceCard item={item} fill={checked !== null ? item.answer : typed} state={checked === null ? null : checked ? "correct" : "wrong"} showTranslation />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full bg-primary-soft px-3 py-1 font-semibold text-accent-foreground">뜻: {item.meaning}</span>
        <span lang="en" className="font-en rounded-full bg-muted px-3 py-1 tracking-widest">{letterHint(item.answer)}</span>
      </div>
      <form onSubmit={submitReview} className="mt-6 space-y-3">
        <Input
          ref={inputRef}
          lang="en"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={checked !== null || busy}
          placeholder="여기에 입력"
          aria-label="복습 정답 입력"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className="font-en h-14 rounded-2xl text-center text-xl"
        />
        {checked !== null && (
          <div className={cn("rounded-2xl p-4 text-center font-bold", checked ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive")}>
            {checked ? "정확해요!" : <>정답은 <span lang="en" className="font-en">{item.answer}</span> 이에요</>}
          </div>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy || (checked === null && !typed.trim())}>
          {saving ? "저장 중이에요" : checked === null ? "확인" : rIndex < wrongItems.length - 1 ? "다음" : "결과 보기"}
        </Button>
      </form>
    </div>
  );
}
