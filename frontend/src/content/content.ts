/**
 * The learning content by language: the stories, the characters, the stage texts. The interface texts are in
 * i18n/locales. A section comes whole in the language asked for, or whole in Hebrew when that language has no
 * such section, so a story never mixes two languages. In the test language every text is made pseudo.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoLocalize } from '../i18n/pseudo.ts';
import { queenb } from './he/queenb.ts';
import { stage1 } from './he/stage-1.ts';
import { stage1Feed } from './he/stage-1-feed.ts';
import { stage1Generic } from './he/stage-1-generic.ts';
import { stage2 } from './he/stage-2.ts';
import { stage4 } from './he/stage-4.ts';
import { stage5 } from './he/stage-5.ts';
import { stages } from './he/stages.ts';
import type { ContentSections } from './types.ts';

const CONTENT: Record<string, Partial<ContentSections>> & { [DEFAULT_LANG]: ContentSections } = {
  [DEFAULT_LANG]: { stages, queenb, stage1Generic, stage1Feed, stage1, stage2, stage4, stage5 },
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
