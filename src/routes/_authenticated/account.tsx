import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState, LoadingState } from "@/components/app/states";
import { BrandMark } from "@/components/app/brand";
import { meQueryOptions } from "@/lib/me";
import { roleHome } from "@/lib/access";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "내 정보 — 문콩" }, { name: "description", content: "이름과 비밀번호를 바꿔요." }] }),
  component: AccountPage,
});

function AccountPage() {
  const me = useQuery(meQueryOptions());
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState<"name" | "pw" | null>(null);
  useEffect(() => { if (me.data) setName(me.data.displayName); }, [me.data]);

  if (me.isPending) return <div className="mx-auto max-w-md px-4 py-16"><LoadingState label="내 정보를 불러오는 중이에요" rows={2} /></div>;
  if (me.isError || !me.data) return <div className="mx-auto max-w-md px-4 py-16"><ErrorState title="내 정보를 불러오지 못했어요" onRetry={() => void me.refetch()} /></div>;
  const user = me.data;
  const home = user.role ? roleHome(user.role) : "/start";

  async function saveName(e: FormEvent) {
    e.preventDefault();
    const v = name.trim();
    if (!v) { toast.error("이름을 입력해 주세요."); return; }
    if (v.length > 100) { toast.error("이름은 100자 이내로 입력해 주세요."); return; }
    setBusy("name");
    const { error } = await supabase.from("profiles").update({ display_name: v }).eq("id", user.id);
    setBusy(null);
    if (error) { toast.error("이름을 저장하지 못했어요. 다시 시도해 주세요."); return; }
    await qc.invalidateQueries({ queryKey: ["me"] });
    toast.success("이름을 바꿨어요.");
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (!current) { toast.error("지금 비밀번호를 입력해 주세요."); return; }
    if (next.length < 6) { toast.error("새 비밀번호는 6자 이상이어야 해요."); return; }
    if (next !== confirm) { toast.error("새 비밀번호가 서로 달라요."); return; }
    setBusy("pw");
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current } as never);
    setBusy(null);
    if (error) {
      const m = error.message.toLowerCase();
      toast.error(m.includes("current") || m.includes("invalid") ? "지금 비밀번호가 맞지 않아요."
        : m.includes("weak") || m.includes("pwned") || m.includes("leaked") ? "더 안전한 비밀번호를 써 주세요."
        : m.includes("same") ? "지금과 다른 비밀번호를 써 주세요." : "비밀번호를 바꾸지 못했어요. 다시 시도해 주세요.");
      return;
    }
    setCurrent(""); setNext(""); setConfirm("");
    toast.success("비밀번호를 바꿨어요.");
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
          <Link to={home} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground"><ArrowLeft className="size-4" /> 돌아가기</Link>
          <span className="ml-auto"><BrandMark className="text-sm" /></span>
        </div>
      </header>
      <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
        <h1 className="text-2xl font-bold">내 정보</h1>
        <section className="space-y-4 rounded-3xl border bg-background p-6">
          <div className="text-sm text-muted-foreground">
            <div>이메일: <span className="font-semibold text-foreground">{user.email}</span></div>
            <div>역할: <span className="font-semibold text-foreground">{user.role === "teacher" ? "선생님" : "학생"}</span></div>
          </div>
          <form onSubmit={saveName} className="space-y-2">
            <Label htmlFor="display-name">이름</Label>
            <div className="flex gap-2">
              <Input id="display-name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl" />
              <Button type="submit" disabled={busy !== null} className="h-11 rounded-xl">이름 저장</Button>
            </div>
          </form>
        </section>
        <form onSubmit={savePassword} className="space-y-4 rounded-3xl border bg-background p-6">
          <h2 className="font-bold">비밀번호 바꾸기</h2>
          <div className="space-y-2"><Label htmlFor="cur-pw">지금 비밀번호</Label><Input id="cur-pw" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className="h-11 rounded-xl" /></div>
          <div className="space-y-2"><Label htmlFor="new-pw">새 비밀번호</Label><Input id="new-pw" type="password" autoComplete="new-password" placeholder="6자 이상" value={next} onChange={(e) => setNext(e.target.value)} className="h-11 rounded-xl" /></div>
          <div className="space-y-2"><Label htmlFor="new-pw2">새 비밀번호 확인</Label><Input id="new-pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-11 rounded-xl" /></div>
          <Button type="submit" disabled={busy !== null} className="h-11 w-full rounded-xl">비밀번호 바꾸기</Button>
        </form>
      </main>
    </div>
  );
}
