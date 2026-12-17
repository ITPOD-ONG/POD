import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * The text of the shell's route announcer, ported from the Next.js 16.5 app-router announcer the former app had:
 * after a client-side navigation it announces the page title (or the h1 when there is no title), but only when
 * that changed, and never on the first load, which screen readers announce themselves.
 */
@Injectable({ providedIn: 'root' })
export class RouteAnnouncerService {
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  readonly #router = inject(Router);
  readonly #announcement = signal('');
  #previous: string | undefined;

  readonly announcement = this.#announcement.asReadonly();

  /** Starts listening; call once from the shell. */
  connect(destroyRef: DestroyRef): void {
    this.#router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe(() => {
        afterNextRender(
          () => {
            this.#announce();
          },
          { injector: this.#injector },
        );
      });
  }

  #announce(): void {
    const header = this.#document.querySelector('h1');
    const current =
      this.#document.title ||
      (header instanceof HTMLElement ? header.innerText || header.textContent : '');
    if (this.#previous !== undefined && this.#previous !== current) {
      this.#announcement.set(current);
    }
    this.#previous = current;
  }
}
