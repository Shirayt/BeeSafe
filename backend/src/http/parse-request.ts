import type { Request } from 'express';
import type { z } from 'zod';
import { ValidationError, type RequestIssue } from '../errors/app-error.ts';

/** The zod schemas of the parts of a request an endpoint takes. A part without a schema is not read */
export interface RequestSchemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}

export type ParsedRequest<S extends RequestSchemas> = {
  [Part in keyof S]: S[Part] extends z.ZodType ? z.output<S[Part]> : never;
};

const PARTS = ['params', 'query', 'body'] as const;

/**
 * Checks the request with the endpoint's schemas, and returns the parts, typed. Controllers call it first. Throws
 * ValidationError (400) with every problem in every part, each at its place (`body.title`, `params.stage`).
 *
 * A function and not a middleware: Express 5 does not let a middleware replace req.query, and a middleware
 * cannot give the controller the types of what it checked.
 */
export function parseRequest<S extends RequestSchemas>(req: Request, schemas: S): ParsedRequest<S> {
  const parsed: Partial<Record<(typeof PARTS)[number], unknown>> = {};
  const issues: RequestIssue[] = [];
  for (const part of PARTS) {
    const schema = schemas[part];
    if (!schema) continue;
    const result = schema.safeParse(req[part]);
    if (result.success) parsed[part] = result.data;
    else
      issues.push(
        ...result.error.issues.map((issue) => ({
          path: [part, ...issue.path.map(String)].join('.'),
          message: issue.message,
        })),
      );
  }
  if (issues.length) throw new ValidationError(issues);
  /* Each part was parsed by its own schema above, so it has that schema's output type */
  return parsed as ParsedRequest<S>;
}
