import { classifyForm, formKindLabel } from '@/lib/word-forms';
import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Link as LinkIcon, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SourceBadge } from './labels';
import { HighlightedSentence } from './highlighted-sentence';
import { LoadingState, ErrorState, EmptyState } from './states';
import { findWordForm } from '@/lib/blank';
import { selectSemanticCandidates } from '@/lib/semantic';
import { mockFetch } from '@/lib/preview-state';
import { searchSemanticSentences, saveSemanticLink } from '@/lib/semantic.functions';
import { recordSentenceSearch } from '@/lib/improvement-queries';
import type { SetDetail } from '@/lib/catalog';

type Candidate = Awaited<ReturnType<typeof searchSemanticSentences>>[number];

export function SentenceFinder({ word }: { word: SetDetail['words'][number] }) {
  const [open,setOpen]=useState(false);
  const queryClient=useQueryClient();
  const start=useMutation({ mutationFn:()=>recordSentenceSearch(word.setId), onSuccess:()=>{setOpen(true); void queryClient.invalidateQueries({queryKey:['catalog','improvement',word.setId]});}, onError:(e)=>toast.error(e.message) });
  return <><Button variant="outline" size="sm" disabled={start.isPending} onClick={()=>start.mutate()}><Search /> 문장 찾기</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      {open && <FinderContent word={word} />}
    </Dialog></>;
}

function FinderContent({ word }: { word: SetDetail['words'][number] }) {
  const search=useServerFn(searchSemanticSentences);
  const save=useServerFn(saveSemanticLink);
  const queryClient=useQueryClient();
  const [removed,setRemoved]=useState<string[]>([]);
  const query=useQuery({queryKey:['catalog','semantic',word.id],queryFn:()=>mockFetch(()=>search({data:{wordId:word.id}}),[]),retry:false,staleTime:Infinity});
  const mutation=useMutation({
    mutationFn:(input:{sentenceId:string;status:'approved'|'rejected';form:string;score:number})=>save({data:{...input,wordId:word.id}}),
    onSuccess:(_,input)=>{
      setRemoved(ids=>[...ids,input.sentenceId]);
      queryClient.setQueryData<Candidate[]>(['catalog','semantic',word.id],rows=>rows?.filter(r=>r.id!==input.sentenceId));
      void queryClient.invalidateQueries({queryKey:['catalog','set',word.setId]});
      void queryClient.invalidateQueries({queryKey:['catalog','sets']});
      void queryClient.invalidateQueries({queryKey:['catalog','bank']});
      toast.success(input.status==='approved'?'문장을 연결했어요.':'후보에서 제외했어요.');
    },onError:(e)=>toast.error(e.message),
  });
  const candidates=selectSemanticCandidates(query.data??[],[...removed,...word.sentences.flatMap(s=>s.sentenceId?[s.sentenceId]:[])]);
  const exact=word.sentences.filter(s=>s.method==='exact'&&s.status!=='rejected');
  return <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-2xl">
    <DialogHeader><DialogTitle>문장 찾기 · <span lang="en">{word.word}</span></DialogTitle><DialogDescription>{word.meaning}</DialogDescription></DialogHeader>
    <div className="grid min-w-0 gap-6 md:grid-cols-2">
      <section className="min-w-0"><h3 className="mb-4 font-bold">이미 연결된 글자 일치 문장 <span className="text-muted-foreground">{exact.length}</span></h3>
        {!exact.length ? <EmptyState title="글자 일치로 연결된 문장이 없어요" /> : <ul className="space-y-3">{exact.map(s=><li key={s.id} className="rounded-xl border p-4"><SourceBadge source={s.source} unit={s.unit} /><HighlightedSentence text={s.text} form={s.answerForm} className="mt-3" />{s.translation&&<p className="mt-2 text-sm text-muted-foreground">{s.translation}</p>}</li>)}</ul>}
      </section>
      <section className="min-w-0 md:border-l md:pl-6"><h3 className="mb-4 font-bold">의미 검색 후보</h3>
        {query.isPending ? <div role="status" aria-label="문장 검색 중"><LoadingState rows={3} /></div> : query.isError ? <ErrorState title="문장을 찾지 못했어요" onRetry={()=>void query.refetch()} /> : !candidates.length ? <EmptyState title="교과서 문장에서 찾지 못했어요. AI 예문을 만들까요?" /> : <ul className="space-y-3">{candidates.map(c=><CandidateItem key={c.id} candidate={c} word={word.word} pos={word.partOfSpeech} busy={mutation.isPending} onSave={(status,form)=>mutation.mutate({sentenceId:c.id,status,form,score:c.score})} />)}</ul>}
      </section>
    </div>
  </DialogContent>;
}

function CandidateItem({candidate:c,word,pos='',busy,onSave}:{candidate:Candidate;word:string;pos?:string;busy:boolean;onSave:(status:'approved'|'rejected',form:string)=>void}) {
  const detected=findWordForm(c.text,word);
  const [entered,setEntered]=useState('');
  const form=detected??entered;
  return <li className="rounded-xl border p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><SourceBadge source="textbook" unit={c.unit} /><span className="text-xs font-semibold text-muted-foreground">유사도 {Math.round(c.score*100)}점</span></div>
    <HighlightedSentence text={c.text} form={form} className="mt-3" />
    {c.translation&&<p className="mt-2 text-sm text-muted-foreground">{c.translation}</p>}
    {detected ? <p className="mt-3 text-xs text-muted-foreground">문장 속 형태: <b lang="en">{detected}</b></p> : <div className="mt-3"><label htmlFor={`form-${c.id}`} className="text-xs font-semibold">문장 속 단어 형태</label><Input id={`form-${c.id}`} value={entered} onChange={e=>setEntered(e.target.value)} maxLength={100} placeholder="예: went" lang="en" className="mt-1" /></div>}
    {formKindLabel(classifyForm(word,form,pos))&&<p className="mt-2 text-xs font-semibold text-primary">형태 종류: {formKindLabel(classifyForm(word,form,pos))}</p>}
    <div className="mt-3 flex justify-end gap-2"><Button variant="ghost" size="sm" disabled={busy} onClick={()=>onSave('rejected','')}><X /> 제외</Button><Button size="sm" disabled={busy||!form.trim()} onClick={()=>onSave('approved',form)}><LinkIcon /> 연결</Button></div>
  </li>;
}
