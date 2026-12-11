CREATE OR REPLACE FUNCTION public.set_allowed_grammar(target_set_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE codes text[]; tid uuid; setup boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT (
   EXISTS(SELECT 1 FROM public.word_sets WHERE id=target_set_id AND teacher_id=auth.uid())
   OR EXISTS(SELECT 1 FROM public.homeworks h WHERE h.set_id=target_set_id AND public.is_class_member(h.class_id, auth.uid()))) THEN
  RAISE EXCEPTION '이 세트의 문법 범위를 볼 수 없어요.' USING ERRCODE='42501'; END IF;
 codes := public.set_grammar_codes(target_set_id);
 SELECT teacher_id INTO tid FROM public.word_sets WHERE id=target_set_id;
 setup := EXISTS(SELECT 1 FROM public.teacher_grammar_setup g WHERE g.teacher_id=tid);
 RETURN jsonb_build_object(
  'grammar',(SELECT coalesce(jsonb_agg(jsonb_build_object('code',p.code,'name',p.name,'grade',u.grade,'unit',u.unit) ORDER BY p.sort),'[]'::jsonb)
    FROM public.grammar_points p
    LEFT JOIN LATERAL (
      SELECT x.grade, x.unit FROM (
        SELECT t.grade, t.unit FROM public.teacher_grammar_units t WHERE setup AND t.teacher_id=tid AND t.code=p.code
        UNION ALL SELECT d.grade, d.unit FROM public.grammar_defaults d WHERE NOT setup AND d.code=p.code) x
      ORDER BY (x.unit=0) DESC, x.grade, x.unit LIMIT 1) u ON true
    WHERE p.code = ANY(codes)),
  'kinds',to_jsonb(public.set_form_kinds(target_set_id)));
END $$;