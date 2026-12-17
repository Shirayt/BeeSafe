import type { LoginRequest, SessionResponse, SetAddressFormRequest } from '@beesafe/shared';
import { queryOptions, useQueryClient } from '@tanstack/react-query';
import { isApiError, request } from './http.ts';
import { clearPrivateData, announceSessionChange } from './session-boundary.ts';
import { queryKeys } from './query-keys.ts';

export const sessionQuery = () =>
  queryOptions({
    queryKey: queryKeys.session,
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal, client }) => {
      const previous = client.getQueryData<SessionResponse | null>(queryKeys.session);
      try {
        const user = await request<SessionResponse>('GET', '/auth/session', { signal });
        if (previous?.playerId && previous.playerId !== user.playerId) clearPrivateData(client);
        return user;
      } catch (error) {
        if (isApiError(error, 401)) {
          if (previous) clearPrivateData(client);
          return null;
        }
        throw error;
      }
    },
  });

/** Keep credentials out of the mutation cache. Only the public session response belongs in Query. */
export function useSessionActions() {
  const client = useQueryClient();
  async function replace(user: SessionResponse | null) {
    await client.cancelQueries({ queryKey: queryKeys.session });
    client.setQueryData(queryKeys.session, user);
  }
  return {
    async login(body: LoginRequest) {
      const user = await request<SessionResponse>('POST', '/auth/login', { body });
      clearPrivateData(client);
      await replace(user);
      announceSessionChange();
    },
    async logout() {
      try {
        await request<undefined>('POST', '/auth/logout');
      } catch (error) {
        if (!isApiError(error, 401)) throw error;
      }
      clearPrivateData(client);
      await replace(null);
      announceSessionChange();
    },
    async setAddressForm(body: SetAddressFormRequest) {
      try {
        await replace(await request<SessionResponse>('PUT', '/me/address-form', { body }));
      } catch (error) {
        if (isApiError(error, 401)) {
          clearPrivateData(client);
          await replace(null);
        }
        throw error;
      }
    },
  };
}
