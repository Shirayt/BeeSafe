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
export {
  APPS,
  APP_IDS,
  CALL_DIRECTIONS,
  CATEGORY_IDS,
  CONNECTION_RULES,
  HOURS_IN_DAY,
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
  type FieldKind,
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
  BEE_NAME_MAX,
  BEE_SLOTS,
  WELCOME_STEPS,
  type WelcomeStep,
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
export { DEFAULT_UNIT_ID } from './api/units.ts';

export type { ErrorBody, ErrorCode, RequestIssue } from './api/errors.ts';
export type {
  UnitViewV5,
  UpdateUnitRequest,
  PublishUnitRequest,
  ValidateUnitRequest,
  ValidateUnitResponse,
  ListUnitsQuery,
  UnitQuery,
  UnitAssignmentSummary,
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
export type {
  InsightStage,
  ClassInsightsTotals,
  StageInsight,
  UnitInsight,
  StalledComparison,
  ClassInsightState,
  ClassInsightsResponse,
} from './api/class-insights.ts';
export {
  LESSON_DURATIONS,
  LESSON_REQUEST_MAX,
  LESSON_TEXT_MAX,
  type ClassLessonLang,
  type ClassLessonsQuery,
  type ClassLessonsResponse,
  type ClassLessonSummary,
  type ClassLessonView,
  type CreateClassLessonRequest,
  type EditClassLessonRequest,
  type LessonAvailabilityQuery,
  type LessonAvailabilityResponse,
  type LessonAgeGroup,
  type LessonDuration,
  type LessonSection,
  type LessonSectionType,
  type LessonTextSource,
  type RewriteClassLessonRequest,
} from './api/class-lessons.ts';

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
