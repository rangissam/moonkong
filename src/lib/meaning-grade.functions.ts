import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  MAX_ANSWER_LENGTH,
  MEANING_GRADER_SYSTEM,
  gradeCacheKey,
  legacyGrade,
  ruleGrade,
  toGradeResult,
  type GradeResult,
} from "./meaning-grade";
import { findReviewCase } from "./review-evidence";

// 같은 단어·같은 답에는 같은 판정을 돌려준다. 서버 인스턴스 메모리 캐시라 재시작하면 비워진다.
const cache = new Map<string, GradeResult>();
const CACHE_LIMIT = 500;

interface MeaningTarget {
  word: string;
  partOfSpeech: string;
  accepted: string;
  context: string;
}

async function judgeWithAI(target: MeaningTarget, answer: string): Promise<GradeResult> {
  const key = gradeCacheKey(target.word, target.partOfSpeech, target.accepted, answer);
  const hit = cache.get(key);
  if (hit) return hit;
  const { streamChatCompletion } = await import("@lovable.dev/ai-gateway");
  const stream = await streamChatCompletion({
    model: "google/gemini-3.8-flash",
    messages: [
      { role: "system", content: MEANING_GRADER_SYSTEM },
      {
        role: "user",
        content: JSON.stringify({
          word: target.word,
          partOfSpeech: target.partOfSpeech,
          acceptedAnswers: target.accepted,
          contextSentence: target.context,
          studentAnswer: answer.trim(),
        }),
      },
    ],
    response_format: { type: "json_object" },
  });
  let text = "";
  for await (const event of stream)
    for (const choice of event.choices) text += choice.delta.content ?? "";
  const result = toGradeResult(text);
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, result);
  return result;
}

async function smartGrade(target: MeaningTarget, answer: string): Promise<GradeResult> {
  const byRule = ruleGrade(answer, target.accepted);
  if (byRule) return byRule;
  try {
    return await judgeWithAI(target, answer);
  } catch (error) {
    console.error("meaning grading failed", error);
    throw new Error("AI 채점을 하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
}

const answerSchema = z.string().max(MAX_ANSWER_LENGTH * 3);

/** 근거 페이지: 리뷰 사례 문제를 기존 방식과 문콩 채점으로 함께 채점한다(교사 전용, 기록 없음). */
export const gradeReviewCase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ caseRef: z.string().max(10), answer: answerSchema }))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "teacher",
    });
    if (role.error || !role.data) throw new Error("교사 계정에서만 볼 수 있어요.");
    const c = findReviewCase(data.caseRef);
    if (!c) throw new Error("리뷰 사례를 찾을 수 없어요.");
    const target = { word: c.word, partOfSpeech: c.pos, accepted: c.answer, context: c.context };
    return {
      legacy: legacyGrade(data.answer, c.answer),
      smart: await smartGrade(target, data.answer),
    };
  });

/** 학생 카드: 단어 뜻 써 보기. 정답 키는 서버가 DB에서 직접 읽고, 결과는 저장하지 않는 연습용이다. */
export const gradeMeaningPractice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ wordId: z.string().uuid(), answer: answerSchema }))
  .handler(async ({ data, context }) => {
    const client = context.supabase;
    const word = await client
      .from("words")
      .select("word,meaning,part_of_speech")
      .eq("id", data.wordId)
      .maybeSingle();
    if (word.error || !word.data) throw new Error("단어를 찾을 수 없어요.");
    const links = await client
      .from("word_sentence_links")
      .select("bank_sentences(text,source)")
      .eq("word_id", data.wordId)
      .eq("status", "approved")
      .limit(5);
    const sentences = (links.data ?? [])
      .map((l) => l.bank_sentences as { text: string; source: string } | null)
      .filter((s): s is { text: string; source: string } => !!s);
    const context_ = (sentences.find((s) => s.source === "textbook") ?? sentences[0])?.text ?? "";
    const target = {
      word: word.data.word,
      partOfSpeech: word.data.part_of_speech,
      accepted: word.data.meaning,
      context: context_,
    };
    const smart = await smartGrade(target, data.answer);
    return { smart, meaning: word.data.meaning };
  });
