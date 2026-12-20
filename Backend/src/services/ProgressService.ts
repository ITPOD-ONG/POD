import type { ProgressRepository } from '../repositories/ProgressRepository.ts';
import type { ProgressDocument, ProgressScope } from '../types/progress.ts';
import { HttpError } from '../utils/httpError.ts';
import { hasVersionMarker } from '../validators/progress.validator.ts';

export const UNKNOWN_FORMAT_MESSAGE = 'The progress is not in a known format';

export type ProgressPayload = { state: ProgressDocument | null };

/**
 * A learner's saved progress. Each account reads and writes only its own documents: the user id always comes from
 * the session, never from the request. The last save wins.
 */
export class ProgressService {
  readonly #repository: Pick<ProgressRepository, 'find' | 'save'>;

  constructor(repository: Pick<ProgressRepository, 'find' | 'save'>) {
    this.#repository = repository;
  }

  /** The saved document, or `state: null` when this account has saved nothing in this scope. */
  async load(userId: string, scope: ProgressScope): Promise<ProgressPayload> {
    return { state: await this.#repository.find(userId, scope) };
  }

  /** Saves the document. 400 when it does not carry the scope's version marker. */
  async save(userId: string, scope: ProgressScope, state: ProgressDocument): Promise<void> {
    if (!hasVersionMarker(scope, state)) throw new HttpError(400, UNKNOWN_FORMAT_MESSAGE);
    await this.#repository.save(userId, scope, state);
  }
}
