/*
 * The map's saved preferences, under the prototype's keys and value formats (config/storage.js). Never rename a key
 * or change a format without a migration. Storage can be unavailable (private mode): reads fall back to the default
 * and writes are dropped, as before. Nothing personal is stored.
 */
export const DETAIL_KEY = 'pod.design-lab.book-dragon.detail';
/** 'auto' | 'on' (animations on despite the device's reduced-motion request) | 'calm'. */
export const MOTION_KEY = 'pod.book-dragon.motion';

export type MapDetail = 'rich' | 'lite';
export type SavedMotion = 'auto' | 'on' | 'calm';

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

/** The saved motion choice; anything else counts as 'auto'. */
export function readMotion(): SavedMotion {
  const saved = read(MOTION_KEY);
  return saved === 'on' || saved === 'calm' ? saved : 'auto';
}
export const saveMotion = (motion: SavedMotion): void => {
  write(MOTION_KEY, motion);
};
