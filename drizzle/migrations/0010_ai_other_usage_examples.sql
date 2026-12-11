ALTER TABLE public.word_sentence_links ADD COLUMN IF NOT EXISTS grammar_tags text[] NOT NULL DEFAULT '{}';
CREATE TABLE public.ai_generation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL,
  word_id uuid NOT NULL REFERENCES public.words(id) ON DELETE CASCADE,
  accepted integer NOT NULL,
  discarded jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_generation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teachers read own ai logs" ON public.ai_generation_logs FOR SELECT TO authenticated USING (teacher_id = (select auth.uid()));
REVOKE INSERT, UPDATE, DELETE ON public.ai_generation_logs FROM anon, authenticated;
GRANT SELECT ON public.ai_generation_logs TO authenticated;
CREATE OR REPLACE FUNCTION public.save_ai_examples(target_word_id uuid, examples jsonb, discarded jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE item jsonb; sid uuid; set_grade smallint; uid uuid := auth.uid();
BEGIN
 IF NOT public.has_role(uid,'teacher') OR NOT public.owns_word(target_word_id,uid) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT s.grade INTO set_grade FROM public.words w JOIN public.word_sets s ON s.id=w.set_id WHERE w.id=target_word_id AND s.teacher_id=uid;
 IF set_grade IS NULL OR jsonb_typeof(examples)<>'array' OR jsonb_array_length(examples) NOT BETWEEN 0 AND 3 OR jsonb_typeof(discarded)<>'array' THEN RAISE EXCEPTION 'Invalid examples'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(examples) LOOP
  IF coalesce(item->>'text','')='' OR coalesce(item->>'translation','')='' OR coalesce(item->>'form','')='' OR char_length(item->>'text')>500 OR jsonb_typeof(item->'grammar')<>'array' THEN RAISE EXCEPTION 'Invalid example'; END IF;
  INSERT INTO public.bank_sentences(teacher_id,grade,unit,text,translation,source) VALUES (uid,set_grade,NULL,item->>'text',item->>'translation','ai') RETURNING id INTO sid;
  INSERT INTO public.word_sentence_links(word_id,sentence_id,method,form,status,grammar_tags)
   VALUES (target_word_id,sid,'ai',item->>'form','pending',ARRAY(SELECT jsonb_array_elements_text(item->'grammar')));
 END LOOP;
 INSERT INTO public.ai_generation_logs(teacher_id,word_id,accepted,discarded) VALUES (uid,target_word_id,jsonb_array_length(examples),discarded);
END $$;
REVOKE ALL ON FUNCTION public.save_ai_examples(uuid,jsonb,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.save_ai_examples(uuid,jsonb,jsonb) TO authenticated;