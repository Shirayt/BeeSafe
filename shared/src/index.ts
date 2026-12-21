// The public entry point of @beesafe/shared: what the client and the server may use. Anything not exported here
// is internal to the package.

export { DEFAULT_LANG } from './languages.ts';
export type { LoginRequest, SessionResponse, SetAddressFormRequest } from './api/auth.ts';
export type {
  UserRole,
  AddressForm,
  Organization,
  Classroom,
  ClassMembership,
  Assignment,
} from './model/education.ts';
export { STAGES, STAGE_COUNT, stageOfKey, type GameId, type Stage, type StageKey } from './stages.ts';
export { deepFreeze, isRecord, type JsonRecord } from './records.ts';

export type { SchemaNode } from './json-schema/schema-node.ts';
export { at, example, fieldAt, fields, type FieldFilter, type SchemaField } from './json-schema/fields.ts';

export { games, MATCHING_GROUPS, SCREENS, unitSchema, VERSION, type MatchingGroup } from './unit/schema.ts';
export type { Unit } from './unit/unit.generated.ts';
export { FIELD_VISIBILITY, type FieldVisibility } from './unit/visibility.ts';
export {
  GAME_GUIDES,
  gameGuidesFor,
  type GameGuides,
  type GameInstructions,
  type HowToPlayStep,
  type StageGuide,
  type TitledGuide,
} from './content/game-guides.ts';
export { LIMITS } from './unit/limits.ts';
export { migrations } from './unit/migrations.ts';
export { upgrade, withoutUnknownFields } from './unit/upgrade.ts';
export {
  parseRichUnit,
  parseUnit,
  type ParseResult,
  type ParseUnitResult,
  type RichUnit,
} from './unit/parse-unit.ts';
export {
  translationProblems,
  type TranslationProblem,
  type TranslationProblemCode,
} from './unit/translation.ts';
export {
  PROBLEM_CODES,
  problems,
  type ProblemCode,
  type ProblemParams,
  type UnitProblem,
} from './unit/problems.ts';

export {
  BEE_SLOTS,
  type BeeLook,
  type BeeLookPatch,
  type BeeSlot,
  type Player,
  type PlayerChanges,
} from './model/player.ts';
export {
  STAGE_STATE_KEYS,
  type JsonValue,
  type StageNumber,
  type StageScore,
  type StageState,
  type StageStateKey,
} from './model/progress.ts';
export {
  FEED_TAGS,
  POST_KINDS,
  REACTION_KINDS,
  type FeedPost,
  type FeedReaction,
  type FeedTag,
  type NewFeedPost,
  type PostKind,
  type ReactionKind,
} from './model/feed.ts';
export {
  DEFAULT_UNIT_ID,
  isRichUnit,
  type NewUnit,
  type StoredUnit,
  type UnitRecord,
} from './model/unit-record.ts';

export type { ErrorBody, ErrorCode, RequestIssue } from './api/errors.ts';
export type {
  CreateUnitRequest,
  ListUnitsQuery,
  UnitQuery,
  ListUnitsResponse,
  UnitResponse,
  UnitAssignmentSummary,
  UnitView,
} from './api/units.ts';
export type { PlayerResponse, RecordVisitRequest, UpdatePlayerRequest } from './api/me.ts';
export type {
  SaveScoreRequest,
  SaveStageStateRequest,
  ScoreResponse,
  ScoresResponse,
  ScoreView,
  StageStateResponse,
  StageStateView,
} from './api/progress.ts';
export type { FeedPostView, FeedQuery, FeedResponse, PostResponse, PublishPostRequest } from './api/feed.ts';
export {
  CHAT_SPEAKERS,
  QUEENB_CHAT_LIMITS,
  QUEENB_SAFETY_KINDS,
  type ChatPlace,
  type ChatSpeaker,
  type ChatTurn,
  type QueenbChatDebug,
  type QueenbChatRequest,
  type QueenbChatResponse,
  type QueenbChatUnavailableDetails,
  type QueenbSafetyKind,
} from './api/queenb.ts';

export type {
  ClassUnit,
  ClassAssignmentView,
  TeacherClassView,
  TeacherClassesResponse,
  TeacherClassesQuery,
  AssignClassUnitRequest,
  AssignClassUnitResponse,
} from './api/class-assignments.ts';
export { completedStageCount } from './progress/completion.ts';
export type { StudentUnitCompletion, ClassProgressResponse } from './api/class-assignments.ts';

/* QueenB's chat: the text as it is compared, and the safety check of the client and the server */
export { asciiDigits, normalize } from './queenb/normalize.ts';
export * from './queenb/safety-rules.ts';
export {
  comparable,
  hasPersonalShape,
  holdsAny,
  isTopicQuestion,
  prepare,
  prepared,
  safetyKindOf,
  safetyRepliesFor,
  squashed,
  topicQuestionKind,
} from './queenb/safety.ts';
export {
  isNearTypo,
  QUESTION_FILLERS,
  questionMatcher,
  undouble,
  wordsOf,
  type QuestionMatch,
} from './queenb/questions.ts';
