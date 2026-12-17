import { z } from 'zod';

// Domain values and content schemas, ported unchanged from the former src/domain/model.ts.

export const LocaleSchema = z.enum(['ro', 'hu']);
export type { Locale } from './locale';

export const WorldIdSchema = z.enum(['ro_zero', 'school', 'job']);
export type WorldId = z.infer<typeof WorldIdSchema>;

export const AgeGroupSchema = z.enum(['child', 'teen', 'adult']);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

export const ContentIdSchema = z.string().regex(/^[a-z][a-z0-9_]*$/);

export const AvatarConfigSchema = z.object({
  body: z.enum(['default', 'compact', 'tall']).default('default'),
  skinTone: z.enum(['light', 'medium', 'deep']).default('medium'),
  hair: z.enum(['short', 'long', 'curly', 'braids', 'bun', 'buzz']).default('short'),
  outfit: z.enum(['teal', 'yellow', 'navy']).default('teal'),
  accessoryIds: z.array(ContentIdSchema).default([]),
});
export type AvatarConfig = z.infer<typeof AvatarConfigSchema>;

export const LearnerProfileSchema = z.object({
  profileId: z.literal('local_demo'),
  locale: LocaleSchema,
  ageGroup: AgeGroupSchema,
  selectedWorldId: WorldIdSchema,
  avatar: AvatarConfigSchema,
});
export type LearnerProfile = z.infer<typeof LearnerProfileSchema>;

export const LocalizedTextSchema = z.object({
  ro: z.string().trim().min(1),
  hu: z.string().trim().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const DifficultySchema = z.enum(['foundation', 'practice', 'challenge']);
export type Difficulty = z.infer<typeof DifficultySchema>;
export const AnswerPolicySchema = z.object({
  caseSensitive: z.boolean(),
  punctuation: z.enum(['exact', 'ignore_terminal']),
});
export type AnswerPolicy = z.infer<typeof AnswerPolicySchema>;

const Option = z.object({ id: ContentIdSchema, text: LocalizedTextSchema });
const ExerciseBaseSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  instruction: LocalizedTextSchema,
  prompt: LocalizedTextSchema,
  feedbackCorrect: LocalizedTextSchema,
  feedbackIncorrect: LocalizedTextSchema,
  vocabularyIds: z.array(ContentIdSchema).optional(),
  difficulty: DifficultySchema.optional(),
});

const ChoiceFields = ExerciseBaseSchema.extend({
  options: z.array(Option).min(2),
  correctChoiceIds: z.array(ContentIdSchema).min(1),
});
export const ChoiceExerciseSchema = ChoiceFields.extend({ type: z.literal('single_choice') });

const TextFields = ExerciseBaseSchema.extend({
  acceptedAnswerGroupId: z.string().min(1),
  acceptedAnswers: z.array(z.string().trim().min(1)).min(1),
  normalizationRule: z.literal('unicode_casefold_trim_punctuation'),
  answerPolicy: AnswerPolicySchema.optional(),
});
export const TypedExerciseSchema = TextFields.extend({ type: z.literal('typed_answer') });

export const ExerciseSchema = z
  .discriminatedUnion('type', [
    ChoiceExerciseSchema,
    ChoiceFields.extend({ type: z.literal('multiple_choice') }),
    ChoiceFields.extend({ type: z.literal('vocabulary_recognition') }),
    ChoiceFields.extend({
      type: z.literal('listening_comprehension'),
      audioAssetId: ContentIdSchema,
    }),
    ChoiceFields.extend({ type: z.literal('contextual_dialogue') }),
    TypedExerciseSchema,
    TextFields.extend({ type: z.literal('translation_hu_ro') }),
    TextFields.extend({ type: z.literal('translation_ro_hu') }),
    TextFields.extend({ type: z.literal('missing_words') }),
    ExerciseBaseSchema.extend({
      type: z.literal('ordering'),
      tokens: z.array(Option).min(2),
      correctOrder: z.array(ContentIdSchema).min(2),
    }),
    ExerciseBaseSchema.extend({
      type: z.literal('matching'),
      left: z.array(Option).min(2),
      right: z.array(Option).min(2),
      pairs: z.array(z.object({ leftId: ContentIdSchema, rightId: ContentIdSchema })).min(2),
    }),
  ])
  .superRefine((exercise, context) => {
    const invalid = (message: string) => {
      context.addIssue({ code: 'custom', message });
    };
    const unique = (values: string[]) => new Set(values).size === values.length;
    const subset = (values: string[], allowed: string[]) =>
      unique(values) && unique(allowed) && values.every((id) => allowed.includes(id));
    if ('options' in exercise) {
      if (
        !subset(
          exercise.correctChoiceIds,
          exercise.options.map(({ id }) => id),
        )
      ) {
        invalid('Invalid choice IDs');
      }
      if (exercise.type !== 'multiple_choice' && exercise.correctChoiceIds.length !== 1) {
        invalid('Expected one correct choice');
      }
    }
    if (
      exercise.type === 'ordering' &&
      (exercise.correctOrder.length !== exercise.tokens.length ||
        !subset(
          exercise.correctOrder,
          exercise.tokens.map(({ id }) => id),
        ))
    ) {
      invalid('Expected a complete token order');
    }
    if (
      exercise.type === 'matching' &&
      (exercise.pairs.length !== exercise.left.length ||
        exercise.pairs.length !== exercise.right.length ||
        !subset(
          exercise.pairs.map(({ leftId }) => leftId),
          exercise.left.map(({ id }) => id),
        ) ||
        !subset(
          exercise.pairs.map(({ rightId }) => rightId),
          exercise.right.map(({ id }) => id),
        ))
    ) {
      invalid('Expected distinct one-to-one pairs for all match items');
    }
    if (exercise.type === 'vocabulary_recognition' && !exercise.vocabularyIds?.length) {
      invalid('Vocabulary reference required');
    }
  });
export type Exercise = z.infer<typeof ExerciseSchema>;

export const LessonSchema = z
  .object({
    id: z.string().min(1),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    worldId: WorldIdSchema,
    regionId: z.string().min(1),
    title: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    xpReward: z.number().int().positive(),
    bridgeUnits: z.number().int().nonnegative(),
    prerequisiteLessonIds: z.array(z.string().min(1)),
    exercises: z.array(ExerciseSchema).min(1),
    illustrative: z.literal(true),
  })
  .superRefine((lesson, context) => {
    if (
      new Set(lesson.exercises.map(({ id }) => id)).size !== lesson.exercises.length ||
      lesson.exercises.some(({ lessonId }) => lessonId !== lesson.id)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Lesson exercises must be unique and belong to the lesson',
      });
    }
  });
export type Lesson = z.infer<typeof LessonSchema>;

export const RegionSchema = z.object({
  id: z.string().min(1),
  worldId: WorldIdSchema,
  name: LocalizedTextSchema,
  unlockXp: z.number().int().nonnegative(),
});
export type Region = z.infer<typeof RegionSchema>;

export const LearningWorldSchema = z.object({
  id: WorldIdSchema,
  name: LocalizedTextSchema,
  available: z.boolean(),
  regions: z.array(RegionSchema).min(1),
});
export type LearningWorld = z.infer<typeof LearningWorldSchema>;

export const AudioMetadataSchema = z.object({
  audioAssetId: z.string().min(1),
  contentType: z.enum(['lesson', 'vocabulary', 'exercise', 'conversation_step', 'ui']),
  contentId: z.string().min(1),
  locale: LocaleSchema,
  deliveryFilename: z.string().min(1),
  rightsStatus: z.enum(['pending', 'cleared', 'restricted']),
  pronunciationReviewStatus: z.enum(['pending', 'passed', 'failed']),
  technicalReviewStatus: z.enum(['pending', 'passed', 'failed']),
});
export type AudioMetadata = z.infer<typeof AudioMetadataSchema>;
