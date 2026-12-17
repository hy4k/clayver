-- Clayver's first backend migration. Apply to the dedicated Clayver project only.
begin;

create table public.clayver_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.clayver_ideas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint clayver_idea_body_valid
    check (char_length(body) between 1 and 5000 and body ~ '[^[:space:]]')
);

create index clayver_ideas_owner_latest_idx
  on public.clayver_ideas (owner_id, created_at desc, id desc);

alter table public.clayver_members enable row level security;
alter table public.clayver_ideas enable row level security;

-- Explicit API permissions, independent of defaults for new public tables.
revoke all on public.clayver_members, public.clayver_ideas from public, anon, authenticated;
grant select on public.clayver_members to authenticated;
grant select, delete on public.clayver_ideas to authenticated;
grant insert (id, body) on public.clayver_ideas to authenticated;

create policy member_reads_own_membership
  on public.clayver_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy member_reads_own_ideas
  on public.clayver_ideas for select to authenticated
  using (
    owner_id = (select auth.uid())
    and (select exists (select 1 from public.clayver_members where user_id = (select auth.uid())))
  );

create policy member_captures_own_ideas
  on public.clayver_ideas for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (select exists (select 1 from public.clayver_members where user_id = (select auth.uid())))
  );

create policy member_deletes_own_ideas
  on public.clayver_ideas for delete to authenticated
  using (
    owner_id = (select auth.uid())
    and (select exists (select 1 from public.clayver_members where user_id = (select auth.uid())))
  );

commit;
