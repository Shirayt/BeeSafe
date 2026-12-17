import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { queryKeys } from '../api/query-keys.ts';
import {
  SESSION_CHANNEL,
  SESSION_EXPIRED,
  SESSION_TAB,
  clearBrowserData,
  clearPrivateData,
} from '../api/session-boundary.ts';

export function SessionBoundary() {
  const client = useQueryClient();
  useEffect(() => {
    clearBrowserData();
    const expire = () => {
      clearPrivateData(client);
      void client.cancelQueries({ queryKey: queryKeys.session });
      client.setQueryData(queryKeys.session, null);
    };
    // Rebuild the document on a change in another tab, including local game and component state.
    const reload = () => {
      clearPrivateData(client);
      window.location.reload();
    };
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(SESSION_CHANNEL);
    if (channel)
      channel.onmessage = (message: MessageEvent<unknown>) => {
        if (message.data !== SESSION_TAB) reload();
      };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) reload();
    };
    window.addEventListener(SESSION_EXPIRED, expire);
    window.addEventListener('pageshow', restore);
    return () => {
      channel?.close();
      window.removeEventListener(SESSION_EXPIRED, expire);
      window.removeEventListener('pageshow', restore);
    };
  }, [client]);
  return null;
}
