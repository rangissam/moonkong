import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Award, Keyboard, PartyPopper, RotateCcw, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LevelTag } from "@/components/app/labels";
import { ProgressRing } from "@/components/app/progress-ring";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { studentResultQuery } from "@/lib/homeworks";

export const Route = createFileRoute("/_authenticated/student/result/$homeworkId")({
  head: () => ({
    meta: [
      { title: "퀴즈 결과 — 문장단어" },
      { name: "description", content: "문장 빈칸 퀴즈 결과와 다시 볼 단어를 확인해요." },
      { property: "og:title", content: "퀴즈 결과 — 문장단어" },
      { property: "og:description", content: "퀴즈 결과와 다시 볼 단어를 확인해요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResultPage,
});

function ResultPage() {
  const { homeworkId } = Route.useParams();
  const query = useQuery(studentResultQuery(homeworkId));

  const back = (
    <Link to="/student" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground">
      <ArrowLeft className="size-4" /> 내 숙제
    </Link>
  );

  if (query.isPending) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><LoadingState rows={2} /></div>;
  if (query.isError) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><ErrorState title="결과를 불러오지 못했어요" onRetry={() => void query.refetch()} /></div>;
  if (!query.data) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><EmptyState title="숙제를 찾을 수 없어요" action={<Button asChild variant="outline"><Link to="/student">내 숙제로</Link></Button>} /></div>;

  const { homework, set, result, words } = query.data;
  if (!result)
    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-4">{back}</div>
        <EmptyState icon={<Target className="size-7" />} title="아직 푼 기록이 없어요" description="퀴즈를 풀면 결과가 여기에 나와요." action={<Button asChild><Link to="/student/quiz/$homeworkId" params={{ homeworkId }}>퀴즈 풀기</Link></Button>} />
      </div>
    );

  const pct = result.total ? Math.round((result.firstTryCorrect / result.total) * 100) : 0;
  const perfect = result.firstTryCorrect === result.total;
  const wrongWords = words.filter((w) => result.wrongWordIds.includes(w.id));
  const baseFormAttempts = result.answers.filter((a) => a.baseFormAttempt).length;
  const hintsUsed = result.answers.filter((a) => a.hintUsed).length;

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4">{back}</div>
      <section className="rounded-[2rem] border bg-card p-6 text-center shadow-[var(--shadow-soft)] sm:p-8">
        <LevelTag grade={set.grade} unit={set.unit} />
        <h1 className="mt-3 text-xl font-extrabold">{homework.title}</h1>
        <div className="mt-6 flex justify-center">
          <ProgressRing value={result.firstTryCorrect} max={result.total} size={168} stroke={14} tone={perfect ? "gold" : "primary"} label={`${result.total}개 중 ${result.firstTryCorrect}개 정답`}>
            <span className="text-4xl font-extrabold">{pct}</span>
            <span className="text-xs text-muted-foreground">점</span>
          </ProgressRing>
        </div>
        <p className="mt-5 flex items-center justify-center gap-2 text-lg font-bold">
          {perfect ? <><Award className="size-5 text-gold" /> 만점이에요! 만점왕 배지를 받았어요</> : pct >= 70 ? <><PartyPopper className="size-5 text-primary" /> 잘했어요!</> : "조금만 더 연습해 봐요"}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-muted/60 p-4">
            <div className="flex items-center justify-center gap-1 text-xs font-semibold text-muted-foreground"><Target className="size-3.5" /> 첫 시도 정답</div>
            <div className="mt-1 text-2xl font-extrabold">{result.firstTryCorrect}<span className="text-base text-muted-foreground">/{result.total}</span></div>
          </div>
          <div className="rounded-2xl bg-muted/60 p-4">
            <div className="flex items-center justify-center gap-1 text-xs font-semibold text-muted-foreground"><Keyboard className="size-3.5" /> 원형 재시도</div>
            <div className="mt-1 text-2xl font-extrabold">{baseFormAttempts}<span className="text-base text-muted-foreground">개</span></div>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">힌트 사용 {hintsUsed}개 · 타이핑 복습 정답 {result.reviewCorrect}개</p>
      </section>

      <section className="mt-6 rounded-[2rem] border bg-card p-6 shadow-[var(--shadow-soft)]">
        <h2 className="font-bold">문제별 기록</h2>
        {result.answers.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">이전에 푼 기록에는 문제별 답안이 없어요.</p>
        ) : (
          <ol className="mt-3 divide-y">
            {result.answers.map((answer, answerIndex) => (
              <li key={`${answer.wordId}-${answerIndex}`} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold"><span className="mr-2 text-sm text-muted-foreground">{answerIndex + 1}.</span><b lang="en" className="font-en text-lg">{answer.word}</b></span>
                  <span className={answer.firstTryCorrect ? "text-sm font-semibold text-success" : "text-sm font-semibold text-streak"}>
                    {answer.firstTryCorrect ? "첫 시도 정답" : "첫 시도 오답"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">입력한 답: <b lang="en" className="font-en text-foreground">{answer.answer}</b></p>
                {(answer.baseFormAttempt || answer.hintUsed) && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                    {answer.baseFormAttempt && <span className="rounded-full bg-highlight/20 px-2.5 py-1">원형을 입력하고 형태를 고쳤어요</span>}
                    {answer.hintUsed && <span className="rounded-full bg-muted px-2.5 py-1">힌트 사용</span>}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-6 rounded-[2rem] border bg-card p-6 shadow-[var(--shadow-soft)]">
        <h2 className="font-bold">다시 볼 단어</h2>
        {wrongWords.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">틀린 단어가 없어요. 완벽해요!</p>
        ) : (
          <ul className="mt-3 divide-y">
            {wrongWords.map((w) => (
              <li key={w.id} className="flex items-center justify-between py-3">
                <span lang="en" className="font-en text-lg font-bold">{w.word}</span>
                <span className="text-muted-foreground">{w.meaning}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button asChild variant="outline" size="lg">
          <Link to="/student/quiz/$homeworkId" params={{ homeworkId }}><RotateCcw /> 다시 풀기</Link>
        </Button>
        <Button asChild size="lg">
          <Link to="/student">내 숙제로</Link>
        </Button>
      </div>
    </div>
  );
}
