-- What the class insights said about a class in each week: counts only, with no student's name or identifier.
-- The first one of a week is kept and never overwritten. week_start is the week's Sunday, in Israel.
create table public.class_weekly_snapshots (
  class_id uuid not null references public.classes(id) on delete cascade,
  week_start date not null,
  metrics jsonb not null,
  rules_version integer not null,
  created_at timestamptz not null default now(),
  primary key (class_id, week_start)
);

-- Only the server: Row Level Security on, and no policies.
alter table public.class_weekly_snapshots enable row level security;
