-- The class's topics (docs/class-topic-alerts.md): which topics the students of a class raise with QueenB, one row
-- per class, topic and student, so a student counts once. No text of any message is kept, and no student ID:
-- student_digest is a keyed hash the server makes (HMAC-SHA256 of the class, the topic and the player), which only
-- the server, with its key, could tie back to a student. The teacher's API gives counts only, and none below five.
--
-- In `private`, which the Data API does not expose, with row level security and no policy: only the server reads it.
-- A row is deleted with its class, and by the server 30 days after the student's latest mark on the topic.
create table private.class_topic_signals (
  class_id uuid not null references public.classes (id) on delete cascade,
  topic text not null check (topic in ('bullying', 'strangers', 'sharing', 'selfImage')),
  student_digest bytea not null check (octet_length(student_digest) = 32),
  last_day date not null,
  primary key (class_id, topic, student_digest)
);

create index class_topic_signals_day_idx on private.class_topic_signals (last_day);

alter table private.class_topic_signals enable row level security;
