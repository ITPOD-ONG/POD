import { Location } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { isPracticeGameId, type PracticeGameId } from '../../../core/domain/practice/types';

export const PRACTICE_PARAM = 'practice';

/**
 * Which game is open, kept in the address (`/ro-zero/practice?practice=<game>`) so the browser's Back button closes a
 * game and returns to the hub like any other step back. Opening a game adds a history entry; closing it goes back over
 * that entry. The map page stays in place throughout: only the query changes.
 *
 * A game in the address when the page loads (a reload, a pasted link) is not reopened: a session lives in memory and
 * is gone, so the parameter is removed and the learner lands on the tab the address names, the hub.
 */
@Injectable()
export class PracticeRouteService {
  readonly #router = inject(Router);
  readonly #location = inject(Location);
  readonly #game = signal<PracticeGameId | null>(null);
  /** Whether the open game's history entry was added during this visit (so Back leads to the hub). */
  #pushed = false;

  readonly game = this.#game.asReadonly();

  constructor() {
    // The page is created while the navigation that leads to it is still running: its address is read when it ends.
    let arriving = this.#router.currentNavigation() !== null;
    if (!arriving && this.#has()) this.#strip();
    const events = this.#router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      if (arriving) {
        arriving = false;
        if (this.#has()) {
          this.#strip();
          return;
        }
      }
      const game = this.#read();
      if (game === null) this.#pushed = false;
      this.#game.set(game);
    });
    inject(DestroyRef).onDestroy(() => {
      events.unsubscribe();
    });
  }

  open(game: PracticeGameId): void {
    if (this.#game() !== null) return;
    this.#pushed = true;
    void this.#router.navigate([], {
      queryParams: { [PRACTICE_PARAM]: game },
      queryParamsHandling: 'merge',
    });
  }

  close(): void {
    if (this.#game() === null) return;
    if (this.#pushed) {
      this.#location.back();
      return;
    }
    // Reached by the browser's Forward button: there is no entry of this visit to go back over.
    this.#strip();
  }

  #has(): boolean {
    return this.#router.parseUrl(this.#router.url).queryParamMap.has(PRACTICE_PARAM);
  }

  #strip(): void {
    void this.#router.navigate([], {
      queryParams: { [PRACTICE_PARAM]: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  #read(): PracticeGameId | null {
    const value = this.#router.parseUrl(this.#router.url).queryParamMap.get(PRACTICE_PARAM);
    return isPracticeGameId(value) ? value : null;
  }
}
