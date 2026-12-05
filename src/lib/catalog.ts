import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mockFetch } from "./preview-state";
import { exactMatchLinks, type ParsedSentence, type ParsedWord } from "./paste-parse";
import type { Grade, LinkMethod, Sentence, SentenceStatus, Word, WordSet } from "./types";

// 교사의 세트·단어·문장 은행 (Lovable Cloud). 화면 모양은 예시 데이터 시절과 같다.
export const catalogKeys = { all: ["catalog"] as const };

export interface SetSummary extends WordSet { wordCount: number; textbookCount: number; aiCount: number; pendingCount: number }
export interface SetDetail { set: WordSet; words: (Word & { sentences: Sentence[] })[] }
export interface BankRow {
  id: string; sentenceId: string; text: string; translation: string; source: "textbook" | "ai"; unit: number | null; grade: Grade;
  link: (Sentence & { word: Word; set: WordSet }) | null;
}

type SetRow = { id: string; title: string; grade: number; unit: number; description: string };
type WordRow = { id: string; set_id: string; word: string; meaning: string; part_of_speech: string };
type LinkRow = { id: string; word_id: string; sentence_id: string; method: string; form: string; score: number; status: string;
  bank_sentences: { text: string; translation: string; source: string; unit: number | null } | null };

const toSet = (s: SetRow): WordSet => ({ id: s.id, title: s.title, grade: s.grade as Grade, unit: s.unit, description: s.description });
const toWord = (w: WordRow): Word => ({ id: w.id, setId: w.set_id, word: w.word, meaning: w.meaning, partOfSpeech: w.part_of_speech });
const toSentence = (l: LinkRow): Sentence => ({
  id: l.id, sentenceId: l.sentence_id, wordId: l.word_id, text: l.bank_sentences?.text ?? "", translation: l.bank_sentences?.translation ?? "",
  answerForm: l.form, source: l.method === "ai" ? "ai" : (l.bank_sentences?.source as "textbook" | "ai") ?? "textbook",
  unit: l.bank_sentences?.unit ?? null, status: l.status as SentenceStatus, method: l.method as LinkMethod, score: l.score,
});

function fail(message: string): never { throw new Error(message); }
async function myId() {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? fail("로그인이 필요해요.");
}

const LINK_SELECT = "id,word_id,sentence_id,method,form,score,status,bank_sentences(text,translation,source,unit)";

async function loadAll() {
  const uid = await myId();
  const sets = await supabase.from("word_sets").select("id,title,grade,unit,description").eq("teacher_id", uid).order("created_at", { ascending: false });
  if (sets.error) fail("단어 세트를 불러오지 못했어요.");
  const setIds = sets.data.map((s) => s.id);
  const words = setIds.length ? await supabase.from("words").select("id,set_id,word,meaning,part_of_speech").in("set_id", setIds).order("created_at") : { data: [] as WordRow[], error: null };
  if (words.error) fail("단어를 불러오지 못했어요.");
  const wordIds = words.data.map((w) => w.id);
  const links = wordIds.length ? await supabase.from("word_sentence_links").select(LINK_SELECT).in("word_id", wordIds).order("score", { ascending: false }) : { data: [] as LinkRow[], error: null };
  if (links.error) fail("연결 문장을 불러오지 못했어요.");
  return { uid, sets: sets.data as SetRow[], words: words.data as WordRow[], links: links.data as unknown as LinkRow[] };
}

export const teacherSetsQuery = () => queryOptions({
  retry: false, queryKey: ["catalog", "sets"],
  queryFn: () => mockFetch<SetSummary[]>(async () => {
    const { sets, words, links } = await loadAll();
    return sets.map((s) => {
      const ids = new Set(words.filter((w) => w.set_id === s.id).map((w) => w.id));
      const ls = links.filter((l) => ids.has(l.word_id)).map(toSentence);
      return { ...toSet(s), wordCount: ids.size, textbookCount: ls.filter((l) => l.source === "textbook").length, aiCount: ls.filter((l) => l.source === "ai").length, pendingCount: ls.filter((l) => l.status === "pending").length };
    });
  }, []),
});

export const teacherSetDetailQuery = (setId: string) => queryOptions({
  retry: false, queryKey: ["catalog", "set", setId],
  queryFn: () => mockFetch<SetDetail | null>(async () => {
    const set = await supabase.from("word_sets").select("id,title,grade,unit,description").eq("id", setId).maybeSingle();
    if (set.error) fail("세트를 불러오지 못했어요.");
    if (!set.data) return null;
    const words = await supabase.from("words").select("id,set_id,word,meaning,part_of_speech").eq("set_id", setId).order("created_at");
    if (words.error) fail("단어를 불러오지 못했어요.");
    const ids = words.data.map((w) => w.id);
    const links = ids.length ? await supabase.from("word_sentence_links").select(LINK_SELECT).in("word_id", ids).order("score", { ascending: false }) : { data: [], error: null };
    if (links.error) fail("연결 문장을 불러오지 못했어요.");
    const ls = (links.data as unknown as LinkRow[]).map(toSentence);
    return { set: toSet(set.data), words: words.data.map((w) => ({ ...toWord(w), sentences: ls.filter((l) => l.wordId === w.id) })) };
  }, null),
});

export const sentenceBankQuery = () => queryOptions({
  retry: false, queryKey: ["catalog", "bank"],
  queryFn: () => mockFetch<BankRow[]>(async () => {
    const { uid, sets, words, links } = await loadAll();
    const bank = await supabase.from("bank_sentences").select("id,grade,unit,text,translation,source").eq("teacher_id", uid).order("created_at", { ascending: false });
    if (bank.error) fail("문장 은행을 불러오지 못했어요.");
    const wordById = new Map(words.map((w) => [w.id, w]));
    const setById = new Map(sets.map((s) => [s.id, s]));
    const rows: BankRow[] = [];
    for (const b of bank.data) {
      const base = { sentenceId: b.id, text: b.text, translation: b.translation, source: b.source as "textbook" | "ai", unit: b.unit, grade: b.grade as Grade };
      const mine = links.filter((l) => l.sentence_id === b.id);
      if (mine.length === 0) rows.push({ ...base, id: b.id, link: null });
      for (const l of mine) {
        const w = wordById.get(l.word_id); const s = w && setById.get(w.set_id);
        if (w && s) rows.push({ ...base, id: l.id, link: { ...toSentence(l), word: toWord(w), set: toSet(s) } });
      }
    }
    return rows;
  }, []),
});

// ---------- 쓰기 ----------
export async function createSet(input: { title: string; grade: Grade; unit: number; description: string }) {
  const { data, error } = await supabase.from("word_sets").insert(input).select("id").single();
  if (error) fail("세트를 만들지 못했어요. 교사 계정인지 확인해 주세요.");
  return data.id;
}

async function insertExactLinks(words: { id: string; word: string }[], sentences: { id: string; text: string }[]) {
  const cands = exactMatchLinks(words, sentences);
  if (!cands.length) return 0;
  const { error } = await supabase.from("word_sentence_links").upsert(
    cands.map((c) => ({ word_id: c.wordId, sentence_id: c.sentenceId, method: "exact", form: c.form, score: c.score, status: "approved" })),
    { onConflict: "word_id,sentence_id", ignoreDuplicates: true },
  );
  if (error) fail("문장 연결을 저장하지 못했어요.");
  return cands.length;
}

export async function addWords(set: WordSet, items: ParsedWord[]) {
  const uid = await myId();
  const { data, error } = await supabase.from("words").insert(items.map((i) => ({ set_id: set.id, word: i.word, meaning: i.meaning, part_of_speech: i.partOfSpeech }))).select("id,word");
  if (error) fail("단어를 저장하지 못했어요.");
  const bank = await supabase.from("bank_sentences").select("id,text").eq("teacher_id", uid).eq("grade", set.grade);
  if (bank.error) fail("문장 은행을 불러오지 못했어요.");
  return { added: data.length, linked: await insertExactLinks(data, bank.data) };
}

export async function addTextbookSentences(grade: Grade, items: ParsedSentence[]) {
  const uid = await myId();
  const { data, error } = await supabase.from("bank_sentences").insert(items.map((i) => ({ grade, unit: i.unit, text: i.text, translation: i.translation, source: "textbook" }))).select("id,text");
  if (error) fail("문장을 저장하지 못했어요. 교사 계정인지 확인해 주세요.");
  const sets = await supabase.from("word_sets").select("id").eq("teacher_id", uid).eq("grade", grade);
  if (sets.error) fail("단어 세트를 불러오지 못했어요.");
  const ids = sets.data.map((s) => s.id);
  const words = ids.length ? await supabase.from("words").select("id,word").in("set_id", ids) : { data: [], error: null };
  if (words.error) fail("단어를 불러오지 못했어요.");
  return { added: data.length, linked: await insertExactLinks(words.data, data) };
}

export async function setLinkStatus(ids: string[], status: SentenceStatus) {
  if (!ids.length) return;
  const { error } = await supabase.from("word_sentence_links").update({ status }).in("id", ids);
  if (error) fail("승인 상태를 바꾸지 못했어요.");
}
export async function deleteLink(id: string) {
  const { error } = await supabase.from("word_sentence_links").delete().eq("id", id);
  if (error) fail("연결을 지우지 못했어요.");
}
export async function deleteBankSentence(id: string) {
  const { error } = await supabase.from("bank_sentences").delete().eq("id", id);
  if (error) fail("문장을 지우지 못했어요.");
}
export async function deleteWord(id: string) {
  const { error } = await supabase.from("words").delete().eq("id", id);
  if (error) fail("단어를 지우지 못했어요.");
}
