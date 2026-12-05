import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type LearningRecord = Database["public"]["Tables"]["learning_records"]["Row"];
export const learningRecordSchema = z.object({
  homeworkId: z.string().trim().min(1).max(100),
  kind: z.enum(["cards", "quiz"]),
  cards: z.number().int().min(0).max(10000).default(0),
  total: z.number().int().min(0).max(10000).default(0),
  score: z.number().int().min(0).max(10000).default(0),
  reviewCorrect: z.number().int().min(0).max(10000).default(0),
  wrongWordIds: z.array(z.string().min(1).max(100)).max(10000).default([]),
}).refine((r) => r.score <= r.total && r.reviewCorrect <= r.total - r.score);

export async function writeLearningRecord(input: z.input<typeof learningRecordSchema>) {
  const r = learningRecordSchema.parse(input);
  const { error } = await supabase.from("learning_records").insert({ homework_key: r.homeworkId, kind: r.kind, cards: r.cards, total: r.total, score: r.score, review_correct: r.reviewCorrect, wrong_word_ids: r.wrongWordIds });
  if (error) throw new Error("학습 기록을 저장하지 못했어요. 다시 시도해 주세요.");
}

export async function ownLearningRecords(): Promise<LearningRecord[]> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("로그인이 필요해요.");
  const result = await supabase.from("learning_records").select("*").eq("student_id", user.id).order("created_at", { ascending: false });
  if (result.error) throw new Error("학습 기록을 불러오지 못했어요.");
  return result.data;
}

export async function teacherLearningRecords() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요해요.");
  const role = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (role.error || role.data?.role !== "teacher") throw new Error("교사만 학생 기록을 볼 수 있어요.");
  const [records, profiles] = await Promise.all([
    supabase.from("learning_records").select("*").order("created_at", { ascending: false }),
    supabase.from("profiles").select("id,display_name"),
  ]);
  if (records.error || profiles.error) throw new Error("학생 기록을 불러오지 못했어요.");
  const names = new Map(profiles.data.map((p) => [p.id, p.display_name]));
  return records.data.map((r) => ({ ...r, studentName: names.get(r.student_id) || "학생" }));
}

export function latestQuizzes(records: LearningRecord[]) {
  const latest = new Map<string, LearningRecord>();
  for (const r of records) if (r.kind === "quiz" && !latest.has(r.homework_key)) latest.set(r.homework_key, r);
  return latest;
}