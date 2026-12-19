import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import type { LessonStatus } from '../../../core/domain/map/map-progress';
import type { Point } from '../../../core/domain/map/geometry';
import { GATE, HAY, LAMPS, MW, NEST, POPLARS } from '../../../core/domain/map/world-map';
import { coreIcon } from '../art/core-icons';
import { rd } from '../art/draw-kit';
import { plateAt, plateSVG, plNumX, PL_TOP, type PlateSide } from '../art/nameplates';
import { MapStore } from './map-store.service';
import { MAP_WORLD } from './map-world';

/*
 * Smart plaque placement (the prototype's features/nameplates.js placePlates() and plates()), verbatim. Every plaque
 * is a callout attached to its checkpoint. After layout it measures what is drawn around each checkpoint and picks,
 * per plaque, the anchor that hides the least valuable content:
 *   sides   r / l   (beside the checkpoint), slid up or down
 *   stacked t / b   (above or below, for narrow spots), slid left or right
 * Each candidate is scored as preference + Σ (overlap area × tier weight) + fixed penalties for any touch of a
 * must-avoid object. Tiers:
 *   must    other checkpoints, the learner and Podi (at their destination), chests, region ribbons, lock tags, map
 *           controls, other plaques, the map edge (hard)
 *   high    houses, bakery, well, mill, hives, bell tower, fountain, market, bridge, barn, gate, nest, festive tree,
 *           snowman, the tappable centre of landmark hotspots
 *   folk    villagers (they wander, so a little below landmarks)
 *   medium  trees, poplars, haystacks, lamps, animals and small props, the route itself (sampled points)
 * Plaques are solved jointly: the current lesson first, then a few passes so neighbours settle around each other.
 * Pure layout: it reads rects, writes data-pl and two custom properties, draws the plaques and places the numbers.
 */

type Box = { l: number; t: number; r: number; b: number; own?: Element };
type Obstacle = Readonly<{ r: Box; w: number; hit: number }>;
type Candidate = Readonly<{ side: PlateSide; dx: number; dy: number; pref: number; r: Box }>;
type Item = {
  cp: HTMLElement;
  w: number;
  h: number;
  cand: Candidate[];
  pick: Candidate | null;
  cur: boolean;
};
type Dims = readonly [cp: HTMLElement, label: HTMLElement, w: number, h: number];

// The lessons' stones (Phase 8) are never covered by a plaque.
const PL_MUST = '.w-ribbon, .w-locktag, .map-nodes .st, .map-nodes .st-art',
  PL_UI = '.w-timebtn, .w-wxpill, .w-soundbtn';
const PL_HIGH =
  '[id^="h-"], #b-bakery, #b-well, #r-mill, #b-hives, #b-crow, #r-bell, #b-fountain, #b-market, .w-xmas, .w-snowman';
// Villagers wander (their spots change with time and weather), so they rank between landmarks and props.
const PL_FOLK = '.map-art g.f';
const PL_MED =
  '.w-tree,.map-art [class^="a-"]:not([class^="a-"] [class^="a-"]), .map-art [class^="p-"]:not([class^="p-"] [class^="p-"])';
type StaticProp = readonly [x0: number, y0: number, x1: number, y1: number, tier: 'h' | 'm'];
/**
 * Static props without their own group, in map units [x0, y0, x1, y1, tier] (drawn from the same constants as the
 * art), moved with their ground line in the visit's world space (`dy`).
 */
const plStatic = (dy: (y: number) => number): StaticProp[] =>
  (
    [
      [GATE[0] - 14, GATE[1] - 26, GATE[0] + 14, GATE[1] + 2, 'h'],
      [NEST[0] - 12, NEST[1] - 44, NEST[0] + 12, NEST[1] + 2, 'h'],
      [176, 440, 224, 572, 'h'], // the bridge
      [146, 842, 188, 876, 'h'], // barn
      [322, 1168, 346, 1186, 'h'], // kennel
      [300, 1142, 350, 1162, 'm'], // laundry line
      [72, 306, 96, 326, 'h'], // notice board
      [212, 276, 240, 288, 'm'], // bench
      [126, 560, 156, 578, 'm'], // pier
      [44, 1334, 72, 1348, 'm'], // woodpile
    ] as StaticProp[]
  )
    .concat(
      HAY.map(([x, y]): StaticProp => [x - 12, y - 22, x + 12, y + 2, 'm']),
      POPLARS.map(([x, y]): StaticProp => [x - 6, y - 34, x + 6, y + 2, 'm']),
      LAMPS.map(([x, y]): StaticProp => [x - 3, y - 14, x + 3, y + 7, 'm']),
    )
    .map((r): StaticProp => {
      const d = dy(r[3]);
      return d ? [r[0], r[1] + d, r[2], r[3] + d, r[4]] : r;
    });

/** The map's display font (game-ui.css): the labels are measured in it. */
const DISPLAY_FONT = 'POD Baloo';
const RESIZE_MS = 180,
  FONTS_MS = 60;

/** A chapter under way on the learning path (cp-open) wears the current lesson's plaque. */
const stateOf = (cp: Element): LessonStatus =>
  cp.classList.contains('cp-current') || cp.classList.contains('cp-open')
    ? 'current'
    : cp.classList.contains('cp-done')
      ? 'done'
      : 'locked';

/**
 * The nameplates of the map card on show (features/nameplates.js create()). The map card's NameplatesDirective solves
 * them after each drawing; the service also re-solves them, layout only, when the map's width changes (rotation,
 * window resize) and once the bundled display font has loaded, so a label that grew with the font never leaves its
 * badge or number behind. Provided by the map page: its listeners last the visit, as the prototype's start() did.
 */
@Injectable()
export class MapPlatesService {
  readonly #document = inject(DOCUMENT);
  readonly #ws = inject(MAP_WORLD);
  /** Where the learner will stand, in world units, when it is not the current checkpoint (a stone). */
  #dest: Point | null = null;
  #card: HTMLElement | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #width = 0;
  #current = 0;
  #fontWait = false;
  /**
   * In the prototype the display font started loading with its first drawing, so a visit that opened on the map
   * always ended with a re-measure when the font arrived (loadingdone). Here the font can arrive before the map is
   * first drawn; that first drawing then re-measures as if it had just arrived.
   */
  #firstOnMap = inject(MapStore, { optional: true })?.screen() === 'world';
  #awaitFont: () => void = () => undefined;
  #fontArrived: () => void = () => undefined;

  constructor() {
    const view = this.#document.defaultView;
    const onResize = (): void => {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => {
        const m = this.#card?.querySelector('.map'),
          w = m ? Math.round(m.getBoundingClientRect().width) : 0;
        if (w && w !== this.#width) {
          this.#width = w;
          this.#plates(false);
        }
      }, RESIZE_MS);
    };
    view?.addEventListener('resize', onResize);
    const fonts = this.#document.fonts as FontFaceSet | undefined;
    let alive = true;
    const remeasure = (): void => {
      if (alive && this.#card?.querySelector('.map-nodes .cp')) this.#plates(false);
    };
    // The prototype re-measured when document.fonts.ready resolved, which it registered before its first drawing:
    // WebKit resolved it once the display font had loaded, Chromium at once (and then fired loadingdone, below). The
    // map's stylesheet arrives later here, where ready may already have resolved, so a drawing that finds the display
    // font not yet loaded waits for that font face itself.
    this.#awaitFont = () => {
      const face = fonts && [...fonts].find((f) => f.family.replace(/["']/g, '') === DISPLAY_FONT);
      // WebKit reports the face as 'error' while it is still loading; its loaded promise settles either way.
      if (this.#fontWait || !face || face.status === 'loaded') return;
      this.#fontWait = true;
      const done = (): void => {
        this.#fontWait = false;
        remeasure();
      };
      face.loaded.then(done, done);
    };
    this.#fontArrived = () => {
      const face = fonts && [...fonts].find((f) => f.family.replace(/["']/g, '') === DISPLAY_FONT);
      if (face?.status === 'loaded') onLoaded();
    };
    const onLoaded = (): void => {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(remeasure, FONTS_MS);
    };
    fonts?.addEventListener('loadingdone', onLoaded);
    inject(DestroyRef).onDestroy(() => {
      alive = false;
      clearTimeout(this.#timer);
      view?.removeEventListener('resize', onResize);
      fonts?.removeEventListener('loadingdone', onLoaded);
    });
  }

  /**
   * After a drawing of `card`: the plaques afresh. `current` is the current lesson's index (the learner and Podi will
   * stand on it).
   */
  solve(card: HTMLElement, current: number, dest: Point | null = null): void {
    this.#card = card;
    this.#current = current;
    this.#dest = dest;
    this.#plates(true);
    if (this.#firstOnMap) {
      this.#firstOnMap = false;
      this.#fontArrived();
    }
    this.#awaitFont();
  }

  /** The map card has left the page. */
  detach(card: HTMLElement): void {
    if (this.#card === card) this.#card = null;
  }

  /**
   * Reads every label size first, then draws (one forced layout, no read/write thrash). After a drawing (`fresh`),
   * the labels are as the prototype's re-render left them: the authored first guess and unplaced numbers.
   */
  #plates(fresh: boolean): void {
    const card = this.#card;
    if (!card) return;
    const cps = [...card.querySelectorAll<HTMLElement>('.map-nodes .cp')];
    for (const cp of cps) {
      cp.querySelectorAll(':scope .cp-label > :is(.cp-glass, .cp-plate, .cp-shine)').forEach(
        (e) => {
          e.remove();
        },
      );
      if (fresh) {
        const [side, dx, dy] = plateAt(cp.id.replace('node-', ''));
        cp.dataset['pl'] = side;
        cp.style.setProperty('--pdx', `${String(dx)}px`);
        cp.style.setProperty('--pdy', `${String(dy)}px`);
        const num = cp.querySelector<HTMLElement>('.cp-num');
        if (num) {
          num.removeAttribute('style');
          delete num.dataset['n'];
        }
      }
    }
    const restore = fresh ? this.#asFreshlyDrawn(card, cps) : [];
    const dims = cps
      .map((cp): Dims | null => {
        const lab = cp.querySelector<HTMLElement>('.cp-label');
        return lab ? [cp, lab, lab.offsetWidth, lab.offsetHeight] : null;
      })
      .filter((d): d is Dims => d !== null);
    this.#place(cps, dims);
    for (const undo of restore) undo();
    for (const [cp, lab, w, h] of dims) {
      if (!w || !h) continue;
      const st = stateOf(cp),
        key = cp.id.replace('node-', '') + st.charAt(0),
        side = cp.dataset['pl'] ?? 'r',
        pod = cp.classList.contains('cp-podium');
      lab.insertAdjacentHTML('afterbegin', plateSVG(key, w, h, st, side, pod));
      // The number is placed from the same coordinates as its badge, centred on the badge face and lifted half a
      // pixel for optical balance.
      const num = lab.querySelector<HTMLElement>('.cp-num');
      if (num && !pod) {
        const [nx] = plNumX(w, st, side),
          my = (PL_TOP - 1 + h - 2) / 2;
        num.style.cssText = `left:${String(rd(nx))}px;right:auto;top:${String(rd(my - 0.5))}px;width:auto;translate:-50% -50%`;
        num.dataset['n'] = num.textContent.trim();
      }
    }
  }

  /**
   * The prototype solved a fresh drawing's plaques before the rest of its after-render pass (book.js afterRender():
   * plates() ran before gameIcons(), before the finished lesson's checkpoint got is-burst and before the map settled
   * in after opening a region, is-regionin). So the labels are measured with their outline state icons, on a map
   * that is not settling, with checkpoints that do not burst. This puts the map in that state for the measurement;
   * the returned functions restore it.
   */
  #asFreshlyDrawn(card: HTMLElement, cps: readonly HTMLElement[]): (() => void)[] {
    const undo: (() => void)[] = [];
    const map = card.querySelector('.map');
    if (map?.classList.contains('is-regionin')) {
      map.classList.remove('is-regionin');
      undo.push(() => {
        map.classList.add('is-regionin');
      });
    }
    for (const cp of cps) {
      if (cp.classList.contains('is-burst')) {
        cp.classList.remove('is-burst');
        undo.push(() => {
          cp.classList.add('is-burst');
        });
      }
      const shown = cp.querySelector(':scope .cp-state > svg'),
        st = stateOf(cp);
      if (!shown || st === 'current') continue;
      const template = this.#document.createElement('template');
      template.innerHTML = coreIcon(st === 'done' ? 'check' : 'lock');
      const outline = template.content.firstElementChild;
      if (!outline) continue;
      shown.replaceWith(outline);
      undo.push(() => {
        outline.replaceWith(shown);
      });
    }
    return undo;
  }

  #place(cps: readonly HTMLElement[], dims: readonly Dims[]): void {
    const card = this.#card,
      map = card?.querySelector('.map');
    if (!card || !map || !dims.length) return;
    const M = map.getBoundingClientRect(),
      k = M.width / MW;
    if (!M.width) return;
    const rel = (b: DOMRect): Box => ({
      l: b.left - M.left,
      t: b.top - M.top,
      r: b.right - M.left,
      b: b.bottom - M.top,
    });
    const box = (el: Element, ins = 0): Box | null => {
      const b = rel(el.getBoundingClientRect());
      return b.r - b.l < 1 ? null : { l: b.l + ins, t: b.t + ins, r: b.r - ins, b: b.b - ins };
    };
    const obs: Obstacle[] = []; // { r, w (cost per px² hidden), hit (fixed cost on any touch) }
    const add = (r: Box | null, w: number, hit = 0): void => {
      if (r && r.r > r.l && r.b > r.t) obs.push({ r, w, hit });
    };
    // The map controls outside the map, found as the prototype found them: its selector scopes only the first of the
    // three to the map card, so the weather pill and the header's sound buttons count wherever they are on the page.
    const q = (sel: string): Element[] =>
      [...map.querySelectorAll(sel)].concat(
        sel === PL_UI
          ? [...this.#document.querySelectorAll(`.w-mapcard ${sel}`)].filter(
              (e) => !map.contains(e),
            )
          : [],
      );
    cps.forEach((cp) => {
      const a = cp.querySelector('.cp-art'),
        r = a && box(a);
      if (r) {
        r.t += (r.b - r.t) * 0.2;
        r.own = cp;
        add(r, 9, 6000);
      }
    });
    // chests: keep plates off the whole 44 px tap area, not just the drawing
    map.querySelectorAll('.w-spot').forEach((s) => {
      add(box(s), 9, 6000);
    });
    q(PL_MUST).forEach((e) => {
      add(box(e), 9, 6000);
    });
    q(PL_UI).forEach((e) => {
      add(box(e, -4), 9, 6000);
    });
    // Learner + Podi: measured where they stand now, then moved to where they will stand (the current checkpoint).
    const mk = map.querySelector<HTMLElement>('.pod-marker'),
      dest = this.#dest ?? this.#ws.N[this.#current];
    if (mk && dest) {
      const mx = parseFloat(mk.style.left),
        my = parseFloat(mk.style.top);
      const dx = isNaN(mx) ? 0 : dest[0] * k - (mx / 100) * M.width,
        dy = isNaN(my) ? 0 : dest[1] * k - (my / 100) * M.height;
      mk.querySelectorAll(':scope :is(.w-av, .w-podi, .w-carry) > svg').forEach((s) => {
        const r = box(s, 4);
        if (r) add({ l: r.l + dx, r: r.r + dx, t: r.t + dy, b: r.b + dy }, 9, 6000);
      });
    }
    q(PL_HIGH).forEach((e) => {
      const r = box(e, 1);
      if (r && (r.r - r.l) * (r.b - r.t) < 9000) add(r, 2.6);
    });
    // Landmark tap targets are 44 px hit areas over art that is already counted: only keep their centre tappable.
    q('.w-react').forEach((e) => {
      add(box(e, 14), 2.6);
    });
    q(PL_FOLK).forEach((e) => {
      const r = box(e, 1);
      if (r && (r.r - r.l) * (r.b - r.t) < 4000) add(r, 2.2);
    });
    q(PL_MED).forEach((e) => {
      const r = box(e, 1);
      if (r && (r.r - r.l) * (r.b - r.t) < 5000) add(r, 0.7);
    });
    plStatic(this.#ws.dy).forEach(([x0, y0, x1, y1, t]) => {
      add({ l: x0 * k, t: y0 * k, r: x1 * k, b: y1 * k }, t === 'h' ? 2.6 : 0.7);
    });
    // The route: points every 7 map units; a plaque pays a little for every stretch of road it hides.
    const road: (readonly [number, number])[] = [];
    const ROUTE = this.#ws.ROUTE;
    for (let i = 1; i < ROUTE.length; i++) {
      const a = ROUTE[i - 1],
        b = ROUTE[i];
      if (!a || !b) continue;
      const [ax, ay] = a,
        [bx, by] = b,
        n = Math.ceil(Math.hypot(bx - ax, by - ay) / 7);
      for (let j = 0; j < n; j++)
        road.push([(ax + ((bx - ax) * j) / n) * k, (ay + ((by - ay) * j) / n) * k]);
    }
    const ov = (a: Box, b: Box): number =>
      Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) *
      Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const EL = 4,
      ER = M.width - 4,
      ET = 2,
      EB = M.height - 2;
    // Candidates per plaque (css px offsets), each with its preference cost.
    const items: Item[] = dims.map(([cp, , w, h]) => {
      const c = rel(cp.getBoundingClientRect()),
        cx = (c.l + c.r) / 2,
        cy = (c.t + c.b) / 2,
        ch = c.b - c.t;
      const au = plateAt(cp.id.replace('node-', ''))[0],
        crest = 0; // cloud plates stay inside the label box; their soft halo is covered by the 3 px margin
      const cand: Candidate[] = [],
        reach = Math.max(10, ch / 2 + h / 2 - 18);
      const push = (side: PlateSide, dx: number, dy: number, pref: number): void => {
        const x = side === 'r' ? c.r - 4 + dx : side === 'l' ? c.l + 4 - w + dx : cx - w / 2 + dx;
        const y = side === 'b' ? c.b - 12 + dy : side === 't' ? c.t + 20 - h + dy : cy - h / 2 + dy;
        cand.push({
          side,
          dx,
          dy,
          pref: pref + (side === au ? 0 : 90),
          r: { l: x - 3, t: y - 3 - crest, r: x + w + 3, b: y + h + 3 },
        });
      };
      (['r', 'l'] as const).forEach((s) => {
        [0, 7].forEach((gx) => {
          [0, -10, 10, -20, 20, -30, 30, -40, 40].forEach((dy) => {
            if (Math.abs(dy) <= reach) push(s, s === 'r' ? gx : -gx, dy, dy * dy * 0.25 + gx * 9);
          });
        });
      });
      (['t', 'b'] as const).forEach((s) => {
        [0, -18, 18, -36, 36].forEach((dx) => {
          if (Math.abs(dx) <= w / 2 - 26)
            push(s, dx, 0, 1300 + dx * dx * 0.25 + (s === 't' ? 60 : 0));
        });
      });
      return { cp, w, h, cur: stateOf(cp) === 'current', cand, pick: null };
    });
    const score = (it: Item, cd: Candidate): number => {
      const r = cd.r;
      let s = cd.pref;
      s +=
        (Math.max(0, EL - r.l) +
          Math.max(0, r.r - ER) +
          Math.max(0, ET - r.t) +
          Math.max(0, r.b - EB)) *
        4000;
      for (const o of obs) {
        if (o.r.own === it.cp) continue;
        const a = ov(r, o.r);
        if (a > 0) s += o.hit + a * o.w;
      }
      for (const [x, y] of road) if (x > r.l && x < r.r && y > r.t && y < r.b) s += 22;
      for (const o of items)
        if (o !== it && o.pick) {
          const a = ov(r, o.pick.r);
          if (a > 0) s += 9000 + a * 30;
          else {
            // keep air between plaques (graded, so a squeeze between three plaques settles in the middle)
            const q2 = o.pick.r,
              gx = Math.max(0, Math.max(r.l, q2.l) - Math.min(r.r, q2.r)),
              gy = Math.max(0, Math.max(r.t, q2.t) - Math.min(r.b, q2.b));
            if (gx < 22 && gy < 30) s += 600 + 1600 * Math.min(1 - gx / 22, 1 - gy / 30);
          }
        }
      return s;
    };
    const best = (it: Item): Candidate | null =>
      it.cand.reduce<{ cd: Candidate | null; s: number }>(
        (b, cd) => {
          const s = score(it, cd);
          return s < b.s ? { cd, s } : b;
        },
        { cd: null, s: Infinity },
      ).cd;
    const order = items.slice().sort((a, b) => Number(b.cur) - Number(a.cur));
    for (let pass = 0; pass < 4; pass++)
      order.forEach((it) => {
        it.pick = best(it);
      });
    // Write phase (no reads after this point).
    items.forEach((it) => {
      const p = it.pick;
      if (!p) return;
      it.cp.dataset['pl'] = p.side;
      it.cp.style.setProperty('--pdx', `${String(rd(p.dx))}px`);
      it.cp.style.setProperty('--pdy', `${String(rd(p.dy))}px`);
    });
  }
}
