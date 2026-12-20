import {
  DEFAULT_UNIT_ID,
  type GenerateUnitRequest,
  type GenerateUnitResponse,
  type CreateUnitRequest,
  type ListUnitsQuery,
  type ListUnitsResponse,
  type PublishUnitRequest,
  type UnitQuery,
  type UnitResponse,
  type UnitView,
  type UnitViewV5,
  type UpdateUnitRequest,
  type ValidateUnitRequest,
  type ValidateUnitResponse,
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

/*
 * The version 5 demo's units (docs/phone-catalog.md, step 9d): the same paths, with a whole version 5 document in `unit`.
 * Only a server started with UNITS_V5_DEMO answers these.
 */

/** Generates an unsaved draft for teacher review. */
export const generateUnitV5 = async (
  body: GenerateUnitRequest,
  signal?: AbortSignal,
): Promise<GenerateUnitResponse> => request('POST', '/units/generate', { body, signal });

export const myDraftsV5 = async (signal: AbortSignal): Promise<UnitViewV5[]> => {
  const { units } = await request<{ units: UnitViewV5[] }>('GET', '/units', { signal });
  return units.filter((u) => u.mine && u.status === 'draft' && u.revision);
};

export const validateUnitV5 = async (unit: unknown): Promise<ValidateUnitResponse> =>
  request<ValidateUnitResponse>('POST', '/units/validate', { body: { unit } satisfies ValidateUnitRequest });

/** Saves a new version 5 draft. The server gives it its ID, and the `revision` an edit is made from */
export const createUnitV5 = async (unit: unknown): Promise<UnitViewV5> =>
  (await request<{ unit: UnitViewV5 }>('POST', '/units', { body: { unit } })).unit;

/** Replaces a draft the teacher made, from the `revision` they opened. A 409 `unit_changed` means it was saved since */
export const updateUnitV5 = async (unitId: string, unit: unknown, revision: string): Promise<UnitViewV5> =>
  (
    await request<{ unit: UnitViewV5 }>('PUT', `/units/${segment(unitId)}`, {
      body: { unit, revision } satisfies UpdateUnitRequest,
    })
  ).unit;

/**
 * Publishes a draft the teacher made, from the `revision` they opened, so it can be assigned to their classes (section 20 of
 * docs/phone-catalog.md). It becomes read-only. A 409 `unit_changed` means it was saved since; `unit_published`, that it
 * already is
 */
export const publishUnitV5 = async (unitId: string, revision: string): Promise<UnitViewV5> =>
  (
    await request<{ unit: UnitViewV5 }>('POST', `/units/${segment(unitId)}/publish`, {
      body: { revision } satisfies PublishUnitRequest,
    })
  ).unit;

/** Caches a saved version 5 unit as the unit's page reads it, and refreshes the lists it joins */
function useSavedUnitV5<Variables>(mutationFn: (variables: Variables) => Promise<UnitViewV5>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.units.detail(saved.unit.id, saved.unit.lang), saved);
      return queryClient.invalidateQueries({ queryKey: queryKeys.units.lists });
    },
  });
}

export const useCreateUnitV5 = () => useSavedUnitV5(createUnitV5);

/** Publishing also refreshes the teacher's classes, whose list of units to assign now holds it */
export function usePublishUnitV5() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ unitId, revision }: { unitId: string; revision: string }) =>
      publishUnitV5(unitId, revision),
    onSuccess: async (published) => {
      queryClient.setQueryData(queryKeys.units.detail(published.unit.id, published.unit.lang), published);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.units.lists }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teacherClasses.all }),
      ]);
    },
  });
}

export const useUpdateUnitV5 = () =>
  useSavedUnitV5(({ unitId, unit, revision }: { unitId: string; unit: unknown; revision: string }) =>
    updateUnitV5(unitId, unit, revision),
  );
