// Helpers that break a unit on purpose, at a path such as 's2.messages.0.flag'. A broken unit does not fit the
// Unit type, which is the point, so these change it as plain JSON.
import { isRecord } from '../../src/records.ts';

type Container = Record<string, unknown> | unknown[];

function containerAt(root: unknown, keys: string[]): Container {
  let node: unknown = root;
  for (const key of keys)
    node = isRecord(node) || Array.isArray(node) ? (node as Record<string, unknown>)[key] : undefined;
  if (!isRecord(node) && !Array.isArray(node)) throw new Error(`No object or list at "${keys.join('.')}"`);
  return node;
}

function split(path: string): { parent: string[]; last: string } {
  const keys = path.split('.');
  const last = keys.pop();
  if (last === undefined) throw new Error('An empty path');
  return { parent: keys, last };
}

/** Sets the value at path, whatever its type */
export function setAt(root: unknown, path: string, value: unknown): void {
  const { parent, last } = split(path);
  (containerAt(root, parent) as Record<string, unknown>)[last] = value;
}

/** Removes the field at path. In a list it leaves a hole, as `delete list[2]` does */
export function removeAt(root: unknown, path: string): void {
  const { parent, last } = split(path);
  Reflect.deleteProperty(containerAt(root, parent), last);
}
