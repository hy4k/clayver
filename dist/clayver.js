'use strict';
(async()=>{await ClayverVault.ready;
const key='clayver.ideas.v1';
const example='What if every idea had someone to build it with?';
const by=id=>document.getElementById(id);
const dialog=by('drawer'), body=by('dialog-body'), title=by('dialog-title');
let ideas=[], returnTo=null;
async function refreshIdeas(){const r=await ClayverVault.get('ideas');ideas=Array.isArray(r.value)?r.value:[];}
try{await refreshIdeas();}catch{by('announce').textContent='Could not load your ideas. Check your connection.';}
const node=(tag,value)=>{const el=document.createElement(tag);if(value!==undefined)el.textContent=value;return el;};
const paragraph=t=>body.append(node('p',t));
const notice=t=>{const p=node('small',t);body.append(p);};
function renderLatest(animate=false){
 const box=by('headline');
 box.hidden=!ideas.length;
 by('headline-text').textContent=ideas[0]?.text||'';
 const mobileLatest=by('compact-latest');
 mobileLatest.textContent=ideas[0]?.text||example;
 by('edition-label').textContent=ideas.length?'Latest idea':'Front Page';
 if(animate){mobileLatest.classList.remove('mobile-arrive');void mobileLatest.offsetWidth;mobileLatest.classList.add('mobile-arrive');}
 if(animate){box.classList.remove('new-headline');void box.offsetWidth;box.classList.add('new-headline');}
}
function addButton(label,fn){
 const b=node('button',label);b.type='button';b.addEventListener('click',fn);body.append(b);return b;
}
function list(q, target, includeLatest){
 target.replaceChildren();
 const results=(includeLatest?ideas:ideas.slice(1)).filter(x=>x.text.toLowerCase().includes(q.toLowerCase()));
 if(!results.length){target.append(node('p',q?'No ideas match that search.':includeLatest?'No ideas captured yet.':'Older ideas will appear here once a new one takes the Front Page.'));return;}
 const ul=node('ol');ul.className='item-list';
 for(const item of results)ul.append(node('li',item.text));
 target.append(ul);
}
function open(which){
 const labels={capture:'Capture idea',search:'Search ideas',archive:'Archive',jam:'Let’s jam',fets:'FETS.Live Studio'};
 if(!labels[which])return;
 title.textContent=labels[which];
 body.replaceChildren();
 let focusTarget;
 if(which==='capture'){
  const f=node('form'), label=node('label','What came to mind?'), field=node('textarea');
  field.id='idea';field.name='idea';field.required=true;field.maxLength=5000;field.placeholder='Start anywhere.';
  label.htmlFor=field.id;
  const submit=node('button','Save to Front Page');submit.type='submit';submit.className='primary';
  const err=node('p');err.setAttribute('role','alert');
  f.append(label,field,submit,err);body.append(f);
  notice('Saved securely in Supabase and available on your other devices.');
  f.addEventListener('submit',e=>{
   e.preventDefault();const text=field.value.trim();if(!text){err.textContent='Write a thought first.';field.focus();return;}
   const run=async()=>{submit.disabled=true;try{const item={id:ClayverVault.id(),text,createdAt:new Date().toISOString()};ideas=await ClayverVault.mutate('ideas',old=>[item,...(Array.isArray(old)?old:[])]);renderLatest(true);dialog.close();by('announce').textContent='Idea saved to Supabase.';}catch{err.textContent='Could not save to Supabase. Your draft is still here; try again.';}finally{submit.disabled=false;}};run();
  });
  focusTarget=field;
 }else if(which==='archive' || which==='search'){
  const result=node('div');
  if(which==='search'){
   const label=node('label','Search your captured ideas'), field=node('input');
   field.type='search';field.id='query';label.htmlFor=field.id;body.append(label,field);focusTarget=field;
   field.addEventListener('input',()=>list(field.value.trim(),result,true));
  }
  body.append(result);list('',result,which==='search');
  notice('Synced from Supabase.');
 }else if(which==='jam'){
  body.append(node('blockquote',ideas[0]?.text||example));
  paragraph('What is the smallest thing you could try to find out if this idea is worth building?');
  notice('Example Resident prompt. No AI service is connected in this version.');
 }else{
  paragraph('Work Log preview');
  const ul=node('ul');ul.className='item-list';
  for(const line of ['Discussed: news layout in a development chat.','Changed: example draft branch.','Merged: not verified.','Live: not verified.'])ul.append(node('li',line));
  body.append(ul);notice('Illustrative handoff. No repositories or tools are connected.');
 }
 if(!dialog.open){returnTo=document.activeElement;dialog.showModal();}
 (focusTarget||by('close')).focus();
}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>open(b.dataset.open)));
by('close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>returnTo?.focus());
window.addEventListener('focus',async()=>{try{await refreshIdeas();renderLatest();}catch{}});
renderLatest();

})();
