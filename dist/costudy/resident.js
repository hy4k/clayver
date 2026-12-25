'use strict';
(async()=>{
 const mount=document.querySelector('#costudy-resident');if(!mount||document.body.dataset.project!=='costudy')return;
 await ClayverVault.ready;
 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
 const button=(label,cls='rr-button')=>{const b=el('button',cls,label);b.type='button';return b};
 const heading=el('header','rr-header');const title=el('div');title.append(el('p','rr-kicker','COStudy / Resident No. 01'),el('h2','','A thought partner, not another chatbot.'),el('p','rr-sub','Let’s test the idea before we build it.'));heading.append(el('div','rr-orb','✦'),title,el('span','rr-chip','PRIVATE STUDIO'));mount.append(heading);
 const row=el('div','rr-layout');const handoff=el('section','rr-handoff');handoff.append(el('h3','','Where we left off'),el('p','rr-label','Only this approved handoff is shared with the Resident.'));
 const ctx=el('textarea','rr-input');ctx.rows=4;ctx.maxLength=1600;ctx.placeholder='A decision, a hypothesis, or the last thing you tried…';ctx.setAttribute('aria-label','Approved handoff context');
 const next=el('textarea','rr-input');next.rows=3;next.maxLength=700;next.placeholder='No next step saved yet.';next.setAttribute('aria-label','Approved next step');
 const save=button('Save handoff','rr-secondary'),reload=button('Reload','rr-link');const acts=el('div','rr-actions');acts.append(save,reload);
 const status=el('p','rr-status');status.setAttribute('role','status');handoff.append(ctx,el('p','rr-label','Next step you chose'),next,acts,status);
 const jam=el('section','rr-jam');jam.append(el('h3','','Let’s jam'),el('p','rr-label','One thought. One good question. One useful next step.'));
 const thought=el('textarea','rr-input');thought.rows=4;thought.maxLength=1600;thought.placeholder='What’s on your mind about CoStudy?';thought.setAttribute('aria-label','Your thought');
 const go=button('✦  Start a Jam');const limit=el('span','rr-limit','');const goRow=el('div','rr-actions');goRow.append(go,limit);
 const msg=el('p','rr-status');msg.setAttribute('role','status');const answer=el('div','rr-answer');answer.hidden=true;jam.append(thought,goRow,msg,answer,el('p','rr-privacy','A Jam sends your current thought and approved handoff to OpenAI. The conversation is not saved automatically.'));
 row.append(handoff,jam);mount.append(row);mount.hidden=false;
 let revision=null,approvedContext='',approvedNext='',busy=false,pending=null;
 const api=(action,extra)=>ClayverVault.resident(action,extra);
 const isDirty=()=>ctx.value.trim()!==approvedContext||next.value.trim()!==approvedNext;
 async function load(){try{const r=await api('resident_get');approvedContext=r.context||'';approvedNext=r.next_step||'';ctx.value=approvedContext;next.value=approvedNext;revision=r.revision;limit.textContent=Number.isInteger(r.remaining)?r.remaining+' Jams remaining today / trial':'';status.textContent=approvedContext||approvedNext?'Saved handoff loaded.':'No saved handoff yet.';go.disabled=false;save.disabled=false;}catch(e){status.textContent='Could not load the handoff; nothing has been overwritten.';go.disabled=true;save.disabled=true;}}
 async function persist(newContext,newNext){if(revision===null)throw Error('Handoff unavailable');const result=await api('resident_save',{context:newContext,next_step:newNext,revision});revision=result.revision;approvedContext=newContext;approvedNext=newNext;status.textContent='Handoff saved privately.';}
 save.addEventListener('click',async()=>{save.disabled=true;try{await persist(ctx.value.trim(),next.value.trim());}catch(e){status.textContent=e.message+' Your draft is still here.';}finally{save.disabled=false;}});
 reload.addEventListener('click',()=>{if(isDirty()&&!confirm('Discard unsaved handoff edits?'))return;load()});
 go.addEventListener('click',async()=>{if(busy)return;if(!thought.value.trim()){msg.textContent='Write a thought first.';thought.focus();return;}if(isDirty()){msg.textContent='Save your edited handoff before starting a Jam.';return;}busy=true;go.disabled=true;msg.textContent='Thinking with you…';answer.hidden=true;pending=null;
 try{const result=await api('resident_jam',{thought:thought.value.trim()});pending=result.next_step;answer.replaceChildren();for(const [label,key] of [['MY TAKE','reflection'],['ONE QUESTION','question'],['NEXT EXPERIMENT','next_step']]){const block=el('div','rr-reply');block.append(el('p','rr-kicker',label),el('p','',result[key]));answer.append(block);}const keep=button('Keep next step','rr-secondary');keep.addEventListener('click',async()=>{if(isDirty()){msg.textContent='Save your handoff edits first.';return;}keep.disabled=true;try{await persist(approvedContext,pending);next.value=approvedNext;keep.textContent='Next step kept ✓';msg.textContent='Saved the next step only. Your original handoff is unchanged.';}catch(e){msg.textContent=e.message+' The proposed next step is still here.';keep.disabled=false;}});answer.append(keep);answer.hidden=false;msg.textContent='';if(Number.isInteger(result.remaining))limit.textContent=result.remaining+' Jams remaining today / trial';
 }catch(e){msg.textContent=e.message+' Your thought is still here.';}finally{busy=false;go.disabled=false;}});
 await load();
})();
