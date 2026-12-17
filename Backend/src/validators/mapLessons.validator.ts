import { z } from 'zod';
import { ContentValidationError } from './content.validator.ts';

// content/map-lessons.json: the lessons of the learning map (/map), formerly hard-coded in the prototype's
// shared/core.js. The rules are the ones the map's lesson flow relies on: a lesson teaches at least four words (its
// questions use the first three and fall back to the fourth for the typed answer), the level test teaches none.

const KEY = /^[a-z][a-z0-9_]*$/;
const nonBlank = z.string().refine((value) => value.trim() !== '', 'must not be blank');

const WordSchema = z.strictObject({
  ro: nonBlank,
  hu: nonBlank,
  swatch: z
    .string()
    .regex(/^#[0-9A-F]{6}$/, 'must be a colour like #1A2B3C')
    .optional(),
});

const LessonSchema = z
  .strictObject({
    key: z.string().regex(KEY, 'must be a lowercase content key'),
    number: z.int().positive(),
    kind: z.enum(['lesson', 'podium']),
    title: z.strictObject({ ro: nonBlank, hu: nonBlank }),
    minutes: z.int().positive(),
    words: z.array(WordSchema),
  })
  .superRefine((lesson, ctx) => {
    if (lesson.kind === 'lesson' && lesson.words.length < 4) {
      ctx.addIssue({ code: 'custom', path: ['words'], message: 'a lesson needs at least 4 words' });
    }
    if (lesson.kind === 'podium' && lesson.words.length > 0) {
      ctx.addIssue({ code: 'custom', path: ['words'], message: 'the level test has no words' });
    }
  });

export const MapLessonsSchema = z
  .strictObject({
    description: z.string().optional(),
    lessons: z.array(LessonSchema).min(1),
  })
  .superRefine(({ lessons }, ctx) => {
    const seen = new Set<string>();
    lessons.forEach(({ key }, index) => {
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', index, 'key'],
          message: `duplicate key ${key}`,
        });
      }
      seen.add(key);
    });
  });

export type MapLessonsContent = z.infer<typeof MapLessonsSchema>;
export type MapLessonContent = MapLessonsContent['lessons'][number];

/** Parses and validates map-lessons.json; throws ContentValidationError with every problem found. */
export function parseMapLessons(json: string): MapLessonsContent {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    throw new ContentValidationError([
      `map-lessons.json: ${error instanceof Error ? error.message : String(error)}`,
    ]);
  }
  const result = MapLessonsSchema.safeParse(value);
  if (!result.success) {
    throw new ContentValidationError(
      result.error.issues.map(
        (issue) => `map-lessons.json: ${issue.path.join('.')}: ${issue.message}`,
      ),
    );
  }
  return result.data;
}
