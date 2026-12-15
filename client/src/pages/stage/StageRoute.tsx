import { useSuspenseQuery } from '@tanstack/react-query';
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { useParams } from 'react-router';
import { unitQuery } from '../../api/units.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { parseStageNumber, stagePageFor, type StagePageId } from './stage-pages.ts';
import type { StagePageProps } from './stage-page-props.ts';

const placeholder = lazy(async () => ({
  default: (await import('./StagePlaceholder.tsx')).StagePlaceholder,
}));

/* Each stage page is its own bundle, loaded when it is first played. Phase 7 gives each its own module */
const STAGE_PAGES: Record<StagePageId, LazyExoticComponent<ComponentType<StagePageProps>>> = {
  'stage-1': lazy(async () => ({
    default: (await import('./stage-1/Stage1Page.tsx')).Stage1Page,
  })),
  'stage-1-feed': lazy(async () => ({
    default: (await import('./stage-1-feed/Stage1FeedPage.tsx')).Stage1FeedPage,
  })),
  'stage-1-generic': lazy(async () => ({
    default: (await import('./stage-1-generic/Stage1GenericPage.tsx')).Stage1GenericPage,
  })),
  'stage-2': lazy(async () => ({
    default: (await import('./stage-2/Stage2Page.tsx')).Stage2Page,
  })),
  'stage-3': placeholder,
  'stage-4': lazy(async () => ({
    default: (await import('./stage-4/Stage4Page.tsx')).Stage4Page,
  })),
  'stage-5': lazy(async () => ({
    default: (await import('./stage-5/Stage5Page.tsx')).Stage5Page,
  })),
};

/**
 * /units/:unitId/stages/:n : the page that plays stage n of the unit. The route's loader has already checked n
 * and loaded the unit, so here both are there
 */
export function StageRoute() {
  const params = useParams();
  const stage = parseStageNumber(params.n);
  const { unitId } = params;
  if (stage === null || unitId === undefined)
    throw new Error('The stage route was reached without its loader');
  const { data } = useSuspenseQuery(unitQuery(unitId));
  const unit = useUnitContent(data);
  const StagePage = STAGE_PAGES[stagePageFor(stage, unit)];
  return <StagePage unit={unit} stage={stage} />;
}
