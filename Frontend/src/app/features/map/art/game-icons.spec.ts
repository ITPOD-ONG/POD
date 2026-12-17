import {
  C,
  circ,
  fill,
  GAME_ICON_NAMES,
  gameIcon,
  gearPath,
  hasGameIcon,
  line,
  rr,
  solid,
  spark,
  starAt,
} from './game-icons';
import golden from './testing/game-icons.golden.json';
import { goldenCases, goldenOutput } from './testing/golden';

describe('illustrated icon library', () => {
  it('draws the same names as the prototype', () => {
    expect(JSON.stringify(GAME_ICON_NAMES)).toBe(goldenOutput(golden, 'names'));
    expect(hasGameIcon('star')).toBe(true);
    expect(hasGameIcon('xp')).toBe(true);
    expect(hasGameIcon('nope')).toBe(false);
  });

  it.each(goldenCases<string>(golden, 'all:'))(
    '%s: every icon matches',
    (_name, { input, out }) => {
      expect(GAME_ICON_NAMES.map((name) => gameIcon(name, input)).join('\n')).toBe(out);
    },
  );

  it('falls back to the sparkle for an unknown name, like the prototype', () => {
    expect(gameIcon('nope', 'x')).toBe(goldenOutput(golden, 'unknown'));
  });

  it('shares the shape helpers the map illustrations use', () => {
    expect(
      [
        gearPath(16, 15.6, 12.6, 9.4, 8),
        starAt(16, 17.6, 0.52),
        spark(25.6, 23.6, 0.9, '#000'),
        rr(1.2, 15.2, 4.6, 11.4, 2.3),
        circ(16, 15.4, 11),
        solid('M0 0', C.teal),
        line('M0 0', '#fff', 2),
        fill('M0 0', '#fff', 0.5),
      ].join('\n'),
    ).toBe(goldenOutput(golden, 'helpers'));
  });
});
