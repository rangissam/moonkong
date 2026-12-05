import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, ChevronRight, Keyboard, Lightbulb, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SourceBadge } from "@/components/app/labels";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { isAnswerCorrect, letterHint } from "@/lib/blank";
import { saveQuizResult, studentHomeworkQuery } from "@/lib/mock-store";
import { buildQuizItems, type QuizItem } from "@/lib/quiz";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/student/quiz/$homeworkId")({
  head: () => ({
    meta: [
      { title: "문장 빈칸 퀴즈 — 문장단어" },
      { name: "description", content: "교과서 문장 속 빈칸에 알맞은 단어를 골라요. 틀린 단어는 직접 써 보며 복습해요." },
      { property: "og:title", content: "문장 빈칸 퀴즈 — 문장단어" },
      { property: "og:description", content: "4지선다로 풀고, 틀린 단어는 타이핑으로 복습해요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizPage,
});

type Phase = "choice" | "review-intro" | "review";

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
  const query = useQuery({ ...studentHomeworkQuery(homeworkId), staleTime: Infinity, refetchOnWindowFocus: false });
  const items = useMemo(() => (query.data ? buildQuizItems(query.data.words, query.data.sentences) : []), [query.data]);

  const [saving, setSaving] = useState(false);
  const [phase, setPhase] = useState<Phase>("choice");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [showTranslation, setShowTranslation] = useState(false);
  // review (typing)
  const [rIndex, setRIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const [reviewCorrect, setReviewCorrect] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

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

  async function finish(finalReviewCorrect: number, finalWrong: string[]) {
    if (saving) return;
    setSaving(true);
    try {
    await saveQuizResult({
      homeworkId,
      total: items.length,
      firstTryCorrect: items.length - finalWrong.length,
      reviewCorrect: finalReviewCorrect,
      wrongWordIds: items.filter((i) => finalWrong.includes(i.id)).map((i) => i.wordId),
      finishedAt: new Date().toISOString(),
    });
    void queryClient.invalidateQueries({ queryKey: ["mock", "student", "home"] });
    void queryClient.invalidateQueries({ queryKey: ["mock", "student", "result", homeworkId] });
    void navigate({ to: "/student/result/$homeworkId", params: { homeworkId }, replace: true });
    } catch { toast.error("결과를 저장하지 못했어요. 다시 시도해 주세요."); }
    finally { setSaving(false); }
  }

  // ---------- Phase 1: multiple choice ----------
  if (phase === "choice") {
    const item = items[index];
    if (!item) return null;
    const answered = picked !== null;
    const correct = answered && picked === item.answer;

    const pick = (c: string) => {
      if (answered) return;
      setPicked(c);
      if (c !== item.answer) setWrongIds((w) => [...w, item.id]);
    };
    const next = () => {
      if (index < items.length - 1) { setPicked(null); setShowTranslation(false); return setIndex(index + 1); }
      const wrong = picked !== item.answer && !wrongIds.includes(item.id) ? [...wrongIds, item.id] : wrongIds;
      if (wrong.length === 0) return finish(0, []);
      setPhase("review-intro");
    };

    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center justify-between">{back}<span className="text-sm font-bold">객관식 {index + 1} / {items.length}</span></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((index + (answered ? 1 : 0)) / items.length) * 100}%` }} />
        </div>
        <p className="mt-6 text-sm font-semibold text-muted-foreground">빈칸에 알맞은 단어를 골라요</p>
        <div className="mt-3">
          <SentenceCard item={item} fill={answered ? item.answer : undefined} state={answered ? (correct ? "correct" : "wrong") : null} showTranslation={showTranslation || answered} />
        </div>
        {!answered && item.translation && (
          <button type="button" onClick={() => setShowTranslation(true)} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary" disabled={showTranslation}>
            <Lightbulb className="size-4" /> {showTranslation ? "해석을 봤어요" : "해석 힌트 보기"}
          </button>
        )}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {item.choices.map((c) => {
            const isAnswer = c === item.answer;
            const isPicked = c === picked;
            return (
              <button
                key={c}
                type="button"
                lang="en"
                onClick={() => pick(c)}
                disabled={answered}
                className={cn(
                  "font-en flex items-center justify-between rounded-2xl border-2 bg-card px-5 py-4 text-left text-xl transition-all",
                  !answered && "hover:-translate-y-0.5 hover:border-primary/50",
                  answered && isAnswer && "border-success bg-success-soft",
                  answered && isPicked && !isAnswer && "border-destructive bg-destructive/10",
                  answered && !isAnswer && !isPicked && "opacity-50",
                )}
              >
                {c}
                {answered && isAnswer && <Check className="size-5 text-success" />}
                {answered && isPicked && !isAnswer && <X className="size-5 text-destructive" />}
              </button>
            );
          })}
        </div>
        {answered && (
          <div className={cn("mt-6 flex items-center justify-between gap-3 rounded-3xl p-4", correct ? "bg-success-soft" : "bg-destructive/10")}>
            <div>
              <div className={cn("font-bold", correct ? "text-success" : "text-destructive")}>{correct ? "정답이에요!" : "아쉬워요"}</div>
              <div className="text-sm text-muted-foreground"><b lang="en" className="font-en text-foreground">{item.word}</b> · {item.meaning}</div>
            </div>
            <Button onClick={next} disabled={saving}>{saving ? "저장 중이에요" : index < items.length - 1 ? "다음" : "다음 단계"} <ChevronRight /></Button>
          </div>
        )}
      </div>
    );
  }

  // ---------- Intro to typing review ----------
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
          <Button size="lg" className="mt-8 w-full" onClick={() => { setPhase("review"); setTimeout(() => inputRef.current?.focus(), 50); }}>
            복습 시작
          </Button>
        </div>
      </div>
    );
  }

  // ---------- Phase 2: typing review ----------
  const item = wrongItems[rIndex];
  if (!item) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (checked !== null) {
      if (rIndex < wrongItems.length - 1) {
        setRIndex(rIndex + 1);
        setTyped("");
        setChecked(null);
        setTimeout(() => inputRef.current?.focus(), 50);
      } else {
        finish(reviewCorrect, wrongIds);
      }
      return;
    }
    if (!typed.trim()) return;
    const ok = isAnswerCorrect(typed, item.answer);
    setChecked(ok);
    if (ok) setReviewCorrect((n) => n + 1);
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
      <form onSubmit={submit} className="mt-6 space-y-3">
        <Input
          ref={inputRef}
          lang="en"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={checked !== null}
          placeholder="여기에 입력"
          aria-label="정답 입력"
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
        <Button type="submit" size="lg" className="w-full" disabled={checked === null && !typed.trim()}>
          {checked === null ? "확인" : rIndex < wrongItems.length - 1 ? "다음" : "결과 보기"}
        </Button>
      </form>
    </div>
  );
}
