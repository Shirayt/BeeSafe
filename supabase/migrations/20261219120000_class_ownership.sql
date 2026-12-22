-- Every class has one owning teacher, the homeroom teacher. owner_id is what authorizes a teacher; class_members
-- is read for students only. The teacher's membership row stays for now.
--
-- One transaction: when a class does not have exactly one active teacher, nothing changes. An owner is never
-- picked between teachers. Archived classes are checked too.
begin;

lock table public.class_members, public.players in share mode;

do $$
declare
  offending text;
begin
  select string_agg(id || ' (' || teachers || ' teachers)', ', ' order by id) into offending
  from (
    select c.id, count(p.id) as teachers
    from public.classes c
    left join public.class_members m on m.class_id = c.id and m.left_at is null
    left join public.players p on p.id = m.player_id and p.role = 'teacher'
    group by c.id
    having count(p.id) <> 1
  ) as unclear;
  if offending is not null then
    raise exception 'Each class needs exactly one active teacher: %', offending;
  end if;
end $$;

alter table public.classes add column owner_id uuid;

update public.classes c
set owner_id = p.id
from public.class_members m
join public.players p on p.id = m.player_id and p.role = 'teacher'
where m.class_id = c.id and m.left_at is null;

alter table public.classes alter column owner_id set not null;

-- "The owner is a teacher" as a foreign key, not a trigger: it also stops the owner's role from changing later,
-- with no race between the two sides. owner_role is always 'teacher' and exists only for this key, which needs
-- the unique pair on players. So while a teacher owns a class she keeps her role and cannot be deleted.
alter table public.players add constraint players_id_role_key unique (id, role);

alter table public.classes
  add column owner_role text not null generated always as ('teacher') stored,
  add constraint classes_owner_fkey foreign key (owner_id, owner_role)
    references public.players (id, role) on delete restrict on update restrict;

create index classes_owner_idx on public.classes (owner_id);

commit;
