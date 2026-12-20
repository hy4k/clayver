import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const source=(await readFile(new URL('../src/sync.js',import.meta.url),'utf8')).split('\n').slice(1).join('\n');
function env({member=true,session=true}={}) {
  const elements=new Map(), history=[], storage=new Map(), db=new Map(), inputs=[], events=[];
  const owner='bdfc5f80-3478-469b-851c-257611eac981';
  const model={waitOnPost:false,waitOnGet:false,otpError:null,otpThrows:false};
  const el=()=>({hidden:true,value:'',textContent:'',children:[],addEventListener(k,v){this[k]=v;},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},querySelector(){return this}});
  const get=id=>{if(!elements.has(id)) elements.set(id,el());return elements.get(id)};
  const client={auth:{
    getSession:async()=>({data:{session:session?{}:null}}),
    getUser:async()=>({data:{user:{id:owner,email:'test@example.invalid'}}}),
    signInWithOtp:async x=>{events.push(x);if(model.otpThrows)throw new Error("network failure");return {error:model.otpError};},
    signOut:async()=>{session=false;return {error:null}},
    onAuthStateChange(){}
  },from(table){ const q={table,filter:null,item:null,
    select(){return this},eq(k,v){this.filter=v;return this;},order(){return this},limit(){return this},or(){return this},
    insert(x){this.item=x;inputs.push(x);return this;},
    async single(){const x=this.item;if(db.has(x.id))return {error:'duplicate'};db.set(x.id,{...x,created_at:'2026-01-01T00:00:00Z'});if(model.waitOnPost){model.waitOnPost=false;return {error:'lost acknowledgement'}}return {data:x};},
    async maybeSingle(){if(table==='clayver_members')return {data:member?{user_id:owner}:null};if(model.waitOnGet){model.waitOnGet=false;return {error:'lost read'}}return {data:db.get(this.filter)||null};},
    then(res){res({data:[...db.values()]})}
  };return q;}};
  const context={createClient:()=>client, URL, URLSearchParams, location:{href:'https://clayver.in/sync/',hash:'',pathname:'/sync/'},history:{replaceState(...x){history.push(x)}},document:{getElementById:get,createElement:el,createTextNode:text=>({text})},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},crypto:globalThis.crypto,setTimeout};
  const submit=id=>get(id).submit({preventDefault(){}});
  return {start:()=>runInNewContext('(async()=>{'+source+'})()',context),get,submit,inputs,db,events,model};
}
test('signed out sees only sign-in; requests existing user only',async()=>{
  const a=env({session:false});await a.start();assert.equal(a.get('signin').hidden,false);assert.equal(a.get('workspace').hidden,true);
  a.get('email').value='test@example.invalid';await a.submit('signin');
  assert.equal(a.events[0].options.shouldCreateUser,false);
  assert.equal(a.events[0].options.emailRedirectTo,'https://clayver.in/sync/');
});
test('returned link rate limit shows wait and retry without provider details',async()=>{
  const a=env({session:false});await a.start();
  a.model.otpError={status:429,code:'over_email_send_rate_limit',message:'Raw provider error'};
  await a.submit('signin');
  assert.match(a.get('status').textContent,/Wait a few minutes/);
  assert.doesNotMatch(a.get('status').textContent,/arrives|Raw provider error/);
  assert.equal(a.get('signin').disabled,false);
});
test('sign-in request does not disclose account eligibility',async()=>{
  const a=env({session:false});await a.start();await a.submit('signin');
  const neutral=a.get('status').textContent;
  assert.match(neutral,/same browser/);
  for(const code of ['user_not_found','signup_disabled','email_not_confirmed','user_banned']) {
    a.model.otpError={status:400,code};await a.submit('signin');assert.equal(a.get('status').textContent,neutral);
  }
});
test('thrown link request error lets the user retry',async()=>{
  const a=env({session:false});await a.start();a.model.otpThrows=true;
  await a.submit('signin');assert.match(a.get('status').textContent,/Check your connection/);
  assert.equal(a.get('signin').disabled,false);
});
test('authenticated nonmember cannot see the shelf',async()=>{
  const a=env({member:false});await a.start();assert.equal(a.get('workspace').hidden,true);assert.match(a.get('status').textContent,/doesn.t have access/);
});
test('lost acknowledgment and read, then retry, saves once; intentional duplicate text saves twice',async()=>{
  const a=env();await a.start();assert.equal(a.get('workspace').hidden,false);
  a.model.waitOnPost=true;a.model.waitOnGet=true;a.get('idea').value='A clay test';await a.submit('capture');assert.equal(a.db.size,1);assert.match(a.get('status').textContent,/not confirmed/);
  await a.submit('capture');assert.equal(a.inputs[0].id,a.inputs[1].id);assert.equal(a.db.size,1);
  a.get('idea').value='A clay test';await a.submit('capture');assert.equal(a.db.size,2);assert.notEqual(a.inputs[2].id,a.inputs[1].id);assert.equal(a.get('ideas').children.length,2);
  await a.get('logout').click();assert.equal(a.get('workspace').hidden,true);assert.equal(a.get('ideas').children.length,0);
});