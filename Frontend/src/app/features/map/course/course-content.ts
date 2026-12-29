import { InjectionToken } from '@angular/core';
import {
  lessonOf,
  type CourseLesson,
  type CoursePack,
  type CourseRandom,
} from '../../../core/domain/course/types';
import { validateCourse } from '../../../core/domain/course/validate';
import { RECORDINGS } from './content/audio-manifest';
import { P01_SALUTURILE } from './content/p01-saluturile';

/**
 * The course's packs, one per chapter (Phase 10, D-061). A new chapter is a new file in content/ listed here, its
 * recordings in content/audio-manifest.ts, its illustrations in art/, and its place on the path in
 * core/domain/map/lesson-path.ts (COURSE_STEPS). Nothing else changes: docs/COURSE.md.
 */
export const COURSE_PACKS: readonly CoursePack[] = [P01_SALUTURILE];

export type CourseContent = Readonly<{
  packs: readonly CoursePack[];
  /** What the validator found: a pack with a note is not played. */
  notes: (pack: CoursePack) => readonly string[];
}>;

/** Where the course's packs come from: today the ones shipped with the app. Tests provide their own. */
export const COURSE_CONTENT = new InjectionToken<CourseContent>('COURSE_CONTENT', {
  providedIn: 'root',
  factory: () => {
    const recordings = RECORDINGS.map((r) => r.id),
      checked = new Map(COURSE_PACKS.map((p) => [p.id, validateCourse(p, recordings)]));
    return { packs: COURSE_PACKS, notes: (pack) => checked.get(pack.id) ?? ['unknown pack'] };
  },
});

/** The random source of the options' order. Tests provide a seeded one. */
export const COURSE_RANDOM = new InjectionToken<CourseRandom>('COURSE_RANDOM', {
  providedIn: 'root',
  factory: () => Math.random,
});

export type FoundLesson = Readonly<{ pack: CoursePack; lesson: CourseLesson }>;
/** The lesson with this id and the pack it belongs to. */
export function findLesson(packs: readonly CoursePack[], id: string): FoundLesson | null {
  for (const pack of packs) {
    const lesson = lessonOf(pack, id);
    if (lesson) return { pack, lesson };
  }
  return null;
}
