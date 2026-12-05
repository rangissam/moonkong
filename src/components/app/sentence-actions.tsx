import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setLinkStatus } from "@/lib/catalog";
import type { Sentence } from "@/lib/types";

/** AI 예문 승인/거절 버튼. 승인해야 학생에게 보여요. */
export function ApproveButtons({ sentence, size = "sm" }: { sentence: Sentence; size?: "sm" | "default" }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (status: "approved" | "rejected" | "pending") => setLinkStatus([sentence.id], status),
    onSuccess: (_d, status) => {
      void queryClient.invalidateQueries({ queryKey: ["catalog"] });
      toast.success(status === "approved" ? "승인했어요. 이제 학생에게 보여요." : status === "rejected" ? "거절했어요. 학생에게 보이지 않아요." : "승인 대기로 돌렸어요.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "승인 상태를 바꾸지 못했어요."),
  });
  if (sentence.method === "exact" && sentence.status === "approved") return null;
  const update = (status: "approved" | "rejected" | "pending") => mutation.mutate(status);
  if (sentence.status === "pending") {
    return (
      <div className="flex gap-2">
        <Button size={size} disabled={mutation.isPending} onClick={() => update("approved")}>
          <Check /> 승인
        </Button>
        <Button size={size} variant="outline" onClick={() => update("rejected")}>
          <X /> 거절
        </Button>
      </div>
    );
  }
  return (
    <Button size={size} variant="ghost" onClick={() => update("pending")}>
      되돌리기
    </Button>
  );
}
