import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, School } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ensureTeacherClass, homeworkKeys, teacherClassesQuery } from "@/lib/homeworks";

/** 교사 화면 위쪽: 반 참여 코드. 반이 없으면 첫 반을 자동으로 만든다. */
export function ClassCodeBanner() {
  const queryClient = useQueryClient();
  const query = useQuery(teacherClassesQuery());
  const [copied, setCopied] = useState(false);
  const [ensureFailed, setEnsureFailed] = useState(false);

  useEffect(() => {
    if (query.isSuccess && query.data.length === 0 && !ensureFailed) {
      ensureTeacherClass().then(
        () => void queryClient.invalidateQueries({ queryKey: homeworkKeys.all }),
        () => setEnsureFailed(true),
      );
    }
  }, [query.isSuccess, query.data, ensureFailed, queryClient]);

  const first = query.data?.[query.data.length - 1];
  const more = (query.data?.length ?? 0) > 1;

  return (
    <div className="border-b bg-primary-soft/60">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-6 py-2.5 text-sm">
        <School className="size-4 shrink-0 text-primary" />
        {query.isError || ensureFailed ? (
          <span className="text-muted-foreground">
            반 정보를 불러오지 못했어요.{" "}
            <button className="font-semibold underline" onClick={() => { setEnsureFailed(false); void query.refetch(); }}>다시 시도</button>
          </span>
        ) : !first ? (
          <span className="text-muted-foreground">반을 준비하는 중…</span>
        ) : (
          <>
            <span className="font-semibold">{first.name}</span>
            <span className="text-muted-foreground">참여 코드</span>
            <span lang="en" data-testid="join-code" className="font-en text-base font-extrabold tracking-widest">{first.joinCode}</span>
            <Button
              variant="ghost"
              size="sm"
              aria-label="참여 코드 복사"
              onClick={() =>
                void navigator.clipboard.writeText(first.joinCode).then(
                  () => { setCopied(true); toast.success("참여 코드를 복사했어요."); setTimeout(() => setCopied(false), 1500); },
                  () => toast.error("복사하지 못했어요. 코드를 직접 적어 주세요."),
                )
              }
            >
              {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
            </Button>
            <span className="text-xs text-muted-foreground">학생에게 이 코드를 알려 주세요.</span>
            {more && <Link to="/teacher/classes" className="ml-auto text-xs font-semibold text-primary">우리 반에서 모두 보기</Link>}
          </>
        )}
      </div>
    </div>
  );
}
