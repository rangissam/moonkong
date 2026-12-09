import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { meQueryOptions } from "@/lib/me";
import { emailSchema, signinSchema, signupSchema } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandMark } from "@/components/app/brand";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "로그인 — 문콩" },
      { name: "description", content: "문콩에 로그인하거나 새 계정을 만드세요." },
      { property: "og:title", content: "로그인 — 문콩" },
      { property: "og:description", content: "교사와 학생 모두 이메일로 로그인해요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function authErrorMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return "이메일 또는 비밀번호가 맞지 않아요.";
  if (/email not confirmed/i.test(message)) return "이메일 인증을 먼저 완료해 주세요.";
  if (/already registered/i.test(message)) return "이미 가입된 이메일이에요. 로그인해 주세요.";
  if (/password/i.test(message) && /least/i.test(message)) return "비밀번호는 6자 이상이어야 해요.";
  return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [teacherCode, setTeacherCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const me = useQuery(meQueryOptions());

  useEffect(() => {
    if (me.data) void navigate({ to: "/start", replace: true });
  }, [me.data, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = mode === "signup" ? signupSchema.safeParse({ email, password, name }) : mode === "signin" ? signinSchema.safeParse({ email, password }) : emailSchema.safeParse(email);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "입력한 내용을 확인해 주세요.");
      return;
    }
    const cleanEmail = email.trim();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        await me.refetch();
        void navigate({ to: "/start", replace: true });
      } else if (mode === "signup") {
        if (!name.trim()) throw new Error("name");
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim(), ...(teacherCode.trim() ? { teacher_code: teacherCode.trim() } : {}) } },
        });
        if (error) throw new Error(teacherCode.trim() && /database error/i.test(error.message) ? "teacher_code" : error.message);
        if (!data.session) setSentTo(cleanEmail);
        else { await me.refetch(); void navigate({ to: "/start", replace: true }); }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("비밀번호 재설정 메일을 보냈어요.");
        setMode("signin");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setFormError(msg === "name" ? "이름을 입력해 주세요." : msg === "teacher_code" ? "선생님 코드가 맞지 않아요. 학생이라면 코드 칸을 비워 주세요." : authErrorMessage(msg));
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) throw result.error;
      if (!result.redirected) { await me.refetch(); void navigate({ to: "/start", replace: true }); }
    } catch { toast.error("소셜 로그인에 실패했어요. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link to="/" className="mb-8">
        <BrandMark />
      </Link>
      <div className="w-full max-w-md rounded-[2rem] border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
        {sentTo ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <MailCheck className="size-7" />
            </div>
            <h1 className="mt-5 text-xl font-bold">메일함을 확인해 주세요</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              <b>{sentTo}</b>로 인증 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.
            </p>
            <Button variant="outline" className="mt-6" onClick={() => { setSentTo(null); setMode("signin"); }}>
              로그인 화면으로
            </Button>
          </div>
        ) : (
          <>
            {mode === "forgot" ? (
              <div>
                <h1 className="text-xl font-bold">비밀번호 찾기</h1>
                <p className="mt-1 text-sm text-muted-foreground">가입한 이메일로 재설정 링크를 보내 드려요.</p>
              </div>
            ) : (
              <Tabs value={mode} onValueChange={(v) => { setMode(v as Mode); setFormError(""); }}>
                <TabsList className="grid h-12 w-full grid-cols-2 rounded-2xl">
                  <TabsTrigger value="signin" className="rounded-xl">로그인</TabsTrigger>
                  <TabsTrigger value="signup" className="rounded-xl">회원가입</TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            <form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div className="space-y-2">
                  <Label htmlFor="name">이름</Label>
                  <Input maxLength={100} disabled={busy} id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="홍길동" className="h-11 rounded-xl" autoComplete="name" />
                </div>
              )}
              {mode === "signup" && (
                <div className="space-y-2">
                  <Label htmlFor="teacher-code">선생님 코드 (선생님만)</Label>
                  <Input maxLength={64} disabled={busy} id="teacher-code" value={teacherCode} onChange={(e) => setTeacherCode(e.target.value)} placeholder="학생은 비워 두세요" className="h-11 rounded-xl" autoComplete="off" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">이메일</Label>
                <Input maxLength={255} disabled={busy} id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@school.kr" className="h-11 rounded-xl" autoComplete="email" />
              </div>
              {mode !== "forgot" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">비밀번호</Label>
                    {mode === "signin" && (
                      <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => { setMode("forgot"); setFormError(""); }}>
                        비밀번호를 잊었어요
                      </Button>
                    )}
                  </div>
                  <Input maxLength={128} disabled={busy} id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6자 이상" className="h-11 rounded-xl" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
                </div>
              )}
              {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                {busy ? (mode === "signin" ? "로그인 중이에요" : mode === "signup" ? "가입 중이에요" : "메일을 보내는 중이에요") : mode === "signin" ? "로그인" : mode === "signup" ? "가입하기" : "재설정 링크 보내기"}
              </Button>
              {mode === "forgot" && (
                <Button type="button" variant="ghost" className="w-full" onClick={() => setMode("signin")}>
                  로그인으로 돌아가기
                </Button>
              )}
            </form>

            {mode !== "forgot" && (
              <>
                <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                  <div className="h-px flex-1 bg-border" /> 또는 <div className="h-px flex-1 bg-border" />
                </div>
                <div className="space-y-3">
                  <Button type="button" variant="outline" size="lg" className="w-full" disabled={busy} onClick={() => social("google")}>
                    <GoogleLogo /> Google로 계속하기
                  </Button>
                  <Button type="button" variant="outline" size="lg" className="w-full" disabled={busy} onClick={() => social("lovable")}>
                    <LovableMark className="size-[18px]" /> Lovable로 계속하기
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
