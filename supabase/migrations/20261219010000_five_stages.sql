-- Five stages (Ryan, 2026-12-19): Garden (Rooted), Vineyard (Growing), Ridge (Established),
-- Summit (Sent) and Beacon (Multiplying). Pass It On moves to the new Beacon stage and
-- Healing Hands becomes the Summit finale. The Summit Story circle is renamed so it is
-- not confused with the Summit stage.

insert into public.stages (id, position, name, land) values ('multiplying', 5, 'Multiplying', 'The Beacon');
update public.stages set land = 'The Ridge' where id = 'established';
update public.stages set name = 'Sent', land = 'The Summit' where id = 'sent';

update public.lessons set stage_id = 'multiplying' where id = 'pass-it-on';
update public.lessons set finale = true where id = 'healing-hands';

update public.rooms set name = 'Ridge room' where id = 'established';
update public.rooms set name = 'Summit room' where id = 'sent';
update public.rooms set name = 'Established circle', pinned = 'Only for those who finished Summit Story.', position = 6 where id = 'summit';
insert into public.rooms (id, name, pinned, stage_id, unlock_lesson_id, position)
  values ('multiplying', 'Beacon room', 'Who are you discipling right now?', 'multiplying', null, 5);
