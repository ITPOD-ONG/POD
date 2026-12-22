import { z } from 'zod';
import { ACCOUNT_LOCALES } from '../../../core/domain/locale';
import { mergeStudy } from '../../../core/domain/map/learning-goal';
import type { PathRecord } from '../../../core/domain/map/lesson-progress';
import {
  statusesFor,
  type MapLesson,
  type MapProgress,
} from '../../../core/domain/map/map-progress';

/*
 * What the account keeps of the learning map (D-039), as one versioned document: the lessons done with their XP,
 * goal, streak and bridge week, the medal, the form of Podi the learner has seen, the treasures found and the items
 * owned, the learner's character (look, name, age group, job, Podi's outfit) and, since D-040, the learning path's
 * record (which lessons of each chapter are done, which chapters were started) and the language the learner chose.
 *
 * Since D-041 the learner's settings are part of it too (`settings`: sound on or off, mute and the four volumes,
 * the animation choice, the map's detail). The Design Lab's weather, season and time of day are not settings: they
 * last for a visit, as before.
 *
 * Since D-048 it also holds the learning time of the last day the learner learned on (`study`), for the daily goal.
 *
 * The parts added by D-040, D-041 and D-048 are optional, so a document saved before them is still read, and one of
 * them that is not in its format is left out without the rest of the document being lost.
 *
 * A document read back is checked like a value from browser storage: anything that is not this format is ignored,
 * and the map starts from its starting state.
 */

export const MAP_SAVE_VERSION = 1;

const count = z.number().int().nonnegative();
const volume = z.number().min(0).max(1);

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
  /**
   * The learning path's record (core/domain/map/lesson-progress.ts), as its engine serializes it. The engine makes
   * it true for the lessons' states when it is applied (PATH.migrate), so only its outline is checked here.
   */
  path: z
    .object({
      v: z.number().int().positive(),
      done: z.record(z.string().max(40), z.literal(1)),
      legacy: z.record(z.string().max(40), z.literal(1)),
      intro: z.record(z.string().max(40), z.literal(1)),
    })
    .optional()
    .catch(undefined),
  /** The interface language the learner chose (at sign-in or in the settings); absent until they do. */
  lang: z.enum(ACCOUNT_LOCALES).optional().catch(undefined),
  /** The learning time of one day, the last the learner learned on (core/domain/map/learning-goal.ts). */
  study: z
    .object({
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      seconds: count.max(24 * 3600),
    })
    .optional()
    .catch(undefined),
  /**
   * The learner's settings. Each one is optional by itself: a visit that cannot tell one (a page without sound)
   * leaves it out, and the one the account had is kept.
   */
  settings: z
    .object({
      /** 'auto' (the device decides), 'on' (animations despite the device's request for less) or 'calm'. */
      motion: z.enum(['auto', 'on', 'calm']).optional().catch(undefined),
      detail: z.enum(['rich', 'lite']).optional().catch(undefined),
      sound: z
        .object({
          on: z.boolean(),
          muted: z.boolean(),
          volumes: z.object({ music: volume, ambience: volume, effects: volume, voice: volume }),
        })
        .optional()
        .catch(undefined),
    })
    .optional()
    .catch(undefined),
});

type Parsed = z.infer<typeof MapSaveSchema>;
export type MapSave = Readonly<
  Omit<Parsed, 'progress' | 'found' | 'owned' | 'path' | 'settings'> & {
    progress: MapProgress;
    found: readonly string[];
    owned: readonly string[];
    path?: SavedPath | undefined;
    settings?: SavedSettings | undefined;
  }
>;
export type SavedSettings = Readonly<NonNullable<Parsed['settings']>>;
/** Sound as the account keeps it: turned on or not, muted or not, and the four volumes (0 to 1). */
export type SavedSound = Readonly<NonNullable<SavedSettings['sound']>>;
/** The learning path's record as it is saved: the engine's own, or one read back and not yet made true. */
export type SavedPath = PathRecord | NonNullable<Parsed['path']>;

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

const TIERS = [null, 'bronze', 'silver', 'gold'] as const;
const doneCount = (progress: MapProgress): number =>
  Object.values(progress.status).filter((status) => status === 'done').length;
const union = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])];
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * One document from two (D-041): the account's, which another device saved, and this device's, which holds changes
 * the account never received (made with no network, or just before the other device's save).
 *
 * Nothing earned is lost: the lessons are those of whichever is further (lessons open one after another, so one
 * always contains the other), with the higher XP, daily count, streak and medal, the days of both weeks, the later
 * form of Podi seen, and the treasures, items and learning-path lessons of both. XP is never added up: a lesson
 * done on both devices counts once. The learning time is the later day's, and on the same day the longer one.
 *
 * What the learner chose (the character, the language, the settings) is this device's where it changed it since
 * `base`, the account's document both started from, and the account's otherwise. Without `base` it is this
 * device's.
 */
export function mergeMapSaves(account: MapSave, device: MapSave, base: MapSave | null): MapSave {
  const a = account.progress,
    d = device.progress,
    further = doneCount(d) > doneCount(a) ? d : a;
  /** The device's value if the device changed it, else the account's. */
  const chosen = <K extends keyof MapSave>(key: K): MapSave[K] =>
    base && same(device[key], base[key]) ? account[key] : device[key];
  const tier = TIERS[Math.max(TIERS.indexOf(a.tier), TIERS.indexOf(d.tier))] ?? null;
  const path =
    account.path && device.path
      ? {
          v: Math.max(account.path.v, device.path.v),
          done: { ...account.path.done, ...device.path.done },
          legacy: { ...account.path.legacy, ...device.path.legacy },
          intro: { ...account.path.intro, ...device.path.intro },
        }
      : (device.path ?? account.path);
  const settings = { ...account.settings, ...chosenSettings(account, device, base) };
  const lang = chosen('lang');
  const study = mergeStudy(account.study, device.study);
  return {
    v: MAP_SAVE_VERSION,
    progress: {
      ...further,
      xp: Math.max(a.xp, d.xp),
      today: Math.max(a.today, d.today),
      streak: Math.max(a.streak, d.streak),
      week: further.week.map((day, i) => Math.max(day, a.week[i] ?? 0, d.week[i] ?? 0)),
      tier,
    },
    podiSeen:
      account.podiSeen === null || device.podiSeen === null
        ? (account.podiSeen ?? device.podiSeen)
        : Math.max(account.podiSeen, device.podiSeen),
    found: union(account.found, device.found),
    owned: union(account.owned, device.owned),
    avatar: chosen('avatar'),
    name: chosen('name'),
    age: chosen('age'),
    job: chosen('job'),
    outfit: chosen('outfit'),
    ...(path ? { path } : {}),
    ...(lang ? { lang } : {}),
    ...(study ? { study } : {}),
    ...(Object.keys(settings).length ? { settings } : {}),
  };
}

/** The settings this device changed since `base` (all it has, without a base): those win over the account's. */
function chosenSettings(account: MapSave, device: MapSave, base: MapSave | null): SavedSettings {
  const mine = device.settings ?? {},
    was = base?.settings ?? {},
    out: Record<string, unknown> = {};
  for (const key of ['motion', 'detail', 'sound'] as const) {
    const value = mine[key];
    if (value === undefined) continue;
    if (!base || !same(value, was[key]) || account.settings?.[key] === undefined) out[key] = value;
  }
  return out;
}
