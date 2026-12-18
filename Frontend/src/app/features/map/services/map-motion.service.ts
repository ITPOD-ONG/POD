import { DOCUMENT } from '@angular/common';
import { afterNextRender, inject, Injectable, Injector, signal } from '@angular/core';
import { rd } from '../art/draw-kit';
import { DOCK } from '../dock-order';
import { MapStore } from './map-store.service';

/*
 * The world's interface motion (book.js uiMotion()): the yellow "slime" selection of the dock, the side rail and the
 * language switches travels from where it was to its new slot, and a newly selected tab's icon pops in (is-arrive,
 * which lasts until the next change, as a re-render ended it in the prototype). Calm mode and reduced motion skip it.
 *
 * The prototype rebuilt the page on every change, so it measured each selection just before and animated the new
 * one from there. Angular keeps the elements, so change() measures, applies the change, then animates after render.
 */

/** The selections that travel, with their axis. */
const SLIME = [
  ['.a-bottom .nav-slime', 'X'],
  ['.a-sidenav .nav-slime', 'Y'],
  ['.a-top .lang-knob', 'X'],
  ['.a-side .lang-knob', 'X'],
] as const;
type Extents = Partial<Record<(typeof SLIME)[number][0], readonly [number, number]>>;

const rd3 = (n: number) => Math.round(n * 1000) / 1000;

@Injectable()
export class MapMotionService {
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  readonly #store = inject(MapStore);
  readonly #arrive = signal(false);
  readonly #redraws = signal(0);
  /** The dock slot shown by the last world render (W.ui.tab); null before the first one. */
  #shownTab: number | null = null;

  /** The selected tab has just arrived (its icon pops). */
  readonly arrive = this.#arrive.asReadonly();
  /**
   * Counts the changes that redrew the world. The prototype rebuilt the page on each of them and laid out what it
   * measures afresh (the nameplates); Angular keeps the elements, so they follow this count instead.
   */
  readonly redraws = this.#redraws.asReadonly();

  /** The world has been shown (first load or entry): later changes are measured against it. */
  shown(): void {
    this.#shownTab ??= this.#tabSlot();
  }

  /** Applies a change that redraws the world, with its interface motion. */
  change(apply: () => void): void {
    const world = this.#store.screen() === 'world';
    const from = world ? this.#measure() : {};
    this.#store.settleMarker();
    // The prototype rebuilt the page content, so the focus target a tab change made of it lasted until the next drawing.
    this.#document.querySelector('main')?.removeAttribute('tabindex');
    apply();
    this.#store.afterRedraw();
    this.#redraws.update((n) => n + 1);
    if (this.#store.screen() !== 'world') return;
    const slot = this.#tabSlot(),
      still = this.#store.reduced();
    this.#arrive.set(!still && this.#shownTab !== null && this.#shownTab !== slot);
    this.#shownTab = slot;
    if (still) return;
    afterNextRender(
      () => {
        for (const [sel, axis] of SLIME) {
          const el = this.#find(sel),
            start = from[sel];
          if (el && start) this.#travel(el, start, axis);
        }
      },
      { injector: this.#injector },
    );
  }

  #tabSlot(): number {
    return Math.max(0, DOCK.indexOf(this.#store.tab()));
  }

  #find(sel: string): HTMLElement | null {
    const el = this.#document.querySelector<HTMLElement>(`.w-world ${sel}`);
    return el?.getClientRects().length ? el : null;
  }

  /** Where each visible selection is now, mid-flight included. */
  #measure(): Extents {
    const out: Extents = {};
    for (const [sel, axis] of SLIME) {
      const el = this.#find(sel),
        host = el?.parentElement;
      if (!el || !host) continue;
      const r = el.getBoundingClientRect(),
        h = host.getBoundingClientRect();
      out[sel] =
        axis === 'Y' ? [r.top - h.top, r.bottom - h.top] : [r.left - h.left, r.right - h.left];
      if (typeof el.getAnimations === 'function') for (const a of el.getAnimations()) a.cancel();
    }
    return out;
  }

  /**
   * Two edges on separate springs: the leading edge leaves first, the trailing edge follows ~70 ms later and
   * overshoots a touch, so the body stretches while travelling and squashes softly on arrival (book.js slime()).
   */
  #travel(el: HTMLElement, from: readonly [number, number], axis: 'X' | 'Y'): void {
    const host = el.parentElement;
    if (!host || typeof el.animate !== 'function') return;
    const Y = axis === 'Y',
      r = el.getBoundingClientRect(),
      h = host.getBoundingClientRect();
    const A = Y ? r.top - h.top : r.left - h.left,
      B = A + (Y ? r.height : r.width),
      size = B - A;
    let [a, b] = from,
      va = 0,
      vb = 0,
      t = 0;
    if (size < 1 || (Math.abs(a - A) < 1 && Math.abs(b - B) < 1)) return;
    const fwd = A + B > a + b,
      soft = Math.max(0.74, 1 - Math.abs(A + B - a - b) / 1800);
    const kL = 420 * soft,
      kT = 250 * soft,
      cL = 1.56 * Math.sqrt(kL),
      cT = 1.36 * Math.sqrt(kT);
    const delay = 0.07,
      dt = 1 / 240,
      frames: Keyframe[] = [];
    const step = (x: number, v: number, to: number, k: number, c: number): [number, number] => {
      const nv = v + (k * (to - x) - c * v) * dt;
      return [x + nv * dt, nv];
    };
    for (let n = 0; t < 1.1; n++, t += dt) {
      if (fwd) {
        [b, vb] = step(b, vb, B, kL, cL);
        if (t >= delay) [a, va] = step(a, va, A, kT, cT);
      } else {
        [a, va] = step(a, va, A, kL, cL);
        if (t >= delay) [b, vb] = step(b, vb, B, kT, cT);
      }
      if (n % 4 === 0) {
        const lo = Math.min(a, b),
          s = Math.max(Math.abs(b - a), size * 0.8) / size;
        const th = Math.min(1.12, Math.max(0.72, 1 / Math.sqrt(s)));
        frames.push({
          transform: Y
            ? `translateY(${String(rd(lo - A))}px) scale(${String(rd3(th))}, ${String(rd3(s))})`
            : `translateX(${String(rd(lo - A))}px) scale(${String(rd3(s))}, ${String(rd3(th))})`,
        });
      }
      if (
        t > delay + 0.2 &&
        Math.abs(a - A) < 0.8 &&
        Math.abs(b - B) < 0.8 &&
        Math.abs(va) < 15 &&
        Math.abs(vb) < 15
      )
        break;
    }
    frames.push({ transform: 'none' });
    try {
      el.animate(frames, { duration: Math.round(t * 1000) + 17, easing: 'linear' });
    } catch {
      /* decorative */
    }
  }
}
