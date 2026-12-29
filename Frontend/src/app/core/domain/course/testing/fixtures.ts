import { twoTermPlan, variedTwoTermPlan } from '../plan';
import type { CoursePack, CourseRandom } from '../types';

/*
 * Test material only: never shown to a learner and not teaching content. Two everyday words with diacritics, so that
 * the writing rules have something to check, and one sentence, so that the sentence exercises can be played.
 */
export const HOUSE = 'P90L01T01';
export const SCHOOL = 'P90L01T02';
/** The varied lesson's words: each has a letter twice, and five situations to be shown in. */
export const MOTHER = 'P90L03T01';
export const FATHER = 'P90L03T02';

export const FIXTURE_PACK: CoursePack = {
  v: 1,
  id: 'P90',
  langs: { target: 'ro', familiar: 'hu' },
  terms: [
    { id: HOUSE, text: { ro: 'Casă', hu: 'Ház' }, audio: { ro: `${HOUSE}.ro` }, art: 'test.house' },
    {
      id: SCHOOL,
      text: { ro: 'Școală', hu: 'Iskola' },
      audio: { ro: `${SCHOOL}.ro` },
      art: 'test.school',
    },
    {
      id: MOTHER,
      text: { ro: 'Mama', hu: 'Anya' },
      audio: { ro: `${MOTHER}.ro` },
      art: 'test.mother.1',
      scenes: [1, 2, 3, 4, 5].map((n) => `test.mother.${String(n)}`),
    },
    {
      id: FATHER,
      text: { ro: 'Tata', hu: 'Apa' },
      audio: { ro: `${FATHER}.ro` },
      art: 'test.father.1',
      scenes: [1, 2, 3, 4, 5].map((n) => `test.father.${String(n)}`),
    },
  ],
  lessons: [
    {
      id: 'P90L01',
      terms: [HOUSE, SCHOOL],
      baseline: 20,
      steps: twoTermPlan(HOUSE, SCHOOL, [
        { term: 0, at: 1, letters: ['a', 'e', 'i'] },
        { term: 1, at: 0, letters: ['Ș', 'S', 'Ț'] },
        { term: 0, at: 3, letters: ['ă', 'a', 'â'] },
      ]),
    },
    {
      id: 'P90L02',
      terms: [HOUSE, SCHOOL],
      sentences: [{ id: 's1', frame: { ro: 'Aici este o {0}.', hu: 'Itt van egy {0}.' } }],
      steps: [
        { kind: 'intro', stage: 1, term: HOUSE },
        { kind: 'intro', stage: 1, term: SCHOOL },
        { kind: 'missing-word', stage: 2, baseline: true, sentence: 's1', term: HOUSE },
        { kind: 'substitute', stage: 2, baseline: true, sentence: 's1', from: HOUSE, term: SCHOOL },
      ],
    },
    {
      id: 'P90L03',
      terms: [MOTHER, FATHER],
      baseline: 20,
      varied: true,
      steps: variedTwoTermPlan(MOTHER, FATHER, {
        missing: [
          { at: 3, letters: ['a', 'e', 'o'] },
          { at: 0, letters: ['T', 'D', 'P'] },
        ],
        fits: [
          { says: 0, scene: 0 },
          { says: 1, scene: 0 },
        ],
        extra: [[], ['o']],
        story: ['test.mother.3', 'test.father.3'],
      }),
    },
  ],
};
export const FIXTURE_RECORDINGS = [`${HOUSE}.ro`, `${SCHOOL}.ro`, `${MOTHER}.ro`, `${FATHER}.ro`];

/** A random source that always answers the same: every shuffle keeps... a fixed, known order. */
export const fixed =
  (value = 0.42): CourseRandom =>
  () =>
    value;
