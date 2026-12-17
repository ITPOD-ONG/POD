import { DOCUMENT } from '@angular/common';
import { afterRenderEffect, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Pauses the map's animations while they are scrolled out of view (book.js afterRender): the map card gets
 * is-offscreen, and each region's vignette (.w-vig) gets is-idle while that part of the tall map is off-screen. The
 * stylesheet stops their animations on those classes. Observed again after every redraw of the picture.
 */
@Directive({ selector: '[podMapIdle]' })
export class MapIdleDirective {
  /** The drawn picture: a new one has new vignettes to observe. */
  readonly podMapIdle = input.required<string>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #window = inject(DOCUMENT).defaultView;
  #observer: IntersectionObserver | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.#observer?.disconnect();
    });
    afterRenderEffect({
      read: () => {
        this.podMapIdle();
        this.#observe();
      },
    });
  }

  #observe(): void {
    this.#observer?.disconnect();
    this.#observer = null;
    const window = this.#window;
    if (!window || !('IntersectionObserver' in window)) return;
    const card = this.#host;
    const observer = new window.IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.target === card) card.classList.toggle('is-offscreen', !e.isIntersecting);
          else e.target.classList.toggle('is-idle', !e.isIntersecting);
        }
      },
      { rootMargin: '80px 0px' },
    );
    observer.observe(card);
    for (const vignette of card.querySelectorAll('.w-vig')) observer.observe(vignette);
    this.#observer = observer;
  }
}
