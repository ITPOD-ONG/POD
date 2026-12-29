import {
  parseAccess,
  serializeAccess,
  type AccessSettings,
} from '../../../core/domain/map/accessibility';
import {
  MAP_ACCESS_KEY,
  MAP_DETAIL_KEY,
  MAP_GREETED_KEY,
  MAP_MOTION_KEY,
  MAP_QUALITY_KEY,
} from '../../../core/domain/saved-progress';

/*
 * The map's saved preferences, under the prototype's keys and value formats (config/storage.js). Never rename a key
 * or change a format without a migration. Storage can be unavailable (private mode): reads fall back to the default
 * and writes are dropped, as before. Nothing personal is stored. Since D-041 the two keys are the device's working
 * copy of settings that are saved with the account (the names of the keys are kept in core, which removes them at
 * sign-out).
 */
export const DETAIL_KEY = MAP_DETAIL_KEY;
/** 'auto' | 'on' (animations on despite the device's reduced-motion request) | 'calm'. */
export const MOTION_KEY = MAP_MOTION_KEY;

export type MapDetail = 'rich' | 'lite';
export type SavedMotion = 'auto' | 'on' | 'calm';
/**
 * The graphics quality (D-070), this device's own: Automatic lowers the map's detail when the device does not keep
 * 30 frames a second, High always draws the full detail, Low always the lighter one.
 */
export const QUALITIES = ['auto', 'high', 'low'] as const;
export type MapQuality = (typeof QUALITIES)[number];

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

export const readDetail = (): MapDetail => (read(DETAIL_KEY) === 'lite' ? 'lite' : 'rich');
export const saveDetail = (detail: MapDetail): void => {
  write(DETAIL_KEY, detail);
};

/**
 * The saved graphics quality. A device that has none yet (it was added in D-070) keeps what it showed: the lighter
 * detail where that was saved, and Automatic everywhere else.
 */
export function readQuality(): MapQuality {
  const saved = read(MAP_QUALITY_KEY);
  return QUALITIES.find((q) => q === saved) ?? (readDetail() === 'lite' ? 'low' : 'auto');
}
export const saveQuality = (quality: MapQuality): void => {
  write(MAP_QUALITY_KEY, quality);
};

/** The accessibility options chosen on this device (D-073); the defaults where none are saved. */
export const readAccess = (): AccessSettings => parseAccess(read(MAP_ACCESS_KEY));
export const saveAccess = (access: AccessSettings): void => {
  write(MAP_ACCESS_KEY, serializeAccess(access));
};

/** The saved motion choice; anything else counts as 'auto'. */
export function readMotion(): SavedMotion {
  const saved = read(MOTION_KEY);
  return saved === 'on' || saved === 'calm' ? saved : 'auto';
}
export const saveMotion = (motion: SavedMotion): void => {
  write(MOTION_KEY, motion);
};

/**
 * The day the map last greeted a learner on this device (D-054), as YYYY-MM-DD; null when it never did. Not a
 * setting and not saved with the account: core removes it when the account leaves the device.
 */
export const readGreeted = (): string | null => read(MAP_GREETED_KEY);
export const saveGreeted = (day: string): void => {
  write(MAP_GREETED_KEY, day);
};
