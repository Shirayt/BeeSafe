export { FIXED_STRINGS_V5 } from './unit/translation.ts';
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
  APPS,
  APP_IDS,
  CALL_DIRECTIONS,
  CATEGORY_IDS,
  CONNECTION_RULES,
  ITEM_TYPES,
  ITEM_TYPE_IDS,
  OWN_FIELDS,
  PICTURES,
  PICTURE_IDS,
  SHARED_FIELDS,
  THREAD_KINDS,
  appsOfCategory,
  appsOfType,
  fieldsOfType,
  isAppId,
  isItemTypeId,
  isPictureId,
  type AppId,
  type CategoryId,
  type ItemTypeId,
  type PictureId,
  type ThreadKind,
} from './unit/phone-catalog.ts';
export {
  FRIEND_GENDERS,
  LIMITS_V5,
  SCREENS_V5,
  VERSION_V5,
  WORLD_IDS,
  type BeeKingdom,
  type TimeMachine,
  type KingdomMark,
  type KingdomWorldConfig,
  type PhoneCase,
  type PhoneConnection,
  type PhoneItem,
  type PhoneNotebook,
  type PhoneShell,
  type PhoneThread,
  type SortMessage,
  type Swarm,
  type SwarmAction,
  type FriendGender,
  type UnitV5,
  type WorldId,
} from './unit/unit-v5.ts';
export { kingdomForLevel, kingdomPools, type KingdomPools } from './unit/kingdom-pools.ts';
export { PROBLEM_CODES_V5, type AdviceV5, type ProblemCodeV5, type ProblemV5 } from './unit/problems-v5.ts';
export { checkDraftV5, parseDraftV5, SERVER_FIELDS_V5, type DraftCheckV5 } from './unit/validate-draft-v5.ts';
export {
  adviceOfPhoneCase,
  adviceV5,
  parseUnitV5,
  problemsOfBeeKingdom,
  problemsOfTimeMachine,
  problemsOfPhoneCase,
  problemsOfSwarm,
  problemsV5,
  translationProblemsV5,
  type ParseResultV5,
} from './unit/validate-v5.ts';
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
  UnitViewV5,
  UpdateUnitRequest,
  PublishUnitRequest,
  ValidateUnitRequest,
  ValidateUnitResponse,
  ListUnitsQuery,
  UnitQuery,
  ListUnitsResponse,
  UnitResponse,
  UnitAssignmentSummary,
  UnitView,
} from './api/units.ts';
export {
  GENERATION_AGE_GROUPS,
  GENERATION_LANGS,
  GENERATION_LIMITS,
  type GenerateUnitRequest,
  type GenerateUnitResponse,
  type GenerationAgeGroup,
  type GenerationFailureDetails,
  type GenerationLang,
  type GenerationPolicyProblem,
  type GenerationUsage,
} from './api/generate.ts';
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
