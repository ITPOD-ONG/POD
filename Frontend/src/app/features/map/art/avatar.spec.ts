import { clean, OPTIONS, render, type AvatarConfig, type AvatarRenderOptions } from './avatar';
import golden from './testing/avatar.golden.json';
import { goldenCases, goldenOutput, normalizeIds } from './testing/golden';

type RenderInput = { cfg: Partial<AvatarConfig>; o: AvatarRenderOptions };

describe('avatar art', () => {
  const renders = goldenCases<RenderInput>(golden, 'render:');

  it('covers every look, pose and weather gear the prototype drew', () => {
    expect(renders.length).toBe(98);
  });

  it.each(renders)('%s matches the prototype', (_name, { input, out }) => {
    expect(normalizeIds(render(clean(input.cfg), input.o))).toBe(normalizeIds(out));
  });

  it.each(goldenCases<Partial<AvatarConfig>>(golden, 'clean:'))(
    '%s whitelists the options like the prototype',
    (_name, { input, out }) => {
      expect(clean(input)).toEqual(out);
    },
  );

  it('offers the same options', () => {
    expect(JSON.stringify(OPTIONS)).toBe(goldenOutput(golden, 'options'));
  });
});
