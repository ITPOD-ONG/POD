import { beforeAll, describe, expect, it } from 'vitest';
import { readContentSources } from '../scripts/import-content.ts';
import { permissiveEdits } from './contentFixtures.ts';
import { ContentImportService } from '../src/services/ContentImportService.ts';
import {
  ContentValidationError,
  type TemplateSources,
} from '../src/validators/content.validator.ts';

// Mirrors the former src/content/importer.test.ts and adds the rules it did not cover.

let sources: TemplateSources;
let worldStructure: string;

beforeAll(async () => {
  ({ sources, worldStructure } = await readContentSources());
});

const validate = (overrides: Partial<TemplateSources> = {}, structure = worldStructure) =>
  ContentImportService.validate({ ...sources, ...overrides }, structure);

/** The validation issues, or [] when the content is valid. */
function issuesOf(run: () => unknown): string[] {
  try {
    run();
    return [];
  } catch (error) {
    if (error instanceof ContentValidationError) return [...error.issues];
    throw error;
  }
}

describe('content validation', () => {
  it('imports all seven illustrative templates and finds the development lesson', () => {
    const { bundle, warnings } = validate();
    expect(warnings).toEqual([]);
    expect(bundle.developmentLessonKey).toBe('example_lesson_greetings_001');
    const lessonExercises = bundle.exercises.filter(
      (row) => row.lesson_id === bundle.developmentLessonKey,
    );
    expect(lessonExercises).toHaveLength(2);
    expect(lessonExercises[0]?.vocabularyKeys).toEqual(['example_vocab_buna_ziua_001']);
    expect(bundle.steps).toHaveLength(6);
    expect(bundle.audioAssets.filter((row) => row.review_status === 'approved')).toEqual([]);
  });

  it('resolves the defaults the former importer applied', () => {
    const { bundle } = validate();
    const [waiter, school] = bundle.conversations;
    expect(waiter).toMatchObject({
      worldKey: 'job',
      resolvedCategory: 'serve_guest',
      resolvedMinDifficulty: 'foundation',
      resolvedMaxDifficulty: 'challenge',
      outfitTags: ['profession_waiter', 'activity_service'],
    });
    expect(school?.worldKey).toBe('ro_zero');
    const typed = bundle.exercises.find((row) => row.exercise_type === 'typed_answer');
    expect(typed).toMatchObject({
      caseSensitive: false,
      punctuation: 'ignore_terminal',
      choices: [],
    });
    const choice = bundle.steps.find((row) => row.step_type === 'choice');
    expect(choice?.choices.map(({ key, nextStepKey }) => [key, nextStepKey])).toEqual([
      ['choice_a', 'example_step_waiter_typed_003'],
      ['choice_b', 'example_step_waiter_retry_004'],
    ]);
    expect(bundle.steps.find((row) => row.step_type === 'typed_answer')?.resolvedAnswerLocale).toBe(
      'ro',
    );
  });

  it('keeps the original CSV shape readable when adaptive columns are absent', () => {
    const exercises = sources.exercises
      .replace(',vocabulary_ids,difficulty', '')
      .replace(/,example_vocab_buna_ziua_001,(foundation|practice)/g, '');
    const { bundle } = validate({ exercises });
    expect(bundle.exercises).toHaveLength(2);
    expect(bundle.exercises[0]?.difficulty).toBeNull();
  });

  it('rejects a broken prerequisite relationship', () => {
    const lessons = sources.lessons.replace(
      ',example_lesson_greetings_001,,draft',
      ',missing_lesson,,draft',
    );
    expect(issuesOf(() => validate({ lessons }))).toContain(
      'lesson example_lesson_introduction_002: missing prerequisite missing_lesson',
    );
  });

  it('rejects a prerequisite cycle', () => {
    const lessons = sources.lessons.replace(
      'example_level_a0,1,Saluturi de bază,Alapvető köszönések,Învață să saluți și să răspunzi politicos.,Tanulj meg köszönni és udvariasan válaszolni.,6,,',
      'example_level_a0,1,Saluturi de bază,Alapvető köszönések,Învață să saluți și să răspunzi politicos.,Tanulj meg köszönni és udvariasan válaszolni.,6,example_lesson_introduction_002,',
    );
    expect(lessons).not.toBe(sources.lessons);
    expect(
      issuesOf(() => validate({ lessons })).some((issue) =>
        issue.startsWith('lesson prerequisite cycle'),
      ),
    ).toBe(true);
  });

  it('rejects foreign answer groups, audio with the wrong owner and nonrecoverable branches', () => {
    expect(() =>
      validate({
        accepted_answers: sources.accepted_answers.replace(
          'example_answer_group_greeting_001',
          'other_group',
        ),
      }),
    ).toThrow(/wrong target or answer group/);
    expect(() =>
      validate({
        conversation_steps: sources.conversation_steps.replace(
          'example_audio_waiter_intro_ro_003',
          'example_audio_buna_ziua_ro_001',
        ),
      }),
    ).toThrow(/wrong or unapproved audio/);
    expect(() =>
      validate({
        conversation_steps: sources.conversation_steps.replace(
          ',example_step_waiter_typed_003,,,,Formula',
          ',example_step_waiter_retry_004,,,,Formula',
        ),
      }),
    ).toThrow(/No recovery path/);
  });

  it('rejects an approved illustrative row', () => {
    const lessons = sources.lessons.replace(
      ',,,draft,,,pending,true',
      ',,,approved,,,cleared,true',
    );
    expect(issuesOf(() => validate({ lessons }))).toContain(
      'lessons: illustrative row cannot be approved',
    );
  });

  it('rejects a second primary answer', () => {
    const accepted_answers = sources.accepted_answers.replace(
      'Buna ziua,unicode_casefold_trim_punctuation,false',
      'Buna ziua,unicode_casefold_trim_punctuation,true',
    );
    expect(issuesOf(() => validate({ accepted_answers }))).toContain(
      'answer group exercise:example_exercise_greeting_typed_002:example_answer_group_greeting_001:ro: requires one primary',
    );
  });

  it('rejects a single-choice exercise with two correct options', () => {
    const exercises = sources.exercises.replace(
      ',option_a,,selected_ids',
      ',option_a|option_b,,selected_ids',
    );
    expect(issuesOf(() => validate({ exercises }))).toContain(
      'exercise example_exercise_greeting_choice_001: Expected one correct choice',
    );
  });

  it('reports malformed cells with the file and row', () => {
    const lessons = sources.lessons.replace(
      '1.0.0,example_track_ro_zero',
      'one,example_track_ro_zero',
    );
    expect(issuesOf(() => validate({ lessons }))[0]).toMatch(
      /^lessons\.csv row 2: content_version:/,
    );
  });

  it('rejects a journey whose stages are out of order and a placement outside its world', () => {
    const structure = JSON.parse(worldStructure) as {
      companionJourneys: { checkpoints: { stage: string }[] }[];
      lessonPlacements: { regionKey: string }[];
    };
    const [journey] = structure.companionJourneys;
    const [placement] = structure.lessonPlacements;
    if (!journey?.checkpoints[0] || !placement) throw new Error('fixture changed');
    journey.checkpoints[0].stage = 'cracked_egg';
    placement.regionKey = 'school_start';
    const issues = issuesOf(() => validate({}, JSON.stringify(structure)));
    expect(issues).toContain(
      'companion journey ro_zero: Companion journeys require ordered stages, unique checkpoints and unique lesson bindings',
    );
    expect(issues).toContain(
      'lesson placement example_lesson_greetings_001: region school_start is not in world ro_zero',
    );
  });
});

describe('equivalence with the former importer', () => {
  it('accepts what it accepted: repeated sequence numbers and IDs, malformed ignored cells, blank side text', () => {
    const edits = permissiveEdits(sources);
    expect(edits.lessons).not.toBe(sources.lessons);
    const { bundle, warnings } = validate(edits);
    expect(warnings).toEqual([
      'lessons.csv row 2: estimated_minutes "six" is malformed; stored empty',
    ]);
    expect(bundle.lessons[0]?.estimated_minutes).toBeNull();
    expect(bundle.lessons.map(({ sequence_no }) => sequence_no)).toEqual([1, 1]);
    expect(bundle.lessons[1]?.title_ro).toBe('  ');
    expect(bundle.exercises.map(({ sequence_no, sortOrder }) => [sequence_no, sortOrder])).toEqual([
      [1, 0],
      [1, 1],
    ]);
    expect(bundle.exercises[0]?.vocabularyKeys).toEqual([
      'example_vocab_buna_ziua_001',
      'example_vocab_buna_ziua_001',
    ]);
  });

  it('rejects what it rejected: a blank development lesson title and a blank hint', () => {
    const lessons = sources.lessons.replace('Saluturi de bază,', '   ,');
    expect(issuesOf(() => validate({ lessons }))).toEqual([
      'lesson example_lesson_greetings_001: the development lesson needs a title and summary in both languages',
    ]);
    const conversation_steps = sources.conversation_steps.replace(
      'Formula este folosită după o mulțumire.,A kifejezést köszönet után használjuk.',
      ' , ',
    );
    expect(issuesOf(() => validate({ conversation_steps }))).toEqual([
      'conversation example_conversation_waiter_001: Step example_step_waiter_retry_004 hint cannot be blank',
    ]);
  });

  it('still rejects a malformed value in a column the former importer checked', () => {
    const exercises = sources.exercises.replace(
      'example_lesson_greetings_001,2,typed_answer',
      'example_lesson_greetings_001,two,typed_answer',
    );
    expect(issuesOf(() => validate({ exercises }))[0]).toMatch(
      /^exercises\.csv row 3: sequence_no:/,
    );
  });
});
