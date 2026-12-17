import { evaluateExercise, evaluateText, normalizeAnswer } from './evaluation';
import { ExerciseSchema, type AudioMetadata, type Exercise } from './model';

// Ported from the former src/domain/evaluation.test.ts.

const typed: Exercise = {
  id: 'typed',
  lessonId: 'lesson',
  type: 'typed_answer',
  instruction: { ro: 'Scrie', hu: 'Írd le' },
  prompt: { ro: 'Salut', hu: 'Köszönés' },
  feedbackCorrect: { ro: 'Corect', hu: 'Helyes' },
  feedbackIncorrect: { ro: 'Nu', hu: 'Nem' },
  acceptedAnswerGroupId: 'answers',
  acceptedAnswers: ['Bună ziua', 'Buna ziua'],
  normalizationRule: 'unicode_casefold_trim_punctuation',
};

describe('exercise evaluation', () => {
  it('normalizes Unicode case, whitespace and punctuation deterministically', () => {
    expect(normalizeAnswer('  BUNĂ,   ziua! ')).toBe('bună, ziua');
  });

  it('accepts only explicitly listed normalized answers', () => {
    expect(evaluateExercise(typed, { type: 'typed_answer', answer: 'Bună ziua!' }).correct).toBe(
      true,
    );
    expect(evaluateExercise(typed, { type: 'typed_answer', answer: 'Buna ziua' }).correct).toBe(
      true,
    );
    expect(evaluateExercise(typed, { type: 'typed_answer', answer: 'Salut' }).correct).toBe(false);
  });

  it('preserves meaning, treats missing diacritics as assistance, and supports strict case and punctuation', () => {
    expect(evaluateText('Iti place', ['Îți place']).spellingHint).toBe('check_diacritics');
    expect(evaluateText('Iti place', ['Îți place']).correct).toBe(false);
    expect(evaluateText('Îţi place', ['Îți place']).correct).toBe(true);
    expect(evaluateText('Bună   ziua!', ['Bună ziua']).correct).toBe(true);
    expect(evaluateText('Nu pleca', ['Nu, pleca']).correct).toBe(false);
    expect(evaluateText('Pleci?', ['Pleci.']).correct).toBe(false);
    expect(evaluateText('s-a', ['sa']).correct).toBe(false);
    const strict = { caseSensitive: true, punctuation: 'exact' } as const;
    expect(evaluateText('ana', ['Ana.'], strict).correct).toBe(false);
    expect(evaluateText('Ana', ['Ana.'], strict).correct).toBe(false);
    expect(evaluateText('Ana.', ['Ana.'], strict).correct).toBe(true);
  });

  it.each([
    ['translation_hu_ro', 'Bună ziua', 'Bună ziua!'],
    ['translation_ro_hu', 'Ő', 'ő'],
    ['missing_words', 'mulțumesc', 'Mulțumesc'],
  ] as const)('evaluates %s against explicit authored alternatives', (type, expected, answer) => {
    const exercise = ExerciseSchema.parse({ ...typed, type, acceptedAnswers: [expected] });
    expect(evaluateExercise(exercise, { type, answer }).correct).toBe(true);
  });

  const options = ['one', 'two', 'three'].map((id) => ({ id, text: { ro: id, hu: id } }));

  it('scores multiple choice with partial credit while penalizing incorrect selections', () => {
    const exercise = ExerciseSchema.parse({
      ...typed,
      type: 'multiple_choice',
      options,
      correctChoiceIds: ['one', 'two'],
    });
    const submit = (selectedChoiceIds: string[]) =>
      evaluateExercise(exercise, { type: 'multiple_choice', selectedChoiceIds });
    expect(submit(['one'])).toMatchObject({ correct: false, score: 0.5 });
    expect(submit(['three', 'two', 'one'])).toMatchObject({ correct: false, score: 0.5 });
    expect(submit(['one', 'one', 'two']).score).toBe(0);
    expect(submit(['two', 'one']).correct).toBe(true);
  });

  it('scores ordering and matching and rejects malformed authored keys', () => {
    const ordering = ExerciseSchema.parse({
      ...typed,
      type: 'ordering',
      tokens: options,
      correctOrder: ['one', 'two', 'three'],
    });
    expect(
      evaluateExercise(ordering, { type: 'ordering', tokenIds: ['one', 'three', 'two'] }).score,
    ).toBeCloseTo(1 / 3);
    expect(
      evaluateExercise(ordering, { type: 'ordering', tokenIds: ['one', 'one', 'two'] }).score,
    ).toBe(0);
    const pairs = options.map(({ id }) => ({ leftId: id, rightId: id }));
    const matching = ExerciseSchema.parse({
      ...typed,
      type: 'matching',
      left: options,
      right: options,
      pairs,
    });
    expect(
      evaluateExercise(matching, { type: 'matching', pairs: pairs.slice(0, 1) }).score,
    ).toBeCloseTo(1 / 3);
    expect(
      evaluateExercise(matching, { type: 'matching', pairs: [...pairs].reverse() }).correct,
    ).toBe(true);
    expect(
      ExerciseSchema.safeParse({ ...ordering, correctOrder: ['one', 'one', 'two'] }).success,
    ).toBe(false);
    expect(ExerciseSchema.safeParse({ ...matching, pairs: pairs.slice(0, 2) }).success).toBe(false);
  });

  it.each(['vocabulary_recognition', 'contextual_dialogue'] as const)(
    'evaluates %s choices',
    (type) => {
      const config = { ...typed, type, options, correctChoiceIds: ['one'] };
      if (type === 'vocabulary_recognition') {
        expect(ExerciseSchema.safeParse(config).success).toBe(false);
      }
      const exercise = ExerciseSchema.parse({ ...config, vocabularyIds: ['word'] });
      expect(evaluateExercise(exercise, { type, selectedChoiceIds: ['one'] }).correct).toBe(true);
    },
  );

  it('requires qualified audio associated with the listening exercise', () => {
    const exercise = ExerciseSchema.parse({
      ...typed,
      type: 'listening_comprehension',
      options,
      correctChoiceIds: ['one'],
      audioAssetId: 'recording',
    });
    const submit = {
      type: 'listening_comprehension',
      selectedChoiceIds: ['one'],
    } satisfies Parameters<typeof evaluateExercise>[1];
    const recording: AudioMetadata = {
      audioAssetId: 'recording',
      contentType: 'exercise',
      contentId: exercise.id,
      locale: 'ro',
      deliveryFilename: 'fixture.m4a',
      rightsStatus: 'cleared',
      pronunciationReviewStatus: 'passed',
      technicalReviewStatus: 'passed',
    };
    expect(evaluateExercise(exercise, submit).unavailable).toBe('audio_unavailable');
    expect(
      evaluateExercise(exercise, submit, [{ ...recording, rightsStatus: 'restricted' }]).correct,
    ).toBe(false);
    expect(evaluateExercise(exercise, submit, [{ ...recording, contentId: 'other' }]).correct).toBe(
      false,
    );
    expect(evaluateExercise(exercise, submit, [recording]).correct).toBe(true);
  });
});

describe('audio metadata', () => {
  // Ported from the former src/media/audio.test.ts.
  it('exposes only rights-cleared, reviewed human recordings', async () => {
    const { resolvePlayableAudio } = await import('./audio');
    const base: AudioMetadata = {
      audioAssetId: 'audio_one',
      contentType: 'vocabulary',
      contentId: 'word_one',
      locale: 'ro',
      deliveryFilename: 'audio_one.m4a',
      rightsStatus: 'pending',
      pronunciationReviewStatus: 'pending',
      technicalReviewStatus: 'pending',
    };
    expect(resolvePlayableAudio('audio_one', [base])).toBeNull();
    const cleared = {
      ...base,
      rightsStatus: 'cleared',
      pronunciationReviewStatus: 'passed',
      technicalReviewStatus: 'passed',
    } satisfies AudioMetadata;
    expect(resolvePlayableAudio('audio_one', [cleared])).toEqual(cleared);
  });
});
