import { initialGrowth, nextIn, stageOf, syncGrowth } from './podi-growth';

describe('Podi growth', () => {
  it('grows with the checkpoints cleared and clamps out-of-range counts', () => {
    expect([-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12].map(stageOf)).toEqual([
      0, 0, 1, 2, 3, 3, 4, 4, 5, 5, 5, 5,
    ]);
  });

  it('counts the checkpoints left until the next stage', () => {
    expect(nextIn(3, 3)).toBe(2);
    expect(nextIn(3, 4)).toBe(1);
    expect(nextIn(4, 9)).toBe(1);
    expect(nextIn(5, 9)).toBe(0);
  });

  it('shows the current form at once on the first sync, a jump or a step back', () => {
    expect(syncGrowth(initialGrowth, 4)).toEqual({ seen: 3, evo: null, stageJump: false });
    expect(syncGrowth({ seen: 1, evo: null, stageJump: true }, 7).seen).toBe(5);
    expect(syncGrowth({ seen: 4, evo: { from: 3, to: 4 }, stageJump: false }, 2)).toEqual({
      seen: 2,
      evo: null,
      stageJump: false,
    });
  });

  it('queues the evolution moment when a lesson grows Podi', () => {
    const grown = syncGrowth({ seen: 3, evo: null, stageJump: false }, 5);
    expect(grown).toEqual({ seen: 3, evo: { from: 3, to: 4 }, stageJump: false });
    expect(syncGrowth(grown, 5)).toBe(grown);
  });
});
