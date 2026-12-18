import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { MH, MW, RIDX, ROUTE } from '../../../core/domain/map/world-map';
import { nth, type Point } from '../../../core/domain/map/geometry';
import { rd } from '../art/draw-kit';

const SET_OFF_MS = 340,
  ARRIVED_MS = 1400,
  ARRIVE_MS = 1500,
  SCROLL_MS = 80;
/** Where the road crosses the river on the bridge (x in map units). */
const BRIDGE_X = 200;

/*
 * The learner and Podi walking to the next lesson after one is finished (features/marker.js walk() and book.js
 * arrive(), core.js render()): along the road and across the bridge, eased, facing the way they go, then the lesson
 * they reach pops. With reduced motion they are simply there. The page scrolls the new lesson into view meanwhile.
 * Provided by the map page: the jump button waits for the walk to end.
 */
@Injectable()
export class MapWalkService {
  readonly #document = inject(DOCUMENT);
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  /** Each walk's token: a newer walk, or a marker that left the page, stops the one before (W.walkTok). */
  #tok = 0;
  #endsAt = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.#tok++;
      for (const timer of this.#timers) clearTimeout(timer);
    });
  }

  /** When the walk under way ends (performance.now() time), or 0 (W.walkEndsAt). */
  get endsAt(): number {
    return this.#endsAt;
  }

  /**
   * After the drawing that follows a finished lesson: the marker walks from lesson `from` to lesson `to`, its feet
   * on the destination's top face (`lift`), and the current lesson scrolls to the middle of the window.
   */
  travel(el: HTMLElement, from: number, to: number, lift: string, reduced: boolean): void {
    el.style.setProperty('--lift', lift);
    this.#walk(el, from, to, reduced);
    const node = this.#document.querySelector('.cp-current');
    if (node)
      this.#later(SCROLL_MS, () => {
        node.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      });
  }

  #walk(el: HTMLElement, from: number, to: number, red: boolean): void {
    const a = RIDX[from] ?? 0,
      b = RIDX[to] ?? 0;
    let pts: Point[] = ROUTE.slice(Math.min(a, b), Math.max(a, b) + 1);
    if (a > b) pts = pts.reverse();
    const place = ([x, y]: Point): void => {
      el.style.left = `${String(rd((x / MW) * 100))}%`;
      el.style.top = `${String(rd((y / MH) * 100))}%`;
    };
    const last = pts[pts.length - 1];
    if (red || pts.length < 2) {
      if (last) place(last);
      this.#endsAt = 0;
      return;
    }
    const seg: number[] = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p = nth(pts, i),
        q = nth(pts, i + 1);
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      seg.push(l);
      total += l;
    }
    const view = this.#document.defaultView;
    if (!view) return;
    const dur = Math.max(1000, Math.min(3400, (total / 105) * 1000)),
      tok = ++this.#tok,
      t0 = view.performance.now();
    this.#endsAt = t0 + dur;
    el.classList.add('is-walking', 'is-moving', 'is-setting-off');
    this.#later(SET_OFF_MS, () => {
      el.classList.remove('is-setting-off');
    });
    const step = (now: number): void => {
      if (tok !== this.#tok || !el.isConnected) return;
      const k = Math.min(1, (now - t0) / dur),
        e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      let d = e * total,
        i = 0;
      while (i < seg.length - 1 && d > (seg[i] ?? 0)) {
        d -= seg[i] ?? 0;
        i++;
      }
      const s = seg[i] ?? 0,
        f = s ? d / s : 1,
        p0 = nth(pts, i),
        p1 = nth(pts, i + 1);
      place([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
      if (Math.abs(p1[0] - p0[0]) > 4) el.classList.toggle('face-left', p1[0] < p0[0]);
      el.classList.toggle('on-bridge', p0[0] === BRIDGE_X && p1[0] === BRIDGE_X);
      // (The footsteps, sfx.step, arrive with the sounds, slice 9.)
      if (k < 1) view.requestAnimationFrame(step);
      else {
        el.classList.remove('is-walking', 'is-moving', 'on-bridge');
        el.classList.add('is-arrived');
        this.#later(ARRIVED_MS, () => {
          el.classList.remove('is-arrived');
        });
        this.#arrive();
      }
    };
    view.requestAnimationFrame(step);
  }

  /** The lesson reached pops (book.js arrive()). */
  #arrive(): void {
    const n = this.#document.querySelector('.w-mapcard .cp-current');
    if (!n) return;
    n.classList.add('is-arrive');
    this.#later(ARRIVE_MS, () => {
      n.classList.remove('is-arrive');
    });
  }

  #later(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      run();
    }, ms);
    this.#timers.add(timer);
  }
}
