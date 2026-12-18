import {
  DEFAULT_UNIT_ID,
  type CreateUnitRequest,
  type ListUnitsQuery,
  type ListUnitsResponse,
  type UnitQuery,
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

/** One unit; a ready-made one in `lang` when it has a translation, else in the language it was written in */
export const getUnit = async (unitId: string, lang: string, signal?: AbortSignal): Promise<UnitView> =>
  (
    await request<UnitResponse>(
      'GET',
      `/units/${segment(unitId)}?${new URLSearchParams({ lang } satisfies UnitQuery).toString()}`,
      { signal },
    )
  ).unit;

export const createUnit = async (unit: CreateUnitRequest['unit']): Promise<UnitView> =>
  (await request<UnitResponse>('POST', '/units', { body: { unit } satisfies CreateUnitRequest })).unit;

/** The units the map shows, in `lang` */
export const unitsQuery = (lang: string) =>
  queryOptions({
    queryKey: queryKeys.units.list(lang),
    staleTime: 0,
    queryFn: ({ signal }) => listUnits(lang, signal),
  });

export const unitQuery = (unitId: string, lang: string) =>
  queryOptions({
    queryKey: queryKeys.units.detail(unitId, lang),
    queryFn: ({ signal }) => getUnit(unitId, lang, signal),
  });

/**
 * The player's current unit: `currentUnitId`, or the default unit when it is null, or when that unit no longer
 * exists (a unit gone with a reset of the data)
 */
export const currentUnitQuery = (currentUnitId: string | null, lang: string) =>
  queryOptions({
    queryKey: queryKeys.units.current(currentUnitId, lang),
    queryFn: async ({ signal }) => {
      if (currentUnitId === null) return getUnit(DEFAULT_UNIT_ID, lang, signal);
      try {
        return await getUnit(currentUnitId, lang, signal);
      } catch (error) {
        if (!isApiError(error, 'unit_not_found')) throw error;
        return getUnit(DEFAULT_UNIT_ID, lang, signal);
      }
    },
  });

export function useCreateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUnit,
    /* The new unit is cached as it is; the lists it joins are fetched again */
    onSuccess: (created) => {
      queryClient.setQueryData(queryKeys.units.detail(created.unit.id, created.unit.lang), created);
      return queryClient.invalidateQueries({ queryKey: queryKeys.units.lists });
    },
  });
}
