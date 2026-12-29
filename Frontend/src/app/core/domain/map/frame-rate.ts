/*
 * The map's frame rate, measured so that the automatic graphics quality (D-066) can lower the map's detail on a
 * device that does not keep 30 frames a second. Pure: the page feeds it the time of each frame it draws.
 *
 * Frames are counted in windows of a second. A long gap between two frames is a pause (the tab was hidden, the page
 * was drawn again), not a slow device: the window it falls in is dropped. A device is slow when most of the last few
 * windows were under the limit, so that one heavy moment does not decide.
 */

/** The frame rate the map should keep. */
export const TARGET_FPS = 30;
/**
 * Under this a window counts as slow. A little under the target, so that a display that itself runs at 30 frames a
 * second (some phones in battery saving) is not taken for a slow device.
 */
export const SLOW_BELOW_FPS = 27;
export const FRAME_WINDOW_MS = 1000;
/** A gap this long between two frames is a pause, not a slow frame. */
export const FRAME_PAUSE_MS = 500;
/** The windows kept, and how many of them must be slow. */
export const FRAME_WINDOWS_KEPT = 5;
export const FRAME_WINDOWS_SLOW = 4;

export type FrameMeter = Readonly<{
  /** When the window being counted began, and the last frame's time; null before the first frame. */
  start: number | null;
  last: number | null;
  /** The frames counted in this window. */
  frames: number;
  /** The frame rates of the last complete windows, oldest first. */
  rates: readonly number[];
}>;

export const newFrameMeter = (): FrameMeter => ({ start: null, last: null, frames: 0, rates: [] });

/** The meter after a frame drawn at `now` (milliseconds, from any steady clock). */
export function addFrame(meter: FrameMeter, now: number): FrameMeter {
  if (meter.start === null || meter.last === null || now < meter.last)
    return { ...meter, start: now, last: now, frames: 0 };
  // A pause: the window it interrupted says nothing about the device.
  if (now - meter.last > FRAME_PAUSE_MS) return { ...meter, start: now, last: now, frames: 0 };
  const frames = meter.frames + 1,
    elapsed = now - meter.start;
  if (elapsed < FRAME_WINDOW_MS) return { ...meter, last: now, frames };
  const rates = [...meter.rates, (frames * 1000) / elapsed].slice(-FRAME_WINDOWS_KEPT);
  return { start: now, last: now, frames: 0, rates };
}

/** Whether the device does not keep the target: enough of the last windows were slow. */
export function isSlow(meter: FrameMeter): boolean {
  return meter.rates.filter((rate) => rate < SLOW_BELOW_FPS).length >= FRAME_WINDOWS_SLOW;
}

/** The frame rate of the last complete window, rounded; null before one is complete. */
export function lastFrameRate(meter: FrameMeter): number | null {
  const rate = meter.rates.at(-1);
  return rate === undefined ? null : Math.round(rate);
}
