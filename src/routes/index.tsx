import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/app/brand";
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

      <main className="mx-auto max-w-3xl px-6 pb-16 pt-12 sm:pt-20">
        <section className="rounded-3xl border bg-card p-8 shadow-[var(--shadow-soft)] sm:p-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-1.5 text-sm font-semibold text-accent-foreground">
            <BookOpen className="size-4" /> 중학교 영어 단어 학습
          </span>
          <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            외운 단어를<br />
            <span className="mark-word">문장 속에서</span> 다시 만나요
          </h1>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            문장단어는 교과서 문장으로 영어 단어의 쓰임을 익히는 학습 앱이에요.
            선생님은 단어에 문장을 연결하고 숙제를 내며, 학생은 카드 학습과 문장 빈칸 퀴즈로 연습해요.
          </p>
        </section>
      </main>
    </div>
  );
}
