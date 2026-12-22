import type { ProgressRepository } from '../repositories/ProgressRepository.ts';
import type { ProgressDocument, ProgressScope } from '../types/progress.ts';
import { HttpError } from '../utils/httpError.ts';
import { hasVersionMarker } from '../validators/progress.validator.ts';

export const UNKNOWN_FORMAT_MESSAGE = 'The progress is not in a known format';
export const STALE_PROGRESS_MESSAGE =
  'The progress was saved from another device since it was read';

/** `revision` is 0 while the account has saved nothing in the scope. */
export type ProgressPayload = { state: ProgressDocument | null; revision: number };
export type SavedPayload = { revision: number };

/**
 * A learner's saved progress. Each account reads and writes only its own documents: the user id always comes from
 * the session, never from the request.
 *
 * Every save of a document raises its revision. A device says which revision its copy was read at; a save based
 * on an older one is refused (409), so a device left open with old progress cannot replace what another device
 * saved since (D-040). A save that names no revision replaces the document whatever it is.
 */
export class ProgressService {
  readonly #repository: Pick<ProgressRepository, 'find' | 'save'>;

  constructor(repository: Pick<ProgressRepository, 'find' | 'save'>) {
    this.#repository = repository;
  }

  /** The saved document and its revision, or `state: null` at revision 0 when nothing is saved in this scope. */
  async load(userId: string, scope: ProgressScope): Promise<ProgressPayload> {
    const saved = await this.#repository.find(userId, scope);
    return saved ? { state: saved.state, revision: saved.revision } : { state: null, revision: 0 };
  }

  /**
   * Saves the document and returns its new revision. 400 when it does not carry the scope's version marker; 409
   * when `baseRevision` is given and the account's document is no longer at it.
   */
  async save(
    userId: string,
    scope: ProgressScope,
    state: ProgressDocument,
    baseRevision: number | null = null,
  ): Promise<SavedPayload> {
    if (!hasVersionMarker(scope, state)) throw new HttpError(400, UNKNOWN_FORMAT_MESSAGE);
    const revision = await this.#repository.save(userId, scope, state, baseRevision);
    if (revision === null) throw new HttpError(409, STALE_PROGRESS_MESSAGE);
    return { revision };
  }
}
