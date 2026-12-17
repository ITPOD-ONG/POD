import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../utils/httpError.ts';
import { describeError, type Logger } from '../utils/logger.ts';
import { sendFailure } from '../utils/response.ts';
import { zodFieldErrors } from '../utils/zodErrors.ts';

type Mapped = { status: number; message: string };

// Known PostgreSQL error codes (https://www.postgresql.org/docs/current/errcodes-appendix.html).
const POSTGRES_ERRORS: Readonly<Record<string, Mapped>> = {
  '23505': { status: 409, message: 'The resource already exists' }, // unique_violation
  '23503': { status: 409, message: 'The request conflicts with related data' }, // foreign_key_violation
  '23502': { status: 400, message: 'A required value is missing' }, // not_null_violation
  '23514': { status: 400, message: 'A value is out of range' }, // check_violation
  '22P02': { status: 400, message: 'A value has an invalid format' }, // invalid_text_representation
  '22001': { status: 400, message: 'A value is too long' }, // string_data_right_truncation
  '40001': { status: 503, message: 'The service is busy, please retry' }, // serialization_failure
  '40P01': { status: 503, message: 'The service is busy, please retry' }, // deadlock_detected
  '57P01': { status: 503, message: 'The service is temporarily unavailable' }, // admin_shutdown
};

function codeOf(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

/** Errors that express.json() raises for a bad body. */
function bodyParserError(error: unknown): Mapped | undefined {
  const type = (error as { type?: unknown } | null)?.type;
  if (type === 'entity.too.large') return { status: 413, message: 'The request body is too large' };
  if (type === 'entity.parse.failed')
    return { status: 400, message: 'The request body is not valid JSON' };
  if (type === 'encoding.unsupported' || type === 'charset.unsupported')
    return { status: 415, message: 'The request encoding is not supported' };
  return undefined;
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  sendFailure(res, 404, 'Not found');
};

/** The single error middleware: maps expected errors to safe responses and never leaks internal messages. */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof HttpError) {
      if (error.status >= 500)
        logger.error('http.error', { status: error.status, method: req.method, path: req.path });
      sendFailure(res, error.status, error.message, error.errors);
      return;
    }
    if (error instanceof ZodError) {
      sendFailure(res, 400, 'Validation failed', zodFieldErrors(error));
      return;
    }
    const parser = bodyParserError(error);
    if (parser) {
      sendFailure(res, parser.status, parser.message);
      return;
    }
    const code = codeOf(error);
    const known = code ? POSTGRES_ERRORS[code] : undefined;
    if (known) {
      logger.warn('db.known_error', { code, method: req.method, path: req.path });
      sendFailure(res, known.status, known.message);
      return;
    }
    if (code === 'ECONNREFUSED' || code === '57P03') {
      logger.error('db.unavailable', { code, method: req.method, path: req.path });
      sendFailure(res, 503, 'The service is temporarily unavailable');
      return;
    }
    logger.error('http.unhandled_error', {
      method: req.method,
      path: req.path,
      ...describeError(error),
    });
    sendFailure(res, 500, 'Internal server error');
  };
}
