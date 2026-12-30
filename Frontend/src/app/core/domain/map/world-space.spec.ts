import { nth, smooth, type Point } from './geometry';
import { CATEGORIES, ORDER, ROLLOUT, roadNeed, SPACING, stepCount, STOPS } from './lesson-path';
import { MH, N, REGIONS, RIDX, ROUTE } from './world-map';
import {
  CLASSIC_WORLD,
  createWorldSpace,
  PATH_WORLD,
  type WorldSpace,
  type WorldStop,
} from './world-space';

// The prototype's tests/prototype/unit/lesson-path.unit.mjs (stones on the road, world space), and the one spacing of
// Phase 10.1 (D-063).

const ws = PATH_WORLD,
  classic = CLASSIC_WORLD;
const grown = ws.WH - MH;
/** The length of the drawn road between two ROUTE indices of a world. */
const along = (w: WorldSpace, i: number, j: number): number => {
  const c = w.curve(i, j, 0.25);
  let L = 0;
  for (let k = 1; k < c.length; k++)
    L += Math.hypot(nth(c, k)[0] - nth(c, k - 1)[0], nth(c, k)[1] - nth(c, k - 1)[1]);
  return L;
};
const len = (i: number, j: number): number => along(ws, i, j);
/** A chapter's stop at the approved spacing, with as many lessons as asked. */
const stop = (cat: string, count: number, o: Partial<WorldStop> = {}): WorldStop => ({
  cat,
  count,
  lead: SPACING.lead,
  gap: SPACING.gap,
  tail: SPACING.tail,
  ...o,
});
/** Where a point is on a world's road (-1: nowhere). */
const roadIndexOf = (w: WorldSpace, q: Point): number =>
  w.ROUTE.findIndex((p) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9);
/**
 * What a chapter's road measures in a world: from its checkpoint to the first stone, from stone to stone, and from
 * the last stone to the end of its road (the next checkpoint, or the design map's next road point where none follows).
 */
const measured = (w: WorldSpace, cat: string): { lead: number; gaps: number[]; tail: number } => {
  const i = ORDER.indexOf(cat),
    design = nth(RIDX, i) + 1,
    next = RIDX.indexOf(design),
    stones = w.STEPS.filter((s) => s.cat === cat),
    to = next >= 0 ? nth(w.RIDX, next) : roadIndexOf(w, w.at(nth(ROUTE, design)));
  return {
    lead: along(w, nth(w.RIDX, i), nth(stones, 0).r),
    gaps: stones.slice(1).map((s, k) => along(w, nth(stones, k).r, s.r)),
    tail: along(w, nth(stones, stones.length - 1).r, to),
  };
};

describe('world space: the classic map', () => {
  it('is the design map: every helper returns its input unchanged', () => {
    expect(classic.plain).toBe(true);
    expect(classic.WH).toBe(MH);
    expect(classic.dy(1399)).toBe(0);
    expect(classic.wy(777)).toBe(777);
    const p: Point = [10, 20];
    expect(classic.at(p)).toBe(p); // the same array
    expect(classic.g(900, '<circle/>')).toBe('<circle/>'); // no wrapper
    expect(classic.path('M351 1275C340 1260 330 1250 320 1240')).toBe(
      'M351 1275C340 1260 330 1250 320 1240',
    );
    expect(classic.N).toEqual(N);
    expect(classic.ROUTE).toEqual(ROUTE);
    expect(classic.RIDX).toEqual(RIDX);
    expect(classic.REGIONS).toEqual(REGIONS);
    expect(classic.STEPS).toHaveLength(0);
    expect(classic.pct([200, 700])).toBe('left:50%;top:50%');
  });

  it('draws the same road as the shared smooth()', () => {
    expect(classic.road()).toBe(
      smooth(ROUTE).replace(/-?\d+(\.\d+)?/g, (v) => String(Math.round(Number(v) * 10) / 10)),
    );
  });
});

describe('world space: the learning path', () => {
  it('grows the map by whole units and by the stretches only, under 30 %', () => {
    expect(Number.isInteger(ws.WH)).toBe(true);
    expect(grown).toBe(368);
    expect(ws.WH).toBe(1768);
    expect(grown).toBeLessThanOrEqual(400);
    expect(ws.plain).toBe(false);
  });

  it('keeps every checkpoint on the road and gives the route one stone per lesson of each chapter, in walking order', () => {
    // A checkpoint stays where the design map has it, moved whole with its ground line ...
    ws.N.slice(1).forEach(([x, y], k) => {
      expect(x).toBe(nth(N, k + 1)[0]);
      expect(Math.abs(y - ws.wy(nth(N, k + 1)[1]))).toBeLessThan(1e-9);
    });
    // ... except chapter 1's: its road is longer than three lessons need, so it stands further along the same road
    const first = nth(ws.N, 0),
      designed = ws.at(nth(N, 0));
    expect(first).not.toEqual(designed);
    expect(first[0]).toBeGreaterThan(designed[0]);
    expect(first[1]).toBeLessThan(designed[1]);
    expect(roadIndexOf(ws, designed)).toBe(nth(ws.RIDX, 0) - 1); // the design map's point is still a road point
    // by as much as the design map's road is longer than three lessons need
    expect(
      Math.abs(len(nth(ws.RIDX, 0) - 1, nth(ws.RIDX, 0)) - (along(classic, 1, 2) - roadNeed(3))),
    ).toBeLessThan(0.1);
    expect(ROLLOUT).toHaveLength(CATEGORIES.length);
    expect(ws.ROUTE).toHaveLength(ROUTE.length + CATEGORIES.flatMap((c) => c.steps).length + 1);
    expect(ws.STEPS.map((s) => s.id)).toEqual(CATEGORIES.flatMap((c) => c.steps));
    ws.RIDX.forEach((r, i) => {
      expect(nth(ws.ROUTE, r)).toEqual(nth(ws.N, i));
    });
  });

  it('keeps the road the original road under the gentle stretch: no new bend anywhere', () => {
    // The drawn road is the classic road mapped by the world's stretch (x kept, y → wy(y))
    const a = ws.curve(0, ws.ROUTE.length - 1, 0.5),
      b = classic.curve(0, ROUTE.length - 1, 0.5).map(([x, y]): Point => [x, ws.wy(y)]);
    const far = (P: readonly Point[], Q: readonly Point[]): number =>
      Math.max(...P.map(([x, y]) => Math.min(...Q.map((q) => Math.hypot(q[0] - x, q[1] - y)))));
    expect(far(a, b)).toBeLessThan(0.5);
    expect(far(b, a)).toBeLessThan(0.5);
  });

  it('lays each chapter’s stones on its own road, in order, at the one spacing', () => {
    for (const cat of ROLLOUT) {
      const i = ORDER.indexOf(cat),
        from = nth(ws.RIDX, i),
        count = stepCount(cat),
        o = STOPS[cat] ?? {},
        m = measured(ws, cat);
      ws.STEPS.filter((s) => s.cat === cat).forEach((s, n) => {
        expect(nth(ws.ROUTE, s.r)).toBe(s.at);
        expect(s.r).toBe(from + n + 1);
        expect(s.n).toBe(n + 1);
      });
      expect(m.gaps, cat).toHaveLength(count - 1);
      expect(Math.abs(m.lead - (o.lead ?? SPACING.lead)), `${cat}: lead`).toBeLessThan(0.1);
      for (const g of m.gaps) expect(Math.abs(g - SPACING.gap), `${cat}: gap`).toBeLessThan(0.1);
      // the world grows by whole units, so the last stretch of a road may be half a unit off
      expect(Math.abs(m.tail - (o.tail ?? SPACING.tail)), `${cat}: tail`).toBeLessThan(0.6);
    }
  });

  it('makes a chapter’s road as long as its lessons need: three lessons, two gaps less than five', () => {
    const road = (cat: string): number => {
      const m = measured(ws, cat);
      return m.lead + m.gaps.reduce((s, g) => s + g, 0) + m.tail;
    };
    expect(stepCount('l1')).toBe(3);
    expect(stepCount('l2')).toBe(5);
    expect(Math.abs(road('l1') - roadNeed(3))).toBeLessThan(0.6);
    expect(Math.abs(road('l2') - roadNeed(5))).toBeLessThan(0.6);
    expect(Math.abs(road('l2') - road('l1') - 2 * SPACING.gap)).toBeLessThan(0.6);
    // the same distance from stone to stone in the shortest chapter as in any other
    const short = measured(ws, 'l1').gaps,
      usual = measured(ws, 'l4').gaps;
    expect(Math.abs(nth(short, 0) - nth(usual, 0))).toBeLessThan(0.1);
    expect(Math.abs(nth(short, 1) - nth(usual, 3))).toBeLessThan(0.1);
  });

  it('gives any number of lessons the same spacing, on any chapter’s road', () => {
    for (const count of [1, 2, 3, 4, 5, 6, 8])
      for (const cat of ['l2', 'l5', 'l8']) {
        const w = createWorldSpace({
            stops: ROLLOUT.map((c) => stop(c, c === cat ? count : 5)),
            order: ORDER,
          }),
          m = measured(w, cat),
          what = `${cat} × ${String(count)}`;
        expect(
          w.STEPS.filter((s) => s.cat === cat),
          what,
        ).toHaveLength(count);
        expect(Math.abs(m.lead - SPACING.lead), what).toBeLessThan(0.1);
        for (const g of m.gaps) expect(Math.abs(g - SPACING.gap), what).toBeLessThan(0.1);
        expect(Math.abs(m.tail - SPACING.tail), what).toBeLessThan(0.6);
        // the other chapters keep theirs
        for (const other of ['l3', 'l7'])
          for (const g of measured(w, other).gaps)
            expect(Math.abs(g - SPACING.gap), `${what}: ${other}`).toBeLessThan(0.1);
        // and the map is only as tall as its lessons need
        expect(Number.isInteger(w.WH)).toBe(true);
      }
    const tall = (count: number): number =>
      createWorldSpace({ stops: ROLLOUT.map((c) => stop(c, c === 'l2' ? count : 5)), order: ORDER })
        .WH;
    expect(tall(8)).toBeGreaterThan(tall(5));
    expect(tall(5)).toBeGreaterThan(tall(4));
  });

  it('lets a chapter before a short one use the road the short one leaves, stones and all', () => {
    // Chapter 2 needs 48 of its 141 units: its checkpoint stands 93 further along. Chapter 1's five lessons then
    // have chapter 1's road and those 93 units, and its last two stones lie on chapter 2's curve.
    const w = createWorldSpace({
        stops: [stop('l1', 5), stop('l2', 1, { lead: 24, tail: 24 })],
        order: ORDER,
      }),
      one = measured(w, 'l1'),
      two = measured(w, 'l2'),
      design = roadIndexOf(w, w.at(nth(ROUTE, 2)));
    expect(w.STEPS.map((s) => s.id)).toEqual(['l1.1', 'l1.2', 'l1.3', 'l1.4', 'l1.5', 'l2.1']);
    expect(w.STEPS.map((s) => s.r)).toEqual([...w.STEPS.map((s) => s.r)].sort((a, b) => a - b));
    expect(w.STEPS.filter((s) => s.cat === 'l1' && s.r > design)).toHaveLength(2);
    expect(nth(w.RIDX, 1)).toBeGreaterThan(nth(w.STEPS, 4).r);
    expect(Math.abs(one.lead - SPACING.lead)).toBeLessThan(0.1);
    for (const g of one.gaps) expect(Math.abs(g - SPACING.gap)).toBeLessThan(0.1);
    expect(Math.abs(one.tail - SPACING.tail)).toBeLessThan(0.3);
    expect(Math.abs(two.lead - 24)).toBeLessThan(0.1);
    expect(Math.abs(two.tail - 24)).toBeLessThan(0.3);
    expect(w.WH).toBe(MH); // both roads had length to spare: nothing is stretched
    w.RIDX.forEach((r, i) => {
      expect(nth(w.ROUTE, r)).toEqual(nth(w.N, i));
    });
  });

  it('moves things whole by their ground line: nothing above the first stretch moves, everything below all of it', () => {
    expect(ws.dy(0)).toBe(0);
    expect(ws.dy(168)).toBe(0); // the camp
    expect(ws.dy(1400)).toBe(grown);
    expect(ws.wy(1290)).toBe(1290 + grown); // chapter 1's design point, below every stretch
    expect(ws.wy(1192)).toBe(1192 + grown); // chapter 2: chapter 1's road has length to spare, so nothing is stretched
    expect(ws.wy(1060)).toBeLessThan(1060 + grown); // chapter 3: above chapter 2's stretch
    expect(ws.g(100, '<i/>')).toBe('<i/>');
    expect(ws.g(1396, '<i/>')).toBe(`<g transform="translate(0 ${String(grown)})"><i/></g>`);
    expect(ws.g(1396, '')).toBe('');
    const moved = ws.at([40, 1396]);
    expect(moved).toEqual([40, 1396 + grown]);
    for (let y = 0; y < MH; y += 7) expect(ws.dy(y + 7)).toBeGreaterThanOrEqual(ws.dy(y));
  });

  it('positions overlays as percentages of the stretched map', () => {
    expect(ws.wpct([200, ws.WH / 2])).toBe('left:50%;top:50%');
    expect(ws.pct([200, 1400])).toBe('left:50%;top:100%');
  });

  it('moves the regions with the map', () => {
    expect(ws.REGIONS.map((r) => r.id)).toEqual(REGIONS.map((r) => r.id));
    ws.REGIONS.forEach((r, i) => {
      expect(r.y0).toBe(ws.wy(nth(REGIONS, i).y0));
      expect(r.y1).toBe(ws.wy(nth(REGIONS, i).y1));
    });
    expect(nth(ws.REGIONS, 0).y1).toBe(ws.WH);
  });

  it('moves every point of a footpath by its own y', () => {
    const d = ws.path('M351 1275C340 1260 330 1250 320 1240');
    expect(d).toMatch(/^M351 [\d.]+C340 [\d.]+ 330 [\d.]+ 320 [\d.]+$/);
    expect(d.startsWith(`M351 ${String(Math.round(ws.wy(1275) * 10) / 10)}C`)).toBe(true);
  });

  it('gives the drawn road as path data, whole or up to a point (the teal progress line)', () => {
    const third = nth(ws.STEPS, 2),
      whole = ws.road(),
      part = ws.road(third.r);
    expect(whole).toMatch(/^M[\d.]+ [\d.]+( C[\d. -]+)+$/);
    expect(whole.match(/ C/g)).toHaveLength(ws.ROUTE.length - 1); // one curve per pair of road points
    expect(whole.startsWith(part)).toBe(true);
    expect(part.match(/ C/g)).toHaveLength(third.r);
  });

  it('follows the road from one point to another, in either direction, in small steps', () => {
    const a = nth(ws.STEPS, 0).r,
      z = nth(ws.STEPS, 1).r,
      fwd = ws.curve(a, z),
      back = ws.curve(z, a),
      last = nth(fwd, fwd.length - 1);
    expect(nth(fwd, 0)).toEqual(nth(ws.ROUTE, a));
    expect(last).toBe(nth(ws.ROUTE, z)); // ends on the next stone
    expect(back).toEqual([...fwd].reverse());
    expect(fwd.length).toBeGreaterThan(4); // sampled along the curve, not a straight hop
    const hops = fwd
      .slice(1)
      .map((p, i) => Math.hypot(p[0] - nth(fwd, i)[0], p[1] - nth(fwd, i)[1]));
    expect(Math.max(...hops)).toBeLessThan(10); // no teleport
    expect(ws.curve(a, a)).toEqual([nth(ws.ROUTE, a)]);
    // from the start of the road to chapter 1, past the point where the design map has its checkpoint
    const start = ws.curve(0, nth(ws.RIDX, 0));
    expect(nth(start, start.length - 1)).toBe(nth(ws.N, 0));
    expect(
      Math.max(
        ...start
          .slice(1)
          .map((p, i) => Math.hypot(p[0] - nth(start, i)[0], p[1] - nth(start, i)[1])),
      ),
    ).toBeLessThan(10);
  });

  it('builds the same world from the same stops', () => {
    const again = createWorldSpace({
      stops: ROLLOUT.map((cat) => stop(cat, stepCount(cat), STOPS[cat] ?? {})),
      order: ORDER,
    });
    expect(again.road()).toBe(ws.road());
    expect(again.STEPS).toEqual(ws.STEPS);
    expect(again.WH).toBe(ws.WH);
    // A chapter that is not on the map's order, or has no lessons, adds nothing
    expect(createWorldSpace({ stops: [stop('zz', 3)], order: ORDER }).plain).toBe(true);
    expect(createWorldSpace({ stops: [stop('l2', 0)], order: ORDER }).plain).toBe(true);
  });
});
