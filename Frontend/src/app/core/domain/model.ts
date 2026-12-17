import { z } from 'zod';

// Learner-facing domain values, ported unchanged from the former src/domain/model.ts.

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
