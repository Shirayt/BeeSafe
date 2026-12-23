/**
 * The repositories: how the services read and save data, one interface per resource. The services depend on these
 * interfaces only, so the storage can change (memory, a JSON file, later Supabase) without changing them.
 *
 * Every implementation keeps these rules, and the contract tests (test/repositories/contracts/) check them:
 * - Every method is async, as a database is.
 * - A record that does not exist is `null`, not an error.
 * - What a method returns is a copy: changing it does not change what is stored, and changing an argument after
 *   the call does not either.
 * - IDs and dates (`id`, `createdAt`, `updatedAt`) are given by the repository, as a database gives them.
 * - Repositories hold no rules (who may do what, best XP wins). Those are the services'.
 */
import type { FeedRepository } from './feed.repository.ts';
import type { EducationRepositories } from './education.ts';
import type { PlayersRepository } from './players.repository.ts';
import type { SessionsRepository } from './sessions.repository.ts';
import type { ScoresRepository } from './scores.repository.ts';
import type { StageStateRepository } from './stage-state.repository.ts';
import type { TopicSignalsRepository } from './topic-signals.repository.ts';

export type { TopicCount, TopicSignal, TopicSignalsRepository } from './topic-signals.repository.ts';
export type { FeedRepository, ReactionId } from './feed.repository.ts';
export type { PlayersRepository } from './players.repository.ts';
export type { ScoreId, ScoresRepository } from './scores.repository.ts';
export type { StageStateId, StageStateRepository } from './stage-state.repository.ts';

/** Repositories shared by the application services. The unit catalog supplies its own storage. */
export interface SharedRepositories extends EducationRepositories {
  sessions: SessionsRepository;
  players: PlayersRepository;
  scores: ScoresRepository;
  stageState: StageStateRepository;
  feed: FeedRepository;
  /** What topics a class's students raise with QueenB: counts only, no text, no student ID */
  topicSignals: TopicSignalsRepository;
}
