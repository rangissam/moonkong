ALTER TABLE public.word_sentence_links ADD COLUMN IF NOT EXISTS edited_at timestamptz;
CREATE OR REPLACE FUNCTION public.update_ai_sentence_draft(target_link_id uuid, sentence_text text, sentence_translation text, answer_form text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE linked public.word_sentence_links; bank public.bank_sentences;
BEGIN
 SELECT * INTO linked FROM public.word_sentence_links WHERE id=target_link_id FOR UPDATE;
 IF linked.id IS NULL OR linked.method<>'ai' OR linked.status<>'pending' OR NOT public.has_role((select auth.uid()),'teacher') OR NOT public.owns_word(linked.word_id,(select auth.uid())) THEN RAISE EXCEPTION 'Not an editable AI draft'; END IF;
 SELECT * INTO bank FROM public.bank_sentences WHERE id=linked.sentence_id AND teacher_id=(select auth.uid()) AND source='ai' FOR UPDATE;
 IF bank.id IS NULL OR char_length(sentence_text)<1 OR char_length(sentence_text)>500 OR char_length(sentence_translation)<1 OR char_length(sentence_translation)>500 OR char_length(answer_form)<1 OR char_length(answer_form)>100 THEN RAISE EXCEPTION 'Invalid draft'; END IF;
 UPDATE public.bank_sentences SET text=sentence_text,translation=sentence_translation WHERE id=bank.id;
 UPDATE public.word_sentence_links SET form=answer_form, edited_at = CASE WHEN bank.text IS DISTINCT FROM sentence_text OR bank.translation IS DISTINCT FROM sentence_translation OR linked.form IS DISTINCT FROM answer_form THEN now() ELSE edited_at END WHERE id=linked.id;
END $$;
CREATE OR REPLACE FUNCTION public.get_ai_quality_metrics(target_set_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid()) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT jsonb_build_object(
  'generated',(SELECT coalesce(sum(g.accepted),0) FROM public.ai_generation_logs g JOIN public.words w ON w.id=g.word_id WHERE w.set_id=target_set_id),
  'discarded',(SELECT count(*) FROM public.ai_generation_logs g JOIN public.words w ON w.id=g.word_id, jsonb_array_elements(g.discarded) d WHERE w.set_id=target_set_id),
  'filtered',(SELECT count(*) FROM public.ai_generation_logs g JOIN public.words w ON w.id=g.word_id, jsonb_array_elements(g.discarded) d WHERE w.set_id=target_set_id AND d->>'reason' ~ '(허용|검사에서|배우지 않은|규칙에 없는)'),
  'approvedAi',(SELECT count(*) FROM public.word_sentence_links l JOIN public.words w ON w.id=l.word_id WHERE w.set_id=target_set_id AND l.method='ai' AND l.status='approved'),
  'editedApprovedAi',(SELECT count(*) FROM public.word_sentence_links l JOIN public.words w ON w.id=l.word_id WHERE w.set_id=target_set_id AND l.method='ai' AND l.status='approved' AND l.edited_at IS NOT NULL)) INTO r;
 RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.get_ai_quality_metrics(uuid) FROM public, anon; GRANT EXECUTE ON FUNCTION public.get_ai_quality_metrics(uuid) TO authenticated;