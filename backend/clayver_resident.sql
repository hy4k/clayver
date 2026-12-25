-- Separate CoStudy Resident state; only the existing device session and service-role RPC can access it.
create table public.clayver_resident_state (
 id boolean primary key default true check(id),
 context text not null default '' check(length(context)<=1600),
 next_step text not null default '' check(length(next_step)<=700),
 revision bigint not null default 0,
 usage_day date not null default (now() at time zone 'UTC')::date,
 daily_count integer not null default 0,
 total_count integer not null default 0
);
insert into public.clayver_resident_state(id) values(true);
alter table public.clayver_resident_state enable row level security;
revoke all on public.clayver_resident_state from public,anon,authenticated;
grant select,update on public.clayver_resident_state to service_role;
create function public.clayver_resident_request(payload jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 t text:=payload->>'token';
 op text:=payload->>'action';
 r public.clayver_resident_state%rowtype;
 today date:=(now() at time zone 'UTC')::date;
begin
 if t is null or t !~ '^[0-9a-f]{64}$' or not exists(select 1 from public.clayver_vault_sessions where token_hash=encode(extensions.digest(t,'sha256'),'hex') and expires_at>now()) then
   return jsonb_build_object('status',401,'error','Unlock Clayver first.');
 end if;
 select * into r from public.clayver_resident_state where id=true for update;
 if op='resident_get' then return jsonb_build_object('status',200,'context',r.context,'next_step',r.next_step,'revision',r.revision,'remaining',greatest(0,least(8-case when r.usage_day=today then r.daily_count else 0 end,40-r.total_count))); end if;
 if op='resident_save' then
   if coalesce(payload->>'revision','') !~ '^[0-9]{1,12}$' or payload->>'context' is null or payload->>'next_step' is null or length(payload->>'context')>1600 or length(payload->>'next_step')>700 then return jsonb_build_object('status',400,'error','Invalid handoff.'); end if;
   if (payload->>'revision')::bigint<>r.revision then return jsonb_build_object('status',409,'error','Handoff changed on another device. Preserve your draft, then reload.');end if;
   update public.clayver_resident_state set context=payload->>'context',next_step=payload->>'next_step',revision=revision+1 where id=true returning revision into r.revision;
   return jsonb_build_object('status',200,'revision',r.revision);
 end if;
 if op='resident_jam' then
   if r.usage_day<>today then r.daily_count:=0;end if;
   if r.daily_count>=8 or r.total_count>=40 then return jsonb_build_object('status',429,'error','Resident trial limit reached. No API call was made.');end if;
   update public.clayver_resident_state set usage_day=today,daily_count=r.daily_count+1,total_count=r.total_count+1 where id=true;
   return jsonb_build_object('status',200,'context',r.context,'next_step',r.next_step,'remaining',least(7-r.daily_count,39-r.total_count));
 end if;
 return jsonb_build_object('status',400,'error','Unknown Resident action.');
end;
$$;
revoke all on function public.clayver_resident_request(jsonb) from public,anon,authenticated;
grant execute on function public.clayver_resident_request(jsonb) to service_role;
