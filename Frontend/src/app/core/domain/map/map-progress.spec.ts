import {
  applyDone,
  applyStagePreset,
  bridgeCount,
  clearedCount,
  currentIndex,
  doneCount,
  initialProgress,
  progressPercent,
  regionInfo,
  STAGE_PRESETS,
  type MapProgress,
} from './map-progress';
import { stageOf } from './podi-growth';
import { MAP_LESSONS } from './testing/map-lessons';
import states from './testing/prototype-states.json';

// prototype-states.json: what the prototype showed for each preview address (state, bridge planks, Podi's stage).
type Captured = { state: MapProgress; planks: number; stage: number; pct: string | null };
const captured = states as Record<string, Captured>;
const at = (name: string): Captured => {
  const value = captured[name];
  if (!value) throw new Error(`no capture ${name}`);
  return value;
};

describe('map progress', () => {
  const seed = initialProgress(MAP_LESSONS);

  it('starts every visit from the prototype seed', () => {
    expect(seed).toEqual(at('seed').state);
    expect(currentIndex(MAP_LESSONS, seed)).toBe(3);
    expect(bridgeCount(MAP_LESSONS, seed).built).toBe(at('seed').planks);
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])('?done=%i previews the same journey', (n) => {
    const p = applyDone(MAP_LESSONS, seed, n);
    const expected = at(`done=${String(n)}`);
    expect(p).toEqual(expected.state);
    expect(bridgeCount(MAP_LESSONS, p).built).toBe(expected.planks);
    expect(stageOf(clearedCount(MAP_LESSONS, p))).toBe(expected.stage);
    expect(`${String(progressPercent(MAP_LESSONS, p))}%`).toBe(expected.pct);
  });

  it.each(STAGE_PRESETS)('?stage=%s previews the same journey', (k) => {
    const p = applyStagePreset(MAP_LESSONS, seed, k);
    expect(p).toEqual(at(`stage=${k}`).state);
    expect(bridgeCount(MAP_LESSONS, p).built).toBe(at(`stage=${k}`).planks);
  });

  it('points at the last checkpoint once everything is done', () => {
    const all = applyDone(MAP_LESSONS, seed, 9);
    expect(currentIndex(MAP_LESSONS, all)).toBe(8);
    expect(doneCount(MAP_LESSONS, all)).toBe(8);
    expect(clearedCount(MAP_LESSONS, all)).toBe(9);
  });

  it('describes a region from its lessons', () => {
    expect(regionInfo(MAP_LESSONS, seed, { nodes: [0, 1, 2] })).toEqual({
      st: 'done',
      done: 3,
      total: 3,
      stage: 3,
    });
    expect(regionInfo(MAP_LESSONS, seed, { nodes: [3, 4, 5] })).toEqual({
      st: 'now',
      done: 0,
      total: 3,
      stage: 1,
    });
    expect(regionInfo(MAP_LESSONS, seed, { nodes: [6] }).st).toBe('locked');
    expect(regionInfo(MAP_LESSONS, seed, { nodes: [], future: true }).st).toBe('future');
  });
});
