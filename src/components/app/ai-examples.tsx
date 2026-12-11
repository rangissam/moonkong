import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle, Pencil, Save, WandSparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorState, LoadingState } from './states';
import { generateAIExamples, updateAIExample } from '@/lib/ai-examples.functions';
import { canEditAIExample } from '@/lib/ai-examples';
import type { Grade, Sentence, Word } from '@/lib/types';

export function AIExampleGenerator({ word, grade }: { word: Word; grade: Grade }) {
  const generate = useServerFn(generateAIExamples);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => generate({ data: { wordId: word.id, word: word.word, meaning: word.meaning, partOfSpeech: word.partOfSpeech, grade } }),
    onSuccess: async (r) => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
      toast.success(`다른 쓰임 예문 ${r.added}개를 만들었어요. 고친 뒤 승인해 주세요.`, { description: r.discarded.length ? `규칙에 맞지 않아 버린 예문 ${r.discarded.length}개: ${[...new Set(r.discarded.map(d => d.reason))].join(', ')}` : undefined });
    },
  });
  return <div className="basis-full space-y-3">
    <Button variant="outline" size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
      {mutation.isPending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <WandSparkles />}
      {mutation.isPending ? '예문 만드는 중…' : '다른 쓰임 만들기'}
    </Button>
    {mutation.isPending && <LoadingState rows={2} label="다른 쓰임 예문을 만들고 검사하고 있어요" />}
    {mutation.isError && <ErrorState title={mutation.error.message || "예문을 만들지 못했어요. 다시 시도해 주세요"} onRetry={() => mutation.mutate()} />}
  </div>;
}

export function AIExampleEditor({ sentence }: { sentence: Sentence }) {
  const [open, setOpen] = useState(false);
  if (!canEditAIExample(sentence)) return null;
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button variant="outline" size="sm"><Pencil /> 수정</Button></DialogTrigger>
    {open && <EditorContent sentence={sentence} onClose={() => setOpen(false)} />}
  </Dialog>;
}

function EditorContent({ sentence, onClose }: { sentence: Sentence; onClose: () => void }) {
  const [text, setText] = useState(sentence.text);
  const [translation, setTranslation] = useState(sentence.translation);
  const [form, setForm] = useState(sentence.answerForm);
  const update = useServerFn(updateAIExample);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => update({ data: { linkId: sentence.id, text, translation, form } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
      toast.success('예문을 수정했어요. 확인 후 승인해 주세요.');
      onClose();
    },
  });
  return <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
    <DialogHeader><DialogTitle>AI 예문 수정</DialogTitle><DialogDescription>승인 대기</DialogDescription></DialogHeader>
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); mutation.mutate(); }}>
      <div><Label htmlFor={`ai-text-${sentence.id}`}>영어 예문</Label><Textarea id={`ai-text-${sentence.id}`} value={text} onChange={e => setText(e.target.value)} maxLength={500} rows={3} lang="en" className="mt-2" disabled={mutation.isPending} /></div>
      <div><Label htmlFor={`ai-translation-${sentence.id}`}>한국어 해석</Label><Textarea id={`ai-translation-${sentence.id}`} value={translation} onChange={e => setTranslation(e.target.value)} maxLength={500} rows={2} className="mt-2" disabled={mutation.isPending} /></div>
      <div><Label htmlFor={`ai-form-${sentence.id}`}>문장 속 단어 형태</Label><Input id={`ai-form-${sentence.id}`} value={form} onChange={e => setForm(e.target.value)} maxLength={100} lang="en" className="mt-2" disabled={mutation.isPending} /></div>
      {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>취소</Button><Button type="submit" disabled={mutation.isPending || !text.trim() || !translation.trim() || !form.trim()}>{mutation.isPending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Save />}{mutation.isPending ? '저장하는 중…' : '저장'}</Button></div>
    </form>
  </DialogContent>;
}
