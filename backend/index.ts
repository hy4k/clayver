import { residentRequest } from './resident.mjs';
Deno.serve(async(req)=>{
const headers=new Headers({'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
if(req.method!=='POST'||req.headers.get('Origin')!=='https://clayver.in')return out({error:'Forbidden'},403);
if(!req.headers.get('Content-Type')?.startsWith('application/json'))return out({error:'Invalid content type'},415);
try{
const raw=await req.text();if(raw.length>1200000)return out({error:'Request too large'},413);
const body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))return out({error:'Invalid request'},400);
const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-clayver_device=([0-9a-f]{64})(?:;|$)/)?.[1]||'';
const keys=Deno.env.get('SUPABASE_SECRET_KEYS');const key=keys?JSON.parse(keys).default:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
if(!key)throw new Error('Missing server credentials');
const authHeaders={'Content-Type':'application/json','apikey':key};if(!key.startsWith('sb_secret_'))authHeaders.Authorization='Bearer '+key;
if(typeof body.action==='string'&&body.action.startsWith('resident_')){
 const rpc=async(payload)=>{const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/clayver_resident_request',{method:'POST',headers:authHeaders,body:JSON.stringify({payload})});if(!r.ok)return {status:503,error:'Resident storage unavailable.'};return r.json();};
 const data=await residentRequest(body,token,rpc,Deno.env.get('OPENAI_API_KEY'),Deno.env.get('CLAYVER_RESIDENT_ENABLED')==='true');
 const status=data.status||500;delete data.status;return out(data,status);
}
const result=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/clayver_vault_request',{method:'POST',headers:authHeaders,body:JSON.stringify({payload:{...body,token}})});
if(!result.ok)return out({error:'Database unavailable. Try again.'},503);
const data=await result.json();const status=data.status||500;delete data.status;
if(data.session){headers.set('Set-Cookie','__Host-clayver_device='+data.session+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=31536000');delete data.session;}
if(body.action==='lock'&&status===200)headers.set('Set-Cookie','__Host-clayver_device=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
return out(data,status);
}catch{return out({error:'Unable to complete request. Try again.'},503);}
});
