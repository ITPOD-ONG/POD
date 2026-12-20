import { pathCopy, pathText, type PathCopyKey } from './lesson-path.i18n';
import { mapCopy } from './map.i18n';
import golden from './testing/lesson-path-copy.golden.json';

// The golden is every Phase 8 string as the prototype (b59cf7c, i18n/strings.js) returned it.
describe('learning path interface text', () => {
  it('has every Phase 8 string, unchanged, in both languages', () => {
    expect(pathCopy.hu).toEqual(golden.hu);
    expect(pathCopy.ro).toEqual(golden.ro);
    expect(Object.keys(pathCopy.ro)).toEqual(Object.keys(pathCopy.hu));
  });

  it('shares no key with the map’s own text', () => {
    for (const key of Object.keys(pathCopy.hu)) expect(key in mapCopy.hu, key).toBe(false);
  });

  it('says chapter and lesson, never step, and numbers a lesson within its chapter', () => {
    expect(pathText('hu', 'chapterN', 3)).toBe('3. fejezet');
    expect(pathText('ro', 'chapterN', 3)).toBe('Capitolul 3');
    expect(pathText('hu', 'stepLbl', 5)).toBe('5. lecke');
    expect(pathText('ro', 'stepLbl', 5)).toBe('Lecția 5');
    expect(pathText('hu', 'stepsOf', 2, 5)).toBe('2/5 lecke');
    expect(pathText('ro', 'stepsOf', 2, 5)).toBe('2/5 lecții');
    expect(pathText('hu', 'chTabTeach')).toBe('Tananyag');
    expect(pathText('hu', 'chTabLessons')).toBe('Leckék');
    expect(pathText('ro', 'chTabLessons')).toBe('Lecții');
    for (const lang of ['hu', 'ro'] as const)
      for (const key of Object.keys(pathCopy[lang]) as PathCopyKey[])
        expect(pathCopy[lang][key], `${lang}.${key}`).not.toMatch(
          /\bstep\b|lépés|\bpas(ul|ului|)\b/i,
        );
  });

  it('fills every placeholder a string has', () => {
    for (const lang of ['hu', 'ro'] as const)
      for (const key of Object.keys(pathCopy[lang]) as PathCopyKey[])
        expect(pathText(lang, key, 1, 2), `${lang}.${key}`).not.toMatch(/\{\d\}|undefined/);
  });
});
