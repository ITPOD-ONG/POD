import { mapCopy, translate, translateAny } from './map.i18n';
import { roleplayText, type RoleplayCopyKey } from './roleplay/roleplay.i18n';
import mapGolden from './testing/map-copy.golden.json';
import roleplayGolden from './testing/roleplay-copy.golden.json';

// The goldens are every string as the running prototype returned it (testing/*.golden.json).
describe('map interface text', () => {
  it('has every prototype string, unchanged, in both languages', () => {
    const { podi_leaf: leafHu, podi_bloom: bloomHu, ...hu } = mapCopy.hu;
    const { podi_leaf: leafRo, podi_bloom: bloomRo, ...ro } = mapCopy.ro;
    expect(hu).toEqual(mapGolden.hu);
    expect(ro).toEqual(mapGolden.ro);
    // Podi's autumn and spring lines are the owner's additions (the prototype showed the key itself).
    expect([leafHu, bloomHu, leafRo, bloomRo].every((t) => t.startsWith('Podi '))).toBe(true);
  });

  it('fills the placeholders in order', () => {
    expect(translate('hu', 'lessonsOf', 3, 8)).toBe('3 / 8 lecke kész');
    expect(translate('ro', 'planks', 7, 12)).toBe('7/12 scânduri');
  });

  it('names a key built at run time, or shows the key itself as the prototype did', () => {
    expect(translateAny('hu', 'role_baker')).toBe('Pék');
    expect(translateAny('ro', 'lifeCounts', 1, 2, 3)).toBe(translate('ro', 'lifeCounts', 1, 2, 3));
    expect(translateAny('hu', 'podi_missing')).toBe('podi_missing');
    expect(translateAny('ro', 'toString')).toBe('toString');
  });

  it('has every roleplay interface string, unchanged', () => {
    for (const lang of ['hu', 'ro'] as const)
      for (const [key, text] of Object.entries(roleplayGolden[lang]))
        expect(roleplayText(lang, key as RoleplayCopyKey, '{0}', '{1}')).toBe(text);
  });
});
