create table public.clayver_vault_config (
 id boolean primary key default true check(id), pin_hash text, setup_hash text, setup_expires timestamptz, failures integer not null default 0, blocked_until timestamptz
);
insert into public.clayver_vault_config(id) values(true);
create table public.clayver_vault_sessions (
 token_hash text primary key, expires_at timestamptz not null
);
create table public.clayver_vault_records (
 record_key text primary key, value jsonb not null, revision bigint not null default 1, updated_at timestamptz not null default now()
);
alter table public.clayver_vault_config enable row level security;
alter table public.clayver_vault_sessions enable row level security;
alter table public.clayver_vault_records enable row level security;
revoke all on public.clayver_vault_config,public.clayver_vault_sessions,public.clayver_vault_records from public,anon,authenticated;
grant select,insert,update,delete on public.clayver_vault_config,public.clayver_vault_sessions,public.clayver_vault_records to service_role;
create function public.clayver_vault_request(payload jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
 c public.clayver_vault_config%rowtype;
 rec public.clayver_vault_records%rowtype;
 operation text := payload->>'action';
 token text := payload->>'token';
 pin text := payload->>'pin';
 k text := payload->>'key';
 v jsonb := payload->'value';
 rev bigint; new_token text; valid boolean;
begin
 select * into c from public.clayver_vault_config where id=true for update;
 if operation in ('setup','unlock') then
   if pin is null or pin !~ '^[0-9]{6}$' then return jsonb_build_object('status',400,'error','Enter exactly six digits.'); end if;
   if operation='setup' then
     if c.pin_hash is not null or c.setup_hash is null or c.setup_expires < now() or c.setup_hash <> encode(extensions.digest(coalesce(payload->>'setup',''),'sha256'),'hex') then return jsonb_build_object('status',403,'error','Setup link invalid or already used.'); end if;
     update public.clayver_vault_config set pin_hash=extensions.crypt(pin,extensions.gen_salt('bf',12)),setup_hash=null,setup_expires=null,failures=0,blocked_until=null where id=true;
   else
     if c.pin_hash is null then return jsonb_build_object('status',403,'error','Clayver has not been set up yet.'); end if;
     if c.blocked_until > now() then return jsonb_build_object('status',429,'error','Too many tries. Wait 15 minutes.'); end if;
     if c.blocked_until is not null and c.blocked_until <= now() then c.failures:=0; end if;
     if extensions.crypt(pin,c.pin_hash) <> c.pin_hash then
       update public.clayver_vault_config set failures=c.failures+1,blocked_until=case when c.failures+1>=5 then now()+interval '15 minutes' else null end where id=true;
       return jsonb_build_object('status',401,'error','Incorrect passcode.');
     end if;
     update public.clayver_vault_config set failures=0,blocked_until=null where id=true;
   end if;
   new_token:=encode(extensions.gen_random_bytes(32),'hex');
   insert into public.clayver_vault_sessions(token_hash,expires_at) values(encode(extensions.digest(new_token,'sha256'),'hex'),now()+interval '365 days');
   delete from public.clayver_vault_sessions where expires_at<=now();
   return jsonb_build_object('status',200,'session',new_token);
 end if;
 if token is null or token !~ '^[0-9a-f]{64}$' or not exists(select 1 from public.clayver_vault_sessions where token_hash=encode(extensions.digest(token,'sha256'),'hex') and expires_at>now()) then
   return jsonb_build_object('status',401,'error','Unlock Clayver first.');
 end if;
 if operation='check' then return jsonb_build_object('status',200); end if;
 if operation='lock' then delete from public.clayver_vault_sessions where token_hash=encode(extensions.digest(token,'sha256'),'hex');return jsonb_build_object('status',200); end if;
 if k is null or k !~ '^(ideas|(costudy|fets|invigilia|wonderloop)\.(register|notes))$' then return jsonb_build_object('status',400,'error','Invalid record.'); end if;
 select * into rec from public.clayver_vault_records where record_key=k;
 if operation='get' then return jsonb_build_object('status',200,'value',rec.value,'revision',coalesce(rec.revision,0)); end if;
 if operation='put' then
   if v is null or octet_length(v::text)>1048576 or (k like '%.register' and jsonb_typeof(v)<>'object') or (k not like '%.register' and jsonb_typeof(v)<>'array') then return jsonb_build_object('status',400,'error','Invalid record data.'); end if;
   if coalesce(payload->>'revision','') !~ '^[0-9]{1,12}$' then return jsonb_build_object('status',400,'error','Missing revision.'); end if;
   rev:=(payload->>'revision')::bigint;
   if rev<>coalesce(rec.revision,0) then return jsonb_build_object('status',409,'error','Changed on another device.'); end if;
   insert into public.clayver_vault_records(record_key,value,revision) values(k,v,1) on conflict(record_key) do update set value=excluded.value,revision=public.clayver_vault_records.revision+1,updated_at=now() returning revision into rev;
   return jsonb_build_object('status',200,'revision',rev);
 end if;
 return jsonb_build_object('status',400,'error','Invalid request.');
end;
$$;
revoke all on function public.clayver_vault_request(jsonb) from public,anon,authenticated;
grant execute on function public.clayver_vault_request(jsonb) to service_role;
