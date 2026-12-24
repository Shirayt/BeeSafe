import { BEE_NAME_MAX, type Player } from '@beesafe/shared';

/** The bee's name when the player gave her none */
export const DEFAULT_BEE_NAME = 'QueenB';

/** The name the player's bee goes by */
export const beeNameOf = (player: Pick<Player, 'beeName'>) => player.beeName ?? DEFAULT_BEE_NAME;

/** What was typed, as it is saved: trimmed, and an empty name, or QueenB's own, is none */
export function savedBeeName(typed: string): string | null {
  const name = typed.trim().slice(0, BEE_NAME_MAX).trim();
  return name === '' || name === DEFAULT_BEE_NAME ? null : name;
}
