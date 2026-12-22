import {
  addStudy,
  DAILY_GOAL_MINUTES,
  dayKey,
  goalState,
  mergeStudy,
  STUDY_CAP_SECONDS,
  studiedOn,
  suggestions,
  type GoalState,
  type SuggestionInput,
  type SuggestionTarget,
} from './learning-goal';

const MIN = 60_000;
const STEP: SuggestionTarget = { kind: 'step', id: 'l4.3', key: 'l4', n: 3 };
const CHAPTER: SuggestionTarget = { kind: 'chapter', key: 'l4' };
const TEST: SuggestionTarget = { kind: 'lesson', key: 'test', test: true };
const DONE: SuggestionTarget = { kind: 'step', id: 'l3.5', key: 'l3', n: 5 };

const input = (over: Partial<SuggestionInput> = {}): SuggestionInput => ({
  next: { target: STEP, minutes: 3 },
  last: { target: DONE, minutes: 4 },
  goal: goalState(0),
  plankToday: false,
  streak: 0,
  ...over,
});
const whys = (over: Partial<SuggestionInput> = {}) => suggestions(input(over)).map((s) => s.why);

describe('the learning time', () => {
  it("names a day by the device's local date", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 22, 0, 0))).toBe('2026-12-22');
  });

  it('counts only the day asked for', () => {
    expect(studiedOn({ day: '2026-12-22', seconds: 90 }, '2026-12-22')).toBe(90);
    expect(studiedOn({ day: '2026-12-21', seconds: 90 }, '2026-12-22')).toBe(0);
    expect(studiedOn(null, '2026-12-22')).toBe(0);
    expect(studiedOn(undefined, '2026-12-22')).toBe(0);
  });

  it('adds whole seconds to the day, and starts a new day from zero', () => {
    const first = addStudy(null, '2026-12-22', 2.9 * MIN);
    expect(first).toEqual({ day: '2026-12-22', seconds: 174 });
    expect(addStudy(first, '2026-12-22', MIN)).toEqual({ day: '2026-12-22', seconds: 234 });
    expect(addStudy(first, '2026-12-23', MIN)).toEqual({ day: '2026-12-23', seconds: 60 });
  });

  it('adds nothing for less than a second, a clock set back, or no number', () => {
    const time = { day: '2026-12-22', seconds: 30 };
    expect(addStudy(time, '2026-12-22', 999)).toBe(time);
    expect(addStudy(time, '2026-12-22', -5000)).toBe(time);
    expect(addStudy(time, '2026-12-22', Number.NaN)).toBe(time);
    expect(addStudy(null, '2026-12-22', 0)).toBeNull();
  });

  it('caps one stretch, and a day at its length', () => {
    expect(addStudy(null, '2026-12-22', 5 * 3600_000)?.seconds).toBe(STUDY_CAP_SECONDS);
    const full = { day: '2026-12-22', seconds: 24 * 3600 - 10 };
    expect(addStudy(full, '2026-12-22', MIN)?.seconds).toBe(24 * 3600);
  });

  it("puts two devices' records together: the later day, and the longer of the same day", () => {
    const today = { day: '2026-12-22', seconds: 100 },
      more = { day: '2026-12-22', seconds: 400 },
      yesterday = { day: '2026-12-21', seconds: 900 };
    expect(mergeStudy(today, more)).toBe(more);
    expect(mergeStudy(more, today)).toBe(more);
    expect(mergeStudy(today, yesterday)).toBe(today);
    expect(mergeStudy(yesterday, today)).toBe(today);
    expect(mergeStudy(today, undefined)).toBe(today);
    expect(mergeStudy(null, yesterday)).toBe(yesterday);
    expect(mergeStudy(undefined, null)).toBeNull();
  });
});

describe('the daily goal', () => {
  it('counts whole minutes against the goal', () => {
    expect(goalState(0)).toEqual<GoalState>({
      minutes: 0,
      goal: DAILY_GOAL_MINUTES,
      left: DAILY_GOAL_MINUTES,
      reached: false,
    });
    expect(goalState(59)).toMatchObject({ minutes: 0, left: 10 });
    expect(goalState(4 * 60 + 30)).toMatchObject({ minutes: 4, left: 6, reached: false });
    expect(goalState(10 * 60)).toMatchObject({ minutes: 10, left: 0, reached: true });
    expect(goalState(25 * 60)).toMatchObject({ minutes: 25, left: 0, reached: true });
    expect(goalState(6 * 60, 5)).toMatchObject({ goal: 5, left: 0, reached: true });
  });
});

describe('the suggestions', () => {
  it('lead with the next lesson, then a finished one to repeat, while the goal is not reached', () => {
    expect(suggestions(input())).toEqual([
      { target: STEP, why: 'goal', minutes: 3 },
      { target: DONE, why: 'repeat', minutes: 4 },
    ]);
  });

  it('say the bridge waits when a streak has no plank today', () => {
    expect(whys({ streak: 4 })).toEqual(['bridge', 'repeat']);
    expect(whys({ streak: 4, plankToday: true })).toEqual(['goal', 'repeat']);
  });

  it("name a chapter's teaching page and the level test for what they are", () => {
    expect(whys({ next: { target: CHAPTER, minutes: null }, streak: 4 })).toEqual([
      'chapter',
      'repeat',
    ]);
    expect(whys({ next: { target: TEST, minutes: 6 }, streak: 4 })).toEqual(['test', 'repeat']);
    expect(
      whys({ next: { target: { kind: 'lesson', key: 'l4', test: false }, minutes: 3 } }),
    ).toEqual(['goal', 'repeat']);
  });

  it('offer the next lesson as an extra once the goal is reached, and no repeat', () => {
    const goal = goalState(10 * 60);
    expect(whys({ goal })).toEqual(['extra']);
    expect(whys({ goal, next: { target: CHAPTER, minutes: null } })).toEqual(['extra']);
    expect(whys({ goal, next: { target: TEST, minutes: 6 } })).toEqual(['test']);
  });

  it('offer a repeat when nothing new is left, whatever the goal', () => {
    expect(whys({ next: null })).toEqual(['repeat']);
    expect(whys({ next: null, goal: goalState(10 * 60) })).toEqual(['repeat']);
  });

  it('offer only the first lesson before anything is finished, and nothing when there is nothing', () => {
    expect(whys({ last: null })).toEqual(['goal']);
    expect(whys({ next: null, last: null })).toEqual([]);
  });
});
