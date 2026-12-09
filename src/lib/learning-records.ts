import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type LearningRecord = Database["public"]["Tables"]["learning_records"]["Row"];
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