import { halves, render, ride, type DragonRenderOptions } from './dragon';
import golden from './testing/dragon.golden.json';
import { goldenCases, goldenOutput, normalizeIds } from './testing/golden';

describe('dragon art', () => {
  const renders = goldenCases<DragonRenderOptions>(golden, 'render:');

  it('covers every stage, view and size the prototype drew', () => {
    expect(renders.length).toBe(72);
  });

  it.each(renders)('%s matches the prototype', (_name, { input, out }) => {
    expect(normalizeIds(render(input))).toBe(normalizeIds(out));
  });

  it('draws the riding composition and the hatching shell like the prototype', () => {
    expect(normalizeIds(ride('<svg class="rider"></svg>'))).toBe(
      normalizeIds(goldenOutput(golden, 'ride')),
    );
    expect(normalizeIds(halves(80))).toBe(normalizeIds(goldenOutput(golden, 'halves:80')));
  });
});
