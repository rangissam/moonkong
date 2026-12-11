import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ExternalLink,
  Lightbulb,
  MessageSquareQuote,
  PlayCircle,
  Star,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { MeaningResult, VerdictIcon } from "@/components/app/meaning-result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { REVIEW_EVIDENCE, type ReviewTestCase } from "@/lib/review-evidence";
import { isUnfairWrong, legacyGrade, type GradeResult } from "@/lib/meaning-grade";
import { gradeReviewCase } from "@/lib/meaning-grade.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/teacher/evidence")({
  head: () => ({
    meta: [
      { title: "왜 만들었나요? — 문콩 교사" },
      {
        name: "description",
        content:
          "클래스카드 리뷰 분석으로 찾은 '억울한 오답' 문제와, 리뷰 사례로 확인하는 문콩 AI 채점.",
      },
      { property: "og:title", content: "왜 만들었나요? — 문콩" },
      { property: "og:description", content: "리뷰 분석 → 문제 → 기능 → 리뷰 사례로 확인" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EvidencePage,
});

const EXPECTED_VERDICT = { 정답: "correct", 유사정답: "accepted", 오답: "wrong" } as const;
type Expected = keyof typeof EXPECTED_VERDICT;

function EvidencePage() {
  const { meta, complaintCategories, keyFinding, representativeCases, conclusion } =
    REVIEW_EVIDENCE;
  const cards = representativeCases.filter((c) => ["R1", "R3", "R4", "R6"].includes(c.id));
  return (
    <div>
      <PageHeader
        eyebrow={<span className="text-sm font-bold text-primary">근거 · 리뷰 분석</span>}
        title="왜 만들었나요?"
        description="클래스카드 리뷰를 보니 문제가 있었다 → 그래서 AI 유사 정답 채점을 만들었다 → 실제 리뷰 사례로 해결됐는지 확인했다"
      />

      <section aria-labelledby="source" className="rounded-2xl border bg-card p-5">
        <h2 id="source" className="text-sm font-bold text-muted-foreground">
          조사 방법
        </h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">출처</dt>
            <dd className="font-semibold">
              <a
                className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
                href={meta.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Google Play · 클래스카드 <ExternalLink className="size-3.5" />
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">수집일</dt>
            <dd className="font-semibold">{meta.collectedAt}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">분석한 리뷰</dt>
            <dd className="font-semibold">
              {meta.sampleSize}개 ({meta.sampleSort})
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">기간</dt>
            <dd className="font-semibold">{meta.samplePeriod}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          {meta.method} {meta.note}
        </p>
      </section>

      <section aria-labelledby="chart" className="mt-8">
        <h2 id="chart" className="text-xl font-extrabold">
          불만 유형별 리뷰
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          정답 판정 불만은 건수는 적지만, 리뷰 1개당 공감 수가 가장 많아요.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <Bars
            title="리뷰 수 (건)"
            items={complaintCategories.map((c) => ({
              label: c.label,
              value: c.count,
              highlight: c.highlight,
            }))}
          />
          <Bars
            title="리뷰 1개당 공감 수 (명)"
            items={complaintCategories.map((c) => ({
              label: c.label,
              value: c.avgHelpful,
              highlight: c.highlight,
            }))}
          />
        </div>
      </section>

      <section
        aria-labelledby="finding"
        className="mt-8 rounded-2xl bg-accent-foreground p-6 text-background"
      >
        <h2 id="finding" className="flex items-center gap-2 text-xl font-extrabold">
          <Lightbulb className="size-5" /> {keyFinding.headline}
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          {keyFinding.evidence.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          <b>원인</b> · {keyFinding.rootCause}
        </p>
        <p className="mt-1 text-sm">
          <b>해결</b> · {keyFinding.solution}
        </p>
      </section>

      <section aria-labelledby="cases" className="mt-8">
        <h2 id="cases" className="text-xl font-extrabold">
          대표 리뷰 (요약)
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => (
            <article key={c.id} className="flex flex-col rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5">
                  {c.id} · {c.type}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Star className="size-3.5 fill-warning text-warning" />
                  {c.star}
                </span>
              </div>
              <p className="mt-3 flex-1 text-sm">{c.summary}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>{c.date}</span>
                <span className="inline-flex items-center gap-1">
                  <ThumbsUp className="size-3.5" /> 공감 {c.helpful}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <CaseTester />

      <p className="mt-8 rounded-2xl border border-primary/30 bg-primary-soft p-4 text-sm font-semibold text-accent-foreground">
        <MessageSquareQuote className="mr-1 inline size-4" /> {conclusion}
      </p>
    </div>
  );
}

function Bars({
  title,
  items,
}: {
  title: string;
  items: { label: string; value: number; highlight: boolean }[];
}) {
  const max = Math.max(...items.map((i) => i.value));
  return (
    <figure className="rounded-2xl border bg-card p-5">
      <figcaption className="text-sm font-bold">{title}</figcaption>
      <ul className="mt-4 space-y-2.5">
        {items.map((i) => (
          <li
            key={i.label}
            className="grid grid-cols-[9rem_minmax(0,1fr)_3rem] items-center gap-2 text-xs sm:grid-cols-[12rem_minmax(0,1fr)_3rem]"
          >
            <span
              className={cn("truncate", i.highlight && "font-bold text-primary")}
              title={i.label}
            >
              {i.label}
            </span>
            <span className="h-3 rounded-full bg-muted">
              <span
                className={cn(
                  "block h-3 rounded-full",
                  i.highlight ? "bg-primary" : "bg-muted-foreground/40",
                )}
                style={{ width: `${(i.value / max) * 100}%` }}
              />
            </span>
            <span
              className={cn("text-right tabular-nums", i.highlight && "font-bold text-primary")}
            >
              {i.value}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

type Mode = "legacy" | "smart";
interface RowState {
  answer: string;
  smart?: GradeResult | undefined;
  loading?: boolean | undefined;
}

function CaseTester() {
  const cases = REVIEW_EVIDENCE.testCases;
  const [mode, setMode] = useState<Mode>("legacy");
  const [rows, setRows] = useState<Record<string, RowState>>(() =>
    Object.fromEntries(cases.map((c) => [c.caseRef, { answer: c.studentAnswer }])),
  );
  const [runningAll, setRunningAll] = useState(false);

  const rowOf = (ref: string): RowState => rows[ref] ?? { answer: "" };
  const update = (ref: string, patch: Partial<RowState>) =>
    setRows((r) => ({ ...r, [ref]: { answer: "", ...r[ref], ...patch } }));

  async function grade(c: ReviewTestCase) {
    const row = rowOf(c.caseRef);
    update(c.caseRef, { loading: true });
    try {
      const res = await gradeReviewCase({ data: { caseRef: c.caseRef, answer: row.answer } });
      update(c.caseRef, { smart: res.smart, loading: false });
    } catch (error) {
      update(c.caseRef, { loading: false });
      toast.error(error instanceof Error ? error.message : "채점하지 못했어요.");
    }
  }

  async function gradeAll() {
    setRunningAll(true);
    setMode("smart");
    for (const c of cases) await grade(c);
    setRunningAll(false);
  }

  const legacyUnfair = cases.filter((c) =>
    isUnfairWrong(legacyGrade(rowOf(c.caseRef).answer, c.answer), c.expectedAI as Expected),
  ).length;
  const graded = cases.filter((c) => rowOf(c.caseRef).smart);
  const smartMatches = graded.filter(
    (c) => rowOf(c.caseRef).smart?.verdict === EXPECTED_VERDICT[c.expectedAI as Expected],
  ).length;

  return (
    <section aria-labelledby="tester" className="mt-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="tester" className="text-xl font-extrabold">
            리뷰 사례로 확인하기
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            리뷰에 나온 답을 그대로 문제로 넣었어요. 학생 답을 바꿔서 직접 채점해 볼 수도 있어요.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            type="single"
            value={mode}
            onValueChange={(v) => v && setMode(v as Mode)}
            variant="outline"
            aria-label="채점 방식"
          >
            <ToggleGroupItem value="legacy">기존 방식</ToggleGroupItem>
            <ToggleGroupItem value="smart">문콩 AI 채점</ToggleGroupItem>
          </ToggleGroup>
          <Button onClick={() => void gradeAll()} disabled={runningAll}>
            <PlayCircle /> {runningAll ? "채점 중이에요" : "전체 AI 채점"}
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-destructive/10 px-3 py-1 font-semibold text-destructive">
          기존 방식 억울한 오답 {legacyUnfair} / {cases.length}
        </span>
        <span className="rounded-full bg-primary-soft px-3 py-1 font-semibold text-accent-foreground">
          문콩 AI 채점 기대 결과 일치{" "}
          {graded.length ? `${smartMatches} / ${graded.length}` : "채점 전"}
        </span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3">리뷰</th>
              <th className="px-4 py-3">단어 · 품사</th>
              <th className="px-4 py-3">정답 표기</th>
              <th className="px-4 py-3">학생 답</th>
              <th className="px-4 py-3">기대 결과</th>
              <th className="w-[22rem] px-4 py-3">
                {mode === "legacy" ? "기존 방식 결과" : "문콩 AI 채점 결과"}
              </th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => {
              const row = rowOf(c.caseRef);
              const legacy = legacyGrade(row.answer, c.answer);
              return (
                <tr key={c.caseRef} className="border-t align-top">
                  <td className="px-4 py-3 font-bold">{c.caseRef}</td>
                  <td className="px-4 py-3">
                    <span lang="en" className="font-en font-semibold">
                      {c.word}
                    </span>{" "}
                    · {c.pos}
                    <p lang="en" className="mt-1 text-xs text-muted-foreground">
                      {c.context}
                    </p>
                  </td>
                  <td className="px-4 py-3">{c.answer}</td>
                  <td className="px-4 py-3">
                    <Input
                      aria-label={`${c.caseRef} 학생 답`}
                      value={row.answer}
                      maxLength={60}
                      onChange={(e) =>
                        update(c.caseRef, { answer: e.target.value, smart: undefined })
                      }
                      className="h-9 w-36"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1">
                      <VerdictIcon
                        verdict={EXPECTED_VERDICT[c.expectedAI as Expected]}
                        className="size-4"
                      />
                      {c.expectedAI}
                    </span>
                    <p className="mt-1 text-xs text-muted-foreground">{c.reason}</p>
                  </td>
                  <td className="px-4 py-3">
                    {mode === "legacy" ? (
                      <MeaningResult result={legacy} compact />
                    ) : row.smart ? (
                      <MeaningResult result={row.smart} caseRef={c.caseRef} />
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void grade(c)}
                        disabled={row.loading}
                      >
                        {row.loading ? "채점 중이에요" : "AI 채점하기"}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        규칙(띄어쓰기·문장부호·괄호·대소문자)으로 결론이 나면 AI를 부르지 않아요. 뜻 판단이 필요한
        답만 교과서 문맥과 품사를 함께 보내 AI가 판정해요. 이 화면의 채점은 기록되지 않아요.
      </p>
    </section>
  );
}
