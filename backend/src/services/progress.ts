/* Progress: one record per student and game, written once at the end of a game (decision of 8/12).
   Kept in memory for now. The Supabase store (Adi) implements the same interface. */
import type { GameId, GameResult } from '../../../shared/game.ts';

export interface ProgressRecord {
  userId: string;
  unitId: string;
  gameId: GameId;
  result: GameResult;
  at: string;
}

export interface ProgressService {
  save(record: Omit<ProgressRecord, 'at'>): Promise<ProgressRecord>;
  forUser(userId: string): Promise<ProgressRecord[]>;
}

/* The best result of each game is kept: playing again never lowers the stars or the XP */
export function memoryProgress(now = () => new Date()): ProgressService {
  const records = new Map<string, ProgressRecord>();
  return {
    async save(record) {
      const key = `${record.userId}/${record.unitId}/${record.gameId}`;
      const old = records.get(key);
      const best: ProgressRecord = {
        ...record,
        result: old && old.result.xp > record.result.xp ? old.result : record.result,
        at: now().toISOString(),
      };
      records.set(key, best);
      return best;
    },
    async forUser(userId) {
      return [...records.values()].filter((r) => r.userId === userId);
    },
  };
}
