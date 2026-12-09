CREATE TABLE public.quiz_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL, homework_id uuid NOT NULL REFERENCES public.homeworks(id) ON DELETE CASCADE,
 questions jsonb NOT NULL, responses jsonb NOT NULL DEFAULT '{}'::jsonb, submission_id uuid, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.quiz_attempts TO authenticated;
GRANT ALL ON public.quiz_attempts TO service_role;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Student reads own attempts" ON public.quiz_attempts FOR SELECT TO authenticated USING(student_id=auth.uid());
CREATE INDEX quiz_attempts_student_homework_idx ON public.quiz_attempts(student_id,homework_id);
CREATE INDEX quiz_attempts_homework_idx ON public.quiz_attempts(homework_id);
CREATE TABLE public.card_study_progress (
 student_id uuid NOT NULL, homework_id uuid NOT NULL REFERENCES public.homeworks(id) ON DELETE CASCADE, word_ids uuid[] NOT NULL DEFAULT '{}', record_id uuid, PRIMARY KEY(student_id,homework_id)
);
GRANT SELECT ON public.card_study_progress TO authenticated;
GRANT ALL ON public.card_study_progress TO service_role;
ALTER TABLE public.card_study_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Student reads own card progress" ON public.card_study_progress FOR SELECT TO authenticated USING(student_id=auth.uid());
CREATE INDEX card_study_progress_homework_idx ON public.card_study_progress(homework_id);
ALTER TABLE public.homework_submissions ADD COLUMN verified_attempt_id uuid REFERENCES public.quiz_attempts(id);
CREATE UNIQUE INDEX homework_submissions_verified_attempt_idx ON public.homework_submissions(verified_attempt_id);
ALTER TABLE public.learning_records ADD COLUMN verified_attempt_id uuid REFERENCES public.quiz_attempts(id);
CREATE UNIQUE INDEX learning_records_verified_attempt_idx ON public.learning_records(verified_attempt_id);
REVOKE INSERT,UPDATE,DELETE ON public.homework_submissions,public.learning_records,public.study_events FROM authenticated,anon;
CREATE FUNCTION public.normalize_quiz_answer(value text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT lower(regexp_replace(btrim(replace(value,'’','''')), '\s+', ' ', 'g')) $$;
REVOKE ALL ON FUNCTION public.normalize_quiz_answer(text) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.assert_student_homework(target_homework_id uuid) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'student') OR NOT EXISTS(SELECT 1 FROM public.homeworks h JOIN public.class_members m ON m.class_id=h.class_id AND m.student_id=auth.uid() WHERE h.id=target_homework_id) THEN RAISE EXCEPTION '참여한 반의 숙제만 학습할 수 있어요.' USING ERRCODE='42501'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.assert_student_homework(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.start_quiz_attempt(target_homework_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE qs jsonb; aid uuid;
BEGIN
 PERFORM public.assert_student_homework(target_homework_id);
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',q.link_id,'wordId',q.word_id,'word',q.word,'meaning',q.meaning,'before',substring(q.text from 1 for q.pos-1),'answer',substring(q.text from q.pos for length(q.form)),'after',substring(q.text from q.pos+length(q.form)),'translation',q.translation,'source',q.source,'unit',q.unit,'choices','[]'::jsonb) ORDER BY q.created_at,q.word_id),'[]'::jsonb) INTO qs
 FROM (SELECT w.id word_id,w.word,w.meaning,w.created_at,l.id link_id,l.form,b.text,b.translation,b.source,b.unit,strpos(lower(b.text),lower(l.form)) pos
 FROM public.homeworks h JOIN public.words w ON w.set_id=h.set_id
 JOIN LATERAL (SELECT l.* FROM public.word_sentence_links l JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE l.word_id=w.id AND l.status='approved' AND length(btrim(l.form))>0 ORDER BY (b.source='textbook') DESC,l.created_at,l.id LIMIT 1) l ON true
 JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE h.id=target_homework_id) q
 WHERE q.pos>0 AND (q.pos=1 OR substring(q.text from q.pos-1 for 1) !~ '[A-Za-z]') AND substring(q.text from q.pos+length(q.form) for 1) !~ '[A-Za-z]';
 INSERT INTO public.quiz_attempts(student_id,homework_id,questions) VALUES(auth.uid(),target_homework_id,qs) RETURNING id INTO aid;
 RETURN jsonb_build_object('attemptId',aid,'items',qs);
END $$;
REVOKE ALL ON FUNCTION public.start_quiz_attempt(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_quiz_attempt(uuid) TO authenticated;
CREATE FUNCTION public.quiz_attempt_action(target_attempt_id uuid, target_question_id uuid, action text, typed_answer text, request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.quiz_attempts%ROWTYPE; q jsonb; idx integer; next_id text; norm text; correct boolean; base boolean; result jsonb; record jsonb;
BEGIN
 SELECT * INTO a FROM public.quiz_attempts WHERE id=target_attempt_id AND student_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION '퀴즈 시도를 찾을 수 없어요.' USING ERRCODE='42501'; END IF;
 PERFORM public.assert_student_homework(a.homework_id);
 IF a.responses ? request_id::text THEN RETURN a.responses->request_id::text; END IF;
 IF a.submission_id IS NOT NULL THEN RAISE EXCEPTION '이미 제출한 퀴즈예요.'; END IF;
 SELECT value,ordinality::integer-1 INTO q,idx FROM jsonb_array_elements(a.questions) WITH ORDINALITY WHERE value->>'id'=target_question_id::text;
 IF q IS NULL THEN RAISE EXCEPTION '이 퀴즈의 문제가 아니에요.'; END IF;
 IF action IN ('answer','hint') THEN
  SELECT value->>'id' INTO next_id FROM jsonb_array_elements(a.questions) WITH ORDINALITY WHERE NOT(value ? 'finalCorrect') ORDER BY ordinality LIMIT 1;
  IF next_id IS DISTINCT FROM target_question_id::text THEN RAISE EXCEPTION '문제 순서를 확인해 주세요.'; END IF;
 ELSIF action='review' THEN
  IF EXISTS(SELECT 1 FROM jsonb_array_elements(a.questions) v WHERE NOT(v ? 'finalCorrect')) OR q->'finalCorrect' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION '오답 복습 단계가 아니에요.'; END IF;
  IF q ? 'reviewCorrect' THEN RETURN jsonb_build_object('correct',(q->>'reviewCorrect')::boolean); END IF;
 ELSE RAISE EXCEPTION '잘못된 퀴즈 요청이에요.'; END IF;
 IF action='hint' THEN
  q:=q||jsonb_build_object('hintUsed',true); result:=jsonb_build_object('hintUsed',true);
 ELSE
  IF typed_answer IS NULL OR length(typed_answer)>200 OR length(btrim(typed_answer))=0 THEN RAISE EXCEPTION '답안을 확인해 주세요.'; END IF;
  norm:=public.normalize_quiz_answer(typed_answer); correct:=norm=public.normalize_quiz_answer(q->>'answer'); base:=coalesce((q->>'baseFormAttempt')::boolean,false);
  IF action='review' THEN q:=q||jsonb_build_object('reviewCorrect',correct); result:=jsonb_build_object('correct',correct);
  ELSIF NOT correct AND NOT base AND norm=public.normalize_quiz_answer(q->>'word') AND public.normalize_quiz_answer(q->>'word')<>public.normalize_quiz_answer(q->>'answer') THEN
   q:=q||jsonb_build_object('baseFormAttempt',true,'firstAnswer',btrim(typed_answer)); result:=jsonb_build_object('grade','base-form');
  ELSE
   record:=jsonb_build_object('wordId',q->>'wordId','word',q->>'word','answer',btrim(typed_answer),'firstTryCorrect',correct AND NOT base,'baseFormAttempt',base,'hintUsed',coalesce((q->>'hintUsed')::boolean,false),'finalCorrect',correct);
   q:=q||record||jsonb_build_object('answer',a.questions->idx->>'answer','record',record);
   result:=jsonb_build_object('grade',CASE WHEN correct THEN 'correct' ELSE 'incorrect' END,'record',record);
  END IF;
 END IF;
 UPDATE public.quiz_attempts SET questions=jsonb_set(questions,ARRAY[idx::text],q),responses=responses||jsonb_build_object(request_id::text,result) WHERE id=a.id;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.quiz_attempt_action(uuid,uuid,text,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.quiz_attempt_action(uuid,uuid,text,text,uuid) TO authenticated;
CREATE FUNCTION public.finish_quiz_attempt(target_attempt_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.quiz_attempts%ROWTYPE; sid uuid; records jsonb; wrong_ids text[]; first_correct integer; reviews integer; total_count integer;
BEGIN
 SELECT * INTO a FROM public.quiz_attempts WHERE id=target_attempt_id AND student_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION '퀴즈 시도를 찾을 수 없어요.' USING ERRCODE='42501'; END IF;
 PERFORM public.assert_student_homework(a.homework_id);
 IF a.submission_id IS NOT NULL THEN RETURN a.submission_id; END IF;
 total_count:=jsonb_array_length(a.questions);
 IF total_count=0 OR EXISTS(SELECT 1 FROM jsonb_array_elements(a.questions) v WHERE NOT(v ? 'finalCorrect') OR (v->'finalCorrect'='false'::jsonb AND NOT(v ? 'reviewCorrect'))) THEN RAISE EXCEPTION '모든 문제와 오답 복습을 마쳐 주세요.'; END IF;
 SELECT jsonb_agg(v->'record'), count(*) FILTER(WHERE v->'firstTryCorrect'='true'::jsonb),count(*) FILTER(WHERE v->'reviewCorrect'='true'::jsonb),coalesce(array_agg(v->>'wordId') FILTER(WHERE v->'firstTryCorrect'='false'::jsonb),'{}'::text[]) INTO records,first_correct,reviews,wrong_ids FROM jsonb_array_elements(a.questions) v;
 INSERT INTO public.homework_submissions(homework_id,student_id,score,total,answers,verified_attempt_id) VALUES(a.homework_id,auth.uid(),first_correct,total_count,jsonb_build_object('answers',records,'wrongWordIds',to_jsonb(wrong_ids),'reviewCorrect',reviews),a.id) RETURNING id INTO sid;
 INSERT INTO public.learning_records(student_id,homework_key,kind,total,score,review_correct,wrong_word_ids,verified_attempt_id) VALUES(auth.uid(),a.homework_id::text,'quiz',total_count,first_correct,reviews,wrong_ids,a.id);
 UPDATE public.quiz_attempts SET submission_id=sid WHERE id=a.id;
 RETURN sid;
END $$;
REVOKE ALL ON FUNCTION public.finish_quiz_attempt(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.finish_quiz_attempt(uuid) TO authenticated;
CREATE FUNCTION public.record_card_seen(target_homework_id uuid,target_word_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.assert_student_homework(target_homework_id);
 IF NOT EXISTS(SELECT 1 FROM public.words w JOIN public.homeworks h ON h.set_id=w.set_id WHERE h.id=target_homework_id AND w.id=target_word_id) THEN RAISE EXCEPTION '이 숙제의 카드가 아니에요.'; END IF;
 INSERT INTO public.card_study_progress(student_id,homework_id,word_ids) VALUES(auth.uid(),target_homework_id,ARRAY[target_word_id]) ON CONFLICT(student_id,homework_id) DO UPDATE SET word_ids=CASE WHEN target_word_id=ANY(card_study_progress.word_ids) THEN card_study_progress.word_ids ELSE array_append(card_study_progress.word_ids,target_word_id) END;
END $$;
REVOKE ALL ON FUNCTION public.record_card_seen(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_card_seen(uuid,uuid) TO authenticated;
CREATE FUNCTION public.finish_card_study(target_homework_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.card_study_progress%ROWTYPE; n integer; set_uuid uuid; rid uuid;
BEGIN
 PERFORM public.assert_student_homework(target_homework_id);
 SELECT * INTO p FROM public.card_study_progress WHERE student_id=auth.uid() AND homework_id=target_homework_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION '카드 학습 기록이 없어요.'; END IF;
 IF p.record_id IS NOT NULL THEN RETURN; END IF;
 SELECT set_id INTO set_uuid FROM public.homeworks WHERE id=target_homework_id;
 SELECT count(*) INTO n FROM public.words WHERE set_id=set_uuid;
 IF n=0 OR EXISTS(SELECT 1 FROM public.words WHERE set_id=set_uuid AND NOT(id=ANY(p.word_ids))) THEN RAISE EXCEPTION '모든 카드를 확인해 주세요.'; END IF;
 INSERT INTO public.learning_records(student_id,homework_key,kind,cards) VALUES(auth.uid(),target_homework_id::text,'cards',n) RETURNING id INTO rid;
 INSERT INTO public.study_events(student_id,set_id,cards) VALUES(auth.uid(),set_uuid,n);
 UPDATE public.card_study_progress SET record_id=rid WHERE student_id=auth.uid() AND homework_id=target_homework_id;
END $$;
REVOKE ALL ON FUNCTION public.finish_card_study(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.finish_card_study(uuid) TO authenticated;