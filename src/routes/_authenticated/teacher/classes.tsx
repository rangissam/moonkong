import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy, Plus, School, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { GRADES, gradeLabel } from "@/lib/labels";
import { createClass, homeworkKeys, teacherClassesQuery } from "@/lib/homeworks";
import type { Grade } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/teacher/classes")({
  head: () => ({
    meta: [
      { title: "우리 반 — 문장단어 교사" },
      { name: "description", content: "반을 만들고 참여 코드를 학생에게 알려 주세요." },
      { property: "og:title", content: "우리 반 — 문장단어 교사" },
      { property: "og:description", content: "반을 만들고 참여 코드를 학생에게 알려 주세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClassesPage,
});

function ClassesPage() {
  const query = useQuery(teacherClassesQuery());

  return (
    <>
      <PageHeader title="우리 반" description="반을 만들고 참여 코드를 학생에게 알려 주세요. 학생이 코드를 입력하면 숙제가 보여요." actions={<NewClassDialog />} />
      <div className="mt-6">
        {query.isPending ? (
          <LoadingState rows={3} />
        ) : query.isError ? (
          <ErrorState title="반을 불러오지 못했어요" onRetry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState
            icon={<School className="size-7" />}
            title="아직 만든 반이 없어요"
            description="반을 만들면 참여 코드가 생기고, 학생이 그 코드로 반에 들어와요."
            action={<NewClassDialog />}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {query.data.map((c) => (
              <div key={c.id} className="rounded-3xl border bg-card p-6 shadow-[var(--shadow-soft)]">
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
                    {gradeLabel(c.grade)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                    <Users className="size-3.5" /> {c.studentCount}명
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold">{c.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">숙제 {c.homeworkCount}개</p>
                <div className="mt-5 rounded-2xl bg-muted/70 p-4">
                  <div className="text-xs font-semibold text-muted-foreground">참여 코드</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span lang="en" className="font-en text-2xl font-extrabold tracking-widest">
                      {c.joinCode}
                    </span>
                    <CopyCodeButton code={c.joinCode} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">이 코드를 학생에게 알려 주세요.</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label="참여 코드 복사"
      onClick={() => {
        void navigator.clipboard.writeText(code).then(
          () => {
            setCopied(true);
            toast.success("참여 코드를 복사했어요.");
            setTimeout(() => setCopied(false), 1500);
          },
          () => toast.error("복사하지 못했어요. 코드를 직접 적어 주세요."),
        );
      }}
    >
      {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
    </Button>
  );
}

function NewClassDialog() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("1");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim()) return void toast.error("반 이름을 입력해 주세요.");
    setBusy(true);
    let code: string;
    try {
      code = await createClass({ name: name.trim(), grade: Number(grade) as Grade });
    } catch (e) {
      setBusy(false);
      return void toast.error(e instanceof Error ? e.message : "반을 만들지 못했어요.");
    }
    setBusy(false);
    void queryClient.invalidateQueries({ queryKey: homeworkKeys.all });
    toast.success(`반을 만들었어요. 참여 코드: ${code}`);
    setOpen(false);
    setName("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> 새 반
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>새 반</DialogTitle>
          <DialogDescription>반 이름과 학년을 정하면 참여 코드가 자동으로 만들어요.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="class-name">반 이름</Label>
            <Input id="class-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="1학년 3반" className="h-11 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label>학년</Label>
            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GRADES.map((g) => (
                  <SelectItem key={g} value={String(g)}>
                    {gradeLabel(g)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? "만드는 중…" : "만들기"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
