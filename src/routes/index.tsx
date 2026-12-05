import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Flame, GraduationCap, Presentation, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/app/brand";
import { SourceBadge } from "@/components/app/labels";
import { ProgressRing } from "@/components/app/progress-ring";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "문장단어 — 교과서 문장 속에서 익히는 영어 단어" },
      { name: "description", content: "단어마다 교과서 문장과 학년 수준 예문을 연결하고, 숙제는 문장 빈칸 채우기로. 중학교 영어 교사와 학생을 위한 단어 학습 앱." },
      { property: "og:title", content: "문장단어 — 교과서 문장 속에서 익히는 영어 단어" },
      { property: "og:description", content: "단어-뜻 암기를 넘어, 교과서 지문 속 쓰임까지 익히는 단어 학습." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <BrandMark />
        {signedIn ? (
          <Button asChild>
            <Link to="/start">
              내 화면으로 <ArrowRight />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link to="/auth">로그인</Link>
          </Button>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24">
        <section className="grid items-center gap-12 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-1.5 text-sm font-semibold text-accent-foreground">
              <BookOpen className="size-4" /> 중학교 영어 단어 학습
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              단어는 뜻이 아니라
              <br />
              <span className="mark-word">문장 속에서</span> 외워요
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">
              단어마다 교과서 문장과 학년 수준 예문을 연결하고, 숙제는 문장 빈칸 채우기로 냅니다. 교과서 지문에서 그 단어를 다시 만나도 쓰임이 떠올라요.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to={signedIn ? "/start" : "/auth"}>
                  <Presentation /> 교사로 시작하기
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={signedIn ? "/start" : "/auth"}>
                  <GraduationCap /> 학생으로 시작하기
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-[2rem] border bg-card p-6 shadow-[var(--shadow-soft)] md:p-8">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-muted-foreground">문장 빈칸 퀴즈 · 3 / 6</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-streak-soft px-3 py-1 text-sm font-bold text-streak">
                  <Flame className="size-4" /> 4일 연속
                </span>
              </div>
              <p lang="en" className="font-en mt-8 text-2xl leading-relaxed">
                Why don't you <span className="inline-block min-w-24 rounded-lg border-b-4 border-highlight bg-highlight/30 px-2 text-center text-muted-foreground">?</span> our club?
              </p>
              <p className="mt-3 text-sm text-muted-foreground">우리 동아리에 들어오는 게 어때?</p>
              <div className="mt-4">
                <SourceBadge source="textbook" unit={1} />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {["join", "visit", "skip", "solve"].map((c) => (
                  <div key={c} lang="en" className={`font-en rounded-2xl border-2 px-4 py-3 text-center text-lg ${c === "join" ? "border-primary bg-primary-soft" : ""}`}>
                    {c}
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-16 -left-4 hidden items-center gap-3 rounded-3xl border bg-card p-4 shadow-[var(--shadow-soft)] sm:flex">
              <ProgressRing value={5} max={6} size={56} stroke={7}>
                <span className="text-xs font-bold">83%</span>
              </ProgressRing>
              <div className="text-sm">
                <div className="font-bold">1단원 숙제</div>
                <div className="text-muted-foreground">6개 중 5개 정답</div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 grid gap-6 md:grid-cols-3">
          {[
            { icon: BookOpen, title: "교과서 문장 연결", body: "단어마다 교과서 몇 단원 문장인지 출처를 함께 보여 줘요." },
            { icon: Sparkles, title: "AI 예문은 승인 후 공개", body: "AI가 만든 학년 수준 예문은 선생님이 승인해야 학생에게 보여요." },
            { icon: Trophy, title: "연속 학습과 배지", body: "연속 학습일, 진행 링, 배지로 매일 조금씩 이어 가요." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-3xl border bg-card p-7 shadow-[var(--shadow-soft)]">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Icon className="size-6" />
              </div>
              <h2 className="mt-5 text-lg font-bold">{title}</h2>
              <p className="mt-2 text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
