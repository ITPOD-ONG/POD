import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import type { ProgressDocument, ProgressScope, SavedProgress } from '../domain/saved-progress';
import { ApiError, ApiService, isRecord, parser } from './api.service';

const isRevision = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** `{ state, revision }`: the saved document (or null) and the number of times it was saved. */
const LoadedSchema = parser<SavedProgress>((value) => {
  if (!isRecord(value)) return undefined;
  const { state, revision } = value;
  return (state === null || isRecord(state)) && isRevision(revision)
    ? { state, revision }
    : undefined;
});
/** `{ revision }`: the document's revision after the save. */
const SavedSchema = parser<number>((value) => {
  const revision = isRecord(value) ? value['revision'] : undefined;
  return isRevision(revision) ? revision : undefined;
});

/** The account's document moved on since this device read it (another device saved): the save was refused. */
export const isStaleSave = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 409;

/** The save may succeed if it is sent again: the server could not be reached, was busy or failed. */
export const isTransientFailure = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500);

/** How long to wait before sending a save again, by the number of attempts that failed. */
export const SAVE_RETRY_MS = [2_000, 5_000, 15_000, 30_000, 60_000] as const;
export const saveRetryDelay = (failures: number): number =>
  SAVE_RETRY_MS[Math.min(Math.max(failures, 1), SAVE_RETRY_MS.length) - 1] ?? 60_000;

/** The shortest time between two checks of whether another device saved (each check is a request). */
export const ACCOUNT_CHECK_MIN_MS = 15_000;

/**
 * The signed-in account's saved progress. The documents come back as they were saved: whoever reads one validates
 * it as carefully as a value from browser storage.
 */
@Injectable({ providedIn: 'root' })
export class ProgressApiService {
  readonly #api = inject(ApiService);

  /** The document saved in `scope` and its revision; `state: null` at revision 0 when nothing is saved there. */
  load(scope: ProgressScope): Observable<SavedProgress> {
    return this.#api.get(`/progress/${scope}`, LoadedSchema);
  }

  /**
   * Replaces the document saved in `scope` and returns its new revision. `baseRevision` is the revision this
   * device last read or saved; when the account's document has moved on, the save fails (`isStaleSave`).
   */
  save(scope: ProgressScope, state: ProgressDocument, baseRevision: number): Observable<number> {
    return this.#api.put(`/progress/${scope}`, SavedSchema, { state, baseRevision });
  }
}
