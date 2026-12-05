import { BookOpen, Sparkles } from "lucide-react";
import { gradeLabel, sourceLabel, statusLabel, unitLabel } from "@/lib/labels";
import type { SentenceSource, SentenceStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SourceBadge({ source, unit, className }: { source: SentenceSource; unit: number | null; className?: string }) {
  const Icon = source === "ai" ? Sparkles : BookOpen;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        source === "ai" ? "bg-ai-soft text-ai" : "bg-textbook-soft text-textbook",
        className,
      )}
    >
      <Icon className="size-3.5" />
      {sourceLabel(source, unit)}
    </span>
  );
}

export function StatusBadge({ status }: { status: SentenceStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        status === "approved" && "bg-success-soft text-success",
        status === "pending" && "bg-warning-soft text-warning",
        status === "rejected" && "bg-muted text-muted-foreground line-through",
      )}
    >
      {statusLabel(status)}
    </span>
  );
}

export function LevelTag({ grade, unit }: { grade: number; unit: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
      {gradeLabel(grade)} · {unitLabel(unit)}
    </span>
  );
}
