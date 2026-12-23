-- The lessons teachers made for a class about a unit: the sections as they were created, and the texts edited since.
-- Texts for the class only: nothing of a student. The sections stay as created, so an edit can always be undone.
create table public.class_lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  unit_id text not null references public.units(id) on delete restrict,
  lang text not null check (lang in ('he', 'ar')),
  base_lesson_id text not null,
  base_lesson_version integer not null check (base_lesson_version > 0),
  duration integer not null check (duration in (10, 15, 20)),
  age_group text not null check (age_group in ('10-12', '13-15', '16-18')),
  focus_stage integer check (focus_stage between 1 and 4),
  source text not null check (source in ('base', 'adapted')),
  model text,
  prompt_version integer,
  generated jsonb not null check (jsonb_typeof(generated) = 'array'),
  edited_texts jsonb check (jsonb_typeof(edited_texts) = 'object'),
  -- Goes up by one with every change: a write names the revision it started from
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- An adapted text says what wrote it, and a base text has nothing to say
  constraint class_lessons_model_check check ((source = 'adapted') = (model is not null)),
  constraint class_lessons_prompt_version_check check ((source = 'adapted') = (prompt_version is not null))
);
create index class_lessons_class_unit_idx on public.class_lessons (class_id, unit_id, created_at desc);

-- Only the server: Row Level Security on, and no policies.
alter table public.class_lessons enable row level security;
