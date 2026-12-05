import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { Award, BookMarked, CalendarDays, CheckCircle2, Flame, Layers, Lock, PencilLine, School } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EMPTY_FILTER, FilterBar, matchesFilter } from "@/components/app/filter-bar";
import { LevelTag } from "@/components/app/labels";
import { ProgressRing } from "@/components/app/progress-ring";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { computeBadges, computeStreak, daysThisWeek } from "@/lib/gamification";
import { formatDate } from "@/lib/labels";
import { homeworkKeys, joinClass, studentClassesQuery, studentHomeQuery } from "@/lib/homeworks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/student/")({
  head: () => ({
    meta: [
      { title: "내 숙제 — 문장단어" },
      { name: "description", content: "선생님이 낸 단어 숙제를 카드로 익히고 문장 빈칸 퀴즈로 풀어요." },
      { property: "og:title", content: "내 숙제 — 문장단어" },
      { property: "og:description", content: "카드 학습과 문장 빈칸 퀴즈로 단어 숙제를 해요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudentHome,
});

const badgeTone = {
  streak: "bg-streak-soft text-streak",
  primary: "bg-primary-soft text-primary",
  gold: "bg-warning-soft text-gold",
  ai: "bg-ai-soft text-ai",
};

function JoinClassCard() {
  const queryClient = useQueryClient();
  const classes = useQuery(studentClassesQuery());
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const mine = classes.data ?? [];
  const hasClass = mine.length > 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return void toast.error("참여 코드를 입력해 주세요.");
    setBusy(true);
    try {
      await joinClass(code, mine.map((c) => c.id));
      toast.success("반에 참여했어요. 선생님이 낸 숙제가 보여요.");
      setCode("");
      void queryClient.invalidateQueries({ queryKey: homeworkKeys.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "반에 참여하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2 text-sm font-bold">
        <School className="size-4 text-primary" /> 내 반
      </div>
      {classes.isPending ? (
        <div className="mt-3 h-8 w-40 rounded-full bg-muted" />
      ) : classes.isError ? (
        <p className="mt-3 text-sm text-muted-foreground">내 반을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      ) : mine.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">아직 참여한 반이 없어요. 선생님에게 받은 참여 코드를 입력해 보세요.</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {mine.map((c) => (
            <li key={c.id} className="rounded-full bg-muted px-3 py-1 text-sm font-semibold">
              {c.name}
            </li>
          ))}
        </ul>
      )}
      {hasClass && !showForm ? (
        <button type="button" onClick={() => setShowForm(true)} className="mt-3 text-sm font-semibold text-primary">
          다른 반 참여
        </button>
      ) : (
      <form onSubmit={(e) => void submit(e)} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="참여 코드 입력"
          aria-label="참여 코드"
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          className="h-11 rounded-2xl"
        />
        <Button type="submit" className="shrink-0 sm:w-auto" disabled={busy}>
          {busy ? "참여 중…" : "반 참여"}
        </Button>
      </form>
      )}
    </section>
  );
}

function StudentHome() {
  const query = useQuery(studentHomeQuery());
  const classes = useQuery(studentClassesQuery());
  const noClass = classes.isSuccess && classes.data.length === 0;
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [tab, setTab] = useState<"todo" | "done">("todo");

  const list = useMemo(
    () => (query.data?.homeworks ?? []).filter((h) => matchesFilter(filter, h.set, [h.title, h.set.title])),
    [query.data, filter],
  );
  const todo = list.filter((h) => !h.completed);
  const done = list.filter((h) => h.completed);
  const shown = tab === "todo" ? todo : done;

  if (query.isPending) return <LoadingState rows={3} />;
  if (query.isError) return <ErrorState title="숙제를 불러오지 못했어요" onRetry={() => void query.refetch()} />;

  const today = new Date();
  const data = query.data;
  const streak = computeStreak(data.studyDays, today);
  const week = daysThisWeek(data.studyDays, today);
  const total = data.homeworks.length;
  const completed = data.homeworks.filter((h) => h.completed).length;
  const badges = computeBadges({ streak, completedHomework: completed, perfectScores: data.perfectScores, cardsStudied: data.cardsStudied });

  return (
    <div className="space-y-6">
      {noClass && <JoinClassCard />}
      {/* Progress header */}
      <section className="rounded-[2rem] border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-streak-soft text-streak">
            <Flame className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold">{streak}일 연속 학습 중</div>
            <div className="text-sm text-muted-foreground">{streak > 0 ? "오늘도 이어 가요!" : "오늘 한 세트로 다시 시작해요."}</div>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="flex flex-col items-center gap-2 rounded-3xl bg-muted/60 p-4 sm:flex-row sm:gap-4">
            <ProgressRing value={completed} max={total} size={76} stroke={9} label={`숙제 ${completed}/${total} 완료`}>
              <span className="text-base font-extrabold">{completed}/{total}</span>
            </ProgressRing>
            <div className="text-center sm:text-left"><div className="text-sm font-bold">숙제 완료</div><div className="text-xs text-muted-foreground">이번 주 숙제</div></div>
          </div>
          <div className="flex flex-col items-center gap-2 rounded-3xl bg-muted/60 p-4 sm:flex-row sm:gap-4">
            <ProgressRing value={week} max={7} size={76} stroke={9} tone="streak" label={`최근 7일 중 ${week}일 학습`}>
              <span className="text-base font-extrabold">{week}/7</span>
            </ProgressRing>
            <div className="text-center sm:text-left"><div className="text-sm font-bold">학습한 날</div><div className="text-xs text-muted-foreground">최근 7일</div></div>
          </div>
        </div>
        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold"><Award className="size-4 text-gold" /> 내 배지</div>
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {badges.map((b) => (
              <li key={b.id} className="w-20 shrink-0 text-center" title={b.description}>
                <div className={cn("mx-auto flex size-14 items-center justify-center rounded-2xl", b.earned ? badgeTone[b.tone] : "bg-muted text-muted-foreground/50")}>
                  {b.earned ? <Award className="size-6" /> : <Lock className="size-5" />}
                </div>
                <div className={cn("mt-1.5 text-xs font-semibold", !b.earned && "text-muted-foreground")}>{b.name}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {!noClass && <JoinClassCard />}

      {/* Homework list */}
      <section>
        <h1 className="mb-4 text-2xl font-extrabold">내 숙제</h1>
        <FilterBar value={filter} onChange={setFilter} placeholder="숙제 이름으로 검색" />
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1" role="tablist">
          {(
            [
              { v: "todo", label: `해야 할 숙제 ${todo.length}` },
              { v: "done", label: `끝낸 숙제 ${done.length}` },
            ] as const
          ).map((t) => (
            <button key={t.v} role="tab" aria-selected={tab === t.v} onClick={() => setTab(t.v)} className={cn("rounded-xl py-2.5 text-sm font-bold transition-colors", tab === t.v ? "bg-card shadow-sm" : "text-muted-foreground")}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {noClass ? (
            <EmptyState icon={<School className="size-7" />} title="아직 참여한 반이 없어요" description="반에 참여하면 선생님이 낸 숙제가 보여요. 위 칸에 참여 코드를 입력해 주세요." />
          ) : data.homeworks.length === 0 ? (
            <EmptyState icon={<BookMarked className="size-7" />} title="아직 받은 숙제가 없어요" description="선생님이 숙제를 내면 여기에 나타나요." />
          ) : shown.length === 0 ? (
            <EmptyState
              icon={tab === "todo" ? <CheckCircle2 className="size-7" /> : undefined}
              title={list.length === 0 ? "조건에 맞는 숙제가 없어요" : tab === "todo" ? "해야 할 숙제를 모두 끝냈어요!" : "아직 끝낸 숙제가 없어요"}
              action={list.length === 0 ? <Button variant="outline" onClick={() => setFilter(EMPTY_FILTER)}>필터 초기화</Button> : undefined}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {shown.map((h) => (
                <li key={h.id} className="flex flex-col rounded-3xl border bg-card p-5 shadow-[var(--shadow-soft)]">
                  <div className="flex items-start justify-between gap-2">
                    <LevelTag grade={h.set.grade} unit={h.set.unit} />
                    {h.completed && h.lastScore ? (
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", h.lastScore.score === h.lastScore.total ? "bg-warning-soft text-gold" : "bg-success-soft text-success")}>
                        {h.lastScore.score}/{h.lastScore.total} 정답
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground"><CalendarDays className="size-3.5" />{h.dueDate ? `${formatDate(h.dueDate)}까지` : "기한 없음"}</span>
                    )}
                  </div>
                  <h2 className="mt-3 text-lg font-bold">{h.title}</h2>
                  <p lang="en" className="font-en text-sm text-muted-foreground">{h.set.title} · {h.wordCount}단어</p>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <Button asChild variant="outline">
                      <Link to="/student/study/$homeworkId" params={{ homeworkId: h.id }}><Layers /> 카드 학습</Link>
                    </Button>
                    {h.completed ? (
                      <Button asChild variant="secondary">
                        <Link to="/student/result/$homeworkId" params={{ homeworkId: h.id }}>결과 보기</Link>
                      </Button>
                    ) : (
                      <Button asChild>
                        <Link to="/student/quiz/$homeworkId" params={{ homeworkId: h.id }}><PencilLine /> 퀴즈 풀기</Link>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
