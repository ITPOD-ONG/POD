import { describe, expect, it } from 'vitest';
import {
  addFrame,
  FRAME_WINDOWS_KEPT,
  isSlow,
  lastFrameRate,
  newFrameMeter,
  type FrameMeter,
} from './frame-rate';

/** Frames every `gap` ms for `ms` milliseconds, starting `gap` after the meter's last frame (or at `from`). */
function run(meter: FrameMeter, gap: number, ms: number, from = 0): FrameMeter {
  const start = meter.last ?? from - gap;
  for (let t = gap; t <= ms; t += gap) meter = addFrame(meter, start + t);
  return meter;
}

describe('the map frame rate', () => {
  it('measures nothing before a window is complete', () => {
    const meter = run(newFrameMeter(), 16, 900);
    expect(meter.rates).toEqual([]);
    expect(lastFrameRate(meter)).toBeNull();
    expect(isSlow(meter)).toBe(false);
  });

  it('measures a second of frames as their rate', () => {
    expect(lastFrameRate(run(newFrameMeter(), 1000 / 60, 1100))).toBe(60);
    expect(lastFrameRate(run(newFrameMeter(), 50, 1100))).toBe(20);
  });

  it('does not call a device slow at 60 or at a steady 30 frames a second', () => {
    expect(isSlow(run(newFrameMeter(), 1000 / 60, 8000))).toBe(false);
    expect(isSlow(run(newFrameMeter(), 1000 / 30, 8000))).toBe(false);
  });

  it('calls a device slow once four of the last five seconds were under the limit', () => {
    let meter = run(newFrameMeter(), 50, 3200);
    expect(meter.rates).toHaveLength(3);
    expect(isSlow(meter)).toBe(false);
    meter = run(meter, 50, 1100);
    expect(isSlow(meter)).toBe(true);
  });

  it('is not decided by one heavy moment', () => {
    let meter = run(newFrameMeter(), 16, 3100);
    meter = run(meter, 60, 2100);
    expect(isSlow(meter)).toBe(false);
    // Fast again: the slow seconds leave the last five.
    meter = run(meter, 16, 5200);
    expect(meter.rates.every((rate) => rate > 50)).toBe(true);
  });

  it('keeps only the last windows', () => {
    expect(run(newFrameMeter(), 16, 20_000).rates).toHaveLength(FRAME_WINDOWS_KEPT);
  });

  it('drops the window a pause falls in: a hidden tab is not a slow device', () => {
    let meter = run(newFrameMeter(), 16, 500);
    // Nothing is drawn for three seconds, then frames come again.
    meter = addFrame(meter, (meter.last ?? 0) + 3000);
    expect(meter.rates).toEqual([]);
    expect(meter.frames).toBe(0);
    meter = run(meter, 16, 1100);
    expect(lastFrameRate(meter)).toBeGreaterThan(55);
  });

  it('starts again when the clock goes back', () => {
    const meter = addFrame(run(newFrameMeter(), 16, 500), 10);
    expect(meter.start).toBe(10);
    expect(meter.frames).toBe(0);
  });
});
