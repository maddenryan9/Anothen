-- Daily 60-second moments and discipleship partners.

-- ---------- daily moments ----------
create table public.daily_moments (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                       -- the person's local date
  moment_id text not null,
  answer text not null default '' check (char_length(answer) <= 2000),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.daily_moments enable row level security;
create policy "own moments" on public.daily_moments for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- When a lesson was started, so a partner can see if someone is stuck.
alter table public.lesson_progress add column started_at timestamptz not null default now();

-- ---------- partners ----------
-- A disciple has at most one partner (a friend or mentor). A partner can walk with several people.
create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  disciple_id uuid not null unique references auth.users(id) on delete cascade,
  partner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (disciple_id <> partner_id)
);
create index partnerships_partner on public.partnerships (partner_id);
alter table public.partnerships enable row level security;
create policy "see own partnerships" on public.partnerships for select to authenticated
  using (auth.uid() in (disciple_id, partner_id));
create policy "either side can end it" on public.partnerships for delete to authenticated
  using (auth.uid() in (disciple_id, partner_id));

-- Invite codes: the disciple creates one and shares it; the partner redeems it.
create table public.partner_invites (
  code text primary key,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz
);
alter table public.partner_invites enable row level security;
create policy "see own invites" on public.partner_invites for select to authenticated using (auth.uid() = inviter_id);
create policy "delete own invites" on public.partner_invites for delete to authenticated using (auth.uid() = inviter_id);

create or replace function public.create_partner_invite()
returns text language plpgsql security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  -- Reuse a live invite if there is one.
  select code into c from partner_invites
   where inviter_id = auth.uid() and used_by is null and expires_at > now()
   order by created_at desc limit 1;
  if c is not null then return c; end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into partner_invites (code, inviter_id) values (c, auth.uid());
      return c;
    exception when unique_violation then
      -- try another code
    end;
  end loop;
end $$;

create or replace function public.accept_partner_invite(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  inv partner_invites%rowtype;
  inviter_name text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into inv from partner_invites where code = upper(trim(p_code)) for update;
  if not found or inv.used_by is not null or inv.expires_at < now() then
    raise exception 'That code is not valid any more. Ask for a new one.';
  end if;
  if inv.inviter_id = auth.uid() then
    raise exception 'You can''t be your own partner.';
  end if;
  if exists (select 1 from partnerships where disciple_id = inv.inviter_id) then
    raise exception 'They already have a partner.';
  end if;
  insert into partnerships (disciple_id, partner_id) values (inv.inviter_id, auth.uid());
  update partner_invites set used_by = auth.uid(), used_at = now() where code = inv.code;
  select display_name into inviter_name from profiles where id = inv.inviter_id;
  return coalesce(nullif(inviter_name, ''), 'your friend');
end $$;

-- Both sides of every partnership I'm in, with the other person's first name.
create or replace function public.my_partnerships()
returns table (id uuid, role text, other_id uuid, other_name text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id,
         case when p.partner_id = auth.uid() then 'partner' else 'disciple' end,
         case when p.partner_id = auth.uid() then p.disciple_id else p.partner_id end,
         coalesce(nullif(pr.display_name, ''), 'Friend'),
         p.created_at
  from partnerships p
  join profiles pr on pr.id = case when p.partner_id = auth.uid() then p.disciple_id else p.partner_id end
  where auth.uid() in (p.disciple_id, p.partner_id)
$$;

-- What a partner can see about the people they walk with. Journals and
-- daily-moment answers stay private; only progress and activity are shared.
create or replace function public.partner_overview()
returns table (
  disciple_id uuid,
  name text,
  completed_lessons text[],
  last_completed_at timestamptz,
  current_lesson_id text,
  current_steps jsonb,
  current_since timestamptz,
  last_active timestamptz,
  last_moment_day date
)
language sql stable security definer set search_path = public as $$
  select p.disciple_id,
         coalesce(nullif(pr.display_name, ''), 'Friend'),
         coalesce((select array_agg(lp.lesson_id) from lesson_progress lp
                    where lp.user_id = p.disciple_id and lp.completed_at is not null), '{}'),
         (select max(lp.completed_at) from lesson_progress lp where lp.user_id = p.disciple_id),
         cur.lesson_id, cur.steps, cur.started_at,
         greatest(
           (select max(lp.updated_at) from lesson_progress lp where lp.user_id = p.disciple_id),
           (select max(m.created_at) from daily_moments m where m.user_id = p.disciple_id),
           p.created_at),
         (select max(m.day) from daily_moments m where m.user_id = p.disciple_id)
  from partnerships p
  join profiles pr on pr.id = p.disciple_id
  left join lateral (
    select lp.lesson_id, lp.steps, lp.started_at from lesson_progress lp
    join lessons l on l.id = lp.lesson_id
    where lp.user_id = p.disciple_id and lp.completed_at is null
    order by l.num limit 1) cur on true
  where p.partner_id = auth.uid()
$$;

-- ---------- encouragements ----------
create table public.encouragements (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users(id) on delete cascade,
  to_id uuid not null references auth.users(id) on delete cascade,
  from_name text not null default '',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index encouragements_to on public.encouragements (to_id, created_at desc);
alter table public.encouragements enable row level security;

create or replace function public.are_partners(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from partnerships
                 where (disciple_id = a and partner_id = b) or (disciple_id = b and partner_id = a))
$$;

create policy "see my encouragements" on public.encouragements for select to authenticated
  using (auth.uid() in (from_id, to_id));
create policy "encourage my partner" on public.encouragements for insert to authenticated
  with check (auth.uid() = from_id and public.are_partners(from_id, to_id));
create policy "mark seen" on public.encouragements for update to authenticated
  using (auth.uid() = to_id) with check (auth.uid() = to_id);

alter publication supabase_realtime add table public.encouragements;

-- The recipient may only change seen_at.
revoke update on public.encouragements from authenticated;
grant update (seen_at) on public.encouragements to authenticated;
