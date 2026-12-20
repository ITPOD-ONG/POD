import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import type { ProgressDocument, ProgressScope } from '../domain/saved-progress';
import { ApiService, isRecord, parser } from './api.service';

/** `{ state }`: the saved document, or null. */
const LoadedSchema = parser<{ state: ProgressDocument | null }>((value) => {
  if (!isRecord(value)) return undefined;
  const state = value['state'];
  return state === null || isRecord(state) ? { state } : undefined;
});
const SavedSchema = parser<object>((value) => (isRecord(value) ? value : undefined));

/**
 * The signed-in account's saved progress. The documents come back as they were saved: whoever reads one validates
 * it as carefully as a value from browser storage.
 */
@Injectable({ providedIn: 'root' })
export class ProgressApiService {
  readonly #api = inject(ApiService);

  /** The document saved in `scope`, or null when the account has saved nothing there. */
  load(scope: ProgressScope): Observable<ProgressDocument | null> {
    return this.#api.get(`/progress/${scope}`, LoadedSchema).pipe(map(({ state }) => state));
  }

  /** Replaces the document saved in `scope`. */
  save(scope: ProgressScope, state: ProgressDocument): Observable<void> {
    return this.#api.put(`/progress/${scope}`, SavedSchema, { state }).pipe(map(() => undefined));
  }
}
