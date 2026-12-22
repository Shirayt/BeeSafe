-- The name a student gives the bee (null = QueenB) and the welcome step she reached, to come back to it.
-- Both are nullable with no default, so every existing player keeps what she had: QueenB, and the welcome as before
-- (from the dressing once the way to be spoken to is chosen). Nothing is rewritten, and the server before this
-- migration, which names its columns, keeps working.
alter table public.players
  add column if not exists bee_name text
    constraint players_bee_name_check check (bee_name is null or (char_length(bee_name) between 1 and 20 and bee_name = btrim(bee_name))),
  add column if not exists welcome_step text
    constraint players_welcome_step_check check (welcome_step in ('dress', 'discover', 'start'));
