import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { APP_COLORS, APP_ICONS, type AppKind } from './app-icons.tsx';
import type { PhoneScreen } from './collect-context.ts';

/* The parts every phone of stage 1 is built from: the bar at the top of an app, a button that opens a screen, and
   the home screen's apps and dock. An app is named by its ID: its kind in a story whose apps are the kinds (stranger),
   or an ID of its own in a unit's phone ('feed'), which then gives its kind for the icon */

type Go<A extends string> = (screen: PhoneScreen<A>) => void;

export function AppBar<A extends string>({
  title,
  subtitle,
  back = 'home',
  avatar,
  action,
  go,
}: {
  title: string;
  subtitle?: string | undefined;
  /** The screen "back" goes to: home, or the app's list */
  back?: PhoneScreen<A>['app'];
  /** The profile picture by the title */
  avatar?: ReactNode;
  /** A button of the app at the end of the bar */
  action?: ReactNode;
  go: Go<A>;
}) {
  const { t } = useTranslation();
  return (
    <div className="app-bar">
      <button
        type="button"
        className="back"
        data-go={back}
        aria-label={t('common.back')}
        onClick={() => {
          go({ app: back });
        }}
      >
        ›
      </button>
      {avatar}
      <span>
        <b>{title}</b>
        {subtitle && <small>{subtitle}</small>}
      </span>
      {action}
    </div>
  );
}

/** A button that opens a screen; its data-go and data-arg say which, for the tests */
export function GoButton<A extends string>({
  to,
  go,
  className,
  label,
  app,
  children,
}: {
  to: PhoneScreen<A>;
  go: Go<A>;
  className?: string;
  label?: string;
  /** The app it opens, on the home screen: data-app, which the hint lights up */
  app?: A;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      data-go={to.app}
      data-arg={to.arg ?? ''}
      data-app={app}
      aria-label={label}
      onClick={() => {
        go(to);
      }}
    >
      {children}
    </button>
  );
}

/* The icons come in one after another as the home screen shows, quickly; a tap presses one in a little */
const ICON_IN = { opacity: 0, scale: 0.86 };
const ICON_SHOWN = { opacity: 1, scale: 1 };
const ICON_STEP_S = 0.018;
const ICON_TAP = { scale: 0.9 };

export interface HomeApp<A extends string> {
  id: A;
  name: string;
  badge?: number | undefined;
  /** Its kind, for its icon and colour, when the ID is not a kind */
  kind?: AppKind | undefined;
}

/* An app whose ID is not a kind always gives its kind (PhoneModel does), so the ID is a kind when it does not */
const kindOfApp = <A extends string>({ id, kind }: HomeApp<A>): AppKind => kind ?? (id as unknown as AppKind);

/**
 * The home screen: the apps, four in a row, and the dock under them. Each icon is its app's flat colour (APP_COLORS),
 * the same as on the board's cards. `iconOf` draws an icon of its own (the calendar shows today)
 */
export function HomeApps<A extends string>({
  apps,
  dock,
  go,
  iconOf,
}: {
  apps: readonly HomeApp<A>[];
  dock: readonly A[];
  go: Go<A>;
  iconOf?: (id: A) => ReactNode;
}) {
  const icon = (app: HomeApp<A>, order: number) => (
    <m.span
      className="icon"
      style={{ background: APP_COLORS[kindOfApp(app)] }}
      initial={ICON_IN}
      animate={ICON_SHOWN}
      transition={{ duration: 0.22, ease: 'easeOut', delay: order * ICON_STEP_S }}
      whileTap={ICON_TAP}
    >
      {iconOf ? iconOf(app.id) : APP_ICONS[kindOfApp(app)]}
    </m.span>
  );
  return (
    <div className="home">
      <div className="apps">
        {apps.map((app, order) => (
          <GoButton key={app.id} to={{ app: app.id }} go={go} className="app" app={app.id}>
            {icon(app, order)}
            <span className="app-name">{app.name}</span>
            {app.badge !== undefined && <span className="badge">{app.badge}</span>}
          </GoButton>
        ))}
      </div>
      {dock.length > 0 && (
        <div className="dock">
          {dock.map((id) => {
            const app = apps.find((each) => each.id === id);
            return (
              app && (
                <GoButton key={id} to={{ app: id }} go={go} className="app" label={app.name}>
                  {icon(app, apps.length)}
                </GoButton>
              )
            );
          })}
        </div>
      )}
    </div>
  );
}
