/*
 * Checks a course pack before it is played (Phase 10, D-061). Pure; it returns what is wrong and repairs nothing. A
 * pack with a note is not played: an exercise with two plausible answers, an answer that is not among its options or
 * a recording that does not exist would teach something false.
 */
import { gapped, tilesOf } from './answers';
import {
  assessedTerms,
  baselineAnswers,
  COURSE_VERSION,
  scenesOf,
  termOf,
  type CoursePack,
  type CourseLesson,
  type ExerciseSpec,
} from './types';

export const TERM_ID = /^P\d{2}L\d{2}T\d{2}$/;
export const LESSON_ID = /^P\d{2}L\d{2}$/;

const distinct = (values: readonly string[]): boolean => new Set(values).size === values.length;
const fold = (text: string): string => text.normalize('NFC').trim().toLocaleLowerCase();

/** The notes about one pack: empty when it can be played. `recordings`: the audio manifest's ids. */
export function validateCourse(pack: CoursePack, recordings: readonly string[]): string[] {
  const notes: string[] = [],
    note = (where: string, what: string): void => {
      notes.push(`${where}: ${what}`);
    };
  if ((pack.v as number) !== COURSE_VERSION) note(pack.id, 'unknown version');
  if (pack.langs.target === pack.langs.familiar)
    note(pack.id, 'teaches the language it explains in');
  if (!distinct(pack.terms.map((t) => t.id))) note(pack.id, 'a term id is used twice');
  if (!distinct(pack.lessons.map((l) => l.id))) note(pack.id, 'a lesson id is used twice');
  for (const term of pack.terms) {
    if (!TERM_ID.test(term.id)) note(term.id, 'not a term id');
    if (!term.text.ro.trim() || !term.text.hu.trim()) note(term.id, 'a text is missing');
    if (!term.art) note(term.id, 'no illustration');
    if (term.scenes && (!distinct(term.scenes) || term.scenes.some((scene) => !scene)))
      note(term.id, 'a situation is empty or listed twice');
    for (const id of Object.values(term.audio))
      if (!recordings.includes(id)) note(term.id, `no recording ${id}`);
  }
  for (const lesson of pack.lessons) checkLesson(pack, lesson, note);
  return notes;
}

function checkLesson(
  pack: CoursePack,
  lesson: CourseLesson,
  note: (where: string, what: string) => void,
): void {
  const { target, familiar } = pack.langs,
    here = lesson.id;
  if (!LESSON_ID.test(lesson.id)) note(here, 'not a lesson id');
  if (!lesson.terms.length || !distinct(lesson.terms)) note(here, 'terms missing or repeated');
  for (const id of lesson.terms) if (!termOf(pack, id)) note(here, `unknown term ${id}`);
  // A term can be brought back only from a lesson that comes before this one: the learner has met it.
  const recall = lesson.recall ?? [],
    earlier = pack.lessons.slice(0, pack.lessons.indexOf(lesson)).flatMap((l) => l.terms),
    known = [...lesson.terms, ...recall];
  for (const id of recall)
    if (lesson.terms.includes(id) || !earlier.includes(id))
      note(here, `${id} is not a term of an earlier lesson`);
  if (lesson.baseline !== undefined && baselineAnswers(lesson) !== lesson.baseline)
    note(
      here,
      `${String(baselineAnswers(lesson))} baseline answers, ${String(lesson.baseline)} expected`,
    );
  if (!distinct((lesson.sentences ?? []).map((s) => s.id)))
    note(here, 'a sentence id is used twice');

  /** The terms offered together must be told apart by word, by meaning and by picture: one answer only. */
  const apart = (at: string, ids: readonly string[]): void => {
    const terms = ids.flatMap((id) => termOf(pack, id) ?? []);
    if (ids.length < 2 || !distinct(ids) || terms.length !== ids.length) {
      note(at, 'needs at least two known, different options');
      return;
    }
    if (!distinct(terms.map((t) => fold(t.text[target]))))
      note(at, 'two options are written alike');
    if (!distinct(terms.map((t) => fold(t.text[familiar])))) note(at, 'two options mean the same');
    if (!distinct(terms.flatMap((t) => scenesOf(t)))) note(at, 'two options share an illustration');
  };
  /**
   * The options of a question and the terms that are its answers. Every option is a term the learner has met, and
   * no option could be said where an answer is said: one picture would then fit two of the words offered.
   */
  const offered = (at: string, options: readonly string[], answers: readonly string[]): void => {
    apart(at, options);
    for (const id of options)
      if (!known.includes(id)) note(at, `${id} is not of this lesson, nor brought back by it`);
    for (const answer of answers) {
      const said = termOf(pack, answer)?.said;
      if (said && options.some((id) => id !== answer && termOf(pack, id)?.said === said))
        note(at, 'two options fit the same situation');
    }
  };
  const introduced = new Set<string>();
  lesson.steps.forEach((spec: ExerciseSpec, i) => {
    const at = `${here} step ${String(i + 1)} (${spec.kind})`;
    if (!Number.isInteger(spec.stage) || spec.stage < 1) note(at, 'no stage');
    for (const id of assessedTerms(spec)) {
      if (lesson.terms.includes(id)) {
        if (!introduced.has(id)) note(at, `${id} is asked before its card`);
      } else if (!recall.includes(id)) note(at, `${id} is not of this lesson`);
      // a term brought back is practised, never scored: the score is about what this lesson teaches
      else if (spec.baseline) note(at, `${id} is brought back: it cannot count in the score`);
    }
    switch (spec.kind) {
      case 'intro':
        if (!lesson.terms.includes(spec.term)) note(at, `${spec.term} is not of this lesson`);
        introduced.add(spec.term);
        break;
      case 'listen-image':
      case 'read-image':
      case 'image-word': {
        const options = spec.options ?? lesson.terms;
        if (!options.includes(spec.term)) note(at, 'the answer is not among the options');
        offered(at, options, [spec.term]);
        if (spec.kind === 'listen-image' && !termOf(pack, spec.term)?.audio[target])
          note(at, 'no recording to listen to');
        break;
      }
      case 'match':
        offered(at, spec.terms, spec.terms);
        break;
      case 'missing-letter': {
        const gap = gapped(termOf(pack, spec.term)?.text[target] ?? '', spec.at);
        if (!gap) note(at, 'no letter at that place');
        else if (spec.letters.filter((l) => l.normalize('NFC') === gap.answer).length !== 1)
          note(at, 'the letter left out must be among the keys, once');
        if (spec.letters.length < 2 || !distinct(spec.letters.map((l) => l.normalize('NFC'))))
          note(at, 'needs at least two different keys');
        break;
      }
      case 'missing-word':
      case 'substitute': {
        const sentence = lesson.sentences?.find((s) => s.id === spec.sentence);
        if (!sentence) note(at, `unknown sentence ${spec.sentence}`);
        else if (!sentence.frame[target].includes('{0}'))
          note(at, 'the sentence has no place for a word');
        const options = spec.options ?? lesson.terms;
        if (!options.includes(spec.term)) note(at, 'the answer is not among the options');
        offered(at, options, [spec.term]);
        if (spec.kind === 'substitute' && (spec.from === spec.term || !termOf(pack, spec.from)))
          note(at, 'needs another known word to replace');
        break;
      }
      case 'write-word':
      case 'pronounce':
        if (!lesson.terms.includes(spec.term)) note(at, `${spec.term} is not of this lesson`);
        break;
      case 'fits': {
        if (!known.includes(spec.scene))
          note(at, `${spec.scene} is not of this lesson, nor brought back by it`);
        // "no" must be beyond doubt: an expression that is said in such a situation too is never asked as wrong
        const said = termOf(pack, spec.term)?.said;
        if (spec.scene !== spec.term && said && termOf(pack, spec.scene)?.said === said)
          note(at, 'the expression would fit the situation');
        break;
      }
      case 'build-word':
        if (tilesOf(termOf(pack, spec.term)?.text[target] ?? '').length < 2)
          note(
            at,
            'tiles are for a word of two letters or more, or an expression of two words or more',
          );
        break;
      case 'dialogue': {
        const options = spec.options ?? lesson.terms;
        if (!options.includes(spec.term)) note(at, 'the answer is not among the options');
        offered(at, options, [spec.term]);
        break;
      }
      case 'story': {
        const options = spec.options ?? lesson.terms;
        if (spec.terms.length < 2 || !distinct(spec.terms))
          note(at, 'needs two situations or more');
        if (spec.terms.some((id) => !options.includes(id)))
          note(at, 'an answer is not among the options');
        offered(at, options, spec.terms);
        if (spec.art) {
          if (spec.art.length !== spec.terms.length) note(at, 'one illustration per situation');
          spec.terms.forEach((id, n) => {
            const term = termOf(pack, id),
              art = spec.art?.[n];
            if (term && art && !scenesOf(term).includes(art))
              note(at, `${art} is not a situation of ${id}`);
          });
        }
        break;
      }
    }
  });
}
