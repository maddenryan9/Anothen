-- Ryan renamed lesson 2 from "The Exchange" to "The Great Trade" (2026-12-20).
-- The id stays 'the-exchange' so saved progress keeps working.
update public.lessons set title = 'The Great Trade' where id = 'the-exchange';
