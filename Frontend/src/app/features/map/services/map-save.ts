import { z } from 'zod';
import {
  statusesFor,
  type MapLesson,
  type MapProgress,
} from '../../../core/domain/map/map-progress';

/*
 * What the account keeps of the learning map (D-038), as one versioned document: the lessons done with their XP,
 * goal, streak and bridge week, the medal, the form of Podi the learner has seen, the treasures found and the items
 * owned, and the learner's character (look, name, age group, job, Podi's outfit).
 *
 * The device's settings (sound, motion, detail, weather, time) are not part of it: they stay with the device.
 *
 * A document read back is checked like a value from browser storage: anything that is not this format is ignored,
 * and the map starts from its starting state.
 */

export const MAP_SAVE_VERSION = 1;

const count = z.number().int().nonnegative();

const MapSaveSchema = z.object({
  v: z.literal(MAP_SAVE_VERSION),
  progress: z.object({
    status: z.record(z.string(), z.enum(['done', 'current', 'locked'])),
    xp: count,
    today: count,
    goal: z.number().int().positive(),
    streak: count,
    week: z.array(z.number().int().min(0).max(1)).length(7),
    todayIdx: z.number().int().min(0).max(6),
    tier: z.enum(['bronze', 'silver', 'gold']).nullable(),
  }),
  /** The growth stage of Podi the learner has seen (0 to 5); null before the world was first shown. */
  podiSeen: z.number().int().min(0).max(5).nullable(),
  found: z.array(z.string().max(40)).max(100),
  owned: z.array(z.string().max(40)).max(100),
  /** The avatar's options; the avatar's own rules clean them when they are applied. */
  avatar: z.record(z.string(), z.unknown()),
  name: z.string().max(40),
  age: z.string().max(20),
  job: z.string().max(20),
  outfit: z.string().max(20),
});

type Parsed = z.infer<typeof MapSaveSchema>;
export type MapSave = Readonly<
  Omit<Parsed, 'progress' | 'found' | 'owned'> & {
    progress: MapProgress;
    found: readonly string[];
    owned: readonly string[];
  }
>;

/** The saved document, or null when there is none or it is not in this format. */
export function parseMapSave(raw: unknown): MapSave | null {
  const parsed = MapSaveSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * The saved progress for the lessons the map has now. When the lessons changed since it was saved (a lesson was
 * added or removed), the same number of lessons counts as done, from the start of the map.
 */
export function restoreProgress(lessons: readonly MapLesson[], saved: MapProgress): MapProgress {
  const same =
    Object.keys(saved.status).length === lessons.length &&
    lessons.every((lesson) => saved.status[lesson.key] !== undefined);
  const done = Object.values(saved.status).filter((status) => status === 'done').length;
  return {
    ...saved,
    status: same ? saved.status : statusesFor(lessons, Math.min(done, lessons.length)),
  };
}
