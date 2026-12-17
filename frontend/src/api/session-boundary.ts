import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from './query-keys.ts';

export const SESSION_CHANNEL = 'beesafe-session';
export const SESSION_EXPIRED = 'beesafe:session-expired';
export const SESSION_TAB = crypto.randomUUID();
let generation = 0;

/** An old response may finish after logout or account change. */
export const privateDataGeneration = () => generation;

export function notifySessionExpired() {
  window.dispatchEvent(new Event(SESSION_EXPIRED));
}

export function clearPrivateData(client: QueryClient) {
  generation += 1;
  const privateQueries = {
    predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey[0] !== queryKeys.session[0],
  };
  void client.cancelQueries(privateQueries);
  client.removeQueries(privateQueries);
  client.getMutationCache().clear();
  clearBrowserData();
}

export function clearBrowserData() {
  try {
    // Remove browser data left by the anonymous app and React Router scroll restoration.
    // eslint-disable-next-line no-restricted-globals
    localStorage.removeItem('sqPlayerId');
    // eslint-disable-next-line no-restricted-globals
    sessionStorage.removeItem('react-router-scroll-positions');
  } catch {
    // A browser can block storage entirely.
  }
}

export function announceSessionChange() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(SESSION_CHANNEL);
  channel.postMessage(SESSION_TAB);
  channel.close();
}
