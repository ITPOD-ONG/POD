import { ambient, context, podi, resolve, type LifeInput, type LifeSlot } from './life';
import golden from './testing/life.golden.json';

// life.golden.json: the prototype's living-world rules (engines/life.js + life-plus.js, window.PODLIFE) evaluated for
// every time of day, season and weather, with three region-stage sets, for all 31 inhabitants of the map.
type Captured = Readonly<{
  input: Omit<LifeInput, 'tempC'> & { tempC: number | null };
  out: Readonly<{
    ctx: unknown;
    amb: unknown;
    podi: string;
    res: Readonly<Record<string, string>>;
  }>;
}>;
const file = golden as unknown as { slots: (LifeSlot & { id: string })[]; cases: Captured[] };
// JSON has no NaN: the prototype's "temperature unknown" case is stored as null.
const inputOf = (c: Captured): LifeInput => ({ ...c.input, tempC: c.input.tempC ?? Number.NaN });

describe('living world rules (prototype golden)', () => {
  it('covers every inhabitant', () => {
    expect(file.slots).toHaveLength(31);
    expect(file.cases.length).toBeGreaterThan(100);
  });

  it.each(file.cases.map((c, i) => [i, c] as const))(
    'case %i: context, ambience and Podi',
    (_i, c) => {
      const ctx = context(inputOf(c));
      expect(ctx).toEqual(c.out.ctx);
      expect(ambient(ctx)).toEqual(c.out.amb);
      expect(podi(ctx)).toBe(c.out.podi);
    },
  );

  it.each(file.cases.map((c, i) => [i, c] as const))('case %i: every inhabitant', (_i, c) => {
    const ctx = context(inputOf(c));
    const res = Object.fromEntries(
      file.slots.map((s) => {
        const r = resolve(s, ctx);
        return [s.id, [r.place, r.act, r.gear, r.why].join('/')];
      }),
    );
    expect(res).toEqual(c.out.res);
  });
});

describe('living world rules', () => {
  const base: LifeInput = {
    phase: 'day',
    season: 'summer',
    condition: 'sunny',
    tempC: 25,
    windKmh: 8,
    stages: { village: 3, fields: 3, river: 3, town: 3, camp: 0 },
    bridgeDone: true,
  };

  it('keeps nobody in a region that has not grown far enough', () => {
    const ctx = context({ ...base, stages: { ...base.stages, town: 0 } });
    expect(resolve({ role: 'cafe', region: 'town', min: 2 }, ctx)).toMatchObject({
      place: 'absent',
      why: 'stage',
    });
  });

  it('keeps the temperature plausible for the season', () => {
    expect(context({ ...base, season: 'winter', tempC: 25 }).tempC).toBe(8);
    // Unknown: 15 °C, still within the season's range (summer starts at 16 °C).
    expect(context({ ...base, season: 'spring', tempC: Number.NaN }).tempC).toBe(15);
    expect(context({ ...base, tempC: Number.NaN }).tempC).toBe(16);
  });

  it('treats an unknown time of day as day', () => {
    expect(context({ ...base, phase: 'noon' as LifeInput['phase'] }).phase).toBe('day');
  });
});
