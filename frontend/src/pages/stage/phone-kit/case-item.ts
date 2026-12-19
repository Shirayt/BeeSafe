import type { CaseVisual } from '../../../content/types.ts';
import type { AppKind } from './app-icons.tsx';

/** Something in the phone that can be put on the board: evidence, or a distractor that links to nothing */
export interface CaseItem {
  /** Stable: built from where the item is in the story, so a saved board finds it again */
  id: string;
  /** Its key in the story's pairs; '' for a distractor, which links to nothing */
  key: string;
  /** What its card shows: the item's texts, one per line, as the screen shows them */
  text: string;
  /** The day it is from: its own, or the first date in its text */
  date: string;
  /** Where it was found: the app, and the thread, note, profile or photo */
  source: string;
  visual?: CaseVisual | undefined;
}

/** Where an item is from, for the icon of its card: one of the phone's apps */
export type EvidenceKind = AppKind;

/**
 * An app of the phone, as the board knows it: its ID, which is the first part of its items' IDs, and its kind, for its
 * icon and colour. In a story whose apps are the kinds themselves (stranger) the ID is the kind; an app with an ID of
 * its own (a unit's phone: 'feed') gives its kind
 */
export type CaseApp = { id: AppKind; kind?: undefined } | { id: string; kind: AppKind };

function kindOfApp(app: CaseApp): AppKind {
  if (app.kind !== undefined) return app.kind;
  return app.id;
}
const appOf = (id: string, apps: readonly CaseApp[]): CaseApp | undefined => {
  const head = id.slice(0, id.indexOf('/'));
  return apps.find((app) => app.id === head);
};

/** The kind of the item `id`, from the first part of its ID (the app's); undefined for an ID that is not an item's */
export function kindOf(id: string, apps: readonly CaseApp[]): EvidenceKind | undefined {
  const app = appOf(id, apps);
  return app && kindOfApp(app);
}

/** A part of an app that is a place of its own, with its own name: an app's notifications, behind its bell */
export type AppSection = 'notifications';
/* The parts of apps, by the first two parts of an item's ID: Pixo's notifications (pixo/notifications/…) */
const SECTIONS: Readonly<Record<string, AppSection>> = { 'pixo/notifications': 'notifications' };

/** Where an item is in the phone: its app (its ID, and its kind for the icon), and the part of the app when it is in
    one (SECTIONS) */
export interface ItemPlace {
  app: string;
  kind: EvidenceKind;
  section?: AppSection;
}

/** The place of the item `id`, from its ID; undefined for an ID that is not an item's */
export function placeOf(id: string, apps: readonly CaseApp[]): ItemPlace | undefined {
  const app = appOf(id, apps);
  if (!app) return undefined;
  const place = { app: app.id, kind: kindOfApp(app) };
  const section = SECTIONS[id.split('/', 2).join('/')];
  return section ? { ...place, section } : place;
}
