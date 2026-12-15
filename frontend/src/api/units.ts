import {
  DEFAULT_UNIT_ID,
  type CreateUnitRequest,
  type ListUnitsQuery,
  type ListUnitsResponse,
  type UnitResponse,
  type UnitView,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError, request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

export const listUnits = async (lang: string, signal?: AbortSignal): Promise<UnitView[]> =>
  (
    await request<ListUnitsResponse>(
      'GET',
      `/units?${new URLSearchParams({ lang } satisfies ListUnitsQuery).toString()}`,
      { signal },
    )
  ).units;

export const getUnit = async (unitId: string, signal?: AbortSignal): Promise<UnitView> =>
  (await request<UnitResponse>('GET', `/units/${segment(unitId)}`, { signal })).unit;

export const createUnit = async (unit: CreateUnitRequest['unit']): Promise<UnitView> =>
  (await request<UnitResponse>('POST', '/units', { body: { unit } satisfies CreateUnitRequest })).unit;

/** The units the map shows, in `lang` */
export const unitsQuery = (lang: string) =>
  queryOptions({ queryKey: queryKeys.units.list(lang), queryFn: ({ signal }) => listUnits(lang, signal) });

export const unitQuery = (unitId: string) =>
  queryOptions({
    queryKey: queryKeys.units.detail(unitId),
    queryFn: ({ signal }) => getUnit(unitId, signal),
  });

/**
 * The player's current unit: `currentUnitId`, or the default unit when it is null, or when that unit no longer
 * exists (a unit gone with a reset of the data), as the old site fell back to it
 */
export const currentUnitQuery = (currentUnitId: string | null) =>
  queryOptions({
    queryKey: queryKeys.units.current(currentUnitId),
    queryFn: async ({ signal }) => {
      if (currentUnitId === null) return getUnit(DEFAULT_UNIT_ID, signal);
      try {
        return await getUnit(currentUnitId, signal);
      } catch (error) {
        if (!isApiError(error, 'unit_not_found')) throw error;
        return getUnit(DEFAULT_UNIT_ID, signal);
      }
    },
  });

export function useCreateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUnit,
    /* The new unit is cached as it is; the lists it joins are fetched again */
    onSuccess: (created) => {
      queryClient.setQueryData(queryKeys.units.detail(created.unit.id), created);
      return queryClient.invalidateQueries({ queryKey: queryKeys.units.lists });
    },
  });
}
