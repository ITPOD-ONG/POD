import type { Request, RequestHandler, Response } from 'express';
import type { z } from 'zod';
import { HttpError, type FieldError } from '../utils/httpError.ts';
import { zodFieldErrors } from '../utils/zodErrors.ts';

export type RequestSchemas = Partial<Record<'body' | 'params' | 'query', z.ZodType>>;
export type Validated<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never;
};

const VALIDATED = Symbol('validated');
type WithValidated = Response & { locals: { [VALIDATED]?: unknown } };

/**
 * Validates body, params and query with zod. A failure is a 400 with one error per field; on success the parsed
 * values (defaults applied, unknown keys stripped) are read with `validated(res, schemas)`.
 */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req: Request, res: Response, next) => {
    const errors: FieldError[] = [];
    const parsed: Record<string, unknown> = {};
    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (result.success) parsed[part] = result.data;
      else errors.push(...zodFieldErrors(result.error, part));
    }
    if (errors.length) {
      next(new HttpError(400, 'Validation failed', errors));
      return;
    }
    (res as WithValidated).locals[VALIDATED] = parsed;
    next();
  };
}

/** The values parsed by the validate(schemas) middleware that ran before this handler. */
export function validated<S extends RequestSchemas>(res: Response, _schemas: S): Validated<S> {
  const value = (res as WithValidated).locals[VALIDATED];
  if (!value) throw new Error('validated() called without the validate() middleware');
  return value as Validated<S>;
}
