import { computed, inject, Injectable, signal } from '@angular/core';
import {
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  Router,
} from '@angular/router';
import { AuthService } from './auth.service';

/**
 * When the application's loading screen is shown: from its start until the first page is ready to be seen.
 *
 * That is while the server is asked who is signed in, until the first address has led to a page (its code is
 * loaded meanwhile), and for as long as a page says that it is not ready yet (`hold`): the learning map holds it
 * while its stylesheet and its lessons load. One screen stands over all three, so that nothing flashes between.
 */
@Injectable({ providedIn: 'root' })
export class StartScreenService {
  readonly #auth = inject(AuthService);
  readonly #holds = signal(0);
  readonly #arrived = signal(false);

  /** Whether the loading screen stands over the page. */
  readonly shown = computed(() => this.#auth.checking() || !this.#arrived() || this.#holds() > 0);

  constructor() {
    const events = inject(Router).events.subscribe((event) => {
      // A navigation that a guard redirects, or that a newer one replaces, is followed by another: not an arrival.
      const arrived =
        event instanceof NavigationEnd ||
        event instanceof NavigationError ||
        (event instanceof NavigationCancel &&
          event.code !== NavigationCancellationCode.Redirect &&
          event.code !== NavigationCancellationCode.SupersededByNewNavigation);
      if (!arrived) return;
      this.#arrived.set(true);
      events.unsubscribe();
    });
  }

  /** A page is not ready to be seen. Returns what the page calls once it is; calling it again does nothing. */
  hold(): () => void {
    let held = true;
    this.#holds.update((holds) => holds + 1);
    return () => {
      if (!held) return;
      held = false;
      this.#holds.update((holds) => holds - 1);
    };
  }
}
