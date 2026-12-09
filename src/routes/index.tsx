import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark, mascotUrl } from "@/components/app/brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "문콩 — 교과서 문장 속에서 익히는 영어 단어" },
      { name: "description", content: "단어마다 교과서 문장과 학년 수준 예문을 연결하고, 숙제는 문장 빈칸 채우기로. 중학교 영어 교사와 학생을 위한 단어 학습 앱." },
      { property: "og:title", content: "문콩 — 교과서 문장 속에서 익히는 영어 단어" },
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

      <main className="mx-auto max-w-5xl px-6 pb-12 pt-6 sm:pt-12">
        <section className="grid items-center gap-6 rounded-[2rem] border bg-card p-7 shadow-[var(--shadow-soft)] sm:grid-cols-[1.15fr_1fr] sm:p-8 lg:p-12">
          <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-1.5 text-sm font-semibold text-accent-foreground">
            <BookOpen className="size-4" /> 중학교 영어 단어 학습
          </span>
          <p className="mt-6 text-lg font-extrabold text-primary">단어 한 알, 문장으로 쑥!</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">
            단어를 배우고,<br />
            <span className="mark-word">문장으로</span> 펼쳐요
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
            문콩은 외운 영어 단어를 교과서 문장 속에서 다시 만나는 학습 앱이에요.
            카드로 익히고, 문장 빈칸을 채우며 단어의 쓰임을 배워요.
          </p>
          </div>
          <figure className="mx-auto w-full max-w-xs lg:max-w-sm">
            <img src={mascotUrl} width={1024} height={1024} fetchPriority="high" alt="책을 펼치자 단어 조각이 피어나는 초록 새싹 캐릭터 문콩" className="aspect-square w-full rounded-[2rem] object-cover" />
            <figcaption className="mt-3 text-center text-sm font-medium text-muted-foreground">
              작은 단어를 문장으로 키우는 친구, <span className="font-bold text-primary">문콩</span>
            </figcaption>
          </figure>
        </section>
      </main>
    </div>
  );
}
