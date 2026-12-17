import { z } from 'zod';
import {
  LearningWorldSchema,
  LessonSchema,
  type Exercise,
  type LocalizedText,
} from '../../../core/domain/model';

/** GET /development-lesson, validated with the former content schemas. */
export const DevelopmentContentSchema = z.object({
  lesson: LessonSchema,
  worlds: z.array(LearningWorldSchema),
});
export type DevelopmentContent = z.infer<typeof DevelopmentContentSchema>;

/** The two exercise types this page can play; any other type shows "unavailable", as before. */
export type PlayableExercise = Extract<Exercise, { type: 'single_choice' | 'typed_answer' }>;
export const isPlayable = (exercise: Exercise | undefined): exercise is PlayableExercise =>
  exercise?.type === 'single_choice' || exercise?.type === 'typed_answer';

/**
 * The feedback line, kept structured so the page words it in its language. A missing text reads "unavailable";
 * the diacritics hint is appended after it, as the former page did.
 */
export type LessonFeedback = Readonly<{
  correct: boolean;
  message:
    | Readonly<{ kind: 'text'; text: LocalizedText | null; checkDiacritics: boolean }>
    | Readonly<{ kind: 'storage_error' }>;
}>;
