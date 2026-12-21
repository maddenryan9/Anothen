-- "Who are you growing with?"
-- Two people agree to grow together. It's mutual: both see each other's progress
-- (current lesson and step, stage, lessons done, streak, last active) and can send
-- a one-tap cheer. Journals, prayers, quiz answers, verse practice and the prayer
-- list are never shared. Up to 5 people per person. Either side can end it.

-- ---------- what a friend can see that isn't already in lesson_progress ----------
alter table public.profiles
  add column streak int not null default 0,        -- grace streak as the app shows it
  add column streak_day date,                      -- the person's local day the streak was last written
  add column last_active timestamptz;

-- ---------- the circle ----------
create table public.circle_links (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references auth.users(id) on delete cascade,
  b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (a < b),
  unique (a, b)
);
create index circle_links_b on public.circle_links (b);
alter table public.circle_links enable row level security;
create policy "see my links" on public.circle_links for select to authenticated
  using (auth.uid() in (a, b));
create policy "either side can end it" on public.circle_links for delete to authenticated
  using (auth.uid() in (a, b));

create or replace function public.circle_size(p uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from circle_links where p in (a, b)
$$;

create or replace function public.in_circle(x uuid, y uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from circle_links where a = least(x, y) and b = greatest(x, y))
$$;

-- Bring old one-way partnerships into the circle.
insert into public.circle_links (a, b, created_at)
select least(disciple_id, partner_id), greatest(disciple_id, partner_id), created_at
from public.partnerships
on conflict do nothing;

-- ---------- invites ----------
-- One invite = one person. A link like https://app.anothen.app/join/K7M2QX9A.
create table public.circle_invites (
  code text primary key,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz
);
create index circle_invites_inviter on public.circle_invites (inviter_id);
alter table public.circle_invites enable row level security;
create policy "see own invites" on public.circle_invites for select to authenticated using (auth.uid() = inviter_id);
create policy "cancel own invites" on public.circle_invites for delete to authenticated using (auth.uid() = inviter_id);

create or replace function public.create_circle_invite()
returns text language plpgsql security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if circle_size(auth.uid()) >= 5 then
    raise exception 'You''re growing with 5 people already. Remove someone to invite someone new.';
  end if;
  if (select count(*) from circle_invites where inviter_id = auth.uid() and used_by is null and expires_at > now()) >= 10 then
    raise exception 'You have 10 invites waiting. Cancel one to send another.';
  end if;
  loop
    c := '';
    for i in 1..8 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into circle_invites (code, inviter_id) values (c, auth.uid());
      return c;
    exception when unique_violation then
      -- try another code
    end;
  end loop;
end $$;

-- What the join page shows before someone has an account: only the inviter's first name.
create or replace function public.peek_circle_invite(p_code text)
returns table (inviter_name text, status text)
language sql stable security definer set search_path = public as $$
  select split_part(coalesce(nullif(pr.display_name, ''), 'A friend'), ' ', 1),
         case when i.used_by is not null then 'used'
              when i.expires_at < now() then 'expired'
              else 'ok' end
  from circle_invites i join profiles pr on pr.id = i.inviter_id
  where i.code = upper(trim(p_code))
$$;
grant execute on function public.peek_circle_invite(text) to anon, authenticated;

create or replace function public.accept_circle_invite(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  inv circle_invites%rowtype;
  me uuid := auth.uid();
  inviter_name text;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into inv from circle_invites where code = upper(trim(p_code)) for update;
  if not found then raise exception 'We couldn''t find that invite. Check the code and try again.'; end if;
  select split_part(coalesce(nullif(display_name, ''), 'your friend'), ' ', 1) into inviter_name from profiles where id = inv.inviter_id;
  if inv.inviter_id = me then raise exception 'That''s your own invite. Send it to a friend.'; end if;
  if in_circle(me, inv.inviter_id) then return inviter_name; end if;   -- already together
  if inv.used_by is not null then raise exception 'That invite was already used. Ask % for a new one.', inviter_name; end if;
  if inv.expires_at < now() then raise exception 'That invite expired. Ask % for a new one.', inviter_name; end if;
  if circle_size(me) >= 5 then raise exception 'You''re growing with 5 people already. Remove someone first.'; end if;
  if circle_size(inv.inviter_id) >= 5 then raise exception '% is already growing with 5 people.', inviter_name; end if;
  insert into circle_links (a, b) values (least(me, inv.inviter_id), greatest(me, inv.inviter_id));
  update circle_invites set used_by = me, used_at = now() where code = inv.code;
  return inviter_name;
end $$;

-- Everyone I'm growing with, and the progress they share with me.
-- Only progress: no journal, prayer, quiz answers or daily-moment answers.
create or replace function public.my_circle()
returns table (
  link_id uuid,
  friend_id uuid,
  name text,
  since timestamptz,
  completed_lessons text[],
  current_lesson_id text,
  current_steps jsonb,
  streak int,
  streak_day date,
  last_active timestamptz
)
language sql stable security definer set search_path = public as $$
  select c.id, f.id,
         split_part(coalesce(nullif(pr.display_name, ''), 'Friend'), ' ', 1),
         c.created_at,
         coalesce((select array_agg(lp.lesson_id) from lesson_progress lp
                    where lp.user_id = f.id and lp.completed_at is not null), '{}'),
         cur.lesson_id,
         -- step keys only, never what was written in them
         (select coalesce(jsonb_object_agg(k, true), '{}'::jsonb) from jsonb_each(cur.steps) e(k, v) where v = 'true'::jsonb),
         pr.streak, pr.streak_day,
         greatest(pr.last_active, (select max(lp.updated_at) from lesson_progress lp where lp.user_id = f.id))
  from circle_links c
  cross join lateral (select case when c.a = auth.uid() then c.b else c.a end as id) f
  join profiles pr on pr.id = f.id
  left join lateral (
    select lp.lesson_id, lp.steps from lesson_progress lp
    join lessons l on l.id = lp.lesson_id
    where lp.user_id = f.id and lp.completed_at is null
    order by l.num limit 1) cur on true
  where auth.uid() in (c.a, c.b)
  order by c.created_at
$$;

-- ---------- cheers ----------
-- Cheers reuse the encouragements table; anyone in your circle can send one.
create or replace function public.are_partners(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.in_circle(a, b) or exists (select 1 from partnerships
                 where (disciple_id = a and partner_id = b) or (disciple_id = b and partner_id = a))
$$;
