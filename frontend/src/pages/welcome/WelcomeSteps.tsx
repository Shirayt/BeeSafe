import type { AddressForm, BeeSlot } from '@beesafe/shared';
import { useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BeeNameInput } from '../../components/BeeNameInput.tsx';
import {
  BoltIcon,
  CheckIcon,
  CombsIcon,
  DiceIcon,
  GlobeIcon,
  HiveIcon,
  SpeechIcon,
} from '../../components/icons.tsx';
import { ADDRESS_FORMS } from '../../i18n/address.ts';
import { keepLang } from '../../i18n/choose-lang.ts';
import { DEFAULT_LANG, STUDENT_LANGS } from '../../i18n/languages.ts';
import { itemNameKey, type FullLook } from '../../queenb/items.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import type { BeeStats } from '../../queenb/unlock.ts';
import { DRESS_TABS, openItems, TAB_SLOTS, TILES, type DressTab, type Tile } from './welcome-items.ts';

const Tick = () => (
  <span className="tick" aria-hidden="true">
    <CheckIcon />
  </span>
);

/** One choice among cards: a radio button over the whole card */
function Choice({
  name,
  checked,
  onChange,
  lang,
  main,
  sub,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  lang?: string;
  main: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <label className="choice" lang={lang}>
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      <span className="choice-main">{main}</span>
      {sub !== undefined && <span className="choice-sub">{sub}</span>}
      <Tick />
    </label>
  );
}

/** Step 1: the language QueenB speaks, which is the site's language. It changes at once, and is kept */
export function LanguageStep() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  return (
    <div role="radiogroup" aria-label={t('welcome.language.label')} className="choices">
      {STUDENT_LANGS.map((option) => (
        <Choice
          key={option}
          name="language"
          lang={option}
          checked={lang === option}
          main={t(`login.${option}`)}
          onChange={() => {
            keepLang(option);
            void i18n.changeLanguage(option);
          }}
        />
      ))}
    </div>
  );
}

/** Step 2: how QueenB speaks to the student, with an example of each */
export function AddressStep({
  form,
  onChange,
}: {
  form: AddressForm | null;
  onChange: (form: AddressForm) => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t('account.address')} className="choices">
      {ADDRESS_FORMS.map((option) => (
        <Choice
          key={option}
          name="address"
          checked={form === option}
          main={t(`account.form.${option}`)}
          sub={t(`account.example.${option}`)}
          onChange={() => {
            onChange(option);
          }}
        />
      ))}
    </div>
  );
}

/**
 * Step 3: dressing QueenB, in three tabs, while she shows each choice. A choice pressed again is taken off. The
 * items are the ones open now; the closet opens more with XP
 */
export function DressStep({
  look,
  tab,
  stats,
  allOpen,
  onTab,
  onChoose,
  onRandom,
  onSkip,
}: {
  look: FullLook;
  tab: DressTab;
  stats: BeeStats;
  allOpen: boolean;
  onTab: (tab: DressTab) => void;
  onChoose: (slot: BeeSlot, id: string) => void;
  onRandom: () => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const tabsRef = useRef<HTMLDivElement>(null);
  /* The tabs as one stop of Tab, and the arrows between them, in the page's direction */
  const moveTab = (event: KeyboardEvent<HTMLButtonElement>) => {
    const steps: Record<string, number | undefined> = { ArrowRight: 1, ArrowLeft: -1, Home: 0, End: 0 };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const index = DRESS_TABS.indexOf(tab);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? DRESS_TABS.length - 1
          : (index + (rtl ? -step : step) + DRESS_TABS.length) % DRESS_TABS.length;
    const chosen = DRESS_TABS[next] ?? 'color';
    onTab(chosen);
    tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${chosen}"]`)?.focus();
  };
  const current: Record<BeeSlot, string> = look;
  return (
    <>
      <div ref={tabsRef} role="tablist" aria-label={t('welcome.dress.tabs')} className="tabs">
        {DRESS_TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            className="tab"
            data-tab={name}
            id={`${id}-${name}`}
            aria-selected={tab === name}
            aria-controls={`${id}-panel`}
            tabIndex={tab === name ? 0 : -1}
            onKeyDown={moveTab}
            onClick={() => {
              onTab(name);
            }}
          >
            {t(`welcome.dress.${name}`)}
          </button>
        ))}
      </div>
      <div className="dress-tools">
        <button type="button" className="text-btn" onClick={onRandom}>
          <DiceIcon />
          <span aria-hidden="true">{t('welcome.dress.random')}</span>
          <span className="vh">{t('welcome.dress.randomLabel')}</span>
        </button>
        <button type="button" className="text-btn" onClick={onSkip}>
          {t('welcome.dress.skip')}
        </button>
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`}>
        {tab === 'color' ? (
          <ul className="swatches">
            {openItems('color', stats, allOpen).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="swatch"
                  aria-pressed={look.color === item.id}
                  style={
                    {
                      '--swatch': item.gradient ? `linear-gradient(${item.gradient.join(', ')})` : item.color,
                    } as CSSProperties
                  }
                  onClick={() => {
                    onChoose('color', item.id);
                  }}
                >
                  <span className="swatch-hex" aria-hidden="true" />
                  {t(itemNameKey('color', item.id))}
                  <Tick />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="items">
            {TAB_SLOTS[tab].flatMap((slot) =>
              openItems(slot, stats, allOpen)
                .filter((item) => item.id !== 'none')
                .map((item) => (
                  <li key={`${slot}-${item.id}`}>
                    <button
                      type="button"
                      className="item"
                      aria-pressed={current[slot] === item.id}
                      onClick={() => {
                        onChoose(slot, current[slot] === item.id ? 'none' : item.id);
                      }}
                    >
                      <span className="item-bee">
                        <QueenB look={{ ...look, [slot]: item.id }} still decorative />
                      </span>
                      {t(itemNameKey(slot, item.id))}
                      <Tick />
                    </button>
                  </li>
                )),
            )}
          </ul>
        )}
      </div>
      <p className="dress-hint">{t('welcome.dress.more')}</p>
    </>
  );
}

const TILE_ICONS: Record<Tile, ReactNode> = {
  units: <CombsIcon />,
  xp: <BoltIcon />,
  closet: <HiveIcon />,
  help: <SpeechIcon />,
};

/** Step 4: what BeeSafe is, as four cells. Pressing one, QueenB tells about it; the ones heard keep a tick */
export function DiscoverStep({
  tile,
  heard,
  onTile,
}: {
  tile: Tile | null;
  heard: ReadonlySet<Tile>;
  onTile: (tile: Tile) => void;
}) {
  const { t } = useTranslation();
  return (
    <ul className="tiles" aria-label={t('welcome.discover.label')}>
      {TILES.map((name) => (
        <li key={name}>
          <button
            type="button"
            className={heard.has(name) ? 'tile is-heard' : 'tile'}
            aria-pressed={tile === name}
            onClick={() => {
              onTile(name);
            }}
          >
            <span className="tile-hex" aria-hidden="true">
              {TILE_ICONS[name]}
            </span>
            {t(`welcome.discover.${name}.title`)}
            <Tick />
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Step 5: what was chosen, under QueenB's joy, and for a student the name she gives her bee (`name`), saved with the
 * end of the welcome. Left empty, she stays QueenB
 */
export function ReadyStep({
  form,
  name,
  onName,
}: {
  form: AddressForm;
  name?: string;
  onName?: (name: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  const language = STUDENT_LANGS.find((option) => option === lang);
  const nameId = useId();
  const list = (
    <ul className="ready">
      {language && (
        <li lang={language}>
          <GlobeIcon />
          {t(`login.${language}`)}
        </li>
      )}
      <li>
        <SpeechIcon />
        {t(`account.form.${form}`)}
      </li>
    </ul>
  );
  if (name === undefined || !onName) return list;
  return (
    <div className="ready-name">
      <label htmlFor={nameId}>{t(`welcome.name.label.${form}`)}</label>
      <BeeNameInput id={nameId} value={name} describedBy={`${nameId}-hint`} onChange={onName} />
      <span id={`${nameId}-hint`} className="bee-name-hint">
        {t('welcome.name.hint')}
      </span>
      {list}
    </div>
  );
}
