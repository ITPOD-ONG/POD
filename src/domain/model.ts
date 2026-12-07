import { z } from "zod";

export const LocaleSchema = z.enum(["ro", "hu"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const WorldIdSchema = z.enum(["ro_zero", "school", "job"]);
export type WorldId = z.infer<typeof WorldIdSchema>;

export const AgeGroupSchema = z.enum(["child", "teen", "adult"]);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

export const LocalizedTextSchema = z.object({ ro: z.string().min(1), hu: z.string().min(1) });
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const AvatarConfigSchema = z.object({
  body: z.enum(["default", "compact", "tall"]).default("default"),
  skinTone: z.enum(["light", "medium", "deep"]).default("medium"),
  hair: z.enum(["short", "long", "curly", "braids", "bun", "buzz"]).default("short"),
  outfit: z.enum(["teal", "yellow", "navy"]).default("teal"),
  accessoryIds: z.array(z.string().regex(/^[a-z][a-z0-9_]*$/)).default([]),
});
export type AvatarConfig = z.infer<typeof AvatarConfigSchema>;

export const LearnerProfileSchema = z.object({
  profileId: z.literal("local_demo"),
  locale: LocaleSchema,
  ageGroup: AgeGroupSchema,
  selectedWorldId: WorldIdSchema,
  avatar: AvatarConfigSchema,
});
export type LearnerProfile = z.infer<typeof LearnerProfileSchema>;

const ExerciseBaseSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  instruction: LocalizedTextSchema,
  prompt: LocalizedTextSchema,
  feedbackCorrect: LocalizedTextSchema,
  feedbackIncorrect: LocalizedTextSchema,
});

export const ChoiceExerciseSchema = ExerciseBaseSchema.extend({
  type: z.literal("single_choice"),
  options: z.array(z.object({ id: z.string().min(1), text: LocalizedTextSchema })).min(2),
  correctChoiceIds: z.array(z.string().min(1)).length(1),
});

export const TypedExerciseSchema = ExerciseBaseSchema.extend({
  type: z.literal("typed_answer"),
  acceptedAnswerGroupId: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  normalizationRule: z.literal("unicode_casefold_trim_punctuation"),
});

export const ExerciseSchema = z.discriminatedUnion("type", [
  ChoiceExerciseSchema,
  TypedExerciseSchema,
]);
export type Exercise = z.infer<typeof ExerciseSchema>;

export const LessonSchema = z.object({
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
  contentType: z.enum(["lesson", "vocabulary", "exercise", "conversation_step", "ui"]),
  contentId: z.string().min(1),
  locale: LocaleSchema,
  deliveryFilename: z.string().min(1),
  rightsStatus: z.enum(["pending", "cleared", "restricted"]),
  pronunciationReviewStatus: z.enum(["pending", "passed", "failed"]),
  technicalReviewStatus: z.enum(["pending", "passed", "failed"]),
});
export type AudioMetadata = z.infer<typeof AudioMetadataSchema>;
