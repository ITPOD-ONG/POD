import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { catchError, map, throwError, type Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// The one place that talks to the POD API: it unwraps `{ success: true, payload }`, validates the payload, and
// turns every failure into an ApiError. Domain services call it; components never do.
//
// The API is served from the app's own origin (the dev server proxies /api), so the browser sends the session
// cookie by itself; nothing here handles credentials.
//
// This file loads no validation library: the session check runs before every page, so it stays in the first
// download. A payload is validated by whatever the caller passes: a zod schema (the features, which load lazily) or
// a small hand-written parser (`parser`, for the session and the saved progress).

/** Validates a payload: zod schemas have this shape, and `parser` makes one from a function. */
export type PayloadParser<T> = Readonly<{
  safeParse: (value: unknown) => { success: true; data: T } | { success: false };
}>;

/** A payload parser from a function that returns the value, or undefined when it is not valid. */
export function parser<T>(parse: (value: unknown) => T | undefined): PayloadParser<T> {
  return {
    safeParse: (value) => {
      const data = parse(value);
      return data === undefined ? { success: false } : { success: true, data };
    },
  };
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiUrl,
});

export type FieldError = Readonly<{ path: string; message: string }>;

export class ApiError extends Error {
  /** The HTTP status; 0 when the server could not be reached. */
  readonly status: number;
  readonly errors: readonly FieldError[];

  constructor(status: number, message: string, errors: readonly FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/**
 * The server could not be reached: no answer at all (status 0), or a gateway's answer that it got none (502, 503,
 * 504). The service worker of the production build answers 504 itself when the device has no network.
 */
export const isUnreachable = (error: unknown): boolean =>
  error instanceof ApiError && [0, 502, 503, 504].includes(error.status);

/** The API's failure body: `{ success: false, message, errors? }`. */
function parseFailure(body: unknown): { message: string; errors: FieldError[] } | null {
  if (!isRecord(body) || body['success'] !== false) return null;
  const { message, errors } = body;
  if (typeof message !== 'string' || message === '') return null;
  if (errors === undefined) return { message, errors: [] };
  if (!Array.isArray(errors)) return null;
  const fields: FieldError[] = [];
  for (const error of errors as unknown[]) {
    if (!isRecord(error)) return null;
    const { path, message: text } = error;
    if (typeof path !== 'string' || typeof text !== 'string') return null;
    fields.push({ path, message: text });
  }
  return { message, errors: fields };
}

export const UNREACHABLE_MESSAGE = 'The server could not be reached';
export const UNEXPECTED_RESPONSE_MESSAGE = 'The server sent an unexpected response';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

@Injectable({ providedIn: 'root' })
export class ApiService {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = inject(API_BASE_URL);

  /** GETs `path` (relative to the API base, starting with "/") and returns its validated payload. */
  get<T>(path: string, payload: PayloadParser<T>): Observable<T> {
    return this.#request('GET', path, payload);
  }

  /** POSTs `body` as JSON to `path` and returns the validated payload. */
  post<T>(path: string, payload: PayloadParser<T>, body: unknown = {}): Observable<T> {
    return this.#request('POST', path, payload, body);
  }

  /** PUTs `body` as JSON to `path` and returns the validated payload. */
  put<T>(path: string, payload: PayloadParser<T>, body: unknown): Observable<T> {
    return this.#request('PUT', path, payload, body);
  }

  /** DELETEs `path` and returns the validated payload. */
  delete<T>(path: string, payload: PayloadParser<T>): Observable<T> {
    return this.#request('DELETE', path, payload);
  }

  #request<T>(
    method: Method,
    path: string,
    payload: PayloadParser<T>,
    body?: unknown,
  ): Observable<T> {
    const options = body === undefined ? {} : { body };
    return this.#http.request<unknown>(method, `${this.#baseUrl}${path}`, options).pipe(
      map((response) => {
        const parsed =
          isRecord(response) && response['success'] === true
            ? payload.safeParse(response['payload'])
            : null;
        if (!parsed?.success) throw new ApiError(200, UNEXPECTED_RESPONSE_MESSAGE);
        return parsed.data;
      }),
      catchError((error: unknown) => throwError(() => toApiError(error))),
    );
  }
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) return new ApiError(0, UNEXPECTED_RESPONSE_MESSAGE);
  if (error.status === 0) return new ApiError(0, UNREACHABLE_MESSAGE);
  const failure = parseFailure(error.error);
  return failure
    ? new ApiError(error.status, failure.message, failure.errors)
    : new ApiError(error.status, UNEXPECTED_RESPONSE_MESSAGE);
}
