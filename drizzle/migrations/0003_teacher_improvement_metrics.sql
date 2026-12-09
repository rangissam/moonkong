CREATE TABLE public.set_link_activity (
 set_id uuid PRIMARY KEY REFERENCES public.word_sets(id) ON DELETE CASCADE,
 first_search_at timestamptz,
 last_link_at timestamptz
);
GRANT SELECT ON public.set_link_activity TO authenticated;
GRANT ALL ON public.set_link_activity TO service_role;
ALTER TABLE public.set_link_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teacher reads own set activity" ON public.set_link_activity FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'teacher') AND EXISTS (SELECT 1 FROM public.word_sets s WHERE s.id=set_id AND s.teacher_id=auth.uid()));
INSERT INTO public.set_link_activity(set_id,last_link_at) SELECT w.set_id,max(coalesce(l.approved_at,l.created_at)) FROM public.words w JOIN public.word_sentence_links l ON l.word_id=w.id AND l.status='approved' GROUP BY w.set_id;
CREATE FUNCTION public.record_sentence_search(target_set_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'teacher') OR NOT EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid()) THEN RAISE EXCEPTION '교사만 자기 세트의 문장 찾기를 기록할 수 있어요.' USING ERRCODE='42501'; END IF;
 INSERT INTO public.set_link_activity(set_id,first_search_at) VALUES(target_set_id,clock_timestamp()) ON CONFLICT(set_id) DO UPDATE SET first_search_at=coalesce(set_link_activity.first_search_at,excluded.first_search_at);
END; $$;
REVOKE ALL ON FUNCTION public.record_sentence_search(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_sentence_search(uuid) TO authenticated;
CREATE FUNCTION public.record_approved_link_time() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status='approved' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
 INSERT INTO public.set_link_activity(set_id,last_link_at) SELECT set_id,clock_timestamp() FROM public.words WHERE id=NEW.word_id ON CONFLICT(set_id) DO UPDATE SET last_link_at=excluded.last_link_at;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.record_approved_link_time() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER record_approved_link_time AFTER INSERT OR UPDATE ON public.word_sentence_links FOR EACH ROW EXECUTE FUNCTION public.record_approved_link_time();
CREATE FUNCTION public.get_improvement_metrics(target_set_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'teacher') OR NOT EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid()) THEN RAISE EXCEPTION '교사만 자기 세트의 개선 지표를 볼 수 있어요.' USING ERRCODE='42501'; END IF;
 WITH ws AS (SELECT id FROM public.words WHERE set_id=target_set_id),
 ls AS (SELECT l.* FROM public.word_sentence_links l JOIN ws ON ws.id=l.word_id WHERE l.status='approved'),
 submissions AS (SELECT hs.answers FROM public.homework_submissions hs JOIN public.homeworks h ON h.id=hs.homework_id WHERE h.set_id=target_set_id AND h.teacher_id=auth.uid()),
 answer_rows AS (SELECT a FROM submissions CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(answers->'answers')='array' THEN answers->'answers' ELSE '[]'::jsonb END) a WHERE jsonb_typeof(a->'firstTryCorrect')='boolean' AND jsonb_typeof(a->'baseFormAttempt')='boolean'),
 counts AS (SELECT count(*) AS attempts,count(*) FILTER(WHERE a->'firstTryCorrect'='true'::jsonb) AS first_correct,count(*) FILTER(WHERE a->'baseFormAttempt'='true'::jsonb AND jsonb_typeof(a->'finalCorrect')='boolean') AS retry_attempts,count(*) FILTER(WHERE a->'baseFormAttempt'='true'::jsonb AND a->'finalCorrect'='true'::jsonb) AS retry_correct,count(*) FILTER(WHERE a->'baseFormAttempt'='true'::jsonb AND jsonb_typeof(a->'finalCorrect') IS DISTINCT FROM 'boolean') AS untracked_retries FROM answer_rows)
 SELECT jsonb_build_object('wordCount',(SELECT count(*) FROM ws),'approvedCount',(SELECT count(*) FROM ls),'unlinkedCount',(SELECT count(*) FROM ws WHERE NOT EXISTS(SELECT 1 FROM ls WHERE word_id=ws.id)),'exactCount',(SELECT count(*) FROM ls WHERE method='exact'),'semanticCount',(SELECT count(*) FROM ls WHERE method='semantic'),'aiCount',(SELECT count(*) FROM ls WHERE method='ai'),'submissionCount',(SELECT count(*) FROM submissions),'attempts',counts.attempts,'firstCorrect',counts.first_correct,'retryAttempts',counts.retry_attempts,'retryCorrect',counts.retry_correct,'untrackedRetries',counts.untracked_retries,'firstSearchAt',(SELECT first_search_at FROM public.set_link_activity WHERE set_id=target_set_id),'lastLinkAt',(SELECT last_link_at FROM public.set_link_activity WHERE set_id=target_set_id)) INTO result FROM counts;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.get_improvement_metrics(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_improvement_metrics(uuid) TO authenticated;