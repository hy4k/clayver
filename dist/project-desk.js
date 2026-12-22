'use strict';
(() => {
const mount=document.getElementById('project-desk');if(!mount)return;
const studio=document.body.dataset.project;
const config={
 costudy:{name:'CoStudy',repo:'hy4k/costudy',repo_url:'https://github.com/hy4k/costudy',extra_repo:'hy4k/costudy-api',live_url:'https://costudy.in/',play_url:'https://play.google.com/store/apps/details?id=in.costudy.app',play_package:'in.costudy.app'},
 fets:{name:'FETS.Live',repo:'hy4k/FETS.LIVE-v7.0',repo_url:'https://github.com/hy4k/FETS.LIVE-v7.0',live_url:'https://fets.live/'},
 invigilia:{name:'Invigilia',repo:'hy4k/invigilia',repo_url:'https://github.com/hy4k/invigilia',live_url:'https://invigilia.com/'},
 wonderloop:{name:'Wonderloop',repo:'',live_url:''}
}[studio];if(!config)return;
const root='clayver.studio.'+studio+'.v1';
const keys={register:root+'.register',notes:root+'.notes'};
const groups=[
 ['GitHub',[['repo','Repository name'],['repo_url','Repository URL','url'],['extra_repo','Other repository / API repo'],['branch','Branch / PR']]],
 ['Supabase',[['supabase_account','Login ID / account email'],['supabase_account_id','Account ID (if applicable)'],['supabase_org','Organization name'],['supabase_project','Project name'],['supabase_ref','Project ID / reference'],['supabase_url','Project URL','url']]],
 ['Hosting & deployment',[['host_provider','Hosting provider'],['host_account','Hosting account ID / email'],['host_resource','VPS / service name'],['live_url','Live website URL','url'],['deploy_method','How it is deployed','textarea']]],
 ['Last developed',[['workspace','Development platform (Codex, Antigravity, ChatGPT, etc.)'],['last_work','Last change / handoff','textarea'],['resume_url','Resume thread / workspace URL','url']]],
 ['Play Store (optional)',[['play_package','Android package ID'],['play_url','Play Store listing URL','url'],['play_release','Release / track / version'],['play_account','Developer account / organization']]]
];
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function parse(key,def){const raw=localStorage.getItem(key);if(raw===null)return def;return JSON.parse(raw);}
function readRegister(){const raw=parse(keys.register,null);if(raw===null)return {version:null,data:{...config}};if(!raw||typeof raw.data!=='object'||typeof raw.version!=='string')throw new Error('Invalid record');return raw;}
function readNotes(){const raw=parse(keys.notes,[]);if(!Array.isArray(raw))throw new Error('Invalid notes');return raw.filter(v=>v&&typeof v.id==='string'&&typeof v.body==='string'&&['note','future'].includes(v.kind));}
function lock(key,fn){return navigator.locks?navigator.locks.request(key,fn):Promise.resolve().then(fn);}
function uuid(){return globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2);}
function safeUrl(value){if(!value)return true;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!/(token|secret|api[_-]?key|password|access[_-]?token)=/i.test(u.search+u.hash);}catch{return false}}
function secret(value){return /\b(sb_secret_|sk-(?:proj-)?[A-Za-z0-9_-]{15,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/i.test(value);}
const header=node('div',undefined,'pd-heading');header.append(node('div','PROJECT DESK','pd-kicker'),node('h2',config.name+' workspace'),node('p','Saved on this device only. No passwords, API keys or tokens.','pd-muted'));mount.append(header);
const status=node('p','','pd-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');mount.append(status);
const quick=node('div',undefined,'pd-quick');mount.append(quick);
const form=node('form',undefined,'pd-register');const grid=node('div',undefined,'pd-groups');form.append(grid);mount.append(form);
const inputs={};for(const [name,fields] of groups){
 const section=node('details',undefined,'pd-group');section.append(node('summary',name));const fieldsBox=node('div',undefined,'pd-fields');
 for(const [key,label,type='text'] of fields){const l=node('label',label);let input=node(type==='textarea'?'textarea':'input');input.name=key;input.maxLength=type==='textarea'?800:250;input.autocomplete='off';if(type==='textarea')input.rows=3;else input.type=type==='url'?'url':'text';if(type==='url')input.placeholder='https://…';l.append(input);fieldsBox.append(l);inputs[key]=input;}section.append(fieldsBox);grid.append(section);
}
let base=null,dirty=false;
const save=node('button','Save project details','pd-button');save.type='submit';const reset=node('button','Reload saved details','pd-quiet');reset.type='button';
const actions=node('div',undefined,'pd-actions');actions.append(save,reset);form.append(actions);
function summary(data){quick.replaceChildren();for(const [name,val] of [['Repository',data.repo],['Last developed in',data.workspace],['Deployed at',data.live_url]]){const el=node('div',undefined,'pd-fact');el.append(node('small',name),node('strong',val||'Not recorded'));quick.append(el);}}
function loadRegister(){try{let r=readRegister();base=r.version;for(const [k,v] of Object.entries(inputs))v.value=typeof r.data[k]==='string'?r.data[k]:'';dirty=false;summary(r.data);}catch{status.textContent='The existing register could not be read; it has not been overwritten.';save.disabled=true;}}
form.addEventListener('input',()=>{dirty=true;});reset.addEventListener('click',()=>{loadRegister();status.textContent='Saved values reloaded.';});
form.addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));
 for(const [k,v] of Object.entries(data)){if(secret(v)){status.textContent='Remove the secret or private key before saving.';return;}if(k.endsWith('_url')&&!safeUrl(v)){status.textContent='Use HTTPS links without credentials or secret query parameters.';return;}}
 save.disabled=true;
 try{const next=await lock(keys.register,()=>{const old=readRegister();if(old.version!==base)throw new Error('changed');const value={version:uuid(),data};localStorage.setItem(keys.register,JSON.stringify(value));return value;});base=next.version;dirty=false;summary(data);status.textContent='Project details saved on this device.';}
 catch(err){status.textContent=err.message==='changed'?'This project changed in another tab. Your unsaved fields are still here; copy them before reloading.':'Could not save. Your entries are still here.';}
 finally{save.disabled=false;}
});
const noteLists={};function notebook(kind,title,placeholder){const section=node('article',undefined,'pd-notebook');section.append(node('h3',title));const f=node('form');const input=node('textarea');input.rows=2;input.required=true;input.maxLength=2500;input.placeholder=placeholder;input.setAttribute('aria-label',title);const b=node('button',kind==='future'?'+ Add development point':'+ Add note','pd-button');b.type='submit';const list=node('ul',undefined,'pd-note-list');noteLists[kind]=list;f.append(input,b);section.append(f,list);f.addEventListener('submit',async e=>{e.preventDefault();const body=input.value.trim();if(!body)return;if(secret(body)){status.textContent='Remove the secret or private key before saving.';return;}b.disabled=true;try{const item={id:uuid(),kind,body,created:new Date().toISOString(),completed:false};await lock(keys.notes,()=>localStorage.setItem(keys.notes,JSON.stringify([item,...readNotes()])));input.value='';renderNotes();status.textContent='Saved on this device.';}catch{status.textContent='Could not save. Your draft remains here.';}finally{b.disabled=false;}});return section;}
const books=node('div',undefined,'pd-books');books.append(notebook('future','Future development','What should be built next?'),notebook('note','Project notes','Capture a thought for this project…'));mount.append(books);
function renderNotes(){let rows;try{rows=readNotes()}catch{status.textContent='Existing notes could not be read; nothing was overwritten.';return;}
 for(const [kind,list] of Object.entries(noteLists)){list.replaceChildren();const items=rows.filter(x=>x.kind===kind);if(!items.length){list.append(node('li',kind==='future'?'No future points yet.':'No notes yet.','pd-empty'));continue;}
 for(const item of items){const li=node('li',undefined,'pd-note');const text=node('span',item.body);if(kind==='future'){const cb=node('input');cb.type='checkbox';cb.checked=!!item.completed;cb.setAttribute('aria-label','Mark development point complete');cb.addEventListener('change',async()=>{try{await lock(keys.notes,()=>localStorage.setItem(keys.notes,JSON.stringify(readNotes().map(x=>x.id===item.id?{...x,completed:cb.checked}:x))));renderNotes();status.textContent='Development point updated on this device.';}catch{cb.checked=!cb.checked;status.textContent='Could not update this point.';}});li.append(cb);if(item.completed)text.className='pd-done';}
 const time=node('small',new Date(item.created).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}),'pd-muted');const body=node('div');body.append(text,time);li.append(body);list.append(li);}
 }
}
function legacy(){try{const old=parse('clayver.'+studio+'.handoff.v1',null);const list=Array.isArray(old)?old.filter(x=>typeof x.note==='string').map(x=>[x.note,x.workspace,x.branch,x.stage].filter(Boolean).join(' · ')):old&&typeof old==='object'?[old.next,old.workspace,old.branch,old.stage].filter(v=>typeof v==='string'&&v).length?[[old.next,old.workspace,old.branch,old.stage].filter(Boolean).join(' · ')]:[]:[];if(list.length){const box=node('details',undefined,'pd-group pd-legacy');box.append(node('summary','Previous handoffs (preserved)'));for(const x of list)box.append(node('p',x));mount.append(box);}}catch{}}
window.addEventListener('storage',e=>{if(e.key===keys.notes)renderNotes();if(e.key===keys.register){if(dirty)status.textContent='Another tab changed this project. Your unsaved fields are still here.';else loadRegister();}});
loadRegister();renderNotes();legacy();
})();
