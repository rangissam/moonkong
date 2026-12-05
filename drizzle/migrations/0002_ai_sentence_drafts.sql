CREATE OR REPLACE FUNCTION public.save_ai_sentence_pair(target_word_id uuid, examples jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE item jsonb; sentence_id uuid; set_grade smallint;
BEGIN
 IF NOT public.has_role((select auth.uid()),'teacher') OR NOT public.owns_word(target_word_id,(select auth.uid())) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT s.grade INTO set_grade FROM public.words w JOIN public.word_sets s ON s.id=w.set_id WHERE w.id=target_word_id AND s.teacher_id=(select auth.uid());
 IF set_grade IS NULL OR jsonb_typeof(examples)<>'array' OR jsonb_array_length(examples)<>2 THEN RAISE EXCEPTION 'Invalid examples'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(examples) LOOP
 IF coalesce(item->>'text','')='' OR coalesce(item->>'translation','')='' OR coalesce(item->>'form','')='' THEN RAISE EXCEPTION 'Invalid example'; END IF;
 INSERT INTO public.bank_sentences(teacher_id,grade,unit,text,translation,source) VALUES ((select auth.uid()),set_grade,NULL,item->>'text',item->>'translation','ai') RETURNING id INTO sentence_id;
 INSERT INTO public.word_sentence_links(word_id,sentence_id,method,form,status) VALUES (target_word_id,sentence_id,'ai',item->>'form','pending');
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.save_ai_sentence_pair(uuid,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.save_ai_sentence_pair(uuid,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.update_ai_sentence_draft(target_link_id uuid, sentence_text text, sentence_translation text, answer_form text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE linked public.word_sentence_links; bank public.bank_sentences;
BEGIN
 SELECT * INTO linked FROM public.word_sentence_links WHERE id=target_link_id FOR UPDATE;
 IF linked.id IS NULL OR linked.method<>'ai' OR linked.status<>'pending' OR NOT public.has_role((select auth.uid()),'teacher') OR NOT public.owns_word(linked.word_id,(select auth.uid())) THEN RAISE EXCEPTION 'Not an editable AI draft'; END IF;
 SELECT * INTO bank FROM public.bank_sentences WHERE id=linked.sentence_id AND teacher_id=(select auth.uid()) AND source='ai' FOR UPDATE;
 IF bank.id IS NULL OR char_length(sentence_text)<1 OR char_length(sentence_text)>500 OR char_length(sentence_translation)<1 OR char_length(sentence_translation)>500 OR char_length(answer_form)<1 OR char_length(answer_form)>100 THEN RAISE EXCEPTION 'Invalid draft'; END IF;
 UPDATE public.bank_sentences SET text=sentence_text,translation=sentence_translation WHERE id=bank.id;
 UPDATE public.word_sentence_links SET form=answer_form WHERE id=linked.id;
END $$;
REVOKE ALL ON FUNCTION public.update_ai_sentence_draft(uuid,text,text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.update_ai_sentence_draft(uuid,text,text,text) TO authenticated;