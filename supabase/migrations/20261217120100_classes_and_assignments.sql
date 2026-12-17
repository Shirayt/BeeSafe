create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name ~ '[^[:space:]]'),
  type text not null check (type in ('school', 'program', 'other')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check (name ~ '[^[:space:]]'),
  academic_year text,
  created_at timestamptz not null default now(),
  archived_at timestamptz check (archived_at >= created_at)
);
create index classes_organization_idx on public.classes (organization_id);

create table public.class_members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  joined_at timestamptz not null default now(),
  left_at timestamptz check (left_at >= joined_at)
);
create unique index class_members_one_active on public.class_members (class_id, player_id) where left_at is null;
create index class_members_player_idx on public.class_members (player_id, left_at);
create index class_members_class_idx on public.class_members (class_id);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  unit_id text not null references public.units(id) on delete restrict,
  assigned_by uuid not null references public.players(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  due_at timestamptz,
  archived_at timestamptz check (archived_at >= assigned_at)
);
create unique index assignments_one_active on public.assignments (class_id, unit_id) where archived_at is null;
create index assignments_class_idx on public.assignments (class_id);
create index assignments_unit_idx on public.assignments (unit_id);
create index assignments_teacher_idx on public.assignments (assigned_by);

alter table public.organizations enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.assignments enable row level security;
