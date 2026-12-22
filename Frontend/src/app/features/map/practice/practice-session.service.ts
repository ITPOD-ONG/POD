import { computed, inject, Injectable, signal } from '@angular/core';
import type { Subscription } from 'rxjs';
import type { PracticeAction } from '../../../core/domain/practice/run';
import {
  actSession,
  continueSession,
  nextRound,
  startSession,
  summaryOf,
  type PracticeSession,
  type SessionDeps,
} from '../../../core/domain/practice/session';
import type {
  PracticeGameId,
  PracticeLangs,
  PracticeLexicon,
  StepEvent,
} from '../../../core/domain/practice/types';
import type { PracticeIssue } from '../../../core/domain/practice/validate';
import { PRACTICE_CONTENT, PRACTICE_RANDOM } from './practice-content';

/** What the last action did, for the feedback line. `serial` changes with every action, also a repeated one. */
export type PracticeFeedback = Readonly<{
  event: StepEvent;
  reason: string | null;
  serial: number;
}>;

/**
 * One practice session, in memory. Provided by the game layer, so it is created when a game opens and destroyed when
 * it closes: nothing survives a game, and nothing is shared between games.
 *
 * It knows nothing of the map: it holds no XP, streak, reward or progress and has no way to reach them (D-044).
 */
@Injectable()
export class PracticeSessionService {
  readonly #content = inject(PRACTICE_CONTENT);
  readonly #random = inject(PRACTICE_RANDOM);

  readonly #status = signal<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  readonly #session = signal<PracticeSession | null>(null);
  readonly #feedback = signal<PracticeFeedback | null>(null);
  readonly #issues = signal<readonly PracticeIssue[]>([]);
  readonly #lexicon = signal<PracticeLexicon | null>(null);
  #deps: SessionDeps | null = null;
  #loading: Subscription | null = null;
  #serial = 0;

  readonly status = this.#status.asReadonly();
  readonly session = this.#session.asReadonly();
  readonly feedback = this.#feedback.asReadonly();
  /** The word tables of the pack in play. */
  readonly lexicon = this.#lexicon.asReadonly();
  /** What validation reported about the content (shown nowhere; for the tests and the developer console). */
  readonly issues = this.#issues.asReadonly();
  readonly summary = computed(() => {
    const session = this.#session();
    return session?.phase === 'summary' ? summaryOf(session) : null;
  });

  /** Starts a fresh session of one game: level 1, nothing carried over. */
  open(game: PracticeGameId, langs: PracticeLangs): void {
    this.close();
    this.#status.set('loading');
    this.#loading = this.#content.load().subscribe({
      next: ({ pack, issues }) => {
        this.#deps = { pack, langs, random: this.#random };
        this.#issues.set(issues);
        this.#lexicon.set(pack.lexicon);
        this.#session.set(startSession(game, this.#deps));
        this.#status.set('ready');
      },
      error: () => {
        this.#status.set('failed');
      },
    });
  }

  act(action: PracticeAction): void {
    const session = this.#session();
    if (!session || !this.#deps) return;
    const result = actSession(session, action, this.#deps);
    this.#session.set(result.session);
    this.#feedback.set({
      event: result.event,
      reason: result.reason ?? null,
      serial: ++this.#serial,
    });
  }

  /** After a solved round: the next round, or the summary after the tenth. */
  next(): void {
    const session = this.#session();
    if (!session || !this.#deps) return;
    this.#session.set(nextRound(session, this.#deps));
    this.#feedback.set(null);
  }

  /** From the summary: ten more rounds of the same game, at the level reached. */
  more(): void {
    const session = this.#session();
    if (!session || !this.#deps) return;
    this.#session.set(continueSession(session, this.#deps));
    this.#feedback.set(null);
  }

  /** Ends the session and forgets it. */
  close(): void {
    this.#loading?.unsubscribe();
    this.#loading = null;
    this.#deps = null;
    this.#session.set(null);
    this.#feedback.set(null);
    this.#status.set('idle');
  }
}
