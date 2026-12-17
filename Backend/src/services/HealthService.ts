import type { HealthRepository } from '../repositories/HealthRepository.ts';
import { HttpError } from '../utils/httpError.ts';
import { describeError, type Logger } from '../utils/logger.ts';

export type HealthStatus = Readonly<{ status: 'ok'; database: 'up' }>;

export class HealthService {
  readonly #repository: Pick<HealthRepository, 'ping'>;
  readonly #logger: Logger;

  constructor(repository: Pick<HealthRepository, 'ping'>, logger: Logger) {
    this.#repository = repository;
    this.#logger = logger;
  }

  /** The API is healthy only when the database answers. */
  async check(): Promise<HealthStatus> {
    let up = false;
    try {
      up = await this.#repository.ping();
    } catch (error) {
      this.#logger.warn('health.database_unreachable', describeError(error));
    }
    if (!up) throw new HttpError(503, 'The service is temporarily unavailable');
    return { status: 'ok', database: 'up' };
  }
}
