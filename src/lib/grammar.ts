import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { mockFetch } from './preview-state';

export interface GrammarPoint { code: string; name: string; sort: number }
export interface TeacherGrammarUnit { grade: number; unit: number; code: string }
export const allowedGrammarSchema = z.object({ grammar: z.array(z.object({ code: z.string(), name: z.string(), grade: z.number().nullish(), unit: z.number().nullish() })), kinds: z.array(z.string()) });
export type AllowedGrammar = z.infer<typeof allowedGrammarSchema>;

/** Allowed grammar codes for a set: unit 0, every earlier grade, and units 1..unit of the set's grade. */
export function allowedGrammarCodes(units: TeacherGrammarUnit[], grade: number, unit: number): string[] {
  return [...new Set(units.filter(u => u.unit === 0 || u.grade < grade || (u.grade === grade && u.unit <= unit)).map(u => u.code))];
}

export const grammarKeys = { all: ['catalog', 'grammar'] as const };

export const grammarPointsQuery = () => queryOptions({
  queryKey: [...grammarKeys.all, 'points'], retry: false,
  queryFn: () => mockFetch<GrammarPoint[]>(async () => {
    const { data, error } = await supabase.from('grammar_points').select('code,name,sort').order('sort');
    if (error) throw new Error('문법 목록을 불러오지 못했어요.');
    return data;
  }, []),
});

export const teacherGrammarQuery = () => queryOptions({
  queryKey: [...grammarKeys.all, 'teacher'], retry: false,
  queryFn: () => mockFetch<TeacherGrammarUnit[]>(async () => {
    const ensured = await supabase.rpc('ensure_teacher_grammar');
    if (ensured.error) throw new Error('문법 범위를 준비하지 못했어요.');
    const { data, error } = await supabase.from('teacher_grammar_units').select('grade,unit,code').order('grade').order('unit');
    if (error) throw new Error('문법 범위를 불러오지 못했어요.');
    return data;
  }, []),
});

export async function setTeacherGrammar(input: TeacherGrammarUnit & { enabled: boolean }) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('로그인이 필요해요.');
  const res = input.enabled
    ? await supabase.from('teacher_grammar_units').insert({ teacher_id: user.id, grade: input.grade, unit: input.unit, code: input.code })
    : await supabase.from('teacher_grammar_units').delete().eq('teacher_id', user.id).eq('grade', input.grade).eq('unit', input.unit).eq('code', input.code);
  if (res.error) throw new Error('문법 범위를 저장하지 못했어요.');
}

export async function fetchAllowedGrammar(setId: string): Promise<AllowedGrammar> {
  const { data, error } = await supabase.rpc('set_allowed_grammar', { target_set_id: setId });
  if (error) throw new Error('문법 범위를 불러오지 못했어요.');
  return allowedGrammarSchema.parse(data);
}

export const allowedGrammarQuery = (setId: string) => queryOptions({
  queryKey: [...grammarKeys.all, 'set', setId], retry: false,
  queryFn: () => mockFetch<AllowedGrammar>(() => fetchAllowedGrammar(setId), { grammar: [], kinds: [] }),
});
