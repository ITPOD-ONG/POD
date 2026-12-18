import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { MH, MW, N, RIDX, ROUTE } from '../../../core/domain/map/world-map';
import { nth, type Point } from '../../../core/domain/map/geometry';
import { rd } from '../art/draw-kit';
import { MapAudioService } from './map-audio.service';

/** The winged form's take-off and landing. */
const LIFT_MS = 520;
/** The victory lap over the town once every lesson is done (companion-growth.js walkD()). */
const LAP: readonly Point[] = [
  [300, 318],
  [214, 250],
  [112, 312],
  [160, 392],
];
const LAP_MS = 5200;
const SET_OFF_MS = 340,
  ARRIVED_MS = 1400,
  ARRIVE_MS = 1500,
  SCROLL_MS = 80;
/** Where the road crosses the river on the bridge (x in map units). */
const BRIDGE_X = 200;
/** At most one footstep sound every 330 ms. */
const STEP_MS = 330;

/*
 * The learner and Podi travelling to the next lesson after one is finished (features/marker.js walk(),
 * companion-growth.js walkD() and flight(), book.js arrive(), core.js render()): they walk along the road and across
 * the bridge, eased, facing the way they go, and the winged form flies them there (with a victory lap over the town
 * once every lesson is done); then the lesson they reach pops. With reduced motion they are simply there. The page
 * scrolls the new lesson into view meanwhile. Provided by the map page: the jump button waits for the travel to end.
 */
export type Travel = Readonly<{
  /** The form of Podi the learner has seen (the winged form, 5, flies). */
  stage: number;
  /** Every lesson is done (a move onto the same lesson is the victory lap). */
  allDone: boolean;
  reduced: boolean;
}>;
@Injectable()
export class MapWalkService {
  readonly #document = inject(DOCUMENT);
  readonly #audio = inject(MapAudioService, { optional: true });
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
  travel(el: HTMLElement, from: number, to: number, lift: string, how: Travel): void {
    this.move(el, from, to, lift, how);
    const reduced = how.reduced;
    const node = this.#document.querySelector('.cp-current');
    if (node)
      this.#later(SCROLL_MS, () => {
        node.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      });
  }

  /** The marker moves from lesson `from` to lesson `to` in Podi's way: walking, or flying in the winged form. */
  move(
    el: HTMLElement,
    from: number,
    to: number,
    lift: string,
    { stage, allDone, reduced }: Travel,
  ): void {
    el.style.setProperty('--lift', lift);
    if (stage === 5 && !reduced) {
      const a = N[from],
        b = N[to];
      if (a && b && from === to && allDone) {
        this.#flight(el, [b, ...LAP, b], LAP_MS);
        return;
      }
      if (a && b && from !== to) {
        this.#flight(el, [a, b]);
        return;
      }
    }
    this.#walk(el, from, to, reduced);
  }

  #place(el: HTMLElement, [x, y]: Point): void {
    el.style.left = `${String(rd((x / MW) * 100))}%`;
    el.style.top = `${String(rd((y / MH) * 100))}%`;
  }

  /** The winged form flies: a take-off, the flight eased along the points, a landing (companion-growth.js flight()). */
  #flight(el: HTMLElement, pts: readonly Point[], fixed?: number): void {
    const view = this.#document.defaultView;
    if (!view) return;
    const seg: number[] = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p = nth(pts, i),
        q = nth(pts, i + 1);
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      seg.push(l);
      total += l;
    }
    const lift = LIFT_MS,
      dur = fixed ?? Math.max(1500, Math.min(3200, (total / 120) * 1000)) + lift,
      tok = ++this.#tok,
      t0 = view.performance.now();
    this.#endsAt = t0 + dur + lift;
    el.classList.add('is-walking', 'is-moving', 'is-flying', 'is-setting-off');
    this.#later(SET_OFF_MS, () => {
      el.classList.remove('is-setting-off');
    });
    this.#audio?.sfx('cine.air'); // the wings
    const step = (now: number): void => {
      if (tok !== this.#tok || !el.isConnected) return;
      const raw = Math.max(0, (now - t0 - lift * 0.6) / (dur - lift)),
        k = Math.min(1, raw),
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
      this.#place(el, [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
      if (Math.abs(p1[0] - p0[0]) > 4) el.classList.toggle('face-left', p1[0] < p0[0]);
      if (k < 1) view.requestAnimationFrame(step);
      else {
        el.classList.remove('is-flying');
        el.classList.add('is-landing');
        this.#later(lift, () => {
          el.classList.remove('is-walking', 'is-moving', 'is-landing');
          el.classList.add('is-arrived');
          this.#later(ARRIVED_MS, () => {
            el.classList.remove('is-arrived');
          });
          this.#arrive();
        });
      }
    };
    view.requestAnimationFrame(step);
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
    let lastStep = 0;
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
      // Footsteps, on wood across the bridge.
      if (k < 0.96 && now - lastStep > STEP_MS) {
        lastStep = now;
        this.#audio?.sfx('sfx.step', { wood: p0[0] === BRIDGE_X && p1[0] === BRIDGE_X });
      }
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
