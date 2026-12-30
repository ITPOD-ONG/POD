import { gapped, tilesOf } from '../../../../core/domain/course/answers';
import { COURSE_STEPS } from '../../../../core/domain/map/lesson-path';
import {
  assessedTerms,
  baselineAnswers,
  termOf,
  type ExerciseSpec,
} from '../../../../core/domain/course/types';
import { validateCourse } from '../../../../core/domain/course/validate';
import { ART_IDS, artSays, courseArt, hasArt } from '../art/course-art';
import { COURSE_PACKS, findLesson } from '../course-content';
import { ART_NAMES } from '../course.i18n';
import { RECORDINGS, recordingOf, recordingPath } from './audio-manifest';
import { P01_SALUTURILE as P01 } from './p01-saluturile';

const SALUT = 'P01L01T01',
  PA = 'P01L01T02',
  BUNA = 'P01L02T01',
  LA_REVEDERE = 'P01L02T02',
  BUNA_DIMINEATA = 'P01L03T01',
  NOAPTE_BUNA = 'P01L03T02';
/** The terms a step asks about. */
const asked = (s: ExerciseSpec): readonly string[] => ('terms' in s ? s.terms : [s.term]);
/** A step as the specification writes it: its stage, its mechanism and the term (or terms) it asks about. */
const told = (s: ExerciseSpec): string => `${String(s.stage)} ${s.kind} ${asked(s).join('+')}`;

describe('P01 · Saluturile: the content contract (D-061)', () => {
  it('has exactly three lessons of two terms each, by their stable ids, in teaching order', () => {
    expect(COURSE_PACKS).toEqual([P01]);
    expect(P01.id).toBe('P01');
    expect(P01.langs).toEqual({ target: 'ro', familiar: 'hu' });
    expect(P01.lessons.map((l) => [l.id, ...l.terms])).toEqual([
      ['P01L01', 'P01L01T01', 'P01L01T02'],
      ['P01L02', 'P01L02T01', 'P01L02T02'],
      ['P01L03', 'P01L03T01', 'P01L03T02'],
    ]);
    expect(P01.terms.map((t) => [t.id, t.text.ro, t.text.hu])).toEqual([
      ['P01L01T01', 'Salut', 'Szia'],
      ['P01L01T02', 'Pa', 'Pá'],
      ['P01L02T01', 'Bună', 'Szia'],
      ['P01L02T02', 'La revedere', 'Viszontlátásra'],
      ['P01L03T01', 'Bună dimineața', 'Jó reggelt'],
      ['P01L03T02', 'Noapte bună', 'Jó éjszakát'],
    ]);
  });

  it('writes Romanian with comma-below ș and ț and precomposed letters (never the cedilla forms)', () => {
    for (const t of P01.terms) {
      expect(t.text.ro).toBe(t.text.ro.normalize('NFC'));
      expect(/[şţŞŢ]/.test(t.text.ro), t.text.ro).toBe(false);
    }
    expect(termOf(P01, 'P01L03T01')?.text.ro).toContain('\u021B'); // ț, comma below
  });

  it('is found on the path: the chapter’s three stones open the three lessons', () => {
    expect(Object.values(COURSE_STEPS)).toEqual(P01.lessons.map((l) => l.id));
    for (const l of P01.lessons) expect(findLesson(COURSE_PACKS, l.id)?.pack).toBe(P01);
    expect(findLesson(COURSE_PACKS, 'P01L04')).toBeNull();
  });

  it('passes the validator with its recordings: nothing to note', () => {
    expect(
      validateCourse(
        P01,
        RECORDINGS.map((r) => r.id),
      ),
    ).toEqual([]);
  });

  it('gives lesson 1 its redesigned flow (Phase 10.1): cards first, then two answers from each of ten kinds', () => {
    const lesson = P01.lessons[0];
    expect(lesson?.varied).toBe(true);
    expect(lesson?.steps.map(told)).toEqual([
      // 1: each expression is introduced before anything is asked
      `1 intro ${SALUT}`,
      `1 intro ${PA}`,
      // 2: recognise it: heard, read, and from the situation
      `2 listen-image ${SALUT}`,
      `2 listen-image ${PA}`,
      `2 read-image ${SALUT}`,
      `2 read-image ${PA}`,
      `2 image-word ${SALUT}`,
      `2 image-word ${PA}`,
      // 3: both pairs, does it fit, the missing letter
      `3 match ${SALUT}+${PA}`,
      `3 fits ${SALUT}`,
      `3 fits ${PA}`,
      `3 missing-letter ${SALUT}`,
      `3 missing-letter ${PA}`,
      // 4: the word from its letters, then said aloud (speaking is practice, never an answer)
      `4 build-word ${SALUT}`,
      `4 build-word ${PA}`,
      `4 pronounce ${SALUT}`,
      `4 pronounce ${PA}`,
      // 5: written without help, and used in a situation
      `5 write-word ${SALUT}`,
      `5 write-word ${PA}`,
      `5 dialogue ${SALUT}`,
      `5 dialogue ${PA}`,
      // 6: the story, one answer for each of its two pictures
      `6 story ${SALUT}+${PA}`,
    ]);
    // two assessed answers from each of the ten kinds: twenty, with nothing else in the score
    const answers = new Map<string, number>();
    for (const s of lesson?.steps ?? [])
      if (s.baseline) answers.set(s.kind, (answers.get(s.kind) ?? 0) + assessedTerms(s).length);
    expect([...answers].sort()).toEqual(
      [
        'build-word',
        'dialogue',
        'fits',
        'image-word',
        'listen-image',
        'match',
        'missing-letter',
        'read-image',
        'story',
        'write-word',
      ].map((kind) => [kind, 2]),
    );
    for (const s of lesson?.steps ?? [])
      if (s.kind === 'intro' || s.kind === 'pronounce') expect(s.baseline ?? false).toBe(false);
    // both expressions are spoken, by every learner
    expect(lesson?.steps.filter((s) => s.kind === 'pronounce').map((s) => s.term)).toEqual([
      SALUT,
      PA,
    ]);
  });

  it('asks "does it fit?" only where the answer is beyond doubt: Salut at a meeting, and Pa at a meeting', () => {
    const fits = (P01.lessons[0]?.steps ?? []).flatMap((s) =>
      s.kind === 'fits' ? [[s.term, s.scene]] : [],
    );
    // Salut said at a parting is never asked as wrong: Romanian speakers do say it when they leave
    expect(fits).toEqual([
      [SALUT, SALUT],
      [PA, SALUT],
    ]);
  });

  it('tells lesson 1’s story with the two pictures of Podi, first the arrival, then the leaving', () => {
    const story = P01.lessons[0]?.steps.find((s) => s.kind === 'story');
    expect(story?.kind === 'story' ? [story.terms, story.art] : null).toEqual([
      [SALUT, PA],
      ['hello.podi', 'bye.podi'],
    ]);
  });

  it('gives lessons 2 and 3 the flow of lesson 1, one stage later (D-064): what was learnt before comes back first', () => {
    for (const [i, a, b] of [
      [1, BUNA, LA_REVEDERE],
      [2, BUNA_DIMINEATA, NOAPTE_BUNA],
    ] as const) {
      const lesson = P01.lessons[i];
      expect(lesson?.varied).toBe(true);
      // after the first stage, the steps of lesson 1: the same kinds in the same stages, about the lesson's two terms
      const own = (lesson?.steps ?? []).filter((s) => s.stage > 1);
      expect(own.map((s) => `${String(s.stage - 1)} ${s.kind}`)).toEqual(
        (P01.lessons[0]?.steps ?? []).map((s) => `${String(s.stage)} ${s.kind}`),
      );
      for (const s of own) for (const t of asked(s)) expect([a, b]).toContain(t);
      expect(own.filter((s) => s.kind === 'intro').map((s) => s.term)).toEqual([a, b]);
      expect(own.filter((s) => s.kind === 'pronounce').map((s) => s.term)).toEqual([a, b]);
      // two assessed answers about each kind, one for each term
      for (const kind of ['listen-image', 'read-image', 'image-word', 'build-word', 'write-word'])
        expect(
          own.filter((s) => s.kind === kind).map((s) => [asked(s), s.baseline]),
          kind,
        ).toEqual([
          [[a], true],
          [[b], true],
        ]);
    }
  });

  it('brings the earlier expressions back before the cards, once each, and never in the score (D-064)', () => {
    expect(P01.lessons.map((l) => l.recall ?? [])).toEqual([
      [],
      [SALUT, PA],
      [SALUT, PA, BUNA, LA_REVEDERE],
    ]);
    const recalled = (i: number) =>
      (P01.lessons[i]?.steps ?? [])
        .filter((s) => s.stage === 1 && s.kind !== 'intro')
        .map((s) => {
          expect(s.baseline ?? false).toBe(false);
          return `${s.kind} ${asked(s).join('+')} [${('options' in s ? (s.options ?? []) : []).join(' ')}]`;
        });
    expect(recalled(0)).toEqual([]);
    expect(recalled(1)).toEqual([
      `listen-image ${SALUT} [${SALUT} ${PA}]`,
      `image-word ${PA} [${PA} ${SALUT}]`,
    ]);
    // Salut and Bună are never offered together, and each earlier word is asked among words it cannot be mistaken for
    expect(recalled(2)).toEqual([
      `image-word ${SALUT} [${SALUT} ${PA} ${LA_REVEDERE}]`,
      `read-image ${PA} [${PA} ${BUNA}]`,
      `listen-image ${BUNA} [${BUNA} ${LA_REVEDERE}]`,
      `dialogue ${LA_REVEDERE} [${LA_REVEDERE} ${BUNA}]`,
    ]);
  });

  it('counts exactly twenty baseline answers in every lesson, the two pairs included; cards, recall and speaking count for nothing', () => {
    for (const l of P01.lessons) {
      expect(l.baseline, l.id).toBe(20);
      expect(baselineAnswers(l), l.id).toBe(20);
      const byStage = [1, 2, 3, 4, 5, 6, 7, 8].map((stage) =>
        l.steps
          .filter((s) => s.stage === stage && s.baseline)
          .reduce((n, s) => n + assessedTerms(s).length, 0),
      );
      expect(byStage, l.id).toEqual(l.recall ? [0, 0, 6, 6, 2, 4, 2, 0] : [0, 6, 6, 2, 4, 2, 0, 0]);
      for (const s of l.steps) {
        if (s.kind === 'intro' || s.kind === 'pronounce')
          expect(s.baseline ?? false, l.id).toBe(false);
        // the score is about the lesson's own two terms only
        if (s.baseline) for (const t of assessedTerms(s)) expect(l.terms, l.id).toContain(t);
      }
    }
  });

  it('offers an earlier expression as an option only where it is wrong beyond doubt (D-064)', () => {
    const said = (id: string) => termOf(P01, id)?.said;
    expect(P01.terms.map((t) => t.said)).toEqual([
      'meeting',
      'parting',
      'meeting',
      'parting',
      'meeting',
      'parting',
    ]);
    for (const l of P01.lessons)
      for (const s of l.steps) {
        if (!('options' in s)) continue;
        const where = `${l.id} ${told(s)}`;
        for (const o of s.options) expect([...l.terms, ...(l.recall ?? [])], where).toContain(o);
        // no other option is said in the answer's situation: a greeting is never offered beside another greeting
        for (const t of asked(s))
          for (const o of s.options) if (o !== t) expect(said(o), where).not.toBe(said(t));
        // two pictures are compared at a time; words may be three
        if (s.kind === 'listen-image' || s.kind === 'read-image')
          expect(s.options, where).toHaveLength(2);
        else expect(s.options.length, where).toBeLessThanOrEqual(3);
      }
    const offered = (i: number, kind: string) =>
      (P01.lessons[i]?.steps ?? [])
        .filter((s) => s.stage > 1 && s.kind === kind)
        .map((s) => ('options' in s ? (s.options ?? null) : null));
    // lesson 2: Pa beside Bună, Salut beside La revedere (never Salut beside Bună)
    expect(offered(1, 'read-image')).toEqual([
      [BUNA, PA],
      [LA_REVEDERE, SALUT],
    ]);
    expect(offered(1, 'image-word')).toEqual([[BUNA, LA_REVEDERE, PA], null]);
    expect(offered(1, 'dialogue')).toEqual([[BUNA, LA_REVEDERE, PA], null]);
    // lesson 3: a parting beside the morning greeting, a meeting beside the night's parting
    expect(offered(2, 'image-word')).toEqual([
      [BUNA_DIMINEATA, NOAPTE_BUNA, PA],
      [NOAPTE_BUNA, BUNA_DIMINEATA, BUNA],
    ]);
    expect(offered(2, 'dialogue')).toEqual([[BUNA_DIMINEATA, NOAPTE_BUNA, LA_REVEDERE], null]);
  });

  it('asks "does it fit?" in lessons 2 and 3 once where it fits and once where it cannot', () => {
    const fits = (i: number) =>
      (P01.lessons[i]?.steps ?? []).flatMap((s) => (s.kind === 'fits' ? [[s.term, s.scene]] : []));
    // La revedere at a leave-taking fits; Bună at a leave-taking does not
    expect(fits(1)).toEqual([
      [LA_REVEDERE, LA_REVEDERE],
      [BUNA, LA_REVEDERE],
    ]);
    // Bună dimineața in the morning fits; Noapte bună in the morning does not
    expect(fits(2)).toEqual([
      [BUNA_DIMINEATA, BUNA_DIMINEATA],
      [NOAPTE_BUNA, BUNA_DIMINEATA],
    ]);
  });

  it('tells the stories of lessons 2 and 3 in one place each: at the market stall, and with Podi from sunrise to night', () => {
    const story = (i: number) => {
      const s = P01.lessons[i]?.steps.find((x) => x.kind === 'story');
      return s?.kind === 'story' ? [s.terms, s.art] : null;
    };
    expect(story(1)).toEqual([
      [BUNA, LA_REVEDERE],
      ['hi.market', 'goodbye.market'],
    ]);
    expect(story(2)).toEqual([
      [BUNA_DIMINEATA, NOAPTE_BUNA],
      ['morning.podi', 'night.podi'],
    ]);
  });

  it('builds a word from its letters and an expression from its words, with something left over', () => {
    const built = P01.lessons.map((l) =>
      l.steps.flatMap((s) =>
        s.kind === 'build-word'
          ? [[...tilesOf(termOf(P01, s.term)?.text.ro ?? ''), '+', ...(s.extra ?? [])].join(' ')]
          : [],
      ),
    );
    expect(built.slice(1)).toEqual([
      ['B u n ă + a', 'La revedere + Bună Pa'],
      ['Bună dimineața + noapte', 'Noapte bună + dimineața'],
    ]);
    // a tile left over is a letter or a word of this chapter: nothing new is taught by it
    const words = new Set(P01.terms.flatMap((t) => t.text.ro.toLowerCase().split(' ')));
    for (const l of P01.lessons.slice(1))
      for (const s of l.steps)
        if (s.kind === 'build-word')
          for (const extra of s.extra ?? [])
            expect(extra.length === 1 || words.has(extra.toLowerCase()), extra).toBe(true);
  });

  it('leaves out one letter inside the word and one at its end in lesson 1 (never the same letter), and one letter with a single right key everywhere', () => {
    const gaps = P01.lessons.map((l) =>
      l.steps.flatMap((s) => {
        if (s.kind !== 'missing-letter') return [];
        const g = gapped(termOf(P01, s.term)?.text.ro ?? '', s.at);
        // exactly one key is right, and it is offered once
        expect(s.letters.filter((k) => k === g?.answer)).toHaveLength(1);
        expect(new Set(s.letters).size).toBe(s.letters.length);
        return g ? [`${g.before}_${g.after} → ${g.answer}`] : [];
      }),
    );
    // Lesson 1 (D-062): "Pa" has two letters, so its gap is its last one; "Salut" is asked about a letter inside the
    // word, and about another letter than "a".
    expect(gaps).toEqual([
      ['Sal_t → u', 'P_ → a'],
      ['B_nă → u', 'L_ revedere → a'],
      ['B_nă dimineața → u', 'N_apte bună → o'],
    ]);
  });

  it('never offers Salut and Bună together: both mean "Szia"', () => {
    expect(termOf(P01, 'P01L01T01')?.text.hu).toBe(termOf(P01, 'P01L02T01')?.text.hu);
    for (const l of P01.lessons)
      expect(new Set(l.terms.map((t) => termOf(P01, t)?.text.hu)).size, l.id).toBe(l.terms.length);
  });
});

describe('P01 · Saluturile: recordings and illustrations', () => {
  it('maps every term to its committed Romanian recording, by the file’s exact name', () => {
    expect(RECORDINGS.map((r) => [r.term, r.lang, recordingPath(r.id)])).toEqual([
      ['P01L01T01', 'ro', 'assets/P01_Saluturile/Lectia_01/01_salut.mp3'],
      ['P01L01T02', 'ro', 'assets/P01_Saluturile/Lectia_01/02_pa.mp3'],
      ['P01L02T01', 'ro', 'assets/P01_Saluturile/Lectia_02/01_buna.mp3'],
      ['P01L02T02', 'ro', 'assets/P01_Saluturile/Lectia_02/02_la_revedere.mp3'],
      ['P01L03T01', 'ro', 'assets/P01_Saluturile/Lectia_03/01_buna_dimineata.mp3'],
      ['P01L03T02', 'ro', 'assets/P01_Saluturile/Lectia_03/02_noapte_buna.mp3'],
    ]);
    for (const t of P01.terms) {
      expect(recordingOf(t.audio.ro)?.term).toBe(t.id);
      expect(recordingOf(t.audio.ro)?.lang).toBe('ro');
    }
  });

  it('has no Hungarian recording, and never offers a Romanian one in its place', () => {
    for (const t of P01.terms) expect(t.audio.hu).toBeUndefined();
    expect(RECORDINGS.some((r) => r.lang === 'hu')).toBe(false);
    expect(recordingPath('P01L01T01.hu')).toBeNull();
    expect(recordingPath(undefined)).toBeNull();
  });

  it('marks every recording as waiting for a person’s listening review', () => {
    expect(RECORDINGS.map((r) => r.review)).toEqual(Array(6).fill('unreviewed'));
  });

  it('draws ten situations for lesson 1, five for each expression, every one a drawing of its own', () => {
    const [salut, pa] = [SALUT, PA].map((id) => termOf(P01, id)?.scenes ?? []);
    expect(salut).toEqual([
      'hello.street',
      'hello.door',
      'hello.bakery',
      'hello.podi',
      'hello.park',
    ]);
    expect(pa).toEqual(['bye.gate', 'bye.door', 'bye.path', 'bye.podi', 'bye.park']);
    const all = [...(salut ?? []), ...(pa ?? [])];
    expect(new Set(all.map((id) => courseArt(id))).size).toBe(10);
    // the card's own picture is one of the term's situations
    for (const id of [SALUT, PA]) expect(termOf(P01, id)?.scenes).toContain(termOf(P01, id)?.art);
    // the place gives nothing away: the house, the meadow with Podi and the park are each drawn at a meeting and
    // at a parting
    for (const place of ['door', 'podi', 'park'])
      expect([salut?.includes(`hello.${place}`), pa?.includes(`bye.${place}`)]).toEqual([
        true,
        true,
      ]);
    // Podi is drawn as the learner knows it: the situation with Podi changes with Podi's stage, the others do not
    expect(courseArt('hello.podi', 5)).not.toBe(courseArt('hello.podi', 0));
    // each has a place for its speaker's speech bubble, inside the picture
    for (const id of all) {
      const at = artSays(id);
      expect(at, id).not.toBeNull();
      for (const share of at ?? []) expect(share > 0.05 && share < 0.95, id).toBe(true);
    }
  });

  it('draws five situations for each expression of lessons 2 and 3, told apart by what happens, not by the place', () => {
    const scenes = (id: string) => termOf(P01, id)?.scenes ?? [];
    expect(scenes(BUNA)).toEqual(['hi.gate', 'hi.market', 'hi.path', 'hi.bakery', 'hi.park']);
    expect(scenes(LA_REVEDERE)).toEqual([
      'goodbye.bakery',
      'goodbye.gate',
      'goodbye.market',
      'goodbye.house',
      'goodbye.street',
    ]);
    expect(scenes(BUNA_DIMINEATA)).toEqual([
      'morning.street',
      'morning.bed',
      'morning.podi',
      'morning.bakery',
      'morning.door',
    ]);
    expect(scenes(NOAPTE_BUNA)).toEqual([
      'night.door',
      'night.bed',
      'night.podi',
      'night.street',
      'night.gate',
    ]);
    for (const id of [BUNA, LA_REVEDERE, BUNA_DIMINEATA, NOAPTE_BUNA]) {
      expect(scenes(id)).toContain(termOf(P01, id)?.art);
      for (const scene of scenes(id)) {
        const at = artSays(scene);
        expect(at, scene).not.toBeNull();
        for (const share of at ?? []) expect(share > 0.05 && share < 0.95, scene).toBe(true);
      }
    }
    // the same places are drawn at a meeting and at a leave-taking, in the morning and at night
    for (const place of ['gate', 'market', 'bakery'])
      expect([hasArt(`hi.${place}`), hasArt(`goodbye.${place}`)]).toEqual([true, true]);
    for (const place of ['street', 'bed', 'podi', 'door'])
      expect([hasArt(`morning.${place}`), hasArt(`night.${place}`)]).toEqual([true, true]);
    expect(courseArt('night.podi', 5)).not.toBe(courseArt('night.podi', 0));
  });

  it('draws every illustration of the chapter, each its own, described in three languages without naming the word', () => {
    const art = [...new Set(P01.terms.flatMap((t) => [t.art, ...(t.scenes ?? [])]))];
    expect(art).toHaveLength(30);
    for (const id of art) {
      expect(hasArt(id), id).toBe(true);
      expect(courseArt(id)).toContain('<svg');
      expect(courseArt(id)).not.toContain('<text'); // a picture never shows the answer in writing
    }
    expect(new Set(art.map((id) => courseArt(id))).size).toBe(30);
    expect([...ART_IDS].sort()).toEqual([...art].sort());
    // the description read to a screen reader says what is drawn; it must not give the word away
    for (const table of Object.values(ART_NAMES))
      for (const t of P01.terms)
        for (const id of [t.art, ...(t.scenes ?? [])]) {
          const name = (table[id] ?? '').toLowerCase();
          expect(name.length, id).toBeGreaterThan(8);
          // as a word of its own ("pa" inside "spate" gives nothing away)
          for (const text of [t.text.ro, t.text.hu])
            expect(
              new RegExp(`(^|[^\\p{L}])${text.toLowerCase()}($|[^\\p{L}])`, 'u').test(name),
              `${id}: ${name}`,
            ).toBe(false);
        }
    expect(hasArt('nope')).toBe(false);
    expect(courseArt('nope')).toContain('<svg');
  });
});
