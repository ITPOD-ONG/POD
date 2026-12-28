import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { MapStore } from './map-store.service';
import { MapWalkService } from './map-walk.service';
import { MAP_FRAME, TODAY_NODE } from './today-node';

export type JumpDir = 'up' | 'down';
export type JumpCta = Readonly<{ on: boolean; dir: JumpDir }>;

/** Re-check this long after a drawing, once the page has settled (book.js ctaWatch()). */
const SETTLE_MS = 450;

/*
 * The contextual "today's lesson" button (book.js ctaCheck() and ctaWatch()). It shows only when the current lesson
 * (platform and plaque) is outside the usable map viewport, the map's frame between the fixed header and the dock,
 * with the arrow pointing to it. The decision is position based (never scroll direction), runs at most once per frame on scroll
 * and resize, and uses hysteresis: it appears below 45 % visible and hides only past 90 %. Without a current lesson it
 * stays hidden. Provided by the map page, so its state lasts the visit, as W.cta did.
 */
@Injectable()
export class MapJumpService {
  readonly #document = inject(DOCUMENT);
  readonly #walk = inject(MapWalkService);
  readonly #store = inject(MapStore, { optional: true });
  readonly #cta = signal<JumpCta>({ on: false, dir: 'down' });
  #frame = 0;
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();

  readonly cta = this.#cta.asReadonly();

  constructor() {
    const view = this.#document.defaultView;
    const queue = (): void => {
      this.#queue();
    };
    // Captured: the map is scrolled inside its own frame (D-055), and an element's scroll event does not bubble.
    view?.addEventListener('scroll', queue, { passive: true, capture: true });
    view?.addEventListener('resize', queue, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      view?.removeEventListener('scroll', queue, { capture: true });
      view?.removeEventListener('resize', queue);
      if (this.#frame) view?.cancelAnimationFrame(this.#frame);
      for (const timer of this.#timers) clearTimeout(timer);
    });
  }

  /** After a drawing: check now, and again once the page has settled (after a walk under way). */
  watch(): void {
    this.#queue();
    const now = this.#document.defaultView?.performance.now() ?? 0;
    const timer = setTimeout(
      () => {
        this.#timers.delete(timer);
        this.#queue();
      },
      Math.max(0, this.#walk.endsAt - now) + SETTLE_MS,
    );
    this.#timers.add(timer);
  }

  #queue(): void {
    const view = this.#document.defaultView;
    if (!this.#frame && view)
      this.#frame = view.requestAnimationFrame(() => {
        this.#frame = 0;
        this.#check();
      });
  }

  #check(): void {
    const doc = this.#document,
      view = doc.defaultView;
    const wrap = doc.querySelector('.w-world .a-jump');
    if (!wrap?.getClientRects().length || !view) return;
    const node = doc.querySelector(`.w-world .w-mapcard ${TODAY_NODE}`),
      st = this.#cta();
    let on = false,
      dir = st.dir;
    if (node && !this.#store?.travelPaused()) {
      const hud = doc.querySelector('.w-world .a-top'),
        dock = doc.querySelector('.w-world .a-bottom'),
        frame = node.closest(MAP_FRAME)?.getBoundingClientRect();
      // What can be seen of the map: its frame, between the header and the dock.
      const top = Math.max(hud ? hud.getBoundingClientRect().bottom : 0, frame?.top ?? 0),
        bot = Math.min(
          dock ? dock.getBoundingClientRect().top : view.innerHeight,
          frame?.bottom ?? view.innerHeight,
        );
      const r1 = (node.querySelector('.cp-art') ?? node).getBoundingClientRect(),
        lab = node.querySelector('.cp-label'),
        r2 = lab ? lab.getBoundingClientRect() : r1;
      const t0 = Math.min(r1.top, r2.top),
        b0 = Math.max(r1.bottom, r2.bottom),
        f = Math.max(0, Math.min(b0, bot) - Math.max(t0, top)) / Math.max(1, b0 - t0);
      on = st.on ? f < 0.9 : f < 0.45;
      if (on) dir = t0 + b0 < top + bot ? 'up' : 'down';
    }
    if (on !== st.on || dir !== st.dir) this.#cta.set({ on, dir });
  }
}
