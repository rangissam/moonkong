import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoadingState } from "@/components/app/states";
import { teacherSetsQuery } from "@/lib/catalog";
import { createHomework, homeworkKeys, quizExcludedWordsQuery, teacherClassesQuery } from "@/lib/homeworks";

export function NewHomeworkDialog({ fixedSetId, defaultTitle = "", }: { fixedSetId?: string; defaultTitle?: string } = {}) {
  const queryClient = useQueryClient();
  const classes = useQuery(teacherClassesQuery());
  const sets = useQuery(teacherSetsQuery());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(defaultTitle);
  const [classId, setClassId] = useState("");
  const [setId, setSetId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);

  const classRows = classes.data ?? [];
  const setRows = sets.data ?? [];
  const chosenClass = classId || classRows[0]?.id || "";
  const chosenSet = fixedSetId || setId || setRows[0]?.id || "";
  const excluded = useQuery({ ...quizExcludedWordsQuery(chosenSet), enabled: open && !!chosenSet });
  const ready = classRows.length > 0 && setRows.length > 0;

  async function submit() {
    if (!title.trim()) return void toast.error("숙제 이름을 입력해 주세요.");
    setBusy(true);
    try {
      await createHomework({ title: title.trim(), classId: chosenClass, setId: chosenSet, dueDate });
    } catch (e) {
      setBusy(false);
      return void toast.error(e instanceof Error ? e.message : "숙제를 내지 못했어요.");
    }
    setBusy(false);
    void queryClient.invalidateQueries({ queryKey: homeworkKeys.all });
    toast.success("숙제를 냈어요. 학생 화면에 바로 보여요.");
    setOpen(false);
    setTitle(defaultTitle);
    setDueDate("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> 숙제 내기
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>숙제 내기</DialogTitle>
          <DialogDescription>반과 단어 세트를 고르면 학생 화면에 숙제가 바로 보여요.</DialogDescription>
        </DialogHeader>
        {classes.isPending || sets.isPending ? (
          <LoadingState rows={2} />
        ) : !ready ? (
          <div className="rounded-2xl bg-muted/60 p-5 text-sm">
            <p className="font-bold">먼저 준비할 게 있어요</p>
            <ul className="mt-2 space-y-1 text-muted-foreground">
              {classRows.length === 0 && <li>· 반을 만들고 참여 코드를 학생에게 알려 주세요.</li>}
              {setRows.length === 0 && <li>· 단어 세트를 만들고 단어를 넣어 주세요.</li>}
            </ul>
            <div className="mt-4 flex gap-2">
              {classRows.length === 0 && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/teacher/classes">반 만들기</Link>
                </Button>
              )}
              {setRows.length === 0 && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/teacher/sets">세트 만들기</Link>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hw-title">숙제 이름</Label>
              <Input id="hw-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="1단원 단어 숙제" className="h-11 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>반</Label>
                <Select value={chosenClass} onValueChange={setClassId}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {classRows.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="hw-due">마감일 (선택)</Label>
                <Input id="hw-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-11 rounded-xl" />
              </div>
            </div>
            {excluded.isError ? (
              <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">퀴즈에서 빠지는 단어를 확인하지 못했어요. <button type="button" className="font-semibold text-primary" onClick={() => void excluded.refetch()}>다시 시도</button></p>
            ) : excluded.data && excluded.data.length > 0 ? (
              <div className="rounded-xl bg-warning-soft px-3 py-2 text-sm">
                <p className="font-semibold">퀴즈에서 빠지는 단어 {excluded.data.length}개</p>
                <ul className="mt-1 max-h-32 space-y-0.5 overflow-y-auto">
                  {excluded.data.map((w) => (
                    <li key={w.wordId}><span lang="en" className="font-en font-semibold">{w.word}</span> · {w.reason === "no-approved" ? "승인된 문장이 없어요" : w.reason === "not-learned" ? "아직 배우지 않은 형태예요" : "문장에서 형태를 찾을 수 없어요"}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {!fixedSetId && <div className="space-y-2">
              <Label>단어 세트</Label>
              <Select value={chosenSet} onValueChange={setSetId}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {setRows.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.title} · {s.wordCount}단어
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>}
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !ready}>
            {busy ? "내는 중…" : "숙제 내기"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
