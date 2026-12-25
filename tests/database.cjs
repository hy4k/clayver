const assert=require('node:assert/strict');const fs=require('node:fs');const {PGlite}=require(process.env.PGLITE_ROOT||'/tmp/clayver-resident-pg/node_modules/@electric-sql/pglite');const {pgcrypto}=require((process.env.PGLITE_ROOT||'/tmp/clayver-resident-pg/node_modules/@electric-sql/pglite')+'/dist/contrib/pgcrypto.cjs');
(async()=>{
 const db=new PGlite({extensions:{pgcrypto}});
 try{
 await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema extensions; create extension pgcrypto schema extensions; grant usage on schema extensions to service_role;");
 await db.exec(fs.readFileSync('backend/clayver_passcode_vault.sql','utf8'));await db.exec(fs.readFileSync('backend/clayver_add_website_studios.sql','utf8'));await db.exec(fs.readFileSync('backend/clayver_resident.sql','utf8'));
 const token='a'.repeat(64);
 await db.query("insert into public.clayver_vault_sessions(token_hash,expires_at) values(encode(extensions.digest($1,'sha256'),'hex'),now()+interval '1 day')",[token]);
 const invoke=async(payload)=>(await db.query("select public.clayver_resident_request($1::jsonb) AS value",[JSON.stringify(payload)])).rows[0].value;
 await db.exec("set role anon");await assert.rejects(invoke({action:'resident_get',token}));await assert.rejects(db.query('select * from public.clayver_resident_state'));await db.exec("reset role;set role authenticated");await assert.rejects(invoke({action:'resident_get',token}));await db.exec("reset role;set role service_role");
 assert.equal((await invoke({action:'resident_get',token:'b'.repeat(64)})).status,401);
 assert.equal((await invoke({action:'resident_get',token})).context,'');
 const saved=await invoke({action:'resident_save',token,context:'Only fictional handoff',next_step:'Observe first',revision:0});assert.equal(saved.status,200);assert.equal(saved.revision,1);
 const concurrent=await Promise.all([invoke({action:'resident_save',token,context:'one',next_step:'one',revision:1}),invoke({action:'resident_save',token,context:'two',next_step:'two',revision:1})]);assert.deepEqual(concurrent.map(x=>x.status).sort(),[200,409]);
 const requests=await Promise.all(Array.from({length:12},()=>invoke({action:'resident_jam',token})));assert.equal(requests.filter(x=>x.status===200).length,8);assert.equal(requests.filter(x=>x.status===429).length,4);
 assert.equal((await invoke({action:'resident_get',token})).remaining,0);
 await db.exec("reset role;update public.clayver_resident_state set usage_day=usage_day-1,total_count=39;set role service_role");
 assert.equal((await invoke({action:'resident_jam',token})).status,200);assert.equal((await invoke({action:'resident_jam',token})).status,429);
 console.log('Isolated PostgreSQL tests passed: actual migration, role denial, cookie-session check, empty handoff, revision conflict, atomic request caps, and cross-day lifetime cap.');
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
