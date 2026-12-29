/*
 * The course (Phase 10, D-061): the lessons a chapter of the learning path teaches, as data. A pack holds terms with
 * stable ids, and lessons that are ordered lists of exercises about those terms. Nothing here knows a chapter by name:
 * Greetings, Numbers and Family are packs of the same shape, played by the same engine (session.ts) and drawn by the
 * same exercise components (features/map/course/).
 *
 *   pack     { v: 1, id, langs: { target, familiar }, terms, lessons }
 *   term     { id, text: { ro, hu }, audio: { ro?: recording id }, art: illustration id, scenes?, said? }
 *   lesson   { id, terms: [term id], recall?: [term id], sentences?, baseline?, varied?, steps: [exercise] }
 *   exercise { kind, stage, baseline?, … } (see ExerciseSpec)
 *
 * Ids are stable: recordings, illustrations and results refer to them. A recording is named by its id in the audio
 * manifest, never by a file name. The interface language is not part of a pack: instructions are interface text;
 * a pack holds only what is taught (the target language) and what it means (the familiar language).
 */

/** A language that is taught or that the learner already knows. */
export type CourseLang = 'ro' | 'hu';
/** What a pack teaches (`target`) to learners who know `familiar`. It follows the world, never the interface. */
export type CourseLangs = Readonly<{ target: CourseLang; familiar: CourseLang }>;

export type Term = Readonly<{
  id: string;
  text: Readonly<Record<CourseLang, string>>;
  /** The recording of the term by language, as an audio manifest id. A language without one has no recording. */
  audio: Readonly<Partial<Record<CourseLang, string>>>;
  /** The illustration that means this term, as a semantic id (features/map/course/art). */
  art: string;
  /**
   * The situations the term is shown in, each an illustration of its own (Phase 10.1). A lesson takes them in turn,
   * so the learner meets the word in several places and cannot learn one picture instead of the word. Left out: the
   * term has the one illustration, `art`.
   */
  scenes?: readonly string[];
  /**
   * The kind of situation the term is said in, as a name of the pack's own ('meeting', 'parting'). Two terms said
   * in the same kind of situation would both be right for one picture, so neither is ever offered as the wrong
   * answer to the other (the validator refuses it). Left out: the term is told apart by its meaning alone.
   */
  said?: string;
}>;

/** A sentence with one place for a word: `{0}` in each language's frame. */
export type Sentence = Readonly<{ id: string; frame: Readonly<Record<CourseLang, string>> }>;

/**
 * The mechanisms. `intro` and `pronounce` are not assessed. Every other kind asks for one answer about one term,
 * except `match`, which asks for one answer per pair.
 *   intro           the term's card: recording, word, illustration, meaning
 *   listen-image    the recording plays; the learner chooses the illustration (no written answer before the response)
 *   read-image      the written word; the learner chooses the illustration (nothing plays before the response)
 *   image-word      the illustration; the learner chooses the written word
 *   match           words and illustrations to pair (tap two cards, or drag one onto the other)
 *   missing-letter  the word with one letter left out, and letters to choose from
 *   write-word      the whole word, typed
 *   missing-word    a sentence with a gap, and words to choose from
 *   substitute      a sentence whose word is to be replaced by the one an illustration shows
 *   pronounce       the learner listens, records themselves on their device and listens back (never scored)
 *   fits            a situation and an expression said in it: does the expression belong there? (yes or no)
 *   build-word      the word's letters as tiles, to put in order
 *   dialogue        a situation with an empty speech bubble; the learner chooses what is said
 *   story           several situations in a row, each with its speech bubble: one answer per situation
 */
export type ExerciseKind = ExerciseSpec['kind'];

type Placed = {
  /** The stage of the lesson the exercise belongs to (1, 2, …): the progress bar's sections. */
  stage: number;
  /** Counted in the lesson's score. Left out: guided reinforcement outside the baseline. */
  baseline?: boolean;
};
export type ChoiceKind = 'listen-image' | 'read-image' | 'image-word';
export type ExerciseSpec = Readonly<
  Placed &
    (
      | { kind: 'intro'; term: string }
      /** `options`: the terms offered, the right one among them (default: the lesson's terms). */
      | { kind: ChoiceKind; term: string; options?: readonly string[] }
      | { kind: 'match'; terms: readonly string[] }
      /** `at`: the index of the letter left out of the target text; `letters`: the keys offered. */
      | { kind: 'missing-letter'; term: string; at: number; letters: readonly string[] }
      | { kind: 'write-word'; term: string }
      | { kind: 'missing-word'; sentence: string; term: string; options?: readonly string[] }
      /** The sentence is shown with `from`'s word; the illustration shows `term`, whose word replaces it. */
      | {
          kind: 'substitute';
          sentence: string;
          from: string;
          term: string;
          options?: readonly string[];
        }
      | { kind: 'pronounce'; term: string }
      /**
       * `term`'s word is said in a situation of `scene` (a term's id): right is "yes" when they are the same term.
       * The answer is about `term`.
       */
      | { kind: 'fits'; term: string; scene: string }
      /** `extra`: letters offered beside the word's own, which belong nowhere. */
      | { kind: 'build-word'; term: string; extra?: readonly string[] }
      | { kind: 'dialogue'; term: string; options?: readonly string[] }
      /** `art`: the illustration of each situation, when the story is told with particular ones. */
      | {
          kind: 'story';
          terms: readonly string[];
          art?: readonly string[];
          options?: readonly string[];
        }
    )
>;

export type CourseLesson = Readonly<{
  id: string;
  /** The lesson's vocabulary, in teaching order: what it teaches, scores and lets the learner say and write. */
  terms: readonly string[];
  /**
   * Terms of earlier lessons that this lesson brings back (Phase 10.1): as questions of their own, which are never
   * scored and need no card, and as options beside the lesson's own terms. Left out: the lesson uses its terms only.
   */
  recall?: readonly string[];
  sentences?: readonly Sentence[];
  /** How many baseline answers the lesson must have (the validator checks the steps against it). */
  baseline?: number;
  /** About how long the lesson takes, in minutes: guidance for the learner, never a timer. */
  minutes?: number;
  /**
   * The varied flow (Phase 10.1): within a stage the exercises are put in an order of their own for every session,
   * no kind twice in a row where that can be avoided, and a mistake is reviewed in another kind of exercise. Cards
   * stay where they are. Left out: the steps are played as listed and reviewed as session.ts describes for them.
   */
  varied?: boolean;
  steps: readonly ExerciseSpec[];
}>;

export const COURSE_VERSION = 1;
export type CoursePack = Readonly<{
  v: typeof COURSE_VERSION;
  id: string;
  langs: CourseLangs;
  terms: readonly Term[];
  lessons: readonly CourseLesson[];
}>;

/** A source of numbers in [0, 1): passed in, so that every rule stays deterministic under test. */
export type CourseRandom = () => number;

export const termOf = (pack: CoursePack, id: string): Term | undefined =>
  pack.terms.find((term) => term.id === id);
export const lessonOf = (pack: CoursePack, id: string): CourseLesson | undefined =>
  pack.lessons.find((lesson) => lesson.id === id);

/** The illustrations a term can be shown with: its situations, or its one picture. */
export const scenesOf = (term: Term): readonly string[] =>
  term.scenes?.length ? term.scenes : [term.art];

/**
 * The terms a step asks an answer about: one per pair for a match and per situation for a story, none for a card or
 * a recording of oneself.
 */
export function assessedTerms(spec: ExerciseSpec): readonly string[] {
  switch (spec.kind) {
    case 'intro':
    case 'pronounce':
      return [];
    case 'match':
    case 'story':
      return spec.terms;
    default:
      return [spec.term];
  }
}

/** The answers of a lesson that count in its score. */
export const baselineAnswers = (lesson: CourseLesson): number =>
  lesson.steps.reduce((n, spec) => n + (spec.baseline ? assessedTerms(spec).length : 0), 0);
