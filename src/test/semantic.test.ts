import { describe, expect, it } from 'vitest';
import { resolveSemanticForm, selectSemanticCandidates, semanticLinkValues, semanticQuery } from '@/lib/semantic';

describe('semantic search rules',()=>{
  it('searches word, meaning and part of speech together',()=>{expect(semanticQuery('go','가다','v')).toContain('단어: go, 뜻: 가다, 품사: 동사');});
  it('returns at most five candidates in descending score order',()=>{expect(selectSemanticCandidates(Array.from({length:8},(_,i)=>({id:String(i),score:i/10})),[]).map(r=>r.id)).toEqual(['7','6','5','4','3']);});
  it('excludes every linked or rejected sentence',()=>{expect(selectSemanticCandidates([{id:'linked',score:1},{id:'rejected',score:.9},{id:'new',score:.8}],['linked','rejected']).map(r=>r.id)).toEqual(['new']);});
  it('approves only manual semantic links',()=>{expect(semanticLinkValues('approved','went',.8)).toEqual({method:'semantic',status:'approved',form:'went',score:.8});});
  it('rejects without requiring a form',()=>{expect(semanticLinkValues('rejected','',.8)).toEqual({method:'semantic',status:'rejected',form:'',score:.8});});
  it('uses existing regular-form detection',()=>{expect(resolveSemanticForm('He studies hard.','study','')).toBe('studies');});
  it('requires a teacher form for irregular verbs',()=>{expect(()=>resolveSemanticForm('She went home.','go','')).toThrow(); expect(resolveSemanticForm('She went home.','go','went')).toBe('went');});
  it('rejects an absent or partial form',()=>{expect(()=>resolveSemanticForm('She went home.','go','gone')).toThrow(); expect(()=>resolveSemanticForm('She went home.','go','wen')).toThrow();});
});
