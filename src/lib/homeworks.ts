import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mockFetch } from "./preview-state";
import { writeLearningRecord, type LearningRecord } from "./learning-records";
import { visibleToStudents } from "./quiz";
import type { Grade, Homework, LinkMethod, QuizAnswerRecord, Sentence, SentenceStatus, StudentResult, Word, WordSet } from "./types";

// 교사·학생의 실제 숙제 데이터 (Lovable Cloud). 화면 모양은 예시 데이터 시절과 같다.
export const homeworkKeys = { all: ["homework"] as const };

function fail(message: string): never {
  throw new Error(message);
}

async function myId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? fail("로그인이 필요해요.");
}

/** 여러 줄을 읽되, 실패하면 화면이 보여 줄 한국어 메시지로 바꾼다. */
async function many<T>(run: () => PromiseLike<{ data: T[] | null; error: unknown }>, message: string): Promise<T[]> {
  const r = await run();
  if (r.error) fail(message);
  return r.data ?? [];
}

/** 한 줄을 읽는다. 없으면 null. */
async function one<T>(run: () => PromiseLike<{ data: T | null; error: unknown }>, message: string): Promise<T | null> {
  const r = await run();
  if (r.error) fail(message);
  return r.data ?? null;
}

// ---------- rows ----------
type ClassRow = { id: string; name: string; grade: number; join_code: string };
type SetRow = { id: string; title: string; grade: number; unit: number; description: string };
type WordRow = { id: string; set_id: string; word: string; meaning: string; part_of_speech: string };
type HomeworkRow = { id: string; title: string; class_id: string; set_id: string; due_date: string | null };
type MemberRow = { class_id: string; student_id: string };
type ProfileRow = { id: string; display_name: string };
type SubmissionRow = { id: string; homework_id: string; student_id: string; score: number; total: number; created_at: string; answers: unknown };
type LinkRow = {
  id: string; word_id: string; form: string; method: string; status: string; score: number;
  bank_sentences: { text: string; translation: string; source: string; unit: number | null } | null;
};

const toSet = (s: SetRow): WordSet => ({ id: s.id, title: s.title, grade: s.grade as Grade, unit: s.unit, description: s.description });
const toWord = (w: WordRow): Word => ({ id: w.id, setId: w.set_id, word: w.word, meaning: w.meaning, partOfSpeech: w.part_of_speech });
const toHomework = (h: HomeworkRow, className: string): Homework => ({
  id: h.id, title: h.title, setId: h.set_id, className, dueDate: h.due_date ?? "",
});

const toSentence = (l: LinkRow): Sentence => ({
  id: l.id,
  wordId: l.word_id,
  text: l.bank_sentences?.text ?? "",
  translation: l.bank_sentences?.translation ?? "",
  answerForm: l.form,
  source: l.method === "ai" ? "ai" : ((l.bank_sentences?.source as "textbook" | "ai") ?? "textbook"),
  unit: l.bank_sentences?.unit ?? null,
  status: l.status as SentenceStatus,
  method: l.method as LinkMethod,
});

// ---------- 순수 규칙 (테스트 대상) ----------
export interface QuizAnswers {
  wrongWordIds: string[];
  reviewCorrect: number;
  answers: QuizAnswerRecord[];
}

function parseAnswerRecord(raw: unknown): QuizAnswerRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (
    typeof o["wordId"] !== "string" ||
    typeof o["word"] !== "string" ||
    typeof o["answer"] !== "string" ||
    typeof o["firstTryCorrect"] !== "boolean" ||
    typeof o["baseFormAttempt"] !== "boolean" ||
    typeof o["hintUsed"] !== "boolean"
  ) return null;
  return {
    wordId: o["wordId"],
    word: o["word"],
    answer: o["answer"],
    firstTryCorrect: o["firstTryCorrect"],
    baseFormAttempt: o["baseFormAttempt"],
    hintUsed: o["hintUsed"],
    ...(typeof o["finalCorrect"] === "boolean" ? { finalCorrect: o["finalCorrect"] } : {}),
  };
}

/** 제출의 answers(jsonb)를 함부로 믿지 않고 안전한 형태로 읽는다. */
export function parseQuizAnswers(raw: unknown): QuizAnswers {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { wrongWordIds: [], reviewCorrect: 0, answers: [] };
  const o = raw as Record<string, unknown>;
  const rawIds = o["wrongWordIds"];
  const rawReview = o["reviewCorrect"];
  const rawAnswers = o["answers"];
  const answers = Array.isArray(rawAnswers)
    ? rawAnswers.map(parseAnswerRecord).filter((x): x is QuizAnswerRecord => x !== null)
    : [];
  const legacyIds = Array.isArray(rawIds) ? rawIds.filter((x): x is string => typeof x === "string") : [];
  const ids = answers.length > 0
    ? [...new Set(answers.filter((a) => !a.firstTryCorrect).map((a) => a.wordId))]
    : legacyIds;
  const rc = typeof rawReview === "number" && Number.isFinite(rawReview) ? rawReview : 0;
  return { wrongWordIds: ids, reviewCorrect: rc, answers };
}

/** 점수와 다시 볼 단어는 문제별 첫 시도 기록에서만 계산한다. */
export function summarizeQuizAnswers(answers: QuizAnswerRecord[]) {
  return {
    total: answers.length,
    firstTryCorrect: answers.filter((a) => a.firstTryCorrect).length,
    wrongWordIds: [...new Set(answers.filter((a) => !a.firstTryCorrect).map((a) => a.wordId))],
  };
}

export interface WordFirstTryAccuracy {
  word: Word;
  correct: number;
  attempts: number;
  percent: number;
}

/** 학생별 최신 제출의 문제 기록을 모아 정답률이 낮은 단어부터 정렬한다. */
export function wordFirstTryAccuracy(results: { answers: QuizAnswerRecord[] }[], words: Word[]): WordFirstTryAccuracy[] {
  const totals = new Map<string, { correct: number; attempts: number }>();
  for (const answer of results.flatMap((r) => r.answers)) {
    const stat = totals.get(answer.wordId) ?? { correct: 0, attempts: 0 };
    stat.attempts += 1;
    if (answer.firstTryCorrect) stat.correct += 1;
    totals.set(answer.wordId, stat);
  }
  return words
    .map((word) => {
      const stat = totals.get(word.id);
      if (!stat || stat.attempts === 0) return null;
      return { word, ...stat, percent: Math.round((stat.correct / stat.attempts) * 100) };
    })
    .filter((x): x is WordFirstTryAccuracy => x !== null)
    .sort((a, b) => a.percent - b.percent || b.attempts - a.attempts || a.word.word.localeCompare(b.word.word));
}

/** 숙제·학생마다 가장 최근 제출만 남긴다. */
export function latestSubmissions(rows: SubmissionRow[]): Map<string, SubmissionRow> {
  const latest = new Map<string, SubmissionRow>();
  for (const r of rows) {
    const key = `${r.homework_id}:${r.student_id}`;
    const seen = latest.get(key);
    if (!seen || new Date(r.created_at).getTime() > new Date(seen.created_at).getTime()) latest.set(key, r);
  }
  return latest;
}

/** 제출한 학생들의 평균 점수(0~100). 한 문제도 안 풀면 0. */
export function averagePercent(rows: { score: number; total: number }[]): number {
  const done = rows.filter((r) => r.total > 0);
  if (done.length === 0) return 0;
  return Math.round((done.reduce((a, r) => a + r.score / r.total, 0) / done.length) * 100);
}

/** 학습 기록에서 학습한 날(YYYY-MM-DD)을 중복 없이. */
export function studyDays(records: { created_at: string }[]): string[] {
  const days = new Set<string>();
  for (const r of records) {
    const d = new Date(r.created_at);
    days.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  return [...days];
}

// ---------- 교사: 반 ----------
export interface ClassSummary {
  id: string;
  name: string;
  grade: Grade;
  joinCode: string;
  studentCount: number;
  homeworkCount: number;
}

export const teacherClassesQuery = () =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "teacher", "classes"],
    queryFn: () =>
      mockFetch<ClassSummary[]>(async () => {
        const uid = await myId();
        const classes = await many<ClassRow>(
          () => supabase.from("classes").select("id,name,grade,join_code").eq("teacher_id", uid).order("created_at", { ascending: false }),
          "반을 불러오지 못했어요.",
        );
        const ids = classes.map((c) => c.id);
        if (ids.length === 0) return [];
        const members = await many<MemberRow>(
          () => supabase.from("class_members").select("class_id,student_id").in("class_id", ids),
          "반 학생 수를 세지 못했어요.",
        );
        const homeworks = await many<{ class_id: string }>(
          () => supabase.from("homeworks").select("class_id").in("class_id", ids),
          "반 숙제 수를 세지 못했어요.",
        );
        return classes.map((c) => ({
          id: c.id,
          name: c.name,
          grade: c.grade as Grade,
          joinCode: c.join_code,
          studentCount: members.filter((m) => m.class_id === c.id).length,
          homeworkCount: homeworks.filter((h) => h.class_id === c.id).length,
        }));
      }, []),
  });

export async function createClass(input: { name: string; grade: Grade }): Promise<string> {
  const name = input.name.trim();
  if (!name) fail("반 이름을 입력해 주세요.");
  if (name.length > 60) fail("반 이름은 60자 이내로 입력해 주세요.");
  const row = await one<{ join_code: string }>(
    () => supabase.from("classes").insert({ name, grade: input.grade }).select("join_code").single(),
    "반을 만들지 못했어요. 교사 계정인지 확인해 주세요.",
  );
  if (!row) fail("반을 만들지 못했어요. 교사 계정인지 확인해 주세요.");
  return row.join_code;
}

// ---------- 학생: 반 참여 ----------
export interface StudentClass {
  id: string;
  name: string;
  grade: Grade;
}

export const studentClassesQuery = () =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "student", "classes"],
    queryFn: () =>
      mockFetch<StudentClass[]>(async () => {
        await myId();
        const classes = await many<ClassRow>(
          () => supabase.from("classes").select("id,name,grade,join_code").order("created_at", { ascending: false }),
          "내 반을 불러오지 못했어요.",
        );
        return classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade as Grade }));
      }, []),
  });

/** 참여 실패 메시지를 학생용 한국어 안내로 바꾼다. */
export function joinErrorMessage(raw: string | undefined): string {
  const m = raw ?? "";
  if (m.includes("참여 코드를 찾을 수 없어요")) return "참여 코드가 맞지 않아요. 선생님께 다시 확인해 주세요.";
  if (m.includes("학생만")) return "학생 계정만 반에 참여할 수 있어요.";
  if (m.includes("로그인")) return "로그인이 필요해요. 다시 로그인해 주세요.";
  return "반에 참여하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

/** 반에 참여한다. 이미 참여한 반이면 알려 준다. */
export async function joinClass(code: string, alreadyJoinedIds: string[] = []) {
  const trimmed = code.trim();
  if (!trimmed) fail("참여 코드를 입력해 주세요.");
  const { data, error } = await supabase.rpc("join_class", { _code: trimmed });
  if (error) fail(joinErrorMessage(error.message));
  if (data && alreadyJoinedIds.includes(data)) fail("이미 참여한 반이에요.");
}

/** 첫 반 기본 학년: 가장 최근 세트의 학년, 없으면 1학년. */
export function firstClassGrade(setGradesNewestFirst: number[]): Grade {
  const g = setGradesNewestFirst.find((x) => x >= 1 && x <= 3);
  return (g ?? 1) as Grade;
}

let ensuring: Promise<void> | null = null;
/** 교사의 반이 하나도 없으면 "우리 반"을 한 번만 만든다. */
export function ensureTeacherClass(): Promise<void> {
  if (!ensuring) {
    ensuring = (async () => {
      const uid = await myId();
      const { count, error } = await supabase.from("classes").select("id", { count: "exact", head: true }).eq("teacher_id", uid);
      if (error) fail("반을 확인하지 못했어요.");
      if ((count ?? 0) > 0) return;
      const { data: sets } = await supabase.from("word_sets").select("grade").eq("teacher_id", uid).order("created_at", { ascending: false }).limit(1);
      await createClass({ name: "우리 반", grade: firstClassGrade((sets ?? []).map((r) => r.grade)) });
    })().catch((e: unknown) => {
      ensuring = null;
      throw e;
    });
  }
  return ensuring;
}

// ---------- 교사: 숙제 ----------
export interface HomeworkSummary extends Homework {
  classId: string;
  set: WordSet;
  wordCount: number;
  studentCount: number;
  submittedCount: number;
  averagePercent: number;
}

export async function createHomework(input: { title: string; classId: string; setId: string; dueDate: string }) {
  const title = input.title.trim();
  if (!title) fail("숙제 이름을 입력해 주세요.");
  if (title.length > 100) fail("숙제 이름은 100자 이내로 입력해 주세요.");
  if (!input.classId) fail("반을 선택해 주세요.");
  if (!input.setId) fail("단어 세트를 선택해 주세요.");
  const due = input.dueDate.trim();
  const { error } = await supabase.from("homeworks").insert({
    title,
    class_id: input.classId,
    set_id: input.setId,
    due_date: due ? due : null,
  });
  if (error) fail("숙제를 내지 못했어요. 반과 세트를 확인해 주세요.");
}

export const teacherHomeworksQuery = () =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "teacher", "homeworks"],
    queryFn: () =>
      mockFetch<HomeworkSummary[]>(async () => {
        const uid = await myId();
        const rows = await many<HomeworkRow>(
          () =>
            supabase
              .from("homeworks")
              .select("id,title,class_id,set_id,due_date")
              .eq("teacher_id", uid)
              .order("created_at", { ascending: false }),
          "숙제를 불러오지 못했어요.",
        );
        if (rows.length === 0) return [];
        const classIds = [...new Set(rows.map((r) => r.class_id))];
        const setIds = [...new Set(rows.map((r) => r.set_id))];
        const hwIds = rows.map((r) => r.id);
        const classes = await many<ClassRow>(
          () => supabase.from("classes").select("id,name,grade,join_code").in("id", classIds),
          "반 이름을 불러오지 못했어요.",
        );
        const sets = await many<SetRow>(
          () => supabase.from("word_sets").select("id,title,grade,unit,description").in("id", setIds),
          "단어 세트를 불러오지 못했어요.",
        );
        const words = await many<{ set_id: string }>(
          () => supabase.from("words").select("set_id").in("set_id", setIds),
          "단어 수를 세지 못했어요.",
        );
        const members = await many<MemberRow>(
          () => supabase.from("class_members").select("class_id,student_id").in("class_id", classIds),
          "반 학생을 불러오지 못했어요.",
        );
        const submissions = await many<SubmissionRow>(
          () =>
            supabase
              .from("homework_submissions")
              .select("id,homework_id,student_id,score,total,created_at,answers")
              .in("homework_id", hwIds),
          "제출을 불러오지 못했어요.",
        );

        const classById = new Map(classes.map((c) => [c.id, c]));
        const setById = new Map(sets.map((s) => [s.id, toSet(s)]));
        const wordCount = new Map<string, number>();
        for (const w of words) wordCount.set(w.set_id, (wordCount.get(w.set_id) ?? 0) + 1);
        const studentCount = new Map<string, number>();
        for (const m of members) studentCount.set(m.class_id, (studentCount.get(m.class_id) ?? 0) + 1);
        const own = [...latestSubmissions(submissions).values()];
        const byHomework = new Map<string, SubmissionRow[]>();
        for (const s of own) {
          const list = byHomework.get(s.homework_id) ?? [];
          list.push(s);
          byHomework.set(s.homework_id, list);
        }

        return rows
          .map((h) => {
            const cls = classById.get(h.class_id);
            const set = setById.get(h.set_id);
            if (!cls || !set) return null;
            const subs = byHomework.get(h.id) ?? [];
            return {
              ...toHomework(h, cls.name),
              classId: h.class_id,
              set,
              wordCount: wordCount.get(h.set_id) ?? 0,
              studentCount: studentCount.get(h.class_id) ?? 0,
              submittedCount: subs.length,
              averagePercent: averagePercent(subs),
            } satisfies HomeworkSummary;
          })
          .filter((x): x is HomeworkSummary => x !== null);
      }, []),
  });

export interface HomeworkResultDetail {
  homework: HomeworkSummary;
  results: StudentResult[];
  words: Word[];
}

export const homeworkResultQuery = (homeworkId: string) =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "teacher", "homework", homeworkId],
    queryFn: () =>
      mockFetch<HomeworkResultDetail | null>(async () => {
        const uid = await myId();
        const h = await one<HomeworkRow>(
          () =>
            supabase
              .from("homeworks")
              .select("id,title,class_id,set_id,due_date")
              .eq("id", homeworkId)
              .eq("teacher_id", uid)
              .maybeSingle(),
          "숙제를 불러오지 못했어요.",
        );
        if (!h) return null;
        const cls = await one<ClassRow>(
          () => supabase.from("classes").select("id,name,grade,join_code").eq("id", h.class_id).maybeSingle(),
          "반을 불러오지 못했어요.",
        );
        const set = await one<SetRow>(
          () => supabase.from("word_sets").select("id,title,grade,unit,description").eq("id", h.set_id).maybeSingle(),
          "단어 세트를 불러오지 못했어요.",
        );
        if (!cls || !set) return null;
        const words = await many<WordRow>(
          () => supabase.from("words").select("id,set_id,word,meaning,part_of_speech").eq("set_id", h.set_id).order("created_at"),
          "단어를 불러오지 못했어요.",
        );
        const members = await many<MemberRow>(
          () => supabase.from("class_members").select("class_id,student_id").eq("class_id", h.class_id),
          "반 학생을 불러오지 못했어요.",
        );
        const submissions = await many<SubmissionRow>(
          () =>
            supabase
              .from("homework_submissions")
              .select("id,homework_id,student_id,score,total,created_at,answers")
              .eq("homework_id", homeworkId),
          "제출을 불러오지 못했어요.",
        );
        const cards = await many<{ student_id: string; cards: number }>(
          () => supabase.from("learning_records").select("student_id,cards").eq("kind", "cards").eq("homework_key", homeworkId),
          "카드 학습 기록을 불러오지 못했어요.",
        );
        const studentIds = [...new Set(members.map((m) => m.student_id))];
        const profiles = studentIds.length
          ? await many<ProfileRow>(
              () => supabase.from("profiles").select("id,display_name").in("id", studentIds),
              "학생 이름을 불러오지 못했어요.",
            )
          : [];

        const names = new Map(profiles.map((p) => [p.id, p.display_name]));
        const cardsByStudent = new Map<string, number>();
        for (const c of cards) cardsByStudent.set(c.student_id, (cardsByStudent.get(c.student_id) ?? 0) + c.cards);
        const latest = latestSubmissions(submissions);
        const subs = [...latest.values()].filter((s) => s.homework_id === homeworkId);

        return {
          homework: {
            ...toHomework(h, cls.name),
            classId: h.class_id,
            set: toSet(set),
            wordCount: words.length,
            studentCount: members.length,
            submittedCount: subs.length,
            averagePercent: averagePercent(subs),
          } satisfies HomeworkSummary,
          results: members.map((m) => {
            const s = latest.get(`${homeworkId}:${m.student_id}`);
            const a = s ? parseQuizAnswers(s.answers) : { wrongWordIds: [], reviewCorrect: 0, answers: [] };
            return {
              studentId: m.student_id,
              studentName: names.get(m.student_id) ?? "학생",
              homeworkId,
              score: s?.score ?? 0,
              total: s?.total ?? 0,
              submittedAt: s ? s.created_at : null,
              wrongWordIds: a.wrongWordIds,
              answers: a.answers,
              cardsStudied: cardsByStudent.get(m.student_id) ?? 0,
            } satisfies StudentResult;
          }),
          words: words.map(toWord),
        };
      }, null),
  });

// ---------- 학생: 내 숙제 ----------
export interface StudentHomework extends Homework {
  set: WordSet;
  wordCount: number;
  completed: boolean;
  lastScore: { score: number; total: number } | null;
}

export interface StudentHome {
  homeworks: StudentHomework[];
  studyDays: string[];
  cardsStudied: number;
  perfectScores: number;
}

export const studentHomeQuery = () =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "student", "home"],
    queryFn: () =>
      mockFetch<StudentHome>(async () => {
        const uid = await myId();
        const rows = await many<HomeworkRow>(
          () => supabase.from("homeworks").select("id,title,class_id,set_id,due_date").order("created_at", { ascending: false }),
          "숙제를 불러오지 못했어요.",
        );
        const setIds = [...new Set(rows.map((r) => r.set_id))];
        const classIds = [...new Set(rows.map((r) => r.class_id))];
        const sets = setIds.length
          ? await many<SetRow>(
              () => supabase.from("word_sets").select("id,title,grade,unit,description").in("id", setIds),
              "단어 세트를 불러오지 못했어요.",
            )
          : [];
        const classes = classIds.length
          ? await many<ClassRow>(
              () => supabase.from("classes").select("id,name,grade,join_code").in("id", classIds),
              "반 이름을 불러오지 못했어요.",
            )
          : [];
        const words = setIds.length
          ? await many<{ set_id: string }>(
              () => supabase.from("words").select("set_id").in("set_id", setIds),
              "단어 수를 세지 못했어요.",
            )
          : [];
        const submissions = await many<SubmissionRow>(
          () =>
            supabase
              .from("homework_submissions")
              .select("id,homework_id,student_id,score,total,created_at,answers")
              .eq("student_id", uid),
          "내 제출을 불러오지 못했어요.",
        );
        const records = await many<LearningRecord>(
          () => supabase.from("learning_records").select("*").eq("student_id", uid).order("created_at", { ascending: false }),
          "학습 기록을 불러오지 못했어요.",
        );

        const setById = new Map(sets.map((s) => [s.id, toSet(s)]));
        const classById = new Map(classes.map((c) => [c.id, c]));
        const wordCount = new Map<string, number>();
        for (const w of words) wordCount.set(w.set_id, (wordCount.get(w.set_id) ?? 0) + 1);
        const own = latestSubmissions(submissions);

        return {
          homeworks: rows
            .map((h) => {
              const set = setById.get(h.set_id);
              const cls = classById.get(h.class_id);
              if (!set || !cls) return null;
              const s = own.get(`${h.id}:${uid}`);
              return {
                ...toHomework(h, cls.name),
                set,
                wordCount: wordCount.get(h.set_id) ?? 0,
                completed: !!s,
                lastScore: s ? { score: s.score, total: s.total } : null,
              } satisfies StudentHomework;
            })
            .filter((x): x is StudentHomework => x !== null),
          studyDays: studyDays(records),
          cardsStudied: records.reduce((n, r) => n + r.cards, 0),
          perfectScores: [...own.values()].filter((s) => s.total > 0 && s.score === s.total).length,
        };
      }, { homeworks: [], studyDays: [], cardsStudied: 0, perfectScores: 0 }),
  });

export interface StudentHomeworkDetail {
  homework: Homework;
  set: WordSet;
  words: Word[];
  /** 학생에게는 승인된 문장만 전달됩니다. */
  sentences: Sentence[];
}

export const studentHomeworkQuery = (homeworkId: string) =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "student", "homework", homeworkId],
    queryFn: () =>
      mockFetch<StudentHomeworkDetail | null>(async () => {
        const h = await one<HomeworkRow>(
          () => supabase.from("homeworks").select("id,title,class_id,set_id,due_date").eq("id", homeworkId).maybeSingle(),
          "숙제를 불러오지 못했어요.",
        );
        if (!h) return null;
        const set = await one<SetRow>(
          () => supabase.from("word_sets").select("id,title,grade,unit,description").eq("id", h.set_id).maybeSingle(),
          "단어 세트를 불러오지 못했어요.",
        );
        if (!set) return null;
        const cls = await one<ClassRow>(
          () => supabase.from("classes").select("id,name,grade,join_code").eq("id", h.class_id).maybeSingle(),
          "반을 불러오지 못했어요.",
        );
        const words = await many<WordRow>(
          () => supabase.from("words").select("id,set_id,word,meaning,part_of_speech").eq("set_id", h.set_id).order("created_at"),
          "단어를 불러오지 못했어요.",
        );
        const ids = words.map((w) => w.id);
        const links = ids.length
          ? await many<LinkRow>(
              () =>
                supabase
                  .from("word_sentence_links")
                  .select("id,word_id,form,method,status,score,bank_sentences(text,translation,source,unit)")
                  .in("word_id", ids)
                  .eq("status", "approved")
                  .order("score", { ascending: false }),
              "문장을 불러오지 못했어요.",
            )
          : [];

        return {
          homework: toHomework(h, cls?.name ?? ""),
          set: toSet(set),
          words: words.map(toWord),
          sentences: visibleToStudents(links.map(toSentence)),
        };
      }, null),
  });

export interface QuizResult {
  homeworkId: string;
  total: number;
  firstTryCorrect: number;
  reviewCorrect: number;
  wrongWordIds: string[];
  answers: QuizAnswerRecord[];
  finishedAt: string;
}

export interface QuizSubmission {
  homeworkId: string;
  reviewCorrect: number;
  answers: QuizAnswerRecord[];
}

/** 퀴즈 결과를 제출로 남기고, 연속 학습일을 위한 기록도 함께 남긴다. */
export async function submitQuizResult(input: QuizSubmission) {
  const uid = await myId();
  const summary = summarizeQuizAnswers(input.answers);
  const { error } = await supabase.from("homework_submissions").insert({
    homework_id: input.homeworkId,
    student_id: uid,
    score: summary.firstTryCorrect,
    total: summary.total,
    answers: {
      answers: input.answers.map((a) => ({
        wordId: a.wordId,
        word: a.word,
        answer: a.answer,
        firstTryCorrect: a.firstTryCorrect,
        baseFormAttempt: a.baseFormAttempt,
        hintUsed: a.hintUsed,
        ...(typeof a.finalCorrect === "boolean" ? { finalCorrect: a.finalCorrect } : {}),
      })),
      wrongWordIds: summary.wrongWordIds,
      reviewCorrect: input.reviewCorrect,
    },
  });
  if (error) fail("결과를 저장하지 못했어요. 다시 시도해 주세요.");
  await writeLearningRecord({
    homeworkId: input.homeworkId,
    kind: "quiz",
    total: summary.total,
    score: summary.firstTryCorrect,
    reviewCorrect: input.reviewCorrect,
    wrongWordIds: summary.wrongWordIds,
  });
}

export async function recordCardsStudied(homeworkId: string, count: number) {
  await writeLearningRecord({ homeworkId, kind: "cards", cards: count });
}

export interface StudentResultDetail {
  homework: Homework;
  set: WordSet;
  result: QuizResult | null;
  words: Word[];
}

export const studentResultQuery = (homeworkId: string) =>
  queryOptions({
    retry: false,
    queryKey: [...homeworkKeys.all, "student", "result", homeworkId],
    queryFn: () =>
      mockFetch<StudentResultDetail | null>(async () => {
        const uid = await myId();
        const h = await one<HomeworkRow>(
          () => supabase.from("homeworks").select("id,title,class_id,set_id,due_date").eq("id", homeworkId).maybeSingle(),
          "숙제를 불러오지 못했어요.",
        );
        if (!h) return null;
        const set = await one<SetRow>(
          () => supabase.from("word_sets").select("id,title,grade,unit,description").eq("id", h.set_id).maybeSingle(),
          "단어 세트를 불러오지 못했어요.",
        );
        if (!set) return null;
        const cls = await one<ClassRow>(
          () => supabase.from("classes").select("id,name,grade,join_code").eq("id", h.class_id).maybeSingle(),
          "반을 불러오지 못했어요.",
        );
        const words = await many<WordRow>(
          () => supabase.from("words").select("id,set_id,word,meaning,part_of_speech").eq("set_id", h.set_id).order("created_at"),
          "단어를 불러오지 못했어요.",
        );
        const submissions = await many<SubmissionRow>(
          () =>
            supabase
              .from("homework_submissions")
              .select("id,homework_id,student_id,score,total,created_at,answers")
              .eq("homework_id", homeworkId)
              .eq("student_id", uid),
          "내 결과를 불러오지 못했어요.",
        );
        const s = latestSubmissions(submissions).get(`${homeworkId}:${uid}`);
        const a = s ? parseQuizAnswers(s.answers) : { wrongWordIds: [], reviewCorrect: 0, answers: [] };

        return {
          homework: toHomework(h, cls?.name ?? ""),
          set: toSet(set),
          words: words.map(toWord),
          result: s
            ? {
                homeworkId,
                total: s.total,
                firstTryCorrect: s.score,
                reviewCorrect: a.reviewCorrect,
                wrongWordIds: a.wrongWordIds,
                answers: a.answers,
                finishedAt: s.created_at,
              }
            : null,
        };
      }, null),
  });
