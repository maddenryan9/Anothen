-- Delete my account (Apple guideline 5.1.1(v)): removes the signed-in person's own login.
-- Every table that holds their data references auth.users with "on delete cascade", so the
-- profile, progress, journal, daily moments, circle links, invites, cheers, room messages
-- and testimonies all go with it. An invite they accepted from someone else only forgets who used it.
-- The waitlist is separate (it is not tied to an account).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  delete from auth.users where id = me;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
