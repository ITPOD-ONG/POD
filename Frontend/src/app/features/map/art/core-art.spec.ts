import { PEOPLE, person, ring, streakBridge, type PersonOptions } from './core-art';
import golden from './testing/core-art.golden.json';
import { goldenCases } from './testing/golden';
import { worldArt, type WorldId } from './world-art';

describe('core figures', () => {
  it.each(goldenCases<{ who: keyof typeof PEOPLE; o: PersonOptions }>(golden, 'person:'))(
    '%s matches the prototype',
    (_name, { input, out }) => {
      expect(person(PEOPLE[input.who], input.o)).toBe(out);
    },
  );

  it.each(
    goldenCases<{ today: number; goal: number; size: number; label: string }>(golden, 'ring:'),
  )('%s matches the prototype', (_name, { input, out }) => {
    expect(ring(input.today, input.goal, input.label, input.size)).toBe(out);
  });

  it.each(
    goldenCases<{
      variant: 'flat' | 'iso' | 'line';
      animate: boolean;
      week: number[];
      todayIdx: number;
      days: string;
      label: string;
    }>(golden, 'bridge:'),
  )('%s matches the prototype', (_name, { input, out }) => {
    expect(
      streakBridge(input, input.days.split(','), input.label, input.variant, input.animate),
    ).toBe(out);
  });

  it.each(goldenCases<WorldId>(golden, 'world:'))(
    '%s card art matches',
    (_name, { input, out }) => {
      expect(worldArt(input)).toBe(out);
    },
  );
});
