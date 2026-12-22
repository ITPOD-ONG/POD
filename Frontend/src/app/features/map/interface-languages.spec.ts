import { copyProblems, flatten } from '../../core/domain/testing/copy-check';
import {
  ACCOUNT_LOCALES,
  LANGUAGE_NAMES,
  contentLocale,
  otherLocale,
} from '../../core/domain/locale';
import { accountCopy } from './components/account-panel/account.i18n';
import { pathCopy } from './lesson-path.i18n';
import { mapCopy } from './map.i18n';
import { roleplayCopy } from './roleplay/roleplay.i18n';
import { TALK_UI } from './talk/talk-content';

/** Texts that are the same in two languages on purpose: the internal tool's name, and a venue's name. */
const MAP_SHARED = ['labKicker'] as const;
const ROLEPLAY_SHARED = ['brandConcept'] as const;

// D-043: the interface is Hungarian, Romanian or English. Each table must be whole in all three, and none may
// carry a text left in another language. Practice has its own, stricter spec (practice/practice.i18n.spec.ts).
describe('the interface languages', () => {
  it('are Hungarian, Romanian and English, each named in itself', () => {
    expect(ACCOUNT_LOCALES).toEqual(['en', 'ro', 'hu']);
    expect(LANGUAGE_NAMES).toEqual({ en: 'English', ro: 'Română', hu: 'Magyar' });
  });

  it('never choose what is taught: English reads the Hungarian of the authored content', () => {
    expect(ACCOUNT_LOCALES.map(contentLocale)).toEqual(['hu', 'ro', 'hu']);
    expect(ACCOUNT_LOCALES.map(otherLocale)).toEqual(['ro', 'hu', 'ro']);
  });

  it.each([
    ['the map', mapCopy, MAP_SHARED],
    ['the learning path', pathCopy, []],
    ['the role-play', roleplayCopy, ROLEPLAY_SHARED],
    ['the account panel', accountCopy, []],
    ['Talk with Podi', TALK_UI, []],
  ] as const)('%s has every text in all three', (_name, table, shared) => {
    expect(copyProblems(table, shared)).toEqual([]);
  });

  it('has an English text for each of the map texts, not a copy of the Hungarian', () => {
    const hu = new Map(flatten(mapCopy.hu));
    const same = flatten(mapCopy.en).filter(([key, text]) => hu.get(key) === text);
    // what is left is a name, a number format or a unit
    expect(same.every(([, text]) => text.length <= 24)).toBe(true);
    expect(same.length).toBeLessThan(flatten(mapCopy.en).length / 10);
  });
});
