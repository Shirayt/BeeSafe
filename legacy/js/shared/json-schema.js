/* A small JSON Schema checker (draft 2020-12), for the keywords the unit template uses.
   The site has no build step and opens from disk, so it cannot load a library such as Ajv; this file stays small
   by supporting only what js/shared/unit-template.js needs. Like Ajv's strict mode, a keyword it does not know
   throws, so a typo in a schema is never skipped in silence.

   Errors have Ajv's shape: { instancePath, keyword, params, parentSchema }. instancePath is a JSON Pointer
   ('/s2/messages/3'), params says what was wrong (some have extra details, such as the length found), and
   parentSchema is the schema the keyword is in.

   Supported: type (object, array, string, boolean, integer), properties, required, additionalProperties: false,
   items, minItems, maxItems, contains with minContains, maxLength, pattern, enum, const, allOf, if/then.
   One keyword of our own: 'x-substringOf': { words: 'text' } = the text in words must appear in text.
   Annotations, which do not check anything: title, description, examples, default, readOnly, $comment, $schema,
   and the template's own x-maxUsed, x-recommended and x-askClaude. */
window.JsonSchema = (() => {
  'use strict';

  const CHECKS = [
    'type',
    'properties',
    'required',
    'additionalProperties',
    'items',
    'minItems',
    'maxItems',
    'contains',
    'minContains',
    'maxLength',
    'pattern',
    'enum',
    'const',
    'allOf',
    'if',
    'then',
    'x-substringOf',
  ];
  const ANNOTATIONS = [
    'title',
    'description',
    'examples',
    'default',
    'readOnly',
    '$comment',
    '$schema',
    'x-maxUsed',
    'x-recommended',
    'x-askClaude',
  ];
  const KNOWN = new Set([...CHECKS, ...ANNOTATIONS]);

  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  /* characters as people see them: an emoji is one, as in the JSON Schema spec */
  const lengthOf = (text) => [...text].length;
  const pointer = (path, key) => `${path}/${String(key).replace(/~/g, '~0').replace(/\//g, '~1')}`;

  /* the schemas inside a schema */
  function* children(schema) {
    yield* Object.values(schema.properties ?? {});
    if (schema.items) yield schema.items;
    if (schema.contains) yield schema.contains;
    for (const child of schema.allOf ?? []) yield child;
    if (schema.if) yield schema.if;
    if (schema.then) yield schema.then;
  }

  /* Like compiling in Ajv: the whole schema is checked once, before it is used */
  const checked = new WeakSet();
  function assertSupported(schema, where = '#') {
    if (checked.has(schema)) return;
    if (!isObject(schema)) throw new Error(`JsonSchema: ${where} is not a schema`);
    for (const key of Object.keys(schema))
      if (!KNOWN.has(key)) throw new Error(`JsonSchema: unsupported keyword "${key}" at ${where}`);
    if (has(schema, 'additionalProperties') && schema.additionalProperties !== false)
      throw new Error(`JsonSchema: only "additionalProperties": false is supported, at ${where}`);
    for (const child of children(schema)) assertSupported(child, `${where}/…`);
    checked.add(schema);
  }

  const TYPES = {
    object: isObject,
    array: Array.isArray,
    string: (value) => typeof value === 'string',
    boolean: (value) => typeof value === 'boolean',
    integer: Number.isInteger,
  };

  function check(schema, data, path, errors) {
    const report = (keyword, params, at = path) =>
      errors.push({ instancePath: at, keyword, params, parentSchema: schema });
    const passes = (subschema, value) => check(subschema, value, path, []).length === 0;

    /* a value of the wrong type is not checked further: its other errors would only repeat this one */
    if (schema.type && !TYPES[schema.type](data)) {
      report('type', { type: schema.type });
      return errors;
    }
    if (has(schema, 'const') && data !== schema.const) report('const', { allowedValue: schema.const });
    if (schema.enum && !schema.enum.includes(data)) report('enum', { allowedValues: schema.enum });

    if (typeof data === 'string') {
      if (schema.maxLength !== undefined && lengthOf(data) > schema.maxLength)
        report('maxLength', { limit: schema.maxLength, length: lengthOf(data) });
      if (schema.pattern !== undefined && !new RegExp(schema.pattern, 'u').test(data))
        report('pattern', { pattern: schema.pattern });
    }

    if (Array.isArray(data)) {
      if (schema.minItems !== undefined && data.length < schema.minItems)
        report('minItems', { limit: schema.minItems, count: data.length });
      if (schema.maxItems !== undefined && data.length > schema.maxItems)
        report('maxItems', { limit: schema.maxItems, count: data.length });
      /* a for loop and not forEach, which skips the holes in an array such as [a, , c] */
      if (schema.items)
        for (let i = 0; i < data.length; i++) check(schema.items, data[i], pointer(path, i), errors);
      if (schema.contains) {
        const count = data.filter((item) => passes(schema.contains, item)).length,
          minContains = schema.minContains ?? 1;
        if (count < minContains) report('contains', { minContains, count });
      }
    }

    if (isObject(data)) {
      const properties = schema.properties ?? {},
        required = new Set(schema.required ?? []);
      /* in the order the schema lists the fields, so problems come in the order a person reads the unit */
      for (const [name, propertySchema] of Object.entries(properties)) {
        if (has(data, name)) check(propertySchema, data[name], pointer(path, name), errors);
        else if (required.has(name)) report('required', { missingProperty: name });
      }
      for (const name of required)
        if (!has(properties, name) && !has(data, name)) report('required', { missingProperty: name });
      if (schema.additionalProperties === false)
        for (const name of Object.keys(data))
          if (!has(properties, name)) report('additionalProperties', { additionalProperty: name });
      for (const [property, of] of Object.entries(schema['x-substringOf'] ?? {}))
        if (
          typeof data[property] === 'string' &&
          typeof data[of] === 'string' &&
          !data[of].includes(data[property])
        )
          report('x-substringOf', { property, of });
    }

    for (const subschema of schema.allOf ?? []) check(subschema, data, path, errors);
    if (schema.if && schema.then && passes(schema.if, data)) check(schema.then, data, path, errors);
    return errors;
  }

  /** The errors in data, by the schema. An empty list means data fits it */
  function validate(schema, data) {
    assertSupported(schema);
    return check(schema, data, '', []);
  }

  /** A copy of data without the fields that "additionalProperties": false does not allow, like Ajv's
      removeAdditional option. Only follows properties and items */
  function withoutAdditional(schema, data) {
    assertSupported(schema);
    const strip = (node, value) => {
      if (Array.isArray(value) && node.items) value.forEach((item) => strip(node.items, item));
      if (!isObject(value) || !node.properties) return;
      for (const key of Object.keys(value)) {
        if (has(node.properties, key)) strip(node.properties[key], value[key]);
        else if (node.additionalProperties === false) delete value[key];
      }
    };
    const copy = structuredClone(data);
    strip(schema, copy);
    return copy;
  }

  /** Every field, in order: { path, schema, required }. path is like 's1.clues[].title': [] = each item of a list.
      include(schema, name) can leave out a field together with everything inside it */
  function fields(schema, include = () => true) {
    assertSupported(schema);
    const list = [];
    const walk = (node, path) => {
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

  /** The schema of one field, by its path in fields(). undefined if there is no such field */
  const at = (schema, path) => fields(schema).find((field) => field.path === path)?.schema;

  /** An empty value in the shape of the schema: '' for text, the first allowed value, one item in each list.
      include(schema, name) leaves fields out, as in fields() */
  function example(schema, include = () => true) {
    assertSupported(schema);
    const build = (node) => {
      if (has(node, 'const')) return node.const;
      if (node.enum) return node.enum[0];
      if (node.type === 'array') return node.items ? [build(node.items)] : [];
      if (node.type === 'object')
        return Object.fromEntries(
          Object.entries(node.properties ?? {})
            .filter(([name, child]) => include(child, name))
            .map(([name, child]) => [name, build(child)]),
        );
      return { string: '', boolean: true, integer: 0 }[node.type] ?? null;
    };
    return build(schema);
  }

  return { validate, withoutAdditional, fields, at, example };
})();
