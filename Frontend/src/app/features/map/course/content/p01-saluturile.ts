import { TWO_TERM_BASELINE, variedTwoTermPlan } from '../../../../core/domain/course/plan';
import type { CoursePack } from '../../../../core/domain/course/types';

/*
 * P01 · Saluturile (Greetings), the first chapter of the course (Phase 10, D-061): three lessons of two terms each.
 *
 * Sources. The terms, their ids, their Hungarian meanings and the lessons they belong to are the content manifest's
 * (manifest.json, items P01L01T01 … P01L03T02). The teaching specification ("POD 02 · Exerciții") gives a lesson
 * twenty assessed answers about its two terms.
 *
 * The plan is the redesigned one in all three lessons (Phase 10.1, the owner's instruction; D-062 for lesson 1,
 * D-064 for lessons 2 and 3): the same twenty answers, two from each of ten kinds of exercise, in an order drawn
 * for every session, with five situations in the village for each term (art/village-scenes*.ts) and speaking
 * practice that every learner meets.
 *
 * Lessons 2 and 3 also bring back what came before them (the owner's instruction: "review vocabulary from earlier
 * Greetings lessons, providing more varied answer combinations"):
 *   - a few questions about the earlier terms come first, before the new cards. They are never scored: the twenty
 *     answers stay about the lesson's own two terms, as the specification counts them;
 *   - in the lesson's own questions an earlier term is sometimes offered beside or instead of the other new one.
 *
 * Which terms may stand together is the chapter's own difficulty, and the rule is written into the terms (`said`):
 * Salut, Bună and Bună dimineața are all said when people meet; Pa, La revedere and Noapte bună when they part.
 * Two terms of one kind would both be right for one picture, so they are never offered against each other, and
 * the validator refuses a lesson that does. Salut and Bună both mean "Szia" besides, and are never offered
 * together at all. One more caution is not a rule but a choice made here: Salut is never offered as the wrong
 * word for a parting outside its own lesson, because Romanian speakers do say "Salut" when they leave.
 *
 * Not from a source, and waiting for the educational team's review:
 *   - the "does it fit?" questions. Lesson 1: Salut where two people meet (right), Pa where two people meet
 *     (wrong); Salut said at a parting is NOT asked as wrong, for the reason above. Lesson 2: La revedere where
 *     someone leaves (right), Bună where someone leaves (wrong). Lesson 3: Bună dimineața in the morning (right),
 *     Noapte bună in the morning (wrong);
 *   - the letter left out. Lesson 1: Sal_t and P_ (P_ is the specification's own; its two gaps for Salut are not
 *     used: Salu_ is the last letter, as P_ is, and S_lut asks for "a", as P_ does). Lessons 2 and 3: the second
 *     letter of each term, as the specification does for lesson 1 (B_nă, L_ revedere; B_nă dimineața, N_apte bună);
 *   - the wrong letters offered beside the right one. They were chosen so that no wrong key makes another greeting;
 *   - the tiles that belong nowhere when a term is built: o and i beside Pa (a two-letter word would otherwise
 *     build itself); a beside Bună (the mark on ă is what is learned there, D-028); for the three expressions,
 *     which are built from their words, a word of another greeting (Bună and Pa beside La revedere; noapte beside
 *     Bună dimineața; dimineața beside Noapte bună), so that the order of the words has to be known;
 *   - which earlier term is asked how at the start of lessons 2 and 3, and which earlier term is offered where.
 */
const SALUT = 'P01L01T01',
  PA = 'P01L01T02',
  BUNA = 'P01L02T01',
  LA_REVEDERE = 'P01L02T02',
  BUNA_DIMINEATA = 'P01L03T01',
  NOAPTE_BUNA = 'P01L03T02';

/** The two kinds of situation a greeting is said in (a term's `said`). */
const MEETING = 'meeting',
  PARTING = 'parting';

/** The teaching specification's guidance for a lesson (3:30), in whole minutes. It is never a timer. */
const MINUTES = 4;

export const P01_SALUTURILE: CoursePack = {
  v: 1,
  id: 'P01',
  langs: { target: 'ro', familiar: 'hu' },
  terms: [
    {
      id: SALUT,
      text: { ro: 'Salut', hu: 'Szia' },
      audio: { ro: `${SALUT}.ro` },
      art: 'hello.street',
      scenes: ['hello.street', 'hello.door', 'hello.bakery', 'hello.podi', 'hello.park'],
      said: MEETING,
    },
    {
      id: PA,
      text: { ro: 'Pa', hu: 'Pá' },
      audio: { ro: `${PA}.ro` },
      art: 'bye.gate',
      scenes: ['bye.gate', 'bye.door', 'bye.path', 'bye.podi', 'bye.park'],
      said: PARTING,
    },
    {
      id: BUNA,
      text: { ro: 'Bună', hu: 'Szia' },
      audio: { ro: `${BUNA}.ro` },
      art: 'hi.gate',
      scenes: ['hi.gate', 'hi.market', 'hi.path', 'hi.bakery', 'hi.park'],
      said: MEETING,
    },
    {
      id: LA_REVEDERE,
      text: { ro: 'La revedere', hu: 'Viszontlátásra' },
      audio: { ro: `${LA_REVEDERE}.ro` },
      art: 'goodbye.bakery',
      scenes: [
        'goodbye.bakery',
        'goodbye.gate',
        'goodbye.market',
        'goodbye.house',
        'goodbye.street',
      ],
      said: PARTING,
    },
    {
      id: BUNA_DIMINEATA,
      text: { ro: 'Bună dimineața', hu: 'Jó reggelt' },
      audio: { ro: `${BUNA_DIMINEATA}.ro` },
      art: 'morning.street',
      scenes: ['morning.street', 'morning.bed', 'morning.podi', 'morning.bakery', 'morning.door'],
      said: MEETING,
    },
    {
      id: NOAPTE_BUNA,
      text: { ro: 'Noapte bună', hu: 'Jó éjszakát' },
      audio: { ro: `${NOAPTE_BUNA}.ro` },
      art: 'night.door',
      scenes: ['night.door', 'night.bed', 'night.podi', 'night.street', 'night.gate'],
      said: PARTING,
    },
  ],
  lessons: [
    {
      id: 'P01L01',
      terms: [SALUT, PA],
      baseline: TWO_TERM_BASELINE,
      minutes: MINUTES,
      varied: true,
      steps: variedTwoTermPlan(SALUT, PA, {
        // Sal_t → u, P_ → a: one letter inside the word, one at its end
        missing: [
          { at: 3, letters: ['u', 'o', 'e'] },
          { at: 1, letters: ['a', 'o', 'u'] },
        ],
        fits: [
          { says: 0, scene: 0 },
          { says: 1, scene: 0 },
        ],
        extra: [[], ['o', 'i']],
        // The learner meets Podi by the fence, and later leaves.
        story: ['hello.podi', 'bye.podi'],
      }),
    },
    {
      id: 'P01L02',
      terms: [BUNA, LA_REVEDERE],
      recall: [SALUT, PA],
      baseline: TWO_TERM_BASELINE,
      minutes: MINUTES,
      varied: true,
      steps: variedTwoTermPlan(BUNA, LA_REVEDERE, {
        // first, lesson 1 again: Salut by ear, Pa from its situation
        recall: [
          { kind: 'listen-image', term: SALUT, options: [SALUT, PA] },
          { kind: 'image-word', term: PA, options: [PA, SALUT] },
        ],
        // B_nă → u, L_ revedere → a
        missing: [
          { at: 1, letters: ['u', 'a', 'i'] },
          { at: 1, letters: ['a', 'i', 'o'] },
        ],
        // La revedere where someone leaves (right); Bună where someone leaves (wrong)
        fits: [
          { says: 1, scene: 1 },
          { says: 0, scene: 1 },
        ],
        // Bun + a is not Bună; La revedere is built from its two words among four
        extra: [['a'], ['Bună', 'Pa']],
        // a meeting drawn for Pa is no place for Bună, nor one drawn for Salut for La revedere; where the word is
        // chosen for a meeting, Pa is a third word that is wrong beyond doubt
        offers: {
          'read-image': [
            [BUNA, PA],
            [LA_REVEDERE, SALUT],
          ],
          'image-word': [[BUNA, LA_REVEDERE, PA], null],
          dialogue: [[BUNA, LA_REVEDERE, PA], null],
        },
        // The child comes to the market stall, and later leaves it.
        story: ['hi.market', 'goodbye.market'],
      }),
    },
    {
      id: 'P01L03',
      terms: [BUNA_DIMINEATA, NOAPTE_BUNA],
      recall: [SALUT, PA, BUNA, LA_REVEDERE],
      baseline: TWO_TERM_BASELINE,
      minutes: MINUTES,
      varied: true,
      steps: variedTwoTermPlan(BUNA_DIMINEATA, NOAPTE_BUNA, {
        // first, lessons 1 and 2 again, each term in another kind of question and against a term of the other lesson
        recall: [
          { kind: 'image-word', term: SALUT, options: [SALUT, PA, LA_REVEDERE] },
          { kind: 'read-image', term: PA, options: [PA, BUNA] },
          { kind: 'listen-image', term: BUNA, options: [BUNA, LA_REVEDERE] },
          { kind: 'dialogue', term: LA_REVEDERE, options: [LA_REVEDERE, BUNA] },
        ],
        // B_nă dimineața → u, N_apte bună → o
        missing: [
          { at: 1, letters: ['u', 'a', 'i'] },
          { at: 1, letters: ['o', 'e', 'u'] },
        ],
        // Bună dimineața in the morning (right); Noapte bună in the morning (wrong)
        fits: [
          { says: 0, scene: 0 },
          { says: 1, scene: 0 },
        ],
        // both are built from their words: "bună" comes first in one and last in the other
        extra: [['noapte'], ['dimineața']],
        // the pictures offered together are a morning and a night only; a third word joins where the word is chosen
        offers: {
          'image-word': [
            [BUNA_DIMINEATA, NOAPTE_BUNA, PA],
            [NOAPTE_BUNA, BUNA_DIMINEATA, BUNA],
          ],
          dialogue: [[BUNA_DIMINEATA, NOAPTE_BUNA, LA_REVEDERE], null],
        },
        // The day with Podi: the child comes at sunrise, and goes home under the moon.
        story: ['morning.podi', 'night.podi'],
      }),
    },
  ],
};
