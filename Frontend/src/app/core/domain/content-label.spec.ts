import { contentLabel, labelText, LESSON_TITLES_EN } from './content-label';
import { MAP_LESSONS } from './map/testing/map-lessons';
import { TREASURES } from './map/treasures';

describe('contentLabel', () => {
  const colours = { hu: 'Színek', ro: 'Culori' };

  it('shows a title in the interface language', () => {
    expect(contentLabel(colours, 'hu')).toEqual({ text: 'Színek', lang: null });
    expect(contentLabel(colours, 'ro')).toEqual({ text: 'Culori', lang: null });
    expect(contentLabel(colours, 'en')).toEqual({ text: 'Colors', lang: null });
    expect(labelText({ hu: 'Köszönések', ro: 'Saluturi' }, 'en')).toBe('Greetings');
  });

  it('prefers the English the content itself carries', () => {
    expect(contentLabel({ ...colours, en: 'Colours' }, 'en').text).toBe('Colours');
  });

  it('never falls back to Hungarian in English: an unknown title is shown in Romanian, marked as Romanian', () => {
    expect(contentLabel({ hu: 'Időjárás', ro: 'Vremea' }, 'en')).toEqual({
      text: 'Vremea',
      lang: 'ro',
    });
  });

  it('has an English title for every lesson the API serves', () => {
    const titles = MAP_LESSONS.map((lesson) => lesson.title.hu);
    expect(titles.length).toBeGreaterThan(0);
    expect(titles.filter((title) => !LESSON_TITLES_EN[title])).toEqual([]);
  });

  it('has every treasure title and note in the three interface languages', () => {
    for (const treasure of TREASURES)
      for (const text of [treasure.title, treasure.body])
        if (text)
          for (const locale of ['en', 'hu', 'ro'] as const)
            expect(text[locale].trim(), `${treasure.id} ${locale}`).not.toBe('');
  });
});
