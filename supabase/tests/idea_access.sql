-- For a disposable Postgres test database with Supabase-compatible auth roles only.
-- The harness supplies auth.users(id) and auth.uid() based on the simulated JWT sub.
begin;
insert into auth.users(id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003');
insert into public.clayver_members(user_id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

set local role anon;
do $$
begin
  begin
    perform * from public.clayver_ideas;
    raise exception 'Anonymous role could read';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.clayver_ideas(body) values ('anonymous');
    raise exception 'Anonymous role could write';
  exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into public.clayver_ideas(id,body)
  values ('00000000-0000-4000-8000-000000000004', '  Synthetic first thought.');
do $$
begin
  if (select count(*) from public.clayver_ideas where body = '  Synthetic first thought.') <> 1 then
    raise exception 'Owner cannot capture or read the exact text';
  end if;
  begin
    insert into public.clayver_ideas(body) values (E' \t\n ');
    raise exception 'Blank body accepted';
  exception when check_violation then null; end;
  begin
    insert into public.clayver_ideas(body) values (repeat('a',5001));
    raise exception 'Oversized body accepted';
  exception when check_violation then null; end;
  begin
    insert into public.clayver_ideas(owner_id,body)
      values ('00000000-0000-4000-8000-000000000002','spoofed owner');
    raise exception 'Owner spoofing accepted';
  exception when insufficient_privilege then null; end;
  begin
    update public.clayver_ideas set body='changed';
    raise exception 'Raw thought edited';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.clayver_ideas(id,body)
      values ('00000000-0000-4000-8000-000000000004','duplicate');
    raise exception 'Duplicate request ID accepted';
  exception when unique_violation then null; end;
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$
begin
  if exists (select 1 from public.clayver_ideas) then
    raise exception 'Other enrolled user could read';
  end if;
  delete from public.clayver_ideas where id='00000000-0000-4000-8000-000000000004';
  if found then raise exception 'Other enrolled user could delete'; end if;
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$
begin
  if exists (select 1 from public.clayver_members) or exists (select 1 from public.clayver_ideas) then
    raise exception 'Unenrolled user could read';
  end if;
  begin
    insert into public.clayver_ideas(body) values ('unapproved capture');
    raise exception 'Unenrolled user could write';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.clayver_members(user_id)
      values ('00000000-0000-4000-8000-000000000003');
    raise exception 'Unenrolled user could enroll themselves';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$
begin
  delete from public.clayver_ideas where id='00000000-0000-4000-8000-000000000004';
  if not found then raise exception 'Owner cannot delete their idea'; end if;
end $$;
rollback;
