REVOKE INSERT,UPDATE,DELETE ON public.quiz_attempts,public.card_study_progress FROM authenticated;
REVOKE ALL ON public.quiz_attempts,public.card_study_progress FROM anon;