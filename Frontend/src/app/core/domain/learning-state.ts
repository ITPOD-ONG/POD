import { z } from 'zod';
import { ContentIdSchema } from './model';

// The learner's educational record, ported unchanged from the former src/domain/learning-state.ts.

const Timestamp = z.iso.datetime();

export const EducationalStateSchema = z.object({
  attempts: z
    .array(
      z.object({
        id: z.string().min(1),
        sessionId: z.string().min(1),
        lessonId: z.string().min(1),
        lessonVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
        exerciseId: z.string().min(1),
        score: z.number().min(0).max(1),
        at: Timestamp,
      }),
    )
    .refine((attempts) => new Set(attempts.map(({ id }) => id)).size === attempts.length),
  vocabulary: z.record(
    ContentIdSchema,
    z.object({
      box: z.number().int().nonnegative(),
      mistakes: z.number().int().nonnegative(),
      consecutiveMistakes: z.number().int().nonnegative(),
      everMastered: z.boolean(),
      dueAt: Timestamp,
      lastPracticedAt: Timestamp,
    }),
  ),
  completions: z
    .array(z.object({ lessonId: z.string().min(1), at: Timestamp }))
    .refine((items) => new Set(items.map(({ lessonId }) => lessonId)).size === items.length),
});

export type EducationalState = z.infer<typeof EducationalStateSchema>;
export const createEducationalState = (): EducationalState => ({
  attempts: [],
  vocabulary: {},
  completions: [],
});
