import { useState, type FormEvent } from "react";
import { PencilLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MeaningResult } from "@/components/app/meaning-result";
import { gradeMeaningPractice } from "@/lib/meaning-grade.functions";
import { MAX_ANSWER_LENGTH, type GradeResult } from "@/lib/meaning-grade";

/** 카드 앞면 아래: 뜻을 먼저 써 보는 연습. 점수·기록에 들어가지 않는다. */
export function MeaningCheck({ wordId }: { wordId: string }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<GradeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!answer.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await gradeMeaningPractice({ data: { wordId, answer } });
      setResult(res.smart);
    } catch (e) {
      setError(e instanceof Error ? e.message : "채점하지 못했어요.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-2xl border bg-card p-4">
      <label htmlFor="meaning-answer" className="flex items-center gap-1.5 text-sm font-bold">
        <PencilLine className="size-4 text-primary" /> 뜻 먼저 써 보기
        <span className="text-xs font-semibold text-muted-foreground">
          연습용 · 점수에 들어가지 않아요
        </span>
      </label>
      <div className="mt-2 flex gap-2">
        <Input
          id="meaning-answer"
          value={answer}
          maxLength={MAX_ANSWER_LENGTH}
          autoComplete="off"
          placeholder="우리말 뜻을 써 보세요"
          onChange={(e) => {
            setAnswer(e.target.value);
            setResult(null);
          }}
        />
        <Button type="submit" disabled={!answer.trim() || loading}>
          {loading ? "채점 중" : "확인"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {result && (
        <div className="mt-3">
          <MeaningResult result={result} />
        </div>
      )}
    </form>
  );
}
