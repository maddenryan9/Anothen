-- Newer Supabase projects (including Anothen's) don't expose new tables to the API
-- by default, so the app's roles get exactly the privileges they use. Row Level
-- Security still decides which rows each person can touch.

grant usage on schema public to anon, authenticated;

-- Reference data
grant select on public.stages, public.lessons, public.rooms to anon, authenticated;

-- Your own data
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.lesson_progress, public.journal_entries, public.daily_moments to authenticated;

-- Rooms and the testimony wall
grant select, insert, delete on public.room_messages, public.testimonies, public.testimony_praise to authenticated;
grant select on public.testimony_wall to authenticated;

-- Partners and the "growing with" circle (creating links and invites goes through functions)
grant select, delete on public.partnerships, public.partner_invites, public.circle_links, public.circle_invites to authenticated;
grant select, insert on public.encouragements to authenticated;
grant update (seen_at) on public.encouragements to authenticated;
