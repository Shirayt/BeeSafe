import type { LoginRequest, SessionResponse, SetAddressFormRequest } from '@beesafe/shared';
import { queryOptions, useQueryClient } from '@tanstack/react-query';
import { isApiError, request } from './http.ts';
import { queryKeys } from './query-keys.ts';

export const sessionQuery = () =>
  queryOptions({
    queryKey: queryKeys.session,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await request<SessionResponse>('GET', '/auth/session', { session: true, signal });
      } catch (error) {
        if (isApiError(error, 401)) return null;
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
      await replace(await request<SessionResponse>('POST', '/auth/login', { session: true, body }));
    },
    async logout() {
      await request<undefined>('POST', '/auth/logout', { session: true });
      await replace(null);
    },
    async setAddressForm(body: SetAddressFormRequest) {
      try {
        await replace(await request<SessionResponse>('PUT', '/me/address-form', { session: true, body }));
      } catch (error) {
        if (isApiError(error, 401)) await replace(null);
        throw error;
      }
    },
  };
}
