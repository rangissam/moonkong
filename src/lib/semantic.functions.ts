import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { semanticQuery, resolveSemanticForm, semanticLinkValues } from './semantic';
import { exactMatchLinks } from './paste-parse';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

type Client = SupabaseClient<Database>;
async function checkTeacher(client: Client, userId: string) {
  const role = await client.rpc('has_role', { _user_id: userId, _role: 'teacher' });
  if (role.error || !role.data) throw new Error('교사 계정에서만 문장을 찾을 수 있어요.');
}

async function embed(texts: string[]) {
  const { generateEmbeddings } = await import('@lovable.dev/ai-gateway');
  try {
    const result = await generateEmbeddings({ model: 'google/gemini-embedding-2', input: texts, encoding_format: 'float' });
    return texts.map((_, index) => {
      const vector = result.data.find(d => d.index === index)?.embedding;
      if (!Array.isArray(vector) || vector.length !== 3072 || !vector.every(Number.isFinite)) throw new Error('Invalid embedding');
      return JSON.stringify(vector);
    });
  } catch (error) {
    console.error('Sentence embedding failed', error);
    throw new Error('문장 의미 검색을 준비하지 못했어요. 다시 시도해 주세요.');
  }
}

async function backfill(client: Client) {
  // Atomic claims prevent concurrent dialogs from generating the same stored vector twice.
  for (;;) {
    const batch = await client.rpc('claim_sentence_embeddings', { batch_size: 20 });
    if (batch.error) throw new Error('문장 검색을 준비하지 못했어요.');
    if (!batch.data.length) break;
    try {
      const vectors = await embed(batch.data.map(b => b.text));
      for (const [index, row] of batch.data.entries()) {
        const vector = vectors[index];
        if (!vector) throw new Error('문장 임베딩이 비어 있어요.');
        const saved = await client.from('bank_sentences').update({ embedding: vector, embedding_state: 'ready' }).eq('id', row.id).is('embedding', null);
        if (saved.error) throw new Error('문장 검색 정보를 저장하지 못했어요.');
      }
    } catch (error) {
      await client.from('bank_sentences').update({ embedding_state: 'failed' }).in('id', batch.data.map(b => b.id)).is('embedding', null);
      throw error;
    }
  }
  const processing = await client.from('bank_sentences').select('id', { count: 'exact', head: true }).eq('embedding_state','processing').eq('source','textbook');
  if (processing.error || processing.count) throw new Error('문장 검색을 준비 중이에요. 잠시 후 다시 시도해 주세요.');
}

export const searchSemanticSentences = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ wordId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const client = context.supabase;
    await checkTeacher(client, context.userId);
    const word = await client.from('words').select('word,meaning,part_of_speech').eq('id',data.wordId).single();
    const owns = await client.rpc('owns_word', { _word_id: data.wordId, _user_id: context.userId });
    if (word.error || !owns.data) throw new Error('단어를 찾을 수 없어요.');
    await backfill(client);
    const available = await client.from('bank_sentences').select('id',{count:'exact',head:true}).eq('teacher_id',context.userId).eq('source','textbook').not('embedding','is',null);
    if (available.error) throw new Error('문장을 불러오지 못했어요.');
    if (!available.count) return [];
    const [vector] = await embed([semanticQuery(word.data.word,word.data.meaning,word.data.part_of_speech)]);
    if (!vector) throw new Error('검색 정보를 만들지 못했어요.');
    const result = await client.rpc('match_candidate_sentences',{ target_word_id:data.wordId,query_embedding:vector });
    if (result.error) throw new Error('교과서 문장을 찾지 못했어요. 다시 시도해 주세요.');
    return result.data;
  });

export const saveSemanticLink = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ wordId:z.string().uuid(), sentenceId:z.string().uuid(), status:z.enum(['approved','rejected']), form:z.string().max(100), score:z.number().finite().min(-1).max(1) }))
  .handler(async ({ data, context }) => {
    const client = context.supabase;
    await checkTeacher(client,context.userId);
    const owns = await client.rpc('owns_word',{_word_id:data.wordId,_user_id:context.userId});
    const sentence = await client.from('bank_sentences').select('text').eq('id',data.sentenceId).eq('teacher_id',context.userId).eq('source','textbook').single();
    const word = await client.from('words').select('word').eq('id',data.wordId).single();
    if (!owns.data || sentence.error || word.error) throw new Error('연결할 단어나 문장을 찾을 수 없어요.');
    const form = data.status==='approved' ? resolveSemanticForm(sentence.data.text,word.data.word,data.form) : '';
    const saved = await client.from('word_sentence_links').insert({word_id:data.wordId,sentence_id:data.sentenceId,...semanticLinkValues(data.status,form,Math.max(0,data.score))});
    if (saved.error) throw new Error('문장 연결을 저장하지 못했어요. 이미 연결되었는지 확인해 주세요.');
    return { ok:true };
  });

export const registerTextbookSentences = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ grade:z.number().int().min(1).max(3),items:z.array(z.object({unit:z.number().int().min(1).max(12),text:z.string().min(1).max(500),translation:z.string().max(500)})).min(1) }))
  .handler(async ({ data, context }) => {
    const client = context.supabase;
    await checkTeacher(client,context.userId);
    const rows: {grade:number;unit:number;text:string;translation:string;source:string;embedding:string;embedding_state:string}[] = [];
    for(let offset=0;offset<data.items.length;offset+=20) {
      const chunk = data.items.slice(offset,offset+20);
      const vectors = await embed(chunk.map(i=>i.text));
      chunk.forEach((item,index)=>{ const vector=vectors[index]; if(!vector) throw new Error('문장 검색 정보를 만들지 못했어요.'); rows.push({...item,grade:data.grade,source:'textbook',embedding:vector,embedding_state:'ready'}); });
    }
    const saved=await client.from('bank_sentences').insert(rows).select('id,text');
    if(saved.error) throw new Error('문장을 저장하지 못했어요.');
    const sets=await client.from('word_sets').select('id').eq('teacher_id',context.userId).eq('grade',data.grade);
    if(sets.error) throw new Error('단어 세트를 불러오지 못했어요.');
    const words=sets.data.length ? await client.from('words').select('id,word').in('set_id',sets.data.map(s=>s.id)) : {data:[],error:null};
    if(words.error) throw new Error('단어를 불러오지 못했어요.');
    const links=exactMatchLinks(words.data,saved.data);
    if(links.length) {
      const linked=await client.from('word_sentence_links').upsert(links.map(l=>({word_id:l.wordId,sentence_id:l.sentenceId,method:'exact',form:l.form,score:l.score,status:'approved'})),{onConflict:'word_id,sentence_id',ignoreDuplicates:true});
      if(linked.error) throw new Error('문장은 등록했지만 글자 일치 연결을 저장하지 못했어요.');
    }
    return {added:saved.data.length,linked:links.length};
  });
