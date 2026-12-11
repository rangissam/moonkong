import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, PencilLine, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { HighlightedSentence } from "@/components/app/highlighted-sentence";
import { SourceBadge } from "@/components/app/labels";
import { BackSection, FormsSection, GrammarBadges } from "@/components/app/word-back";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { MeaningCheck } from "@/components/app/meaning-check";
import { partOfSpeechLabel } from "@/lib/labels";
import { homeworkKeys, studentHomeworkQuery } from "@/lib/homeworks";
import { recordCardSeen, finishCardStudy } from "@/lib/secure-learning";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/student/study/$homeworkId")({
  head: () => ({
    meta: [
      { title: "카드 학습 — 문콩" },
      { name: "description", content: "단어 카드를 넘기며 교과서 문장 속 쓰임을 익혀요." },
      { property: "og:title", content: "카드 학습 — 문콩" },
      { property: "og:description", content: "단어 카드로 문장 속 쓰임을 익혀요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudyPage,
});

function StudyPage() {
  const { homeworkId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery(studentHomeworkQuery(homeworkId));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);

  const back = (
    <Link to="/student" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground">
      <ArrowLeft className="size-4" /> 내 숙제
    </Link>
  );

  if (query.isPending) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><LoadingState rows={1} /></div>;
  if (query.isError) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><ErrorState title="카드를 불러오지 못했어요" onRetry={() => void query.refetch()} /></div>;
  if (!query.data) return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><EmptyState title="숙제를 찾을 수 없어요" action={<Button asChild variant="outline"><Link to="/student">내 숙제로</Link></Button>} /></div>;

  const { homework, words, sentences, allowed, set } = query.data;
  if (words.length === 0)
    return <div className="mx-auto max-w-xl"><div className="mb-4">{back}</div><EmptyState title="아직 카드가 없어요" description="선생님이 단어를 넣으면 카드가 생겨요." /></div>;

  const word = words[Math.min(index, words.length - 1)];
  if (!word) return null;
  const wordSentences = sentences.filter((s) => s.wordId === word.id);
  const textbook = wordSentences.filter((s) => s.source === "textbook");
  const usage = wordSentences.filter((s) => s.source === "ai").slice(0, 3);
  const isLast = index === words.length - 1;

  const go = async (next: number) => {
    if (saving || !word) return;
    setSaving(true);
    try {
      await recordCardSeen(homeworkId, word.id);
      setFlipped(false);
      setIndex(Math.max(0, Math.min(words.length - 1, next)));
    } catch (error) { toast.error(error instanceof Error ? error.message : "카드 기록을 저장하지 못했어요."); }
    finally { setSaving(false); }
  };

  async function finish() {
    if (saving || !word) return;
    setSaving(true);
    try {
      await recordCardSeen(homeworkId, word.id);
      await finishCardStudy(homeworkId);
      await queryClient.invalidateQueries({ queryKey: homeworkKeys.all });
      toast.success(`카드 ${words.length}장을 다 봤어요!`);
      void navigate({ to: "/student/quiz/$homeworkId", params: { homeworkId } });
    } catch { toast.error("학습 기록을 저장하지 못했어요. 다시 시도해 주세요."); }
    finally { setSaving(false); }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between">{back}<span className="text-sm font-bold">{index + 1} / {words.length}</span></div>
      <h1 className="text-xl font-extrabold">{homework.title}</h1>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((index + 1) / words.length) * 100}%` }} />
      </div>

      {!flipped ? (
        <>
        <button
          type="button"
          onClick={() => setFlipped(true)}
          aria-label="뜻과 문장 보기"
          className="mt-6 flex min-h-[22rem] w-full flex-col items-center justify-center rounded-[2rem] border-2 border-transparent bg-card p-6 text-center shadow-[var(--shadow-soft)] sm:p-8"
        >
          <span className="text-xs font-semibold text-muted-foreground">{partOfSpeechLabel(word.partOfSpeech)}</span>
          <span lang="en" className="font-en mt-2 text-5xl font-bold">{word.word}</span>
          <span className="mt-8 inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground"><RotateCcw className="size-3.5" /> 눌러서 뜻과 문장 보기</span>
        </button>
        <MeaningCheck key={word.id} wordId={word.id} />
        </>
      ) : (
        <div className="mt-6 flex min-h-[22rem] w-full flex-col rounded-[2rem] border-2 border-primary/30 bg-card p-5 shadow-[var(--shadow-soft)] sm:p-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div className="min-w-0">
              <span lang="en" className="font-en mr-3 text-2xl font-bold">{word.word}</span>
              <span className="text-lg font-bold text-primary">{word.meaning}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setFlipped(false)} aria-label="단어 면 보기"><RotateCcw /> 앞면</Button>
          </div>
          <div className="mt-4 space-y-3">
            <BackSection title="교과서 문장" count={textbook.length}>
              {textbook.length === 0 ? <p className="text-sm text-muted-foreground">아직 공개된 교과서 문장이 없어요.</p> : textbook.map((s) => (
                <div key={s.id}>
                  <SourceBadge source={s.source} unit={s.unit} />
                  <HighlightedSentence text={s.text} form={s.answerForm} unlearned={s.formLearned === false} className={cn("mt-2", s.formLearned === false && "text-muted-foreground/70")} />
                  {s.formLearned === false && <p className="mt-1 text-xs font-semibold text-muted-foreground">아직 배우지 않은 형태예요</p>}
                  {s.translation && <p className="mt-1 text-sm text-muted-foreground">{s.translation}</p>}
                </div>
              ))}
            </BackSection>
            {usage.length > 0 && (
              <BackSection title="다른 쓰임" count={usage.length}>
                {usage.map((s) => (
                  <div key={s.id}>
                    <SourceBadge source={s.source} unit={s.unit} />
                    <HighlightedSentence text={s.text} form={s.answerForm} unlearned={s.formLearned === false} className={cn("mt-2", s.formLearned === false && "text-muted-foreground/70")} />
                    {s.formLearned === false && <p className="mt-1 text-xs font-semibold text-muted-foreground">아직 배우지 않은 형태예요</p>}
                    {s.translation && <p className="mt-1 text-sm text-muted-foreground">{s.translation}</p>}
                    <GrammarBadges tags={s.grammarTags} allowed={allowed} setGrade={set.grade} />
                  </div>
                ))}
              </BackSection>
            )}
            <FormsSection word={word.word} partOfSpeech={word.partOfSpeech} allowedKinds={allowed.kinds} />
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" size="lg" onClick={() => go(index - 1)} disabled={index === 0 || saving}>
          <ChevronLeft /> 이전
        </Button>
        {isLast ? (
          <Button size="lg" onClick={finish} disabled={saving}>
            <PencilLine /> {saving ? "저장 중이에요" : "퀴즈 풀기"}
          </Button>
        ) : (
          <Button size="lg" onClick={() => void go(index + 1)} disabled={saving}>
            다음 <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
}
