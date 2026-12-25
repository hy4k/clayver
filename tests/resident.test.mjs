import assert from 'node:assert/strict';
import {residentRequest,runJam,cleanText} from '../backend/resident.mjs';
const thought='The mock is too long; let’s cut it in half.';
const context='CoStudy Studio · Discussed · One learner should be able to name what to study next without help. Nothing shipped.';
let calls=0;
const denied=async()=>({status:401,error:'Unlock Clayver first.'});
assert.equal((await residentRequest({studio:'costudy-web',action:'resident_jam',thought},'x',async()=>{calls++;},'dummy',true)).status,403);
assert.equal(calls,0);
assert.equal((await residentRequest({studio:'costudy',action:'resident_jam',thought},'',denied,'dummy',true)).status,401);
assert.equal((await residentRequest({studio:'costudy',action:'resident_jam',thought},'x',async()=>({status:429}),'dummy',true)).status,429);
assert.equal((await residentRequest({studio:'costudy',action:'resident_jam',thought},'x',async()=>({status:200}),undefined,false)).status,503);
assert.equal(cleanText('x'.repeat(1601),1600),null);
assert.equal(cleanText('sk-proj-'+'A'.repeat(20),1600),null);
assert.equal((await residentRequest({studio:'costudy',action:'resident_save',context,next_step:'',revision:0},'x',async p=>{assert.equal(p.context,context);return {status:409}},'dummy',true)).status,409);
const synthetic={reflection:'The goal is knowing what to study next.',question:'Do we know the learner stopped mid-mock, or finished and got stuck at the results?',next_step:'Watch one learner finish a full mock before cutting questions.'};
const modelResult=await runJam({thought,context,nextStep:''},'dummy',async(url,opts)=>{
  const data=JSON.parse(opts.body);assert.equal(data.store,false);assert.equal(data.max_output_tokens,350);
  assert.deepEqual(JSON.parse(data.input),{approved_context:context,approved_next_step:'',founder_thought:thought});
  return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(synthetic)}]}]}));
});
assert.deepEqual(modelResult,synthetic);
await assert.rejects(runJam({thought,context,nextStep:''},'dummy',async()=>new Response(JSON.stringify({status:'incomplete'}))));
console.log('Resident boundary tests passed (scope, auth, caps, validation, data minimization, conflicts, incomplete response).');
if(process.env.RUN_RESIDENT_LIVE==='1'){
 const result=await runJam({thought,context,nextStep:''},process.env.OPENAI_API_KEY);
 console.log('Synthetic live response:',JSON.stringify(result,null,2));
}
