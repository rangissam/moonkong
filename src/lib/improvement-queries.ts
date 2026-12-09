import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { mockFetch, type PreviewState } from './preview-state';
import { improvementSchema, type ImprovementCounts } from './improvement';

export const improvementQuery = (setId: string, state: PreviewState) => queryOptions({
  queryKey: ['catalog', 'improvement', setId, state], retry: false,
  queryFn: () => mockFetch<ImprovementCounts | null>(async () => {
    const { data, error } = await supabase.rpc('get_improvement_metrics', { target_set_id: setId });
    if (error) throw new Error('개선 지표를 불러오지 못했어요.');
    return improvementSchema.parse(data);
  }, null),
});
export async function recordSentenceSearch(setId: string) {
  const { error } = await supabase.rpc('record_sentence_search', { target_set_id: setId });
  if (error) throw new Error('문장 찾기 시작 시각을 저장하지 못했어요. 다시 시도해 주세요.');
}
