'use strict';
const key='clayver.costudy.handoff.v1';
const stages=['Discussed','Changed','Merged','Live'];
const workspaces=['Not set','ChatGPT','Codex','GitHub','Local computer','Cloud / hosting','Other'];
const question='What would a learner do next if you weren’t there to explain the score?';
const $=id=>document.getElementById(id);
const dialog=$('log-dialog'), form=$('log-form'), list=$('log-list');
let removeId=null;
function el(tag,text,className){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;}
function safeLink(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function read(){
 const raw=localStorage.getItem(key);
 if(!raw)return [];
 const rows=JSON.parse(raw);
 if(!Array.isArray(rows))throw new Error('Invalid log');
 return rows.filter(x=>x&&typeof x.id==='string'&&typeof x.note==='string'&&stages.includes(x.stage));
}
function write(rows){localStorage.setItem(key,JSON.stringify(rows));}
function render(){
 list.replaceChildren();
 let rows;
 try{rows=read();}catch{$('log-empty').hidden=false;$('log-empty').textContent='The work log could not be read in this browser.';return;}
 $('log-empty').hidden=Boolean(rows.length);
 const current=rows.find(row=>workspaces.includes(row.workspace)&&row.workspace!=='Not set');
 $('current-workspace').textContent=current?[current.workspace,current.branch,current.stage+' (your log)'].filter(Boolean).join(' · '):'Not set. Add them in your handoff below.';
 for(const item of rows){
  const li=el('li',undefined,'log-row');
  const status=el('span',item.stage,'chip');status.dataset.stage=item.stage;
  const info=el('div',undefined,'log-detail'), meta=el('div',undefined,'log-meta');
  info.append(el('p',item.note,'log-note'));
  const date=new Date(item.when);
  if(!isNaN(date))meta.append(el('span',date.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})));
  if(workspaces.includes(item.workspace)&&item.workspace!=='Not set')meta.append(el('span',item.workspace));
  if(typeof item.branch==='string'&&item.branch)meta.append(el('span',item.branch));
  const url=safeLink(item.link);
  if(url){const a=el('a','Resume ↗');a.href=url;a.rel='noreferrer';meta.append(a);}
  info.append(meta);
  const remove=el('button',removeId===item.id?'Confirm removal':'Remove','log-action');remove.type='button';
  remove.addEventListener('click',()=>{
   if(removeId!==item.id){removeId=item.id;render();Array.from(list.querySelectorAll('button')).find(b=>b.textContent==='Confirm removal')?.focus();return;}
   try{write(read().filter(r=>r.id!==item.id));removeId=null;render();$('new-log').focus();$('live-status').textContent='Handoff removed.';}
   catch{$('live-status').textContent='Could not remove the handoff.';}
  });
  li.append(status,info,remove);list.append(li);
 }
}
function openLog(note=''){
 form.reset();
 $('form-error').textContent='';
 form.elements.note.value=note;
 dialog.showModal();
 form.elements.note.focus();
}
$('new-log').addEventListener('click',()=>openLog());
$('keep-question').addEventListener('click',()=>openLog(question));
for(const id of ['close-log','cancel-log'])$(id).addEventListener('click',()=>dialog.close());
form.addEventListener('submit',e=>{
 e.preventDefault();
 const d=new FormData(form), note=d.get('note').trim(), rawLink=d.get('link').trim(), link=rawLink?safeLink(rawLink):'';
 if(!note){$('form-error').textContent='Add a short note before saving.';return;}
 if(rawLink&&!link){$('form-error').textContent='Enter an HTTPS resume link without a username or password.';return;}
 const stage=d.get('stage'), workspace=d.get('workspace');
 if(!stages.includes(stage)||!workspaces.includes(workspace))return;
 try{
  const id=globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2);
  write([{id,note,stage,workspace,branch:d.get('branch').trim(),link,when:new Date().toISOString()},...read()]);
 }catch{$('form-error').textContent='This browser could not save the handoff. Copy it before closing.';return;}
 removeId=null;dialog.close();render();$('live-status').textContent='Handoff saved in this browser.';
 if(!form.matches(':focus-within'))$('new-log').focus({preventScroll:true});
 $('handoff').scrollIntoView({block:'nearest'});
});
window.addEventListener('storage',e=>{if(e.key===key)render();});
render();
