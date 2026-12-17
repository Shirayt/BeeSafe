-- Who is signed in. The session's cookie holds a random value; only its SHA-256 digest is saved, so these rows
-- cannot be used to sign in. The server decides when a session has ended (sessions.repository.ts) and deletes
-- the old ones. In `private`, which the Data API does not expose.
create table private.app_sessions (
  session_digest bytea primary key check (octet_length(session_digest) = 32),
  player_id uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null,
  last_active_at timestamptz not null check (last_active_at >= created_at)
);
create index app_sessions_player_idx on private.app_sessions (player_id);
create index app_sessions_active_idx on private.app_sessions (last_active_at);
create index app_sessions_created_idx on private.app_sessions (created_at);
alter table private.app_sessions enable row level security;
