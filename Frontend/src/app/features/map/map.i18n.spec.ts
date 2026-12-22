import { pathCopy } from './lesson-path.i18n';
import { mapCopy, translate, translateAny } from './map.i18n';
import { roleplayText, type RoleplayCopyKey } from './roleplay/roleplay.i18n';
import mapGolden from './testing/map-copy.golden.json';
import roleplayGolden from './testing/roleplay-copy.golden.json';

const OPPS_KEYS = [
  'campTitle',
  'campDesc',
  'rc_camp',
  'meetDesc',
  'moreTitle',
  'moreDesc',
] as const;
type OppsKey = (typeof OPPS_KEYS)[number];
/** The copy without the strings that D-046 changed, removed or added. */
const withoutOpps = <T extends object>(copy: T) =>
  Object.fromEntries(
    Object.entries(copy).filter(([key]) => !(OPPS_KEYS as readonly string[]).includes(key)),
  ) as Omit<T, OppsKey>;

// The goldens are every string as the running prototype returned it (testing/*.golden.json).
describe('map interface text', () => {
  it('has every prototype string, unchanged, in both languages', () => {
    // Live weather (D-044) is not the prototype's: its description and the place's label changed (the prototype
    // promised "no GPS"), and two strings are new.
    const live = (copy: typeof mapCopy.hu) => {
      const { liveDesc, cityLbl, cityDevice, sunLineLive, ...rest } = copy;
      return { rest, own: [liveDesc, cityDevice, sunLineLive], cityLbl };
    };
    // The Opportunities tab (D-046): a winter camp, no details of the meetings, and a card of what comes next.
    const { podi_leaf: leafHu, podi_bloom: bloomHu, ...hu } = withoutOpps(live(mapCopy.hu).rest);
    const { podi_leaf: leafRo, podi_bloom: bloomRo, ...ro } = withoutOpps(live(mapCopy.ro).rest);
    const { liveDesc: _hu, cityLbl: placeHu, ...goldenHu } = withoutOpps(mapGolden.hu);
    const { liveDesc: _ro, cityLbl: placeRo, ...goldenRo } = withoutOpps(mapGolden.ro);
    expect(placeHu).toContain('GPS');
    expect(placeRo).toContain('GPS');
    expect(hu).toEqual(goldenHu);
    expect(ro).toEqual(goldenRo);
    for (const lang of ['hu', 'ro', 'en'] as const) {
      const [desc, device, sun] = live(mapCopy[lang]).own;
      // the weather source asks to be named where its data is shown
      expect(desc).toContain('Open-Meteo');
      expect(desc).not.toBe(_hu);
      expect(desc).not.toBe(_ro);
      expect(device?.trim()).not.toBe('');
      // the device's position may be used now: nothing says otherwise
      expect(live(mapCopy[lang]).cityLbl).not.toMatch(/GPS/);
      expect(sun).toBe(mapCopy[lang].sunLine.replace(/ \([^)]*\)$/, ''));
    }
    // Podi's autumn and spring lines are the owner's additions (the prototype showed the key itself).
    expect([leafHu, bloomHu, leafRo, bloomRo].every((t) => t.startsWith('Podi '))).toBe(true);
  });

  it('names the 2027 camp a winter camp wherever it is named (D-046)', () => {
    for (const [lang, winter, summer] of [
      ['hu', /téli|telén/, /nyári|nyarán/],
      ['ro', /iarn/, /var[aă]/],
      ['en', /winter/, /summer/],
    ] as const)
      for (const key of ['campTitle', 'campDesc', 'rc_camp'] as const) {
        expect(mapCopy[lang][key], key).toMatch(winter);
        expect(mapCopy[lang][key], key).not.toMatch(summer);
      }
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

  it('has every string in English, with the placeholders of the Hungarian one', () => {
    const marks = (text: string) => (text.match(/\{\d\}/g) ?? []).sort();
    const pairs = [
      [mapCopy.en, mapCopy.hu],
      [pathCopy.en, pathCopy.hu],
    ] as const;
    for (const [en, hu] of pairs) {
      expect(Object.keys(en)).toEqual(Object.keys(hu));
      for (const [key, text] of Object.entries<string>(en)) {
        expect(text.trim(), key).not.toBe('');
        expect(marks(text), key).toEqual(
          marks((hu as Readonly<Record<string, string>>)[key] ?? ''),
        );
      }
    }
    for (const key of Object.keys(roleplayGolden.hu) as RoleplayCopyKey[]) {
      expect(roleplayText('en', key, '{0}', '{1}').trim(), key).not.toBe('');
      expect(marks(roleplayText('en', key, '{0}', '{1}')), key).toEqual(
        marks(roleplayText('hu', key, '{0}', '{1}')),
      );
    }
    expect(translate('en', 'lessonsOf', 3, 8)).toBe('3 of 8 lessons done');
  });
});
