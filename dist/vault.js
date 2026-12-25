'use strict';
(() => {
 const endpoint='/api/clayver', setup=new URLSearchParams(location.hash.slice(1)).get('setup');
 if(setup)history.replaceState(null,'',location.pathname+location.search);
 const style=document.createElement('style');style.textContent='.vault-modal{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(39,28,23,.54);backdrop-filter:blur(8px);padding:22px;color:#4b3425}.vault-card{width:min(100%,350px);background:linear-gradient(145deg,#fff2db,#dcb59a);padding:30px;border-radius:30px;box-shadow:0 24px 60px #24170b88,inset 0 2px 5px #fff8e8;text-align:center;font:16px system-ui}.vault-card h2{font:600 30px Georgia;margin:8px 0 12px}.vault-card p{line-height:1.5}.vault-card input{box-sizing:border-box;width:100%;padding:15px;border:1px solid #b58e70;border-radius:15px;font:700 24px system-ui;letter-spacing:.35em;text-align:center;background:#fff9ed;color:#4b3425}.vault-card button{margin-top:14px;width:100%;padding:13px;border:0;border-radius:14px;background:#79563e;color:white;font-size:16px;font-weight:600;cursor:pointer}.vault-card small{display:block;margin-top:10px;color:#72332b}.vault-modal[hidden],.vault-card [hidden]{display:none!important}';document.head.append(style);
 const overlay=document.createElement('div');overlay.className='vault-modal';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
 const card=document.createElement('form');card.className='vault-card';overlay.append(card);
 const el=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x};
 const heading=el('h2','Clayver'),hint=el('p','Your world, protected.'),pin=el('input');pin.type='password';pin.inputMode='numeric';pin.autocomplete='off';pin.maxLength=6;pin.pattern='[0-9]{6}';pin.required=true;pin.setAttribute('aria-label','Six-digit passcode');
 const confirm=pin.cloneNode();confirm.setAttribute('aria-label','Confirm six-digit passcode');confirm.placeholder='Repeat PIN';
 const button=el('button','Unlock');button.type='submit';const msg=el('small');msg.setAttribute('role','status');const retry=el('button','Try again');retry.type='button';retry.hidden=true;card.append(heading,hint,pin,confirm,button,retry,msg);document.body.append(overlay);
 let pendingResolve,ready=new Promise(r=>pendingResolve=r),unlocked=false,activeSetup=setup;
 const request=async (action,extra={})=>{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({action,...extra})});const result=await r.json().catch(()=>({error:'Unable to connect to Supabase.'}));if(!r.ok){const e=new Error(result.error||'Request failed');e.status=r.status;throw e;}return result;};
 const show=(error='')=>{pin.hidden=false;button.hidden=false;retry.hidden=true;overlay.hidden=false;confirm.hidden=!activeSetup;confirm.required=!!activeSetup;heading.textContent=activeSetup?'Create your passcode':'Unlock Clayver';hint.textContent=activeSetup?'Choose a six-digit passcode. Enter it once on each new device.':'Enter your six-digit passcode. This device will stay unlocked.';button.textContent=activeSetup?'Set passcode':'Unlock';msg.textContent=error;pin.value='';confirm.value='';button.disabled=false;};
 const complete=async()=>{unlocked=true;overlay.hidden=true;await migrate();pendingResolve();};
 card.addEventListener('submit',async e=>{e.preventDefault();if(activeSetup&&pin.value!==confirm.value){msg.textContent='Passcodes do not match.';return;}button.disabled=true;msg.textContent='Checking…';try{await request(activeSetup?'setup':'unlock',{pin:pin.value,...(activeSetup?{setup:activeSetup}:{})});activeSetup=null;pin.value='';confirm.value='';await complete();if(window.ClayverVault.reopen)location.reload();}catch(e){msg.textContent=e.message;button.disabled=false;}});
 const raw=async (action,extra)=>{try{return await request(action,extra)}catch(e){if(e.status===401&&unlocked){unlocked=false;window.ClayverVault.reopen=true;show('Your device session expired. Unlock again.');}throw e}};
 const get=key=>raw('get',{key});const put=(key,value,revision)=>raw('put',{key,value,revision});
 const mutate=async(key,fn)=>{for(let i=0;i<4;i++){const current=await get(key);const next=fn(current.value);try{await put(key,next,current.revision);return next;}catch(e){if(e.status!==409||i===3)throw e;}}};
 const id=()=>crypto.randomUUID();
 const safe=x=>!/(sb_secret_|sk-(?:proj-)?[A-Za-z0-9_-]{15,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/i.test(JSON.stringify(x));
 async function migrate(){
   const sources=[['clayver.ideas.v1','ideas']];
   for(const s of ['costudy','fets','invigilia','wonderloop'])sources.push(['clayver.studio.'+s+'.v1.register',s+'.register'],['clayver.studio.'+s+'.v1.notes',s+'.notes'],['clayver.'+s+'.handoff.v1',s+'.handoff']);
   let failures=0;
   for(const [old,key] of sources){
    let stored;try{stored=localStorage.getItem(old);if(stored===null)continue;const data=JSON.parse(stored);if(!safe(data))throw Error('contains credentials');
     if(key==='ideas'){if(!Array.isArray(data))throw Error('invalid');await mutate(key,value=>{const rows=Array.isArray(value)?value:[];const merged=[...rows];for(const v of data){if(!v||typeof v.text!=='string')throw Error('invalid');if(!merged.some(x=>x.text===v.text&&x.createdAt===v.createdAt))merged.push(v);}return merged.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));});}
     else if(key.endsWith('.register')){if(!data||typeof data.data!=='object')throw Error('invalid');await mutate(key,value=>{const merged={...data.data,...(value||{})};for(const [k,v] of Object.entries(data.data))if(value?.[k]&&value[k]!==v)throw Error('conflict');return merged;});}
     else if(key.endsWith('.notes')){if(!Array.isArray(data))throw Error('invalid');await mutate(key,value=>{const rows=Array.isArray(value)?value:[];return [...rows,...data.filter(x=>!rows.some(y=>y.id===x.id))];});}
     else {const list=Array.isArray(data)?data:[data];const noteKey=key.replace('.handoff','.notes');await mutate(noteKey,value=>{const rows=Array.isArray(value)?value:[];for(const v of list){const t=[v?.note,v?.next,v?.workspace,v?.branch,v?.stage].filter(Boolean).join(' | ');if(t&&!rows.some(x=>x.body==='Previous handoff: '+t))rows.push({id:id(),kind:'note',body:'Previous handoff: '+t,created:new Date().toISOString(),completed:false});}return rows;});}
     if(localStorage.getItem(old)===stored)localStorage.removeItem(old);
    }catch{failures++;}
   }
   if(failures){const n=el('div','Some older browser records could not be imported safely. They have been preserved; do not clear this browser yet.');n.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#fff2dc;color:#62412b;padding:10px;z-index:9999;text-align:center';document.body.append(n);}
 }
 window.ClayverVault={ready,get,put,mutate,id,reopen:false,resident:(action,extra={})=>raw(action,{...extra,studio:document.body.dataset.project})};
 const showConnection=()=>{heading.textContent='Clayver is taking a moment';hint.textContent='Check your connection and try again. Your ideas are safe in Supabase.';pin.hidden=true;confirm.hidden=true;button.hidden=true;retry.hidden=false;retry.disabled=false;msg.textContent='';overlay.hidden=false;};
 const checkSession=async()=>{overlay.hidden=true;try{await request('check');await complete();}catch(e){if(e.status===401){show();}else{showConnection();}}};
 retry.addEventListener('click',checkSession);
 if(activeSetup){show();}else{checkSession();}
})();
