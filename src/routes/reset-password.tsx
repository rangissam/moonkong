import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/app/brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "비밀번호 재설정 — 문장단어" },
      { name: "description", content: "새 비밀번호를 설정하세요." },
      { property: "og:title", content: "비밀번호 재설정 — 문장단어" },
      { property: "og:description", content: "새 비밀번호를 설정하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) return void toast.error("비밀번호는 6자 이상이어야 해요.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error("비밀번호를 바꾸지 못했어요. 링크를 다시 받아 주세요.");
    toast.success("비밀번호를 바꿨어요.");
    void navigate({ to: "/start", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <BrandMark className="mb-8" />
      <div className="w-full max-w-md rounded-[2rem] border bg-card p-8 shadow-[var(--shadow-soft)]">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <KeyRound className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold">새 비밀번호 설정</h1>
        {ready ? (
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pw">새 비밀번호</Label>
              <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 rounded-xl" autoComplete="new-password" />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} 비밀번호 바꾸기
            </Button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">메일로 받은 비밀번호 재설정 링크를 눌러 이 화면에 들어와 주세요.</p>
        )}
      </div>
    </div>
  );
}
