-- Church groups. A pastor has one link (and QR code) for their church. Anyone who opens it
-- and taps Join is in the group. The pastor sees members' names and how many there are,
-- and nothing else: not lessons, progress, streaks, activity, journals or email addresses.
-- Members see only the church's name. Anyone can leave at any time.

create table public.churches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  -- If the pastor deletes their account the group stays, so it can be handed to someone else.
  owner_id uuid unique references auth.users(id) on delete set null,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table public.church_members (
  id uuid primary key default gen_random_uuid(),     -- what the pastor's list uses, never the account id
  user_id uuid not null unique references auth.users(id) on delete cascade,  -- one church per person
  church_id uuid not null references public.churches(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),  -- as they chose to show it
  joined_at timestamptz not null default now()
);
create index church_members_church on public.church_members (church_id);

-- No policies and no grants on purpose: the app reaches these tables only through the functions below.
alter table public.churches enable row level security;
alter table public.church_members enable row level security;
revoke all on public.churches, public.church_members from public, anon, authenticated;

-- What the join page shows, before someone has an account.
create or replace function public.peek_church(p_code text)
returns table (church_name text, pastor_name text)
language sql stable security definer set search_path = public as $$
  select c.name, split_part(coalesce(pr.display_name, ''), ' ', 1)
  from churches c left join profiles pr on pr.id = c.owner_id
  where c.code = upper(trim(p_code))
$$;

-- The signed-in person's church, as its pastor or as a member. The code and the count are for the pastor only.
create or replace function public.my_church()
returns table (role text, church_name text, pastor_name text, my_name text, code text, member_count int)
language sql stable security definer set search_path = public as $$
  select 'pastor', c.name, null::text, null::text, c.code,
         (select count(*)::int from church_members m where m.church_id = c.id)
  from churches c where c.owner_id = auth.uid()
  union all
  select 'member', c.name, split_part(coalesce(pr.display_name, ''), ' ', 1), m.name, null, null
  from church_members m join churches c on c.id = m.church_id
  left join profiles pr on pr.id = c.owner_id
  where m.user_id = auth.uid()
  limit 1
$$;

-- The pastor's list: names only.
create or replace function public.my_church_members()
returns table (member_id uuid, name text)
language sql stable security definer set search_path = public as $$
  select m.id, m.name
  from church_members m join churches c on c.id = m.church_id
  where c.owner_id = auth.uid()
  order by lower(m.name), m.id
$$;

-- Joining again with the same link just updates the name.
create or replace function public.join_church(p_code text, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  ch churches%rowtype;
  nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  cur uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into ch from churches where code = upper(trim(p_code));
  if not found then raise exception 'We couldn''t find that church. Check the code and try again.'; end if;
  if exists (select 1 from churches where owner_id = me) then
    raise exception 'You lead a church group, so you can''t join one as a member.';
  end if;
  if nm = '' then raise exception 'Enter your name so your pastor knows who joined.'; end if;
  if char_length(nm) > 60 then raise exception 'That name is too long.'; end if;
  insert into church_members (user_id, church_id, name) values (me, ch.id, nm)
  on conflict (user_id) do update set name = excluded.name where church_members.church_id = excluded.church_id
  returning church_id into cur;
  if cur is null then raise exception 'You''re already in another church group. Leave it first, then join this one.'; end if;
  return ch.name;
end $$;

create or replace function public.leave_church()
returns void language sql security definer set search_path = public as $$
  delete from church_members where user_id = auth.uid()
$$;

create or replace function public.remove_church_member(p_member uuid)
returns void language sql security definer set search_path = public as $$
  delete from church_members m using churches c
  where m.id = p_member and c.id = m.church_id and c.owner_id = auth.uid()
$$;

-- Setting up a group is done by hand in the Supabase SQL editor for now, never from the app:
--   select start_church_group('pastor@example.com', 'Church name');
-- It returns the join code. Running it again for the same pastor renames the group and keeps the code.
create or replace function public.start_church_group(p_email text, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  pastor uuid;
  c text;
begin
  select id into pastor from auth.users where lower(email) = lower(trim(p_email));
  if pastor is null then raise exception 'No Anothen account uses that email. Create the account in the app first.'; end if;
  if exists (select 1 from church_members where user_id = pastor) then
    raise exception 'That person is a member of a church group. They need to leave it first.';
  end if;
  update churches set name = trim(p_name) where owner_id = pastor returning code into c;
  if c is not null then return c; end if;
  loop
    c := '';
    for i in 1..8 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into churches (name, owner_id, code) values (trim(p_name), pastor, c);
      return c;
    exception when unique_violation then
      -- try another code
    end;
  end loop;
end $$;

-- Supabase gives every new function to the app's roles, so take that back and grant only what the app calls.
revoke all on function public.peek_church(text), public.my_church(), public.my_church_members(),
  public.join_church(text, text), public.leave_church(), public.remove_church_member(uuid),
  public.start_church_group(text, text) from public, anon, authenticated;
grant execute on function public.peek_church(text) to anon, authenticated;
grant execute on function public.my_church(), public.my_church_members(), public.join_church(text, text),
  public.leave_church(), public.remove_church_member(uuid) to authenticated;
