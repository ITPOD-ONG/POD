import former from '../../../../../../Backend/tests/fixtures/former-development-lesson.json';
import { LearningWorldSchema, LessonSchema } from '../model';

// Spec-only: the lesson and worlds the former app gave its lesson page, as pinned by the API contract test
// (Backend/tests/developmentLesson.test.ts). The worlds equal the former src/content/worlds.ts.

export const formerContent = former;
export const learningWorlds = LearningWorldSchema.array().parse(former.worlds);
export const developmentLesson = LessonSchema.parse(former.lesson);
