import { mergeRoleplayProgress } from './roleplay-progress';

describe('mergeRoleplayProgress', () => {
  it('keeps every completion of both, with the higher count and the later day', () => {
    const account = {
      v: 1,
      done: { 'mama-manu': { n: 1, at: '2026-12-21' }, market: { n: 3, at: '2026-12-10' } },
      brand: 'neutral',
      tr: false,
    };
    const device = {
      v: 1,
      done: { 'mama-manu': { n: 2, at: '2026-12-20' }, doctor: { n: 1, at: '' } },
      brand: 'concept',
      tr: true,
    };
    expect(mergeRoleplayProgress(account, device)).toEqual({
      v: 1,
      done: {
        'mama-manu': { n: 2, at: '2026-12-21' },
        market: { n: 3, at: '2026-12-10' },
        doctor: { n: 1, at: '' },
      },
      // The brand shown and the translation switch are the device's.
      brand: 'concept',
      tr: true,
    });
  });

  it('ignores what is not a completion', () => {
    const merged = mergeRoleplayProgress(
      { v: 1, done: { a: { n: 0, at: '' }, b: 'twice', c: { n: 2 } } },
      { v: 1, done: [1, 2] },
    );
    expect(merged['done']).toEqual({ c: { n: 2, at: '' } });
  });
});
