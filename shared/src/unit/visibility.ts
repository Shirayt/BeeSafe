/**
 * Which fields of a unit's stage may be shown to the AI of QueenB's chat (the context builder, to come). Fields outside the adapter’s allowlist stay private. The same rules apply to students and teachers.
 *
 * - `visible`: what the game shows as it is, and which says nothing of the answer
 * - `unlabeled`: a text the game shows, but whose list is the answer (a clue among ordinary messages, a warning
 *   among tricky ones, a helpful action among harmful ones). It may be given only mixed with the other texts the
 *   game shows with it, in an order of their own, never saying which list it came from
 * - `lookup`: used to look up what the game shows, never copied into the context
 * - `answer`: the solution, or what gives it away. Never given
 * - `afterStage`: shown when the stage ends. Given only once the player has finished the stage
 * - `hint`: QueenB's hints, written not to give the answer
 */
import type { GameId } from '../stages.ts';

export type FieldVisibility = 'visible' | 'unlabeled' | 'lookup' | 'answer' | 'afterStage' | 'hint';

/** Each game's fields, by their path in its part of the unit; `[]` = each item of a list */
export const FIELD_VISIBILITY = {
  evidence: {
    'brief.title': 'visible',
    'brief.text': 'visible',
    'brief.steps': 'visible',
    'items[].clue': 'answer',
    'connections[].a': 'answer',
    'connections[].b': 'answer',
    'connections[].answer': 'answer',
    'connections[].wrong': 'answer',
    lesson: 'afterStage',
    hints: 'hint',
  },
  sort: {
    'messages[].from': 'visible',
    'messages[].text': 'visible',
    'messages[].flag': 'answer',
    'messages[].why': 'answer',
    'messages[].sign': 'answer',
    'messages[].words': 'answer',
    'messages[].realFrom': 'answer',
    'messages[].hardOnly': 'answer',
    'worlds[].messages[].from': 'visible',
    'worlds[].messages[].text': 'visible',
    'worlds[].messages[].flag': 'answer',
    'worlds[].messages[].why': 'answer',
    lesson: 'afterStage',
    hints: 'hint',
  },
  'time-machine': {
    chatName: 'visible',
    groupName: 'visible',
    'warnings[].from': 'visible',
    'warnings[].app': 'visible',
    'warnings[].screen': 'visible',
    'warnings[].text': 'unlabeled',
    'warnings[].sign': 'answer',
    'warnings[].why': 'answer',
    'warnings[].reply': 'answer',
    'tricky[].from': 'visible',
    'tricky[].app': 'visible',
    'tricky[].screen': 'visible',
    'tricky[].text': 'unlabeled',
    'tricky[].why': 'answer',
    'script[].messages[].kind': 'lookup',
    'script[].messages[].ref': 'lookup',
    'script[].messages[].text': 'unlabeled',
    'story.plea': 'visible',
    'story.thanks': 'afterStage',
    'story.afterReplay': 'afterStage',
    'story.captions': 'afterStage',
    lesson: 'afterStage',
    hints: 'hint',
  },
  swarm: {
    friend: 'visible',
    scenario: 'visible',
    'helpful[].text': 'unlabeled',
    'helpful[].why': 'answer',
    'harmful[].text': 'unlabeled',
    'harmful[].why': 'answer',
    lesson: 'afterStage',
    hints: 'hint',
  },
} as const satisfies Record<GameId, Record<string, FieldVisibility>>;
