CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
ALTER TABLE public.bank_sentences ADD COLUMN embedding extensions.vector(3072), ADD COLUMN embedding_state text NOT NULL DEFAULT 'missing';
ALTER TABLE public.bank_sentences ADD CONSTRAINT bank_embedding_state_check CHECK (embedding_state IN ('missing','processing','ready','failed'));
CREATE OR REPLACE FUNCTION public.claim_sentence_embeddings(batch_size integer DEFAULT 20)
RETURNS TABLE(id uuid, text text) LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = public, extensions AS $$
WITH candidates AS (SELECT b.id FROM public.bank_sentences b WHERE b.teacher_id=(select auth.uid()) AND public.has_role((select auth.uid()),'teacher') AND b.source='textbook' AND b.embedding IS NULL AND b.embedding_state IN ('missing','failed') ORDER BY b.created_at LIMIT least(greatest(batch_size,1),20) FOR UPDATE SKIP LOCKED)
UPDATE public.bank_sentences b SET embedding_state='processing' FROM candidates c WHERE b.id=c.id RETURNING b.id,b.text;
$$;
REVOKE ALL ON FUNCTION public.claim_sentence_embeddings(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_sentence_embeddings(integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.match_candidate_sentences(target_word_id uuid, query_embedding extensions.vector(3072))
RETURNS TABLE(id uuid,text text,translation text,unit smallint,grade smallint,score double precision)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, extensions AS $$
SELECT b.id,b.text,b.translation,b.unit,b.grade,1-(b.embedding <=> query_embedding) AS score
FROM public.bank_sentences b
WHERE b.teacher_id=(select auth.uid()) AND b.source='textbook' AND b.embedding IS NOT NULL
AND public.has_role((select auth.uid()),'teacher') AND public.owns_word(target_word_id,(select auth.uid()))
AND NOT EXISTS (SELECT 1 FROM public.word_sentence_links l WHERE l.word_id=target_word_id AND l.sentence_id=b.id)
ORDER BY b.embedding <=> query_embedding,b.id LIMIT 5;
$$;
REVOKE ALL ON FUNCTION public.match_candidate_sentences(uuid,extensions.vector) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.match_candidate_sentences(uuid,extensions.vector) TO authenticated;
COMMENT ON COLUMN public.bank_sentences.embedding IS 'Gemini Embedding 2 native 3072-dimensional text vector; generated once per sentence.';