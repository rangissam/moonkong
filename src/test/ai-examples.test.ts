import { describe, expect, it } from 'vitest';
import { canEditAIExample, parseAIExamples } from '@/lib/ai-examples';
const examples=[{text:'I go to school with my friends every morning.',translation:'나는 매일 아침 친구들과 학교에 간다.',form:'go'},{text:'We went to the park after lunch yesterday.',translation:'우리는 어제 점심 후 공원에 갔다.',form:'went'}];
describe('AI example rules',()=>{
  it('requires exactly two examples',()=>{expect(parseAIExamples(JSON.stringify({examples}),'go')).toHaveLength(2); expect(()=>parseAIExamples(JSON.stringify({examples:examples.slice(0,1)}),'go')).toThrow(); expect(()=>parseAIExamples(JSON.stringify({examples:[...examples,examples[0]]}),'go')).toThrow();});
  it('requires Korean translations',()=>{expect(()=>parseAIExamples(JSON.stringify({examples:examples.map(e=>({...e,translation:'English only'}))}),'go')).toThrow();});
  it('requires an in-sentence answer form',()=>{expect(()=>parseAIExamples(JSON.stringify({examples:[examples[0],{...examples[1],form:'gone'}]}),'go')).toThrow();});
  it('only allows pending AI drafts to be edited',()=>{expect(canEditAIExample({source:'ai',method:'ai',status:'pending'})).toBe(true); expect(canEditAIExample({source:'ai',method:'ai',status:'approved'})).toBe(false); expect(canEditAIExample({source:'ai',method:'ai',status:'rejected'})).toBe(false); expect(canEditAIExample({source:'textbook',method:'exact',status:'pending'})).toBe(false);});
  it('rejects identical example sentences',()=>{expect(()=>parseAIExamples(JSON.stringify({examples:[examples[0],examples[0]]}),'go')).toThrow();});
});
