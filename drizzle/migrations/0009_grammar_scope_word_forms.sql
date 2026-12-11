CREATE TABLE public.irregular_verbs (base text NOT NULL, past text NOT NULL, past_participle text NOT NULL, PRIMARY KEY (base, past, past_participle));
INSERT INTO public.irregular_verbs VALUES ('be','was','been'),('be','were','been'),('become','became','become'),('begin','began','begun'),('bite','bit','bitten'),('blow','blew','blown'),('break','broke','broken'),('bring','brought','brought'),('build','built','built'),('buy','bought','bought'),('catch','caught','caught'),('choose','chose','chosen'),('come','came','come'),('cost','cost','cost'),('cut','cut','cut'),('dig','dug','dug'),('do','did','done'),('draw','drew','drawn'),('dream','dreamt','dreamt'),('drink','drank','drunk'),('drive','drove','driven'),('eat','ate','eaten'),('fall','fell','fallen'),('feed','fed','fed'),('feel','felt','felt'),('fight','fought','fought'),('find','found','found'),('fly','flew','flown'),('forget','forgot','forgotten'),('forgive','forgave','forgiven'),('freeze','froze','frozen'),('get','got','gotten'),('give','gave','given'),('go','went','gone'),('grow','grew','grown'),('hang','hung','hung'),('have','had','had'),('hear','heard','heard'),('hide','hid','hidden'),('hit','hit','hit'),('hold','held','held'),('hurt','hurt','hurt'),('keep','kept','kept'),('know','knew','known'),('lay','laid','laid'),('lead','led','led'),('learn','learnt','learnt'),('leave','left','left'),('lend','lent','lent'),('let','let','let'),('lie','lay','lain'),('lose','lost','lost'),('make','made','made'),('mean','meant','meant'),('meet','met','met'),('pay','paid','paid'),('put','put','put'),('quit','quit','quit'),('read','read','read'),('ride','rode','ridden'),('ring','rang','rung'),('rise','rose','risen'),('run','ran','run'),('say','said','said'),('see','saw','seen'),('sell','sold','sold'),('send','sent','sent'),('set','set','set'),('shake','shook','shaken'),('shine','shone','shone'),('shoot','shot','shot'),('show','showed','shown'),('shut','shut','shut'),('sing','sang','sung'),('sink','sank','sunk'),('sit','sat','sat'),('sleep','slept','slept'),('slide','slid','slid'),('speak','spoke','spoken'),('spend','spent','spent'),('stand','stood','stood'),('steal','stole','stolen'),('stick','stuck','stuck'),('swim','swam','swum'),('take','took','taken'),('teach','taught','taught'),('tear','tore','torn'),('tell','told','told'),('think','thought','thought'),('throw','threw','thrown'),('understand','understood','understood'),('wake','woke','woken'),('wear','wore','worn'),('win','won','won'),('write','wrote','written');
ALTER TABLE public.irregular_verbs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "irregular verbs readable" ON public.irregular_verbs FOR SELECT TO authenticated USING (true);

CREATE TABLE public.grammar_points (code text PRIMARY KEY, name text NOT NULL, unlocks text[] NOT NULL DEFAULT '{}', sort smallint NOT NULL DEFAULT 0);
INSERT INTO public.grammar_points(code,name,unlocks,sort) VALUES
('present','현재형',ARRAY['base'],1),('be_verb','be동사',ARRAY['base'],2),('plural','명사 복수형 -s',ARRAY['plural'],3),('progressive','현재진행형 -ing',ARRAY['ing'],4),('can','조동사 can',ARRAY['base'],5),
('third_s','일반동사 3인칭 단수 -s',ARRAY['third_s'],10),('past','과거형(규칙·불규칙)',ARRAY['past'],11),('future','미래 will·be going to',ARRAY['base'],12),('comparison','비교급·최상급',ARRAY['comparative','superlative'],13),('to_infinitive','to부정사',ARRAY['base'],14),('gerund','동명사',ARRAY['ing'],15),
('present_perfect','현재완료(과거분사)',ARRAY['past_participle'],20),('passive','수동태',ARRAY['past_participle'],21),('relative_pronoun','관계대명사','{}',22),('conjunction','접속사 if·when','{}',23),('adverb_ly','부사 -ly',ARRAY['adverb_ly'],24),
('perfect_progressive','현재완료진행','{}',30),('participle_modifier','분사 수식',ARRAY['ing','past_participle'],31),('subjunctive','가정법 과거',ARRAY['past'],32),('relative_adverb','관계부사','{}',33);
ALTER TABLE public.grammar_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "grammar points readable" ON public.grammar_points FOR SELECT TO authenticated USING (true);

CREATE TABLE public.grammar_defaults (grade smallint NOT NULL, unit smallint NOT NULL, code text NOT NULL REFERENCES public.grammar_points(code), PRIMARY KEY (grade, unit, code));
INSERT INTO public.grammar_defaults VALUES
(1,0,'present'),(1,0,'be_verb'),(1,0,'plural'),(1,0,'progressive'),(1,0,'can'),
(1,1,'third_s'),(1,2,'past'),(1,3,'future'),(1,4,'comparison'),(1,5,'to_infinitive'),(1,6,'gerund'),
(2,1,'present_perfect'),(2,2,'passive'),(2,3,'relative_pronoun'),(2,4,'conjunction'),(2,5,'adverb_ly'),
(3,1,'perfect_progressive'),(3,2,'participle_modifier'),(3,3,'subjunctive'),(3,4,'relative_adverb');
ALTER TABLE public.grammar_defaults ENABLE ROW LEVEL SECURITY;
CREATE POLICY "grammar defaults readable" ON public.grammar_defaults FOR SELECT TO authenticated USING (true);

CREATE TABLE public.teacher_grammar_units (teacher_id uuid NOT NULL, grade smallint NOT NULL CHECK (grade BETWEEN 1 AND 3), unit smallint NOT NULL CHECK (unit BETWEEN 0 AND 20), code text NOT NULL REFERENCES public.grammar_points(code), PRIMARY KEY (teacher_id, grade, unit, code));
ALTER TABLE public.teacher_grammar_units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teachers read own grammar" ON public.teacher_grammar_units FOR SELECT TO authenticated USING (teacher_id = (select auth.uid()));
CREATE POLICY "teachers add own grammar" ON public.teacher_grammar_units FOR INSERT TO authenticated WITH CHECK (teacher_id = (select auth.uid()) AND (select public.has_role((select auth.uid()),'teacher')));
CREATE POLICY "teachers remove own grammar" ON public.teacher_grammar_units FOR DELETE TO authenticated USING (teacher_id = (select auth.uid()));
CREATE TABLE public.teacher_grammar_setup (teacher_id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.teacher_grammar_setup ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teachers read own grammar setup" ON public.teacher_grammar_setup FOR SELECT TO authenticated USING (teacher_id = (select auth.uid()));
REVOKE INSERT, UPDATE, DELETE ON public.teacher_grammar_setup FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.ensure_teacher_grammar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'teacher') THEN RAISE EXCEPTION '교사만 문법 범위를 정할 수 있어요.' USING ERRCODE='42501'; END IF;
 INSERT INTO public.teacher_grammar_setup(teacher_id) VALUES (auth.uid()) ON CONFLICT DO NOTHING;
 IF FOUND THEN INSERT INTO public.teacher_grammar_units(teacher_id,grade,unit,code) SELECT auth.uid(),grade,unit,code FROM public.grammar_defaults ON CONFLICT DO NOTHING; END IF;
END $$;
REVOKE ALL ON FUNCTION public.ensure_teacher_grammar() FROM anon, public; GRANT EXECUTE ON FUNCTION public.ensure_teacher_grammar() TO authenticated;

-- Mirrors classifyForm in src/lib/word-forms.ts
CREATE OR REPLACE FUNCTION public.classify_word_form(base_word text, word_form text, part_of_speech text) RETURNS text LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $$
DECLARE b text := lower(btrim(coalesce(base_word,''))); f text := lower(btrim(coalesce(word_form,''))); pos text := lower(btrim(coalesce(part_of_speech,''))); stem text; rest text; stems text[];
BEGIN
 IF b='' OR f='' THEN RETURN NULL; END IF;
 IF f=b THEN RETURN 'base'; END IF;
 IF b ~ '\s' THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.irregular_verbs WHERE base=b AND past=f) THEN RETURN 'past'; END IF;
 IF EXISTS(SELECT 1 FROM public.irregular_verbs WHERE base=b AND past_participle=f) THEN RETURN 'past_participle'; END IF;
 IF (b,f) IN (('good','better'),('well','better'),('bad','worse'),('many','more'),('much','more'),('little','less')) THEN RETURN 'comparative'; END IF;
 IF (b,f) IN (('good','best'),('well','best'),('bad','worst'),('many','most'),('much','most'),('little','least')) THEN RETURN 'superlative'; END IF;
 stems := ARRAY[b];
 IF right(b,1)='e' THEN stems := stems || left(b,-1); END IF;
 IF right(b,1)='y' THEN stems := stems || (left(b,-1)||'i'); END IF;
 stems := stems || (b||right(b,1));
 FOREACH stem IN ARRAY stems LOOP
  IF left(f,length(stem)) <> stem THEN CONTINUE; END IF;
  rest := substring(f from length(stem)+1);
  IF rest='ing' THEN RETURN 'ing'; END IF;
  IF rest='ed' OR (rest='d' AND right(b,1)='e') THEN RETURN 'past'; END IF;
  IF rest IN ('s','es') THEN RETURN CASE WHEN pos='n' THEN 'plural' WHEN pos='v' THEN 'third_s' WHEN pos='' THEN 'plural' ELSE NULL END; END IF;
  IF rest='er' OR (rest='r' AND right(b,1)='e') THEN RETURN CASE WHEN pos IN ('adj','adv') THEN 'comparative' END; END IF;
  IF rest='est' OR (rest='st' AND right(b,1)='e') THEN RETURN CASE WHEN pos IN ('adj','adv') THEN 'superlative' END; END IF;
  IF rest='ly' THEN RETURN CASE WHEN pos='adj' THEN 'adverb_ly' END; END IF;
 END LOOP;
 RETURN NULL;
END $$;

-- Allowed grammar for a set: unit 0 + every earlier grade + units 1..set unit of the set's grade, using the teacher's list once set up, else the defaults.
CREATE OR REPLACE FUNCTION public.set_grammar_codes(target_set_id uuid) RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 WITH s AS (SELECT teacher_id, grade, unit FROM public.word_sets WHERE id=target_set_id),
 src AS (
  SELECT t.grade, t.unit, t.code FROM public.teacher_grammar_units t, s WHERE t.teacher_id=s.teacher_id AND EXISTS(SELECT 1 FROM public.teacher_grammar_setup g WHERE g.teacher_id=s.teacher_id)
  UNION ALL
  SELECT d.grade, d.unit, d.code FROM public.grammar_defaults d, s WHERE NOT EXISTS(SELECT 1 FROM public.teacher_grammar_setup g WHERE g.teacher_id=s.teacher_id))
 SELECT coalesce(array_agg(DISTINCT src.code),'{}') FROM src, s WHERE src.unit=0 OR src.grade < s.grade OR (src.grade=s.grade AND src.unit <= s.unit);
$$;
CREATE OR REPLACE FUNCTION public.set_form_kinds(target_set_id uuid) RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT coalesce(array_agg(DISTINCT k),'{}') FROM public.grammar_points p, unnest(p.unlocks) k WHERE p.code = ANY(public.set_grammar_codes(target_set_id));
$$;
REVOKE ALL ON FUNCTION public.set_grammar_codes(uuid) FROM anon, public, authenticated;
REVOKE ALL ON FUNCTION public.set_form_kinds(uuid) FROM anon, public, authenticated;

CREATE OR REPLACE FUNCTION public.set_allowed_grammar(target_set_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE codes text[];
BEGIN
 IF auth.uid() IS NULL OR NOT (
   EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid())
   OR EXISTS(SELECT 1 FROM public.homeworks h WHERE h.set_id=target_set_id AND public.is_class_member(h.class_id, auth.uid()))) THEN
  RAISE EXCEPTION '이 세트의 문법 범위를 볼 수 없어요.' USING ERRCODE='42501'; END IF;
 codes := public.set_grammar_codes(target_set_id);
 RETURN jsonb_build_object(
  'grammar',(SELECT coalesce(jsonb_agg(jsonb_build_object('code',code,'name',name) ORDER BY sort),'[]'::jsonb) FROM public.grammar_points WHERE code = ANY(codes)),
  'kinds',to_jsonb(public.set_form_kinds(target_set_id)));
END $$;
REVOKE ALL ON FUNCTION public.set_allowed_grammar(uuid) FROM anon, public; GRANT EXECUTE ON FUNCTION public.set_allowed_grammar(uuid) TO authenticated;

ALTER TABLE public.word_sentence_links ADD COLUMN form_kind text;
CREATE OR REPLACE FUNCTION public.links_set_form_kind() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 SELECT public.classify_word_form(w.word, NEW.form, w.part_of_speech) INTO NEW.form_kind FROM public.words w WHERE w.id=NEW.word_id;
 RETURN NEW;
END $$;
CREATE TRIGGER zz_links_set_form_kind BEFORE INSERT OR UPDATE OF form, word_id ON public.word_sentence_links FOR EACH ROW EXECUTE FUNCTION public.links_set_form_kind();
UPDATE public.word_sentence_links l SET form_kind = public.classify_word_form(w.word, l.form, w.part_of_speech) FROM public.words w WHERE w.id=l.word_id;

CREATE OR REPLACE FUNCTION public.start_quiz_attempt(target_homework_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE qs jsonb; aid uuid; kinds text[];
BEGIN
 PERFORM public.assert_student_homework(target_homework_id);
 SELECT public.set_form_kinds(h.set_id) INTO kinds FROM public.homeworks h WHERE h.id=target_homework_id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',q.link_id,'wordId',q.word_id,'word',q.word,'meaning',q.meaning,'before',substring(q.text from 1 for q.pos-1),'answer',substring(q.text from q.pos for length(q.form)),'after',substring(q.text from q.pos+length(q.form)),'translation',q.translation,'source',q.source,'unit',q.unit) ORDER BY q.created_at,q.word_id),'[]'::jsonb) INTO qs
 FROM (SELECT w.id word_id,w.word,w.meaning,w.created_at,l.id link_id,l.form,b.text,b.translation,b.source,b.unit,strpos(lower(b.text),lower(l.form)) pos
 FROM public.homeworks h JOIN public.words w ON w.set_id=h.set_id
 JOIN LATERAL (SELECT l.* FROM public.word_sentence_links l JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE l.word_id=w.id AND l.status='approved' AND length(btrim(l.form))>0 AND (l.form_kind IS NULL OR l.form_kind='base' OR l.form_kind = ANY(kinds)) ORDER BY (b.source='textbook') DESC,l.created_at,l.id LIMIT 1) l ON true
 JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE h.id=target_homework_id) q
 WHERE q.pos>0 AND (q.pos=1 OR substring(q.text from q.pos-1 for 1) !~ '[A-Za-z]') AND substring(q.text from q.pos+length(q.form) for 1) !~ '[A-Za-z]';
 INSERT INTO public.quiz_attempts(student_id,homework_id,questions) VALUES(auth.uid(),target_homework_id,qs) RETURNING id INTO aid;
 RETURN jsonb_build_object('attemptId',aid,'items',(SELECT coalesce(jsonb_agg(v - 'answer' ORDER BY o),'[]'::jsonb) FROM jsonb_array_elements(qs) WITH ORDINALITY t(v,o)));
END $function$;

CREATE OR REPLACE FUNCTION public.quiz_excluded_words(target_set_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE kinds text[];
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'teacher') OR NOT EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid()) THEN RAISE EXCEPTION '교사만 자기 세트를 확인할 수 있어요.' USING ERRCODE='42501'; END IF;
 kinds := public.set_form_kinds(target_set_id);
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('wordId',x.id,'word',x.word,'reason',x.reason) ORDER BY x.created_at,x.id),'[]'::jsonb) FROM (
  SELECT w.id,w.word,w.created_at,
   CASE WHEN l.id IS NOT NULL THEN 'form-missing'
        WHEN EXISTS(SELECT 1 FROM public.word_sentence_links a WHERE a.word_id=w.id AND a.status='approved' AND length(btrim(a.form))>0) THEN 'not-learned'
        ELSE 'no-approved' END reason, l.id lid, b.text, strpos(lower(b.text),lower(l.form)) pos, l.form
  FROM public.words w
  LEFT JOIN LATERAL (SELECT l.* FROM public.word_sentence_links l JOIN public.bank_sentences b ON b.id=l.sentence_id WHERE l.word_id=w.id AND l.status='approved' AND length(btrim(l.form))>0 AND (l.form_kind IS NULL OR l.form_kind='base' OR l.form_kind = ANY(kinds)) ORDER BY (b.source='textbook') DESC,l.created_at,l.id LIMIT 1) l ON true
  LEFT JOIN public.bank_sentences b ON b.id=l.sentence_id
  WHERE w.set_id=target_set_id) x
  WHERE x.lid IS NULL OR NOT (x.pos>0 AND (x.pos=1 OR substring(x.text from x.pos-1 for 1) !~ '[A-Za-z]') AND substring(x.text from x.pos+length(x.form) for 1) !~ '[A-Za-z]'));
END $function$;