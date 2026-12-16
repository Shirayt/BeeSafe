import type { SchemaNode } from './schema-node.ts';

/** One field of a schema. `path` is like `s1.clues[].title`, where `[]` means each item of a list */
export interface SchemaField {
  path: string;
  schema: SchemaNode;
  required: boolean;
}

/** Decides whether a field, and everything inside it, is included */
export type FieldFilter = (schema: SchemaNode, name: string) => boolean;

const everyField: FieldFilter = () => true;

/** Every field of the schema, in the order it lists them */
export function fields(schema: SchemaNode, include: FieldFilter = everyField): SchemaField[] {
  const list: SchemaField[] = [];
  const walk = (node: SchemaNode, path: string): void => {
    const required = new Set(node.required ?? []);
    for (const [name, child] of Object.entries(node.properties ?? {})) {
      if (!include(child, name)) continue;
      const childPath = path ? `${path}.${name}` : name;
      list.push({ path: childPath, schema: child, required: required.has(name) });
      walk(child, childPath);
    }
    if (node.items) {
      list.push({ path: `${path}[]`, schema: node.items, required: false });
      walk(node.items, `${path}[]`);
    }
  };
  walk(schema, '');
  return list;
}

/** The schema of one field, by its path in fields(), or undefined when there is no such field */
export const at = (schema: SchemaNode, path: string): SchemaNode | undefined =>
  fields(schema).find((field) => field.path === path)?.schema;

/** Like at(), for a field the code relies on: a missing field is a mistake in the schema, so it throws */
export function fieldAt(schema: SchemaNode, path: string): SchemaNode {
  const found = at(schema, path);
  if (!found) throw new Error(`The schema has no field "${path}"`);
  return found;
}

/**
 * An empty value in the shape of the schema: `''` for a text, the first allowed value, one item in each list.
 * `include` leaves fields out, as in fields()
 */
export function example(schema: SchemaNode, include: FieldFilter = everyField): unknown {
  const build = (node: SchemaNode): unknown => {
    if (node.const !== undefined) return node.const;
    if (node.enum) return node.enum[0];
    if (node.type === 'array') return node.items ? [build(node.items)] : [];
    if (node.type === 'object')
      return Object.fromEntries(
        Object.entries(node.properties ?? {})
          .filter(([name, child]) => include(child, name))
          .map(([name, child]) => [name, build(child)]),
      );
    const empty = { string: '', boolean: true, integer: 0 } as const;
    return node.type ? empty[node.type] : null;
  };
  return build(schema);
}
