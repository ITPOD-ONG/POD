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

  it('draws Hungarian from zero, which the prototype did not have, in the frame of the others (D-076)', () => {
    const art = worldArt('hu0');
    expect(art).toMatch(
      /^<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false">.*<\/svg>$/,
    );
    expect(art).not.toBe(worldArt('ro0'));
    // A picture only: no words, so nothing in it needs a language.
    expect(art).not.toContain('<text');
  });
});
