CREATE OR REPLACE FUNCTION public.start_quiz_attempt(target_homework_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE qs jsonb; aid uuid;
BEGIN
 PERFORM public.assert_student_homework(target_homework_id);
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',q.link_id,'wordId',q.word_id,'word',q.word,'meaning',q.meaning,'before',substring(q.text from 1 for q.pos-1),'answer',substring(q.text from q.pos for length(q.form)),'after',substring(q.text from q.pos+length(q.form)),'translation',q.translation,'source',q.source,'unit',q.unit) ORDER BY q.created_at,q.word_id),'[]'::jsonb) INTO qs
 FROM (SELECT w.id word_id,w.word,w.meaning,w.created_at,l.id link_id,l.form,b.text,b.translation,b.source,b.unit,strpos(lower(b.text),lower(l.form)) pos
 FROM public.homeworks h JOIN public.words w ON w.set_id=h.set_id
 JOIN LATERAL (SELECT l.* FROM public.word_sentence_links l JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE l.word_id=w.id AND l.status='approved' AND length(btrim(l.form))>0 ORDER BY (b.source='textbook') DESC,l.created_at,l.id LIMIT 1) l ON true
 JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE h.id=target_homework_id) q
 WHERE q.pos>0 AND (q.pos=1 OR substring(q.text from q.pos-1 for 1) !~ '[A-Za-z]') AND substring(q.text from q.pos+length(q.form) for 1) !~ '[A-Za-z]';
 INSERT INTO public.quiz_attempts(student_id,homework_id,questions) VALUES(auth.uid(),target_homework_id,qs) RETURNING id INTO aid;
 RETURN jsonb_build_object('attemptId',aid,'items',(SELECT coalesce(jsonb_agg(v - 'answer' ORDER BY o),'[]'::jsonb) FROM jsonb_array_elements(qs) WITH ORDINALITY t(v,o)));
END $function$;

CREATE OR REPLACE FUNCTION public.quiz_attempt_action(target_attempt_id uuid, target_question_id uuid, action text, typed_answer text, request_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE a public.quiz_attempts%ROWTYPE; q jsonb; idx integer; next_id text; norm text; correct boolean; base boolean; hinted boolean; result jsonb; record jsonb; picks jsonb;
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
  IF q ? 'reviewCorrect' THEN RETURN jsonb_build_object('correct',(q->>'reviewCorrect')::boolean,'correctAnswer',q->>'answer'); END IF;
 ELSE RAISE EXCEPTION '잘못된 퀴즈 요청이에요.'; END IF;
 IF action='hint' THEN
  IF jsonb_typeof(q->'choices')='array' AND jsonb_array_length(q->'choices')>0 THEN picks:=q->'choices';
  ELSE
   SELECT coalesce(jsonb_agg(c ORDER BY random()),'[]'::jsonb) INTO picks FROM (
     SELECT q->>'answer' c
     UNION ALL
     (SELECT DISTINCT ON (lower(v->>'answer')) v->>'answer' FROM jsonb_array_elements(a.questions) v
       WHERE lower(v->>'answer')<>lower(q->>'answer') ORDER BY lower(v->>'answer'), random() LIMIT 3)
   ) s;
  END IF;
  q:=q||jsonb_build_object('hintUsed',true,'choices',picks); result:=jsonb_build_object('hintUsed',true,'choices',picks);
 ELSE
  IF typed_answer IS NULL OR length(typed_answer)>200 OR length(btrim(typed_answer))=0 THEN RAISE EXCEPTION '답안을 확인해 주세요.'; END IF;
  norm:=public.normalize_quiz_answer(typed_answer); correct:=norm=public.normalize_quiz_answer(q->>'answer'); base:=coalesce((q->>'baseFormAttempt')::boolean,false); hinted:=coalesce((q->>'hintUsed')::boolean,false);
  IF action='review' THEN q:=q||jsonb_build_object('reviewCorrect',correct); result:=jsonb_build_object('correct',correct,'correctAnswer',q->>'answer');
  ELSIF NOT correct AND NOT base AND norm=public.normalize_quiz_answer(q->>'word') AND public.normalize_quiz_answer(q->>'word')<>public.normalize_quiz_answer(q->>'answer') THEN
   q:=q||jsonb_build_object('baseFormAttempt',true,'firstAnswer',btrim(typed_answer)); result:=jsonb_build_object('grade','base-form');
  ELSE
   record:=jsonb_build_object('wordId',q->>'wordId','word',q->>'word','answer',btrim(typed_answer),'firstTryCorrect',correct AND NOT base AND NOT hinted,'baseFormAttempt',base,'hintUsed',hinted,'finalCorrect',correct);
   q:=q||record||jsonb_build_object('answer',a.questions->idx->>'answer','record',record);
   result:=jsonb_build_object('grade',CASE WHEN correct THEN 'correct' ELSE 'incorrect' END,'record',record,'correctAnswer',a.questions->idx->>'answer');
  END IF;
 END IF;
 UPDATE public.quiz_attempts SET questions=jsonb_set(questions,ARRAY[idx::text],q),responses=responses||jsonb_build_object(request_id::text,result) WHERE id=a.id;
 RETURN result;
END $function$;

CREATE OR REPLACE FUNCTION public.get_improvement_metrics(target_set_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'teacher') OR NOT EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid()) THEN RAISE EXCEPTION '교사만 자기 세트의 개선 지표를 볼 수 있어요.' USING ERRCODE='42501'; END IF;
 WITH ws AS (SELECT id FROM public.words WHERE set_id=target_set_id),
 ls AS (SELECT l.* FROM public.word_sentence_links l JOIN ws ON ws.id=l.word_id WHERE l.status='approved'),
 submissions AS (SELECT hs.answers FROM public.homework_submissions hs JOIN public.homeworks h ON h.id=hs.homework_id WHERE h.set_id=target_set_id AND h.teacher_id=auth.uid()),
 answer_rows AS (SELECT a FROM submissions CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(answers->'answers')='array' THEN answers->'answers' ELSE '[]'::jsonb END) a WHERE jsonb_typeof(a->'firstTryCorrect')='boolean' AND jsonb_typeof(a->'baseFormAttempt')='boolean'),
 counts AS (SELECT count(*) AS attempts,
   count(*) FILTER(WHERE a->'firstTryCorrect'='true'::jsonb OR (a->'hintUsed'='true'::jsonb AND a->'baseFormAttempt'='false'::jsonb AND a->'finalCorrect'='true'::jsonb)) AS first_correct,
   count(*) FILTER(WHERE a->'firstTryCorrect'='true'::jsonb AND a->'hintUsed' IS DISTINCT FROM 'true'::jsonb) AS first_correct_no_hint,
   count(*) FILTER(WHERE a->'baseFormAttempt'='true'::jsonb AND jsonb_typeof(a->'finalCorrect')='boolean') AS retry_attempts,count(*) FILTER(WHERE a->'baseFormAttempt'='true'::jsonb AND a->'finalCorrect'='true'::jsonb) AS retry_correct,count(*) FILTER(WHERE a->'baseFormAttempt'='true'::jsonb AND jsonb_typeof(a->'finalCorrect') IS DISTINCT FROM 'boolean') AS untracked_retries FROM answer_rows)
 SELECT jsonb_build_object('wordCount',(SELECT count(*) FROM ws),'approvedCount',(SELECT count(*) FROM ls),'unlinkedCount',(SELECT count(*) FROM ws WHERE NOT EXISTS(SELECT 1 FROM ls WHERE word_id=ws.id)),'exactCount',(SELECT count(*) FROM ls WHERE method='exact'),'semanticCount',(SELECT count(*) FROM ls WHERE method='semantic'),'aiCount',(SELECT count(*) FROM ls WHERE method='ai'),'submissionCount',(SELECT count(*) FROM submissions),'attempts',counts.attempts,'firstCorrect',counts.first_correct,'firstCorrectNoHint',counts.first_correct_no_hint,'retryAttempts',counts.retry_attempts,'retryCorrect',counts.retry_correct,'untrackedRetries',counts.untracked_retries,'firstSearchAt',(SELECT first_search_at FROM public.set_link_activity WHERE set_id=target_set_id),'lastLinkAt',(SELECT last_link_at FROM public.set_link_activity WHERE set_id=target_set_id)) INTO result FROM counts;
 RETURN result;
END; $function$;

CREATE OR REPLACE FUNCTION public.quiz_excluded_words(target_set_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'teacher') OR NOT EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid()) THEN RAISE EXCEPTION '교사만 자기 세트를 확인할 수 있어요.' USING ERRCODE='42501'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('wordId',x.id,'word',x.word,'reason',x.reason) ORDER BY x.created_at,x.id),'[]'::jsonb) FROM (
  SELECT w.id,w.word,w.created_at,CASE WHEN l.id IS NULL THEN 'no-approved' ELSE 'form-missing' END reason, l.id lid, b.text, strpos(lower(b.text),lower(l.form)) pos, l.form
  FROM public.words w
  LEFT JOIN LATERAL (SELECT l.* FROM public.word_sentence_links l JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE l.word_id=w.id AND l.status='approved' AND length(btrim(l.form))>0 ORDER BY (b.source='textbook') DESC,l.created_at,l.id LIMIT 1) l ON true
  LEFT JOIN public.bank_sentences b ON b.id=l.sentence_id
  WHERE w.set_id=target_set_id) x
  WHERE x.lid IS NULL OR NOT (x.pos>0 AND (x.pos=1 OR substring(x.text from x.pos-1 for 1) !~ '[A-Za-z]') AND substring(x.text from x.pos+length(x.form) for 1) !~ '[A-Za-z]'));
END $function$;
REVOKE ALL ON FUNCTION public.quiz_excluded_words(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.quiz_excluded_words(uuid) TO authenticated;