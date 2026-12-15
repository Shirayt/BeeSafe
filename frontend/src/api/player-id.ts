/**
 * The player's ID: a random UUID made once in this browser and kept, sent with every request as X-Player-Id.
 * Until there is login it tells players apart; it is not a password and protects nothing.
 */
export const PLAYER_ID_STORAGE_KEY = 'sqPlayerId';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* When storage is blocked (private browsing, settings) the ID lives as long as the page */
let current: string | undefined;

function read(): string | null {
  try {
    return localStorage.getItem(PLAYER_ID_STORAGE_KEY);
  } catch {
    return null;
  }
}

function store(id: string): void {
  try {
    localStorage.setItem(PLAYER_ID_STORAGE_KEY, id);
  } catch {
    /* Not kept: a new player on the next visit */
  }
}

/** This browser's player ID, made and kept the first time it is asked for */
export function getPlayerId(): string {
  if (current) return current;
  const saved = read();
  current = saved && UUID.test(saved) ? saved.toLowerCase() : crypto.randomUUID();
  if (current !== saved) store(current);
  return current;
}

/** Forgets the ID read into memory, so the next getPlayerId() reads storage again. For tests */
export function resetPlayerIdForTests(): void {
  current = undefined;
}
