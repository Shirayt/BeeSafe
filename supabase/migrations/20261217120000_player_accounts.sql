-- Legacy players keep their game data. Only provisioning can activate an account.
-- auth_user_id is a provider identifier, verified at login, not a dependency on auth.users.
alter table public.players
  add column auth_user_id uuid unique,
  add column display_name text check (display_name ~ '[^[:space:]]'),
  add column role text check (role in ('student', 'teacher')),
  add column address_form text check (address_form in ('feminine', 'masculine', 'neutral')),
  add column is_active boolean not null default false,
  add column updated_at timestamptz not null default now(),
  add constraint active_player_has_account check (
    not is_active or (auth_user_id is not null and display_name is not null and role is not null)
  );

create schema if not exists private;

create table private.login_identities (
  player_id uuid primary key references public.players(id) on delete restrict,
  identifier_digest bytea not null unique check (octet_length(identifier_digest) = 32),
  auth_alias text not null unique check (auth_alias ~ '[^[:space:]]'),
  key_version smallint not null check (key_version > 0),
  created_at timestamptz not null default now()
);
alter table private.login_identities enable row level security;
