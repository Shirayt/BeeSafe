# The class's topics: alerts for teachers, without naming students

> **Status:** built and tested, **off by default** (`CLASS_TOPIC_ALERTS=false`). It must not be turned on for real
> classes before the approvals at the end of this page.

## What it does

When many students in a class talk to QueenB about the same kind of trouble, the class's teacher sees a light for that topic on the class page:

- 🔴 **Alert**: a quarter of the class or more raised the topic.
- 🟡 **Watch**: at least 20% of the class raised it (rounded up, at least one student: 6 in a class of 30, 3 in a class of 15), but fewer than a quarter of the class.

The teacher never sees who raised it or what they wrote. Next to each light are three choices, and the teacher picks:

1. **Assign the ready-made unit** about the topic (bullying → "Words that hurt", strangers → "The too-nice stranger", sharing → "What I share", self-image → "The feed and me").
2. **Create a new unit** with AI, with the topic already filled in on the create-unit page.
3. **Talk with the class**: three opening points for a class conversation.

Example: in a class of 30, 22 students told QueenB about bullying in the last 14 days. The teacher sees "Alert: bullying and boycotts. At least 20 of 30 students talked in the AI chat about bullying and boycotts." The teacher's page says "the AI chat", never the companion's name, since that name can change. The local demo shows the exact count instead ("22 of 30").

## How it works, step by step

```text
Student's device                         Server                                Teacher's page
────────────────                         ──────                                ──────────────
1. types to QueenB
2. classTopicsOf(text) → ['bullying']
   (on the device; the text stays there)
3. POST /api/me/topics ────────────────▶ 4. student? in which classes?
   { "topics": ["bullying"] }               keeps, per class:
   (names only; anything else → 400)        (class, topic, HMAC(class|topic|student), day)
                                          5. GET /api/teacher/classes/:id/topics ◀── opens the class
                                             owner only (404 otherwise)
                                             count distinct students, last 14 days
                                             drop topics under 20% of the class
                                             current students only, round down to
                                             fives (exact in the demo) ───────────▶ bulbs + actions
```

| Part                                                  | Where                                                                                                                                                             |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Topics, rules, API types                              | [shared/src/api/class-topics.ts](../shared/src/api/class-topics.ts)                                                                                               |
| The classifier on the device (word list)              | [shared/src/queenb/class-topics.ts](../shared/src/queenb/class-topics.ts)                                                                                         |
| The model's classification, in the chat call          | [backend/src/queenb/topic-line.ts](../backend/src/queenb/topic-line.ts), used in `queenb-chat.service.ts`                                                         |
| Its words (Hebrew, Arabic, English), **not reviewed** | [shared/src/queenb/class-topic-words.ts](../shared/src/queenb/class-topic-words.ts)                                                                               |
| Sending the mark from the chat                        | [frontend/src/api/class-topics.ts](../frontend/src/api/class-topics.ts), called in `Buddy.tsx` `send`                                                             |
| The service, with every privacy rule                  | [backend/src/services/class-topics.service.ts](../backend/src/services/class-topics.service.ts)                                                                   |
| Storage                                               | `topicSignals` repository: memory locally, `private.class_topic_signals` in Postgres ([migration](../supabase/migrations/20261223120000_class_topic_signals.sql)) |
| The teacher's card                                    | [frontend/src/pages/teacher/home/ClassTopicsPanel.tsx](../frontend/src/pages/teacher/home/ClassTopicsPanel.tsx)                                                   |

### What counts as "talking about" a topic

The classifier is deterministic and local, built the same way as the safety check: word lists over normalized text (`normalize()`), so final letters, doubled letters and Arabic alef forms need no extra entries. A message counts only when it is about the child's own life:

- A **personal phrase** counts on its own: "מציקים לי", "قاطعوني", "someone I don't know wants to meet me".
- A **topic word** ("חרם", "تنمر", "bullying") counts only when the message also speaks of the child ("אני", "לי", "שלי", "انا", "me"…).
- A **question about the topic** ("מה זה חרם?") counts for nothing, nor does a message about the game ("בשלב הזה…").

It runs before QueenB answers, and changes nothing in her answer or in the safety check.

### The model: the same call that writes QueenB's reply

When the AI chat is on, a message QueenB's ready-made answers cannot handle already goes to the model for her reply. That same call also classifies it, so it costs no extra call:

1. **Only for a student, only while the class topics are on.** Her instructions then end with [`TOPIC_INSTRUCTIONS`](../backend/src/queenb/topic-line.ts): after the reply, add one last line, `TOPICS: bullying` or `TOPICS: none`. The rules for the line are the same as the word list's: something really happening in the child's life or around them. A question about a topic, the lesson, or the game's story is `none`, and so is anything the model is unsure of. A teacher's message, or any message while the feature is off, gets the instructions unchanged.
2. **The server takes the line out of every reply** ([`splitTopicLine`](../backend/src/queenb/topic-line.ts)), asked for or not, before the length cut and the reply's safety check. The child never sees it. Only names from the four topics are kept, and anything else on the line is dropped.
3. **Only the names go on**, to the same service the device's marks go to (`ClassTopicsService.record`). The same student, the same digest and the same rules apply, so a message both the device and the model counted is still one student.
4. **It never costs the child a reply.** A reply without the line counts nothing. A failure to keep the topics is dropped. The line asks for 20 more output tokens and nothing else.

The word list stays as the device's path for every message the model never sees: messages the safety check answers (a child in danger gets the helplines, with no AI asked), her direct and ready-made answers, and everything while the AI chat is off. The fake provider (no key) answers the line with the word list, so the whole path can be tried offline. In the local trace (`debug.topics`), the topics the model found are shown, names only.

What the model is sent does not change: the same scrubbed message, history and context as for her reply. **Not reviewed:** the topic instructions should be read along with her other instructions (Sara, and a child-safety professional) before this is turned on for students.

## The privacy model

| Kept                                                                              | Not kept                           |
| --------------------------------------------------------------------------------- | ---------------------------------- |
| Class ID, topic name, a day                                                       | The message, or any word of it     |
| `HMAC-SHA256(key, class \| topic \| student)`, 32 bytes, so a student counts once | The student's ID or name           |
|                                                                                   | How many messages, or when exactly |

- **The text never leaves the device for this.** The endpoint accepts only `{"topics": [...]}` from a fixed list (`strictObject`): any other field is refused with 400.
- **A floor in proportion to the class.** A topic is shown only when at least **20%** of the class's current students raised it, rounded up and never below one student (`minStudentsFor`): 6 in a class of 30, 7 in 35, 3 in 15, 2 in 10, 1 in 5 or fewer. There is no minimum class size. **This is weaker than a fixed floor in small classes:** in a class of 5 or fewer, a single student's topic is shown, and a teacher who knows who talks to QueenB may guess who it was.
- **Current students only.** A count includes only the students who are in the class now. A student who has left, or whose account is off, is not counted, so a count is never more than the class. The class size it is compared with is the same list of students.
- **Rounding for a real class, exact in the demo.** A real class sees counts rounded down to fives ("at least 15 of 30"), so one more student does not show; a count that would round below the class's floor shows as "at least" the floor (7 of 30 shows as "at least 6"). The bulb is lit by the true count. Only the local demo (`npm run dev:alerts`, which sets `CLASS_TOPIC_EXACT_COUNTS=true`) shows exact counts ("19 of 30"). The setting is off by default and must stay off for real classes.
- **Time limits.** Only the last **14** days count. A mark is deleted **30** days after the student's latest one on that topic.
- **Owner only.** Only the class's owner can read it. Another teacher's class answers 404, the same as a class that does not exist.
- **Locally, memory only.** The local store never writes marks to the JSON file.
- **Postgres.** The table is in `private` (not exposed by the Data API), with row-level security on and no policy, and its rows are deleted with their class.
- **No signal from the API.** `POST /api/me/topics` always answers 204, so a device cannot tell whether the feature is on or whether it is in a class.

### What this does not protect against, honestly

- **It is pseudonymous, not anonymous.** Whoever has the server's key and the database could recompute a student's digest and see which topics they raised. Teachers cannot, but the operators of the server could. Treat the table as sensitive data.
- **Watching the count change.** A teacher who knows one student talked to QueenB at a certain moment could see a count change. Rounding to fives makes this much harder, but not impossible. This is why exact counts are for the demo only: with them, each new student shows.
- **The classifier is a word list.** It misses new wording, heavy misspellings and Arabizi. It can also count a message wrongly ("יש לי הרבה לייקים" counts as self-image). The thresholds make single mistakes matter little, but the words need review.
- **It is not a safeguarding channel for one child.** A child in danger gets the helplines (1201, 105) from the safety check, as before. No individual alert is ever sent to a teacher, by design: that would break the trust this is built on, and it is a decision for child-protection professionals, not for code.
- **A mark that fails to send is lost.** The count is then one lower. Nothing is shown to the child.

## Trying it locally

```bash
npm run dev:alerts        # the word list on the device only
npm run dev:alerts:chat   # with the AI chat on: the model classifies too (the fake provider unless backend/.env names one)
```

This starts local login with the feature on. The demo class gets 29 fictional classmates (no login), and some of them already have marks ([backend/scripts/topic-demo.ts](../backend/scripts/topic-demo.ts)):

| Topic     | Students | The demo shows (exact) | A real class would show |
| --------- | -------- | ---------------------- | ----------------------- |
| Bullying  | 19 of 30 | 🔴 alert, "19 of 30"   | 🔴 alert, "at least 15" |
| Sharing   | 6 of 30  | 🟡 watch, "6 of 30"    | 🟡 watch, "at least 6"  |
| Strangers | 5 of 30  | nothing (under 6)      | nothing (under 6)       |

**Demo:**

1. Log in as the teacher (`000000001`, `beesafe-local`) and see the red light for bullying.
2. Log in as the student (`000000002`) and tell QueenB "מישהו שאני לא מכירה כתב לי ורוצה להיפגש איתי".
3. Back as the teacher, reload: strangers now shows (6 students, 20% of 30), with no name and no words.

## Before turning it on for real classes

This changes what BeeSafe promises children, so each item needs a person's approval, not only code:

- [ ] **The words** in `class-topic-words.ts`, reviewed by a child-protection professional and a teacher, and the Arabic by an Arabic speaker (dialects, spelling variants).
- [ ] **The thresholds** (20% of the class, as low as one student in a small class, no minimum class size, a quarter for the red light, 14 and 30 days), approved by the same people.
- [ ] **Telling students and parents.** The chat's note says the conversation is not kept, which stays true. But students and parents should be told, in words a person writes, that the topic of a message may be counted for the class, without names. This is also a legal and school-policy question (privacy law, school consent).
- [ ] **The teacher's texts and talking points** in `he.json` / `ar.json` (`teacherHome.topics`), reviewed by an educator.
- [ ] **Who can see the key and the table** in production, and that it is backed up and deleted like the rest of the private data.

## What could come next

- An AI classifier on the server, for the messages that reach it anyway when QueenB's AI chat is on. It would catch wording the lists miss, and the same thresholds would apply. It needs the same approval as the chat.
- A school-level view (all classes together) for the counsellor, with higher thresholds.
- Trends over time ("bullying rose this month") instead of a single window.
