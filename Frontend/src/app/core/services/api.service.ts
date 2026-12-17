import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { catchError, map, throwError, type Observable } from 'rxjs';
import { z } from 'zod';
import { environment } from '../../../environments/environment';

// The one place that talks to the POD API: it unwraps `{ success: true, payload }`, validates the payload, and
// turns every failure into an ApiError. Domain services call it; components never do.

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

const FailureSchema = z.object({
  success: z.literal(false),
  message: z.string().min(1),
  errors: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});

export const UNREACHABLE_MESSAGE = 'The server could not be reached';
export const UNEXPECTED_RESPONSE_MESSAGE = 'The server sent an unexpected response';

@Injectable({ providedIn: 'root' })
export class ApiService {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = inject(API_BASE_URL);

  /** GETs `path` (relative to the API base, starting with "/") and returns its validated payload. */
  get<T>(path: string, payload: z.ZodType<T>): Observable<T> {
    const envelope = z.object({ success: z.literal(true), payload });
    return this.#http.get<unknown>(`${this.#baseUrl}${path}`).pipe(
      map((body) => {
        const parsed = envelope.safeParse(body);
        if (!parsed.success) throw new ApiError(200, UNEXPECTED_RESPONSE_MESSAGE);
        return parsed.data.payload;
      }),
      catchError((error: unknown) => throwError(() => toApiError(error))),
    );
  }
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) return new ApiError(0, UNEXPECTED_RESPONSE_MESSAGE);
  if (error.status === 0) return new ApiError(0, UNREACHABLE_MESSAGE);
  const failure = FailureSchema.safeParse(error.error);
  return failure.success
    ? new ApiError(error.status, failure.data.message, failure.data.errors ?? [])
    : new ApiError(error.status, UNEXPECTED_RESPONSE_MESSAGE);
}
