-- BeeSafe: the first tables, in the shape of what the server saves today (docs/architecture.md, "Data model").
--
-- Only the server talks to the database, with the secret connection string in backend/.env. The browser never
-- does. So Row Level Security is on in every table with no policies: the Data API (anon and authenticated keys)
-- reads and writes nothing, and the server, connecting as the database owner, is not limited by it.
--
-- Names follow Postgres and Supabase: lower case, snake_case, tables in the plural. The repositories turn them
-- into the camelCase of the TypeScript types (bestXp ← best_xp).

-- ---------------------------------------------------------------------------------------------------------------
-- players: one browser, until there is login. The ID is a UUID the client makes (X-Player-Id).
-- ---------------------------------------------------------------------------------------------------------------
create table public.players (
  id                  uuid primary key,
  current_unit_id     text,                                    -- null = the default unit; foreign key below
  streak              integer not null default 0 check (streak >= 0),
  last_visit          date,
  bee_look            jsonb not null default '{}'::jsonb check (jsonb_typeof(bee_look) = 'object'),
  bee_chosen          boolean not null default false,
  all_bee_items_open  boolean not null default false,
  all_stages_open     boolean not null default false,
  closet_seen         integer not null default 0 check (closet_seen >= 0),
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------------------------
-- units: what does not depend on the language. The content itself is in unit_translations, one row per language.
-- ---------------------------------------------------------------------------------------------------------------
create table public.units (
  id             text primary key default gen_random_uuid()::text,  -- ready-made units have names ('stranger')
  source         text not null check (source in ('ready', 'teacher', 'ai')),
  status         text not null default 'draft' check (status in ('draft', 'review', 'approved')),
  original_lang  text not null,                                     -- BCP 47, the language it was written in
  topic          text,                                              -- what the teacher gave the generator
  audience       text,
  position       integer,                                           -- the order of the ready-made units
  created_by     uuid references public.players (id) on delete set null,  -- null for a ready-made unit
  created_at     timestamptz not null default now(),
  check ((source = 'ready') = (position is not null))
);

create index units_created_by_idx on public.units (created_by);

-- The unit in one language: the whole unit, as the template describes it (shared/src/unit/schema.ts). It is
-- checked against the template before it is saved, and upgraded to the current template when it is read.
create table public.unit_translations (
  unit_id           text not null references public.units (id) on delete cascade,
  lang              text not null,
  template_version  integer not null check (template_version > 0),
  content           jsonb not null check (jsonb_typeof(content) = 'object'),
  status            text not null default 'draft' check (status in ('draft', 'review', 'approved')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  primary key (unit_id, lang)
);

alter table public.players
  add constraint players_current_unit_id_fkey
  foreign key (current_unit_id) references public.units (id) on delete set null;

-- ---------------------------------------------------------------------------------------------------------------
-- Progress. Saved by unit, not by language: a student who changes the language keeps what she did.
-- ---------------------------------------------------------------------------------------------------------------
create table public.stage_scores (
  player_id   uuid not null references public.players (id) on delete cascade,
  unit_id     text not null references public.units (id) on delete cascade,
  stage       smallint not null check (stage between 1 and 4),
  best_xp     integer not null check (best_xp >= 0),
  updated_at  timestamptz not null default now(),
  primary key (player_id, unit_id, stage)
);

-- What a stage saves beyond XP: 'case' (stage 1, the case board), 'worlds' (stage 2, the worlds open)
create table public.stage_state (
  player_id   uuid not null references public.players (id) on delete cascade,
  unit_id     text not null references public.units (id) on delete cascade,
  key         text not null check (key in ('case', 'worlds')),
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  primary key (player_id, unit_id, key)
);

-- ---------------------------------------------------------------------------------------------------------------
-- The educator feed. The sample posts are rows too (created_by null, with a position).
-- ---------------------------------------------------------------------------------------------------------------
create table public.feed_posts (
  id           text primary key default gen_random_uuid()::text,  -- sample posts have names ('p1')
  kind         text not null check (kind in ('unit', 'lesson')),
  unit_id      text references public.units (id) on delete set null,
  title        text not null,
  summary      text not null,
  author_name  text not null,
  author_role  text not null,
  color        text not null,
  grade        text not null,
  tags         text[] not null default '{}',
  classes      integer not null default 0 check (classes >= 0),
  demo_thanks  integer not null default 0 check (demo_thanks >= 0),
  say          text,
  peek         text,
  gain         integer[] check (gain is null or cardinality(gain) = 2),
  parts        text[],
  position     integer,                                           -- the order of the sample posts
  created_by   uuid references public.players (id) on delete cascade,
  created_at   timestamptz not null default now(),
  check ((created_by is null) = (position is not null))
);

create index feed_posts_created_at_idx on public.feed_posts (created_at desc);

create table public.feed_reactions (
  player_id   uuid not null references public.players (id) on delete cascade,
  post_id     text not null references public.feed_posts (id) on delete cascade,
  kind        text not null check (kind in ('thanks', 'save')),
  created_at  timestamptz not null default now(),
  primary key (player_id, post_id, kind)
);

create index feed_reactions_post_kind_idx on public.feed_reactions (post_id, kind);

-- ---------------------------------------------------------------------------------------------------------------
-- Only the server: Row Level Security on, and no policies.
-- ---------------------------------------------------------------------------------------------------------------
alter table public.players            enable row level security;
alter table public.units              enable row level security;
alter table public.unit_translations  enable row level security;
alter table public.stage_scores       enable row level security;
alter table public.stage_state        enable row level security;
alter table public.feed_posts         enable row level security;
alter table public.feed_reactions     enable row level security;
