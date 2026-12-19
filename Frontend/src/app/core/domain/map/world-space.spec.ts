import { nth, smooth, type Point } from './geometry';
import { CATEGORIES, ORDER, ROLLOUT, STEP_COUNT, STOPS } from './lesson-path';
import { MH, N, REGIONS, RIDX, ROUTE } from './world-map';
import { CLASSIC_WORLD, createWorldSpace, PATH_WORLD } from './world-space';

// The prototype's tests/prototype/unit/lesson-path.unit.mjs (stones on the road, world space), assertion for assertion.

const ws = PATH_WORLD,
  classic = CLASSIC_WORLD;
const grown = ROLLOUT.reduce((s, id) => s + (STOPS[id]?.grow ?? 0), 0);
/** The length of the drawn road between two ROUTE indices. */
const len = (i: number, j: number): number => {
  const c = ws.curve(i, j, 0.25);
  let L = 0;
  for (let k = 1; k < c.length; k++)
    L += Math.hypot(nth(c, k)[0] - nth(c, k - 1)[0], nth(c, k)[1] - nth(c, k - 1)[1]);
  return L;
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
  it('grows the map by the stretches only, under 30 %', () => {
    expect(grown).toBe(370);
    expect(ws.WH).toBe(MH + grown);
    expect(ws.WH).toBe(1770);
    expect(grown).toBeLessThanOrEqual(400);
    expect(ws.plain).toBe(false);
  });

  it('moves every checkpoint whole and gives the route five stones per chapter, in walking order', () => {
    ws.N.forEach(([x, y], i) => {
      expect(x).toBe(nth(N, i)[0]);
      expect(Math.abs(y - ws.wy(nth(N, i)[1]))).toBeLessThan(1e-9);
    });
    expect(ws.ROUTE).toHaveLength(ROUTE.length + STEP_COUNT * ROLLOUT.length);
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

  it('lays each chapter’s stones on its own road, in order, at their fractions', () => {
    for (const cat of ROLLOUT) {
      const i = ORDER.indexOf(cat),
        from = nth(ws.RIDX, i),
        to = from + 6,
        L = len(from, to);
      // The last stretch ends at the camp, which has no platform to clear
      expect(L, cat).toBeGreaterThan(i === ORDER.length - 1 ? 180 : 190);
      ws.STEPS.filter((s) => s.cat === cat).forEach((s, n) => {
        expect(nth(ws.ROUTE, s.r)).toBe(s.at);
        expect(s.r).toBe(from + n + 1);
        expect(s.n).toBe(n + 1);
        expect(Math.abs(len(from, s.r) / L - nth(STOPS[cat]?.at ?? [], n))).toBeLessThan(0.01);
      });
    }
  });

  it('moves things whole by their ground line: nothing above the first stretch moves, everything below all of it', () => {
    expect(ws.dy(0)).toBe(0);
    expect(ws.dy(168)).toBe(0); // the camp
    expect(ws.dy(1400)).toBe(grown);
    expect(ws.wy(1290)).toBe(1290 + grown); // chapter 1, at the lower end of its own stretch
    expect(ws.wy(1192)).toBe(1192 + grown - 10); // chapter 2: all but chapter 1's stretch
    expect(ws.g(100, '<i/>')).toBe('<i/>');
    expect(ws.g(1396, '<i/>')).toBe(`<g transform="translate(0 ${String(grown)})"><i/></g>`);
    expect(ws.g(1396, '')).toBe('');
    const moved = ws.at([40, 1396]);
    expect(moved).toEqual([40, 1396 + grown]);
    for (let y = 0; y < MH; y += 7) expect(ws.dy(y + 7)).toBeGreaterThanOrEqual(ws.dy(y));
  });

  it('positions overlays as percentages of the stretched map', () => {
    expect(ws.wpct([200, 885])).toBe('left:50%;top:50%');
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
  });

  it('builds the same world from the same stops', () => {
    const again = createWorldSpace({
      stops: ROLLOUT.map((cat) => ({ cat, at: STOPS[cat]?.at ?? [], grow: STOPS[cat]?.grow ?? 0 })),
      order: ORDER,
    });
    expect(again.road()).toBe(ws.road());
    expect(again.STEPS).toEqual(ws.STEPS);
    // A chapter that is not on the map's order adds nothing
    expect(
      createWorldSpace({ stops: [{ cat: 'zz', at: [0.5], grow: 40 }], order: ORDER }).plain,
    ).toBe(true);
  });
});
