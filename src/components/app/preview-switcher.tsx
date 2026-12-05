import { useQueryClient } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { setPreviewState, usePreviewState, type PreviewState } from "@/lib/preview-state";
import { cn } from "@/lib/utils";

const OPTIONS: { value: PreviewState; label: string }[] = [
  { value: "normal", label: "예시 데이터" },
  { value: "loading", label: "로딩" },
  { value: "empty", label: "빈 화면" },
  { value: "error", label: "오류" },
];

/** 예시 데이터 단계에서만 쓰는 화면 상태 미리보기 */
export function PreviewSwitcher({ className }: { className?: string }) {
  const state = usePreviewState();
  const queryClient = useQueryClient();
  return (
    <div className={cn("flex flex-wrap items-center gap-2 rounded-2xl border border-dashed bg-card/80 p-2 text-xs", className)}>
      <span className="flex items-center gap-1 px-1 font-semibold text-muted-foreground">
        <Eye className="size-3.5" /> 화면 상태 미리보기
      </span>
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => {
            setPreviewState(o.value);
            void queryClient.resetQueries({ queryKey: ["mock"] });
          }}
          className={cn(
            "rounded-full px-3 py-1.5 font-semibold transition-colors",
            state === o.value ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground",
          )}
          aria-pressed={state === o.value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
