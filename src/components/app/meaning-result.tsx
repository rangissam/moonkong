import { CheckCircle2, CircleAlert, MessageSquareQuote, XCircle } from "lucide-react";
import { COMPLAINT_LABEL, VERDICT_LABEL, type GradeResult } from "@/lib/meaning-grade";
import { cn } from "@/lib/utils";

const tone = {
  correct: "border-success/40 bg-success/10 text-success",
  accepted: "border-warning/40 bg-warning-soft text-foreground",
  wrong: "border-destructive/40 bg-destructive/10 text-destructive",
} as const;

export function VerdictIcon({
  verdict,
  className,
}: {
  verdict: GradeResult["verdict"];
  className?: string;
}) {
  if (verdict === "correct")
    return <CheckCircle2 className={cn("size-5 text-success", className)} aria-hidden />;
  if (verdict === "accepted")
    return <CircleAlert className={cn("size-5 text-warning", className)} aria-hidden />;
  return <XCircle className={cn("size-5 text-destructive", className)} aria-hidden />;
}

/** 이 판정이 리뷰 불만을 해결했다는 배지 */
export function ReviewBadge({
  result,
  caseRef,
}: {
  result: GradeResult;
  caseRef?: string | undefined;
}) {
  if (!result.resolves) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-accent-foreground">
      <MessageSquareQuote className="size-3.5" aria-hidden />
      리뷰 불만{caseRef ? ` ${caseRef}` : ""} 해결: {COMPLAINT_LABEL[result.resolves]}
    </span>
  );
}

export function MeaningResult({
  result,
  caseRef,
  compact,
}: {
  result: GradeResult;
  caseRef?: string | undefined;
  compact?: boolean | undefined;
}) {
  return (
    <div role="status" className={cn("rounded-xl border px-3 py-2 text-sm", tone[result.verdict])}>
      <div className="flex items-center gap-2 font-bold">
        <VerdictIcon verdict={result.verdict} className="size-4" />
        {VERDICT_LABEL[result.verdict]}
        <span className="text-xs font-semibold text-muted-foreground">
          {result.source === "legacy"
            ? "기존 방식"
            : result.source === "rule"
              ? "규칙 판정"
              : "AI 판정"}
        </span>
      </div>
      <p className="mt-1 text-foreground">{result.reason}</p>
      {result.better && result.verdict !== "correct" && (
        <p className="mt-1 text-xs text-muted-foreground">더 정확한 표현: {result.better}</p>
      )}
      {!compact && result.resolves && (
        <div className="mt-2">
          <ReviewBadge result={result} caseRef={caseRef} />
        </div>
      )}
    </div>
  );
}
