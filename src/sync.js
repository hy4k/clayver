import {createClient} from '@supabase/supabase-js';

const $ = id => document.getElementById(id);
const status = message => { $('status').textContent = message; };
const show = (id, visible) => { $(id).hidden = !visible; };
const syncUrl = 'https://clayver.in/sync/';
const endpoint = 'https://fjotmupelpghxvnkrjob.supabase.co';
const publicKey = 'sb_publishable_dr_v_g_lEJT-Ps7gFjxiyQ_9jxlVWdQ';
const client = createClient(endpoint, publicKey, { auth: {
  flowType:'pkce', storageKey:'clayver-private-sync-auth-v1',
  detectSessionInUrl:true, persistSession:true, autoRefreshToken:true
}});
const PAGE = 30;
let account = null;
let owner = false;
let epoch = 0;
let rows = [];
let pending = null;
let listId = 0;
let saving = false;

const button = id => $(id).querySelector('button');
const pendingKey = id => 'clayver.private-draft.v1.' + id;
function getPending(id) {
  try {
    const item=JSON.parse(sessionStorage.getItem(pendingKey(id)));
    return item && /^[\da-f-]{36}$/i.test(item.id) && typeof item.body==='string' ? item:null;
  } catch { return null; }
}
function clearPending(id) {
  try { sessionStorage.removeItem(pendingKey(id)); } catch {}
}
function render() {
  $('ideas').replaceChildren(...rows.map(row => {
    const li=document.createElement('li');
    const when=document.createElement('time');
    when.dateTime=row.created_at;
    when.textContent=new Date(row.created_at).toLocaleString();
    li.append(document.createTextNode(row.body), when);
    return li;
  }));
  show('empty', rows.length===0);
}

async function readIdeas(more=false) {
  if (!owner) return;
  const run=epoch, request=++listId;
  let q=client.from('clayver_ideas').select('id,body,created_at')
    .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(PAGE+1);
  const last=more ? rows.at(-1) : null;
  if (last) q=q.or('created_at.lt.'+last.created_at+',and(created_at.eq.'+last.created_at+',id.lt.'+last.id+')');
  const {data,error}=await q;
  if (run!==epoch || request!==listId || !owner) return;
  if (error) {status('Couldn’t load synced ideas. Try Refresh.');return;}
  rows=(more ? rows : []).concat(data.slice(0,PAGE));
  render();
  show('older',data.length>PAGE);
}

async function checkUser(callbackError=false) {
  const run=++epoch;
  owner=false;account=null;rows=[];pending=null;
  $('idea').value='';$('identity').textContent='';$('ideas').replaceChildren();
  show('signin',false);show('signed',false);show('workspace',false);
  const {data}=await client.auth.getSession();
  if(run!==epoch) return;
  if(!data.session) {
    show('signin',true);
    status(callbackError ? 'That link didn’t sign you in. Request a fresh link and open it on this device in the same browser.' : '');
    return;
  }
  const {data:userData,error}=await client.auth.getUser();
  if(run!==epoch) return;
  if(error || !userData.user) {
    show('signed',true);status('Couldn’t verify sign-in. Try refreshing, or sign out and request a new link.');return;
  }
  const uid=userData.user.id;
  $('identity').textContent='Signed in as '+(userData.user.email || 'owner');
  show('signed',true);
  const {data:member,error:memberError}=await client.from('clayver_members')
    .select('user_id').eq('user_id',uid).maybeSingle();
  if(run!==epoch) return;
  if(memberError) {status('Couldn’t open your shelf. Refresh to try again.');return;}
  if(!member) {status('This account doesn’t have access to the private shelf.');return;}
  account=uid;owner=true;
  pending=getPending(uid);
  if(pending) $('idea').value=pending.body;
  status(pending ? 'You have an unfinished save. Press Save to retry it.' : '');
  show('workspace',true);
  await readIdeas();
}

$('signin').addEventListener('submit',async e=>{
  e.preventDefault();
  button('signin').disabled=true;
  try {
    const {error}=await client.auth.signInWithOtp({email:$('email').value.trim(),options:{
      shouldCreateUser:false,emailRedirectTo:syncUrl
    }});
    // Keep account eligibility private; never display provider details.
    const eligibilityCodes=['user_not_found','signup_disabled','email_not_confirmed','user_banned'];
    if(error && !eligibilityCodes.includes(error.code)) {
      status('Couldn’t confirm a sign-in link. Wait a few minutes before trying again.');
      return;
    }
    status('If a sign-in link arrives, open the latest one on this device and in the same browser.');
  } catch {status('Couldn’t confirm a sign-in link. Check your connection and try again.');}
  finally {button('signin').disabled=false;}
});
$('logout').addEventListener('click',async ()=>{
  $('logout').disabled=true;
  try {
    const {error}=await client.auth.signOut({scope:'local'});
    if(error) {status('Couldn’t sign out. Try again.');return;}
    await checkUser();
  } catch {status('Couldn’t sign out. Try again.');}
  finally {$('logout').disabled=false;}
});
$('capture').addEventListener('submit',async e=>{
  e.preventDefault();
  const body=$('idea').value.trim();
  if(!owner || !body || saving) return;
  if(pending && pending.body!==body) {
    $('idea').value=pending.body;
    status('An earlier save is unconfirmed. I restored that draft; retry it before starting another.');
    return;
  }
  const uid=account, run=epoch;
  pending=pending || {id:crypto.randomUUID(),body};
  const item=pending;
  try { sessionStorage.setItem(pendingKey(uid),JSON.stringify(item)); }
  catch {status('This browser can’t store a recovery draft. Your idea wasn’t sent.');return;}
  saving=true;
  button('capture').disabled=true;$('idea').readOnly=true;$('logout').disabled=true;
  try {
    const {data,error}=await client.from('clayver_ideas').insert(item).select('id,body').single();
    let confirmed=!error && data?.id===item.id && data?.body===item.body;
    if(!confirmed && run===epoch) {
      const retry=await client.from('clayver_ideas').select('id,body').eq('id',item.id).maybeSingle();
      confirmed=!retry.error && retry.data?.id===item.id && retry.data?.body===item.body;
    }
    if(run!==epoch) return;
    if(!confirmed) {status('Save not confirmed. Your draft is still here; press Save to retry.');return;}
    clearPending(uid);pending=null;$('idea').value='';
    status('Saved to your private shelf.');
    await readIdeas();
  } catch {if(run===epoch)status('Save not confirmed. Your draft is still here; press Save to retry.');}
  finally {saving=false;button('capture').disabled=false;$('idea').readOnly=false;$('logout').disabled=false;}
});
$('refresh').addEventListener('click',()=>readIdeas());
$('older').addEventListener('click',()=>readIdeas(true));
const callback=new URL(location.href);
const fragment=new URLSearchParams(location.hash.slice(1));
const hasCallback=['code','error','error_code','error_description','access_token'].some(k=>callback.searchParams.has(k)||fragment.has(k));
await checkUser(hasCallback);
if(hasCallback) history.replaceState(null,'',location.pathname);
client.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT') setTimeout(()=>checkUser(),0);
});