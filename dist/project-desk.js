'use strict';
(async () => {
await ClayverVault.ready;
const mount=document.getElementById('project-desk');if(!mount)return;
const studio=document.body.dataset.project;
const config={
 costudy:{name:'CoStudy',repo:'hy4k/costudy',repo_url:'https://github.com/hy4k/costudy',extra_repo:'hy4k/costudy-api',live_url:'https://costudy.in/',play_url:'https://play.google.com/store/apps/details?id=in.costudy.app',play_package:'in.costudy.app'},
 fets:{name:'FETS.Live',repo:'hy4k/FETS.LIVE-v7.0',repo_url:'https://github.com/hy4k/FETS.LIVE-v7.0',live_url:'https://fets.live/'},
 invigilia:{name:'Invigilia',repo:'hy4k/invigilia',repo_url:'https://github.com/hy4k/invigilia',live_url:'https://invigilia.com/'},
 wonderloop:{name:'Wonderloop',repo:'',live_url:''},
 'costudy-web':{name:'CoStudy.in',repo:'hy4k/costudy',repo_url:'https://github.com/hy4k/costudy',extra_repo:'hy4k/costudy-api',live_url:'https://costudy.in/'},
 'fets-web':{name:'FETS.in',repo:'hy4k/fets.in-v4.0',repo_url:'https://github.com/hy4k/fets.in-v4.0',live_url:'https://fets.in/'}
}[studio];if(!config)return;
const keys={register:studio+'.register',notes:studio+'.notes'};
const groups=[
 ['GitHub',[['repo','Repository name'],['repo_url','Repository URL','url'],['extra_repo','Other repository / API repo'],['branch','Branch / PR']]],
 ['Supabase',[['supabase_account','Login ID / account email'],['supabase_account_id','Account ID (if applicable)'],['supabase_org','Organization name'],['supabase_project','Project name'],['supabase_ref','Project ID / reference'],['supabase_url','Project URL','url']]],
 ['Hosting & deployment',[['host_provider','Hosting provider'],['host_account','Hosting account ID / email'],['host_resource','VPS / service name'],['live_url','Live website URL','url'],['deploy_method','How it is deployed','textarea']]],
 ['Last developed',[['workspace','Development platform (Codex, Antigravity, ChatGPT, etc.)'],['last_work','Last change / handoff','textarea'],['resume_url','Resume thread / workspace URL','url']]],
 ['Play Store (optional)',[['play_package','Android package ID'],['play_url','Play Store listing URL','url'],['play_release','Release / track / version'],['play_account','Developer account / organization']]]
];
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
async function readRegister(){const r=await ClayverVault.get(keys.register);return {version:r.revision,data:r.value||{...config}};}
async function readNotes(){const r=await ClayverVault.get(keys.notes);return Array.isArray(r.value)?r.value.filter(v=>v&&typeof v.id==='string'&&typeof v.body==='string'&&['note','future'].includes(v.kind)):[];}
function uuid(){return globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2);}
function safeUrl(value){if(!value)return true;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!/(token|secret|api[_-]?key|password|access[_-]?token)=/i.test(u.search+u.hash);}catch{return false}}
function secret(value){return /\b(sb_secret_|sk-(?:proj-)?[A-Za-z0-9_-]{15,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/i.test(value);}
const header=node('div',undefined,'pd-heading');header.append(node('div','PROJECT DESK','pd-kicker'),node('h2',config.name+' workspace'),node('p','Synced securely through Supabase. No passwords, API keys or tokens.','pd-muted'));mount.append(header);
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
async function loadRegister(){try{let r=await readRegister();base=r.version;for(const [k,v] of Object.entries(inputs))v.value=typeof r.data[k]==='string'?r.data[k]:'';dirty=false;summary(r.data);}catch{status.textContent='The existing register could not be read; it has not been overwritten.';save.disabled=true;}}
form.addEventListener('input',()=>{dirty=true;});reset.addEventListener('click',async()=>{await loadRegister();status.textContent='Saved values reloaded.';});
form.addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));
 for(const [k,v] of Object.entries(data)){if(secret(v)){status.textContent='Remove the secret or private key before saving.';return;}if(k.endsWith('_url')&&!safeUrl(v)){status.textContent='Use HTTPS links without credentials or secret query parameters.';return;}}
 save.disabled=true;
 try{const next=await ClayverVault.put(keys.register,data,base);base=next.revision;dirty=false;summary(data);status.textContent='Project details saved in Supabase.';}
 catch(err){status.textContent=err.status===409?'This project changed on another device. Your unsaved fields are still here; copy them before reloading.':'Could not save. Your entries are still here.';}
 finally{save.disabled=false;}
});
const noteLists={};function notebook(kind,title,placeholder){const section=node('article',undefined,'pd-notebook');section.append(node('h3',title));const f=node('form');const input=node('textarea');input.rows=2;input.required=true;input.maxLength=2500;input.placeholder=placeholder;input.setAttribute('aria-label',title);const b=node('button',kind==='future'?'+ Add development point':'+ Add note','pd-button');b.type='submit';const list=node('ul',undefined,'pd-note-list');noteLists[kind]=list;f.append(input,b);section.append(f,list);f.addEventListener('submit',async e=>{e.preventDefault();const body=input.value.trim();if(!body)return;if(secret(body)){status.textContent='Remove the secret or private key before saving.';return;}b.disabled=true;try{const item={id:uuid(),kind,body,created:new Date().toISOString(),completed:false};await ClayverVault.mutate(keys.notes,old=>[item,...(Array.isArray(old)?old:[])]);input.value='';renderNotes();status.textContent='Saved in Supabase.';}catch{status.textContent='Could not save. Your draft remains here.';}finally{b.disabled=false;}});return section;}
const books=node('div',undefined,'pd-books');books.append(notebook('future','Future development','What should be built next?'),notebook('note','Project notes','Capture a thought for this project…'));mount.append(books);
async function renderNotes(){let rows;try{rows=await readNotes()}catch{status.textContent='Existing notes could not be read; nothing was overwritten.';return;}
 for(const [kind,list] of Object.entries(noteLists)){list.replaceChildren();const items=rows.filter(x=>x.kind===kind);if(!items.length){list.append(node('li',kind==='future'?'No future points yet.':'No notes yet.','pd-empty'));continue;}
 for(const item of items){const li=node('li',undefined,'pd-note');const text=node('span',item.body);if(kind==='future'){const cb=node('input');cb.type='checkbox';cb.checked=!!item.completed;cb.setAttribute('aria-label','Mark development point complete');cb.addEventListener('change',async()=>{try{await ClayverVault.mutate(keys.notes,old=>(Array.isArray(old)?old:[]).map(x=>x.id===item.id?{...x,completed:cb.checked}:x));renderNotes();status.textContent='Development point updated in Supabase.';}catch{cb.checked=!cb.checked;status.textContent='Could not update this point.';}});li.append(cb);if(item.completed)text.className='pd-done';}
 const time=node('small',new Date(item.created).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}),'pd-muted');const body=node('div');body.append(text,time);li.append(body);list.append(li);}
 }
}
window.addEventListener('focus',()=>{renderNotes();if(!dirty)loadRegister();});
await loadRegister();await renderNotes();
})();
