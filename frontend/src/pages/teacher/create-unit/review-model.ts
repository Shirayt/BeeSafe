import {
  FIXED_STRINGS_V5,
  STAGES,
  type PhoneItem,
  type SortMessage,
  type StageKey,
  type UnitV5,
  type WorldId,
} from '@beesafe/shared';

/** Where a part of the unit is: its keys and list places from the unit's top, as ['s1', 'items', 3, 'text'] */
export type Path = readonly (string | number)[];

/** The part of the unit at `path`, or undefined when the unit does not have it */
export function at(unit: unknown, path: Path): unknown {
  let value: unknown = unit;
  for (const part of path) {
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Record<string | number, unknown>)[part];
  }
  return value;
}

/** A copy of `root` with `value` at `path`; the parts on the way are there already */
export function withValue<T>(root: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const copy = structuredClone(root);
  let parent = copy as Record<string | number, unknown>;
  for (const part of path.slice(0, -1)) parent = parent[part] as Record<string | number, unknown>;
  const last = path.at(-1);
  if (last !== undefined) parent[last] = value;
  return copy;
}

/** How the validator and the old form name a place: its keys and list places with dots */
export const pathName = (path: Path) => path.join('.');

/**
 * A string that is not a text, as the validator says (an ID, a reference, a catalog name, a date): it is not edited,
 * as in the form before this one
 */
export function isFixed(path: Path): boolean {
  const keys = path.filter((part): part is string => typeof part === 'string' && !/^\d+$/.test(part));
  const key = keys.at(-1) ?? '';
  return FIXED_STRINGS_V5.has(key) || FIXED_STRINGS_V5.has(keys.join('.'));
}

/**
 * Every text the teacher can edit under `paths`, each by its place: the fields the editor shows for them (ReviewDrawer's
 * Fields leaves out the same fixed ones). One is edited in its row; more open the editor
 */
export function editableTexts(unit: unknown, paths: readonly Path[]): Path[] {
  const found: Path[] = [];
  const walk = (value: unknown, path: Path) => {
    if (typeof value === 'string') {
      if (!isFixed(path)) found.push(path);
    } else if (Array.isArray(value)) {
      value.forEach((child, i) => {
        walk(child, [...path, i]);
      });
    } else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) walk(child, [...path, key]);
    }
  };
  for (const path of paths) walk(at(unit, path), path);
  return found;
}

/** Whether `path` is `root` or a place inside it */
export function isWithin(path: Path, root: Path): boolean {
  return root.length <= path.length && root.every((part, i) => path[i] === part);
}

/** The stage a place is in, by its first key, or undefined for the unit's own details */
export function stageOf(path: Path): StageKey | undefined {
  return STAGES.find((stage) => stage.key === path[0])?.key;
}

/**
 * What opens for editing when the validator names a place: the message, the item or the list entry it is in, or the
 * part of the stage it is in when it is in none
 */
export function editRootOf(name: string): Path {
  const parts = name.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part));
  const message = parts.findIndex((part, i) => part === 'messages' && typeof parts[i + 1] === 'number');
  if (message >= 0) return parts.slice(0, message + 2);
  const entry = parts.findIndex((part) => typeof part === 'number');
  if (entry >= 0) return parts.slice(0, entry + 1);
  return parts.slice(0, Math.min(2, parts.length));
}

/** A stage 2 message, where it is in the unit: in the common pool, or in one world's own list */
export interface PlacedMessage {
  message: SortMessage;
  path: Path;
  /** The world it is in, when it is in one world's list */
  world?: WorldId;
}

/** Every stage 2 message, in the order of the unit: the common pool first, then each world's own */
export function kingdomMessages(unit: UnitV5): PlacedMessage[] {
  const pool = (unit.s2.messages ?? []).map((message, i) => ({ message, path: ['s2', 'messages', i] }));
  const worlds = (unit.s2.worlds ?? []).flatMap((world, w) =>
    (world.messages ?? []).map((message, i) => ({
      message,
      path: ['s2', 'worlds', w, 'messages', i],
      world: world.world,
    })),
  );
  return [...pool, ...worlds];
}

/** The words an item of the phone shows first, whatever its kind */
export function itemText(item: PhoneItem): string {
  return (
    item.text ??
    item.subject ??
    item.title ??
    item.headline ??
    item.bio ??
    item.about ??
    item.latest ??
    item.detail ??
    item.location ??
    item.site ??
    item.highlight ??
    ''
  );
}

/** Who an item is from: its own sender, or the chat it is in */
export function itemSender(unit: UnitV5, item: PhoneItem): string {
  if (item.from) return item.from;
  return unit.s1.threads?.find((thread) => thread.id === item.threadId)?.name ?? '';
}
