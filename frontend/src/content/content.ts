/**
 * The learning content by language: the stories, the characters, the stage texts. The interface texts are in
 * i18n/locales. A section comes whole in the language asked for, or whole in Hebrew when that language has no
 * such section, so a story never mixes two languages. In the test language every text is made pseudo.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ARABIC, DEFAULT_LANG, PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoLocalize } from '../i18n/pseudo.ts';
import { queenb } from './he/queenb.ts';
import { phoneInvestigation } from './he/phone-investigation.ts';
import { phoneFeed } from './he/phone-feed.ts';
import { phoneGeneric } from './he/phone-generic.ts';
import { beeKingdom } from './he/bee-kingdom.ts';
import { swarm } from './he/swarm.ts';
import { timeMachine } from './he/time-machine.ts';
import { createUnit } from './he/create-unit.ts';
import { educatorFeed } from './he/educator-feed.ts';
import { dashboard } from './he/dashboard.ts';
import { stages } from './he/stages.ts';
import { certificate } from './he/certificate.ts';
import * as ar from './ar/index.ts';
import type { ContentSections } from './types.ts';

const CONTENT: Record<string, Partial<ContentSections>> & { [DEFAULT_LANG]: ContentSections } = {
  [DEFAULT_LANG]: {
    stages,
    queenb,
    phoneGeneric,
    phoneFeed,
    phoneInvestigation,
    beeKingdom,
    timeMachine,
    swarm,
    certificate,
    createUnit,
    educatorFeed,
    dashboard,
  },
  /* Arabic: every section but the educator feed's, whose class sign must match the tags of the server's posts,
     which are still Hebrew (backend/content/he/feed-posts.json) */
  [ARABIC]: ar,
};

export interface ContentIn<T> {
  /** The language the content is written in: the one asked for, or Hebrew. For lang and dir on its element */
  lang: string;
  data: T;
}

/** A section in `lang`, or in Hebrew when `lang` does not have it */
export function contentFor<S extends keyof ContentSections>(
  section: S,
  lang: string,
): ContentIn<ContentSections[S]> {
  const own = CONTENT[lang]?.[section];
  if (own) return { lang, data: own };
  const fallback = CONTENT[DEFAULT_LANG][section];
  return {
    lang: lang === PSEUDO_LANG ? PSEUDO_LANG : DEFAULT_LANG,
    data: lang === PSEUDO_LANG ? pseudoLocalize(fallback) : fallback,
  };
}

/** A section in the language of the interface */
export function useContent<S extends keyof ContentSections>(section: S): ContentIn<ContentSections[S]> {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  return useMemo(() => contentFor(section, lang), [section, lang]);
}
