import { useSuspenseQuery } from '@tanstack/react-query';
import { lazy, useMemo, type ComponentType, type LazyExoticComponent } from 'react';
import { useParams } from 'react-router';
import { unitQuery } from '../../api/units.ts';
import { useContentLang } from '../../i18n/content-lang.ts';
import { unitsV5Demo } from '../../api/units-mode.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { stagesOfUnitV5 } from '../../content/unit-v5.ts';
import { StageLinesContext, stageLinesOf } from './kit/stage-lines.ts';
import { useBuddyStagePlace } from '../../queenb/buddy/use-buddy.ts';
import { parseStageNumber, stagePageFor, type StagePageId } from './stage-pages.ts';
import type { StagePageProps } from './stage-page-props.ts';

/* Each stage page is its own bundle, loaded when it is first played */
const STAGE_PAGES: Record<StagePageId, LazyExoticComponent<ComponentType<StagePageProps>>> = {
  'phone-investigation': lazy(async () => ({
    default: (await import('./phone-investigation/PhoneInvestigationPage.tsx')).PhoneInvestigationPage,
  })),
  'phone-feed': lazy(async () => ({
    default: (await import('./phone-feed/PhoneFeedPage.tsx')).PhoneFeedPage,
  })),
  'phone-generic': lazy(async () => ({
    default: (await import('./phone-generic/PhoneGenericPage.tsx')).PhoneGenericPage,
  })),
  'bee-kingdom': lazy(async () => ({
    default: (await import('./bee-kingdom/BeeKingdomPage.tsx')).BeeKingdomPage,
  })),
  'time-machine': lazy(async () => ({
    default: (await import('./time-machine/TimeMachinePage.tsx')).TimeMachinePage,
  })),
  swarm: lazy(async () => ({
    default: (await import('./swarm/SwarmPage.tsx')).SwarmPage,
  })),
};

const TIME_MACHINE_STAGE = 3;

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
  const lang = useContentLang();
  const { data } = useSuspenseQuery(unitQuery(unitId, lang));
  const unit = useUnitContent(data);
  // The game and QueenB must read the same stage data.
  const { stages, stageLines } = useMemo(() => {
    const stages = unitsV5Demo() ? stagesOfUnitV5(unit) : data;
    return { stages, stageLines: stageLinesOf(stage, unit, stages) };
  }, [stage, unit, data]);
  useBuddyStagePlace(stage, stageLines, stage !== TIME_MACHINE_STAGE);
  const StagePage = STAGE_PAGES[stagePageFor(stage, unit)];
  const { phoneCase, beeKingdom, timeMachine, swarm } = stages;
  return (
    <StageLinesContext value={stageLines}>
      <StagePage
        unit={unit}
        stage={stage}
        phoneCase={phoneCase}
        beeKingdom={beeKingdom}
        timeMachine={timeMachine}
        swarm={swarm}
      />
    </StageLinesContext>
  );
}
