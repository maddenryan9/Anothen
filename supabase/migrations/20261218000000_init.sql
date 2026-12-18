-- Anothen initial schema
-- Profiles, lesson progress, My Story journal, stage rooms and the testimony wall.
-- Lesson text lives in the app (src/content/lessons.json); this table only lists
-- lesson ids and stages so the database can tell which rooms a person has unlocked.

-- ---------- reference data ----------
create table public.stages (
  id text primary key,
  position int not null unique,
  name text not null,
  land text not null
);

insert into public.stages (id, position, name, land) values
  ('rooted', 1, 'Rooted', 'The Garden'),
  ('growing', 2, 'Growing', 'The Vineyard'),
  ('established', 3, 'Established', 'The Mountain'),
  ('sent', 4, 'Sent and Multiplying', 'The Road');

create table public.lessons (
  id text primary key,
  num int not null unique,
  stage_id text not null references public.stages(id),
  title text not null,
  milestone boolean not null default false,
  finale boolean not null default false
);

insert into public.lessons (id, num, stage_id, title, milestone, finale) values
  ('made-new', 1, 'rooted', 'Made New', true, false),
  ('the-exchange', 2, 'rooted', 'The Exchange', false, false),
  ('adopted', 3, 'rooted', 'Adopted', false, false),
  ('turn-around', 4, 'rooted', 'Turn Around', false, false),
  ('fire-power', 5, 'rooted', 'Fire & Power', false, true),
  ('daily-bread', 6, 'growing', 'Daily Bread', false, false),
  ('look-at-jesus', 7, 'growing', 'Look at Jesus', false, false),
  ('truth-wins', 8, 'growing', 'Truth Wins', false, false),
  ('open-line', 9, 'growing', 'Open Line', false, false),
  ('the-table', 10, 'growing', 'The Table', false, false),
  ('love-walk', 11, 'growing', 'Love Walk', false, false),
  ('the-circle', 12, 'growing', 'The Circle', false, true),
  ('free-indeed', 13, 'established', 'Free Indeed', true, false),
  ('renewed-mind', 14, 'established', 'Renewed Mind', false, false),
  ('seated-with-him', 15, 'established', 'Seated With Him', false, false),
  ('faith-speaks', 16, 'established', 'Faith Speaks', false, false),
  ('led-by-the-spirit', 17, 'established', 'Led by the Spirit', false, false),
  ('no-condemnation', 18, 'established', 'No Condemnation', false, false),
  ('pure-path', 19, 'established', 'Pure Path', false, false),
  ('gifted', 20, 'established', 'Gifted', false, false),
  ('the-narrow-road', 21, 'established', 'The Narrow Road', false, false),
  ('summit-story', 22, 'established', 'Summit Story', false, true),
  ('go-light', 23, 'sent', 'Go Light', false, false),
  ('healing-hands', 24, 'sent', 'Healing Hands', false, false),
  ('pass-it-on', 25, 'sent', 'Pass It On', false, true);

-- ---------- people ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  answers jsonb not null default '{}'::jsonb,   -- onboarding quiz answers (stage, bapt, church, read, share, mentor, pace)
  sound_on boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- progress ----------
create table public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null references public.lessons(id),
  steps jsonb not null default '{}'::jsonb,        -- {"watch":true,"read":true,...}
  quiz jsonb not null default '{}'::jsonb,         -- {"0":true,"1":false,...} self-marked answers
  challenge jsonb not null default '{}'::jsonb,    -- {"level":"Easy","required":true,"alt":false}
  talk text,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- My Story: journal entries written in each lesson.
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null references public.lessons(id),
  reflection text not null default '',
  testimony text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

-- ---------- unlock rules ----------
-- A stage opens when every lesson in the stage before it is complete.
create or replace function public.stage_open(p_user uuid, p_stage text)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when (select position from stages where id = p_stage) = 1 then true
    else not exists (
      select 1 from lessons l
      join stages s on s.id = l.stage_id
      where s.position = (select position from stages where id = p_stage) - 1
        and not exists (
          select 1 from lesson_progress p
          where p.user_id = p_user and p.lesson_id = l.id and p.completed_at is not null))
  end
$$;

-- Rooms: one per stage, plus the Summit circle for people who finished Summit Story.
create table public.rooms (
  id text primary key,
  name text not null,
  pinned text not null default '',
  stage_id text references public.stages(id),
  unlock_lesson_id text references public.lessons(id),
  position int not null
);

insert into public.rooms (id, name, pinned, stage_id, unlock_lesson_id, position) values
  ('rooted', 'Garden room', 'What did God show you today?', 'rooted', null, 1),
  ('growing', 'Vineyard room', 'Who''s doing the prayer walk this week?', 'growing', null, 2),
  ('established', 'Mountain room', 'Share what God is setting you free from.', 'established', null, 3),
  ('sent', 'Road room', 'Share your Go Light stories.', 'sent', null, 4),
  ('summit', 'Summit circle', 'Only for those who reached Established.', null, 'summit-story', 5);

create or replace function public.room_open(p_user uuid, p_room text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case
      when r.unlock_lesson_id is not null then exists (
        select 1 from lesson_progress p
        where p.user_id = p_user and p.lesson_id = r.unlock_lesson_id and p.completed_at is not null)
      else public.stage_open(p_user, r.stage_id)
    end
    from rooms r where r.id = p_room), false)
$$;

create table public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.rooms(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default '',
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,          -- set by a moderator
  created_at timestamptz not null default now()
);
create index room_messages_room_created on public.room_messages (room_id, created_at desc);

-- ---------- testimony wall ----------
create table public.testimonies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default '',
  lesson_id text references public.lessons(id),
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index testimonies_created on public.testimonies (created_at desc);

create table public.testimony_praise (
  testimony_id uuid not null references public.testimonies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (testimony_id, user_id)
);

create view public.testimony_wall with (security_invoker = true) as
  select t.id, t.user_id, t.author_name, t.lesson_id, l.stage_id, t.body, t.created_at,
         (select count(*) from testimony_praise p where p.testimony_id = t.id)::int as praise_count
  from testimonies t left join lessons l on l.id = t.lesson_id
  where not t.hidden;

-- ---------- updated_at ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger progress_touch before update on public.lesson_progress for each row execute function public.touch_updated_at();
create trigger journal_touch before update on public.journal_entries for each row execute function public.touch_updated_at();

-- ---------- row level security ----------
alter table public.stages enable row level security;
alter table public.lessons enable row level security;
alter table public.profiles enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.journal_entries enable row level security;
alter table public.rooms enable row level security;
alter table public.room_messages enable row level security;
alter table public.testimonies enable row level security;
alter table public.testimony_praise enable row level security;

create policy "stages readable" on public.stages for select using (true);
create policy "lessons readable" on public.lessons for select using (true);
create policy "rooms readable" on public.rooms for select using (true);

create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "own progress" on public.lesson_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own journal" on public.journal_entries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "read open rooms" on public.room_messages for select to authenticated
  using (not hidden and public.room_open(auth.uid(), room_id));
create policy "post in open rooms" on public.room_messages for insert to authenticated
  with check (auth.uid() = user_id and public.room_open(auth.uid(), room_id));
create policy "delete own messages" on public.room_messages for delete to authenticated
  using (auth.uid() = user_id);

create policy "wall readable" on public.testimonies for select to authenticated using (not hidden);
create policy "post testimony" on public.testimonies for insert to authenticated with check (auth.uid() = user_id);
create policy "delete own testimony" on public.testimonies for delete to authenticated using (auth.uid() = user_id);

create policy "praise readable" on public.testimony_praise for select to authenticated using (true);
create policy "praise add" on public.testimony_praise for insert to authenticated with check (auth.uid() = user_id);
create policy "praise remove" on public.testimony_praise for delete to authenticated using (auth.uid() = user_id);

-- Live chat updates
alter publication supabase_realtime add table public.room_messages;
