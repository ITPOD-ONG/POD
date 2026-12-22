import { adapt, firstDifficulty } from './difficulty';
import type { Difficulty } from './difficulty';
import { generateRound, roundSignature } from './generators';
import { routeCells } from './games/traseu';
import type { PracticeAction, PracticeRun } from './run';
import {
  actSession,
  continueSession,
  nextRound,
  REVIEW_GAP,
  ROUNDS_PER_SET,
  startSession,
  summaryOf,
} from './session';
import type { PracticeSession, SessionDeps } from './session';
import { ROUNDS, TEST_LEXICON } from './testing/fixtures';
import { PRACTICE_GAME_IDS, PRACTICE_LEVELS, seededRandom } from './types';
import type { PracticePack, PracticeRound } from './types';
import { validatePack } from './validate';

const pack = (rounds: readonly PracticeRound[]): PracticePack => ({
  id: 'test_pack',
  title: 'Test',
  version: 1,
  status: 'draft',
  origin: 'synthetic test data',
  lexicon: TEST_LEXICON,
  rounds,
});
const deps = (
  rounds: readonly PracticeRound[] = Object.values(ROUNDS),
  seed = 11,
): SessionDeps => ({
  pack: pack(rounds),
  langs: { target: 'ro', familiar: 'hu' },
  random: seededRandom(seed),
});

/** The actions that solve a round, one of them wrong first when asked for. */
function solution(run: PracticeRun, slip: boolean): PracticeAction[] {
  switch (run.game) {
    case 'pisica': {
      const right = run.round.places.map((place): PracticeAction => ({
        game: 'pisica',
        action: { type: 'pick', place },
      }));
      const other = run.round.places[0] === 'on' ? 'under' : 'on';
      const wrong: PracticeAction = { game: 'pisica', action: { type: 'pick', place: other } };
      return slip ? [wrong, ...right] : right;
    }
    case 'radio':
      return run.round.items.map((product) => ({
        game: 'radio',
        action: { type: 'pick', product },
      }));
    default:
      throw new Error(`no scripted solution for ${run.game}`);
  }
}

function playRound(session: PracticeSession, d: SessionDeps, slip = false): PracticeSession {
  let current = session;
  for (const action of solution(current.run, slip))
    current = actSession(current, action, d).session;
  expect(current.phase).toBe('solved');
  return nextRound(current, d);
}

describe('automatic difficulty', () => {
  const run = (results: readonly boolean[], from: Difficulty = firstDifficulty()) =>
    results.reduce(adapt, from);

  it('starts at level 1 and needs four results before it moves', () => {
    expect(firstDifficulty()).toEqual({ level: 1, window: [] });
    expect(run([true, true, true]).level).toBe(1);
    expect(run([true, true, true, true])).toEqual({ level: 2, window: [] });
  });

  it('goes up after four clean rounds out of the last five', () => {
    expect(run([false, true, true, true, true]).level).toBe(2);
    expect(run([true, false, true, false, true]).level).toBe(1);
  });

  it('goes down when at most one of the last rounds was clean, and holds in between', () => {
    const three: Difficulty = { level: 3, window: [] };
    expect(run([false, false, true, false], three)).toEqual({ level: 2, window: [] });
    expect(run([true, true, false, false, true], three).level).toBe(3);
  });

  it('moves one step at a time and never leaves 1–5', () => {
    let difficulty = firstDifficulty();
    const levels: number[] = [];
    for (let i = 0; i < 40; i++) {
      difficulty = adapt(difficulty, true);
      levels.push(difficulty.level);
    }
    expect(Math.max(...levels)).toBe(5);
    expect(levels.every((level, i) => level - (levels[i - 1] ?? 1) <= 1)).toBe(true);
    // Four clean rounds per step: level 5 is reached at the sixteenth round, not before.
    expect(levels.indexOf(5)).toBe(15);
    for (let i = 0; i < 40; i++) difficulty = adapt(difficulty, false);
    expect(difficulty.level).toBe(1);
  });
});

describe('generated rounds', () => {
  it('are playable for every game at every level, whatever the random source gives', () => {
    for (const game of PRACTICE_GAME_IDS) {
      for (const level of PRACTICE_LEVELS) {
        for (let seed = 1; seed <= 25; seed++) {
          const round = generateRound(game, level, TEST_LEXICON, seededRandom(seed * 7919), seed);
          const checked = validatePack({ ...pack([]), rounds: [round] }, TEST_LEXICON);
          expect(checked?.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
          expect(checked?.pack.rounds).toHaveLength(1);
          expect(round.game).toBe(game);
          expect(round.level).toBe(level);
        }
      }
    }
  });

  it('survive the extremes of the random source without looping', () => {
    for (const fixed of [0, 0.999999]) {
      for (const game of PRACTICE_GAME_IDS) {
        expect(generateRound(game, 5, TEST_LEXICON, () => fixed, 1).game).toBe(game);
      }
    }
  });

  it('never put the cat in the same place twice in a row, and always give Podi a route he can walk', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const cat = generateRound('pisica', 5, TEST_LEXICON, seededRandom(seed), seed);
      const walk = generateRound('traseu', 5, TEST_LEXICON, seededRandom(seed), seed);
      if (cat.game !== 'pisica' || walk.game !== 'traseu') throw new Error('wrong game');
      expect(cat.places.every((place, i) => place !== cat.places[i - 1])).toBe(true);
      const cells = routeCells(walk);
      expect(cells).not.toBeNull();
      expect(new Set(cells).size).toBe(walk.steps.length + 1);
      expect(walk.trees.some((tree) => cells?.includes(tree))).toBe(false);
    }
  });

  it('grow with the level', () => {
    const size = (level: 1 | 5) => {
      const round = generateRound('radio', level, TEST_LEXICON, seededRandom(4), 1);
      return round.game === 'radio' ? round.items.length : 0;
    };
    expect(size(1)).toBe(2);
    expect(size(5)).toBe(6);
  });

  it('give two rounds that ask the same thing one signature', () => {
    const a = ROUNDS.pisica;
    expect(roundSignature({ ...a, id: 'other', level: 3 })).toBe(roundSignature(a));
    expect(roundSignature({ ...a, places: ['on'] })).not.toBe(roundSignature(a));
  });
});

describe('practice session', () => {
  it('starts at level 1 with an authored round of the chosen game', () => {
    const session = startSession('pisica', deps());
    expect(session).toMatchObject({
      game: 'pisica',
      completed: 0,
      inSet: 0,
      phase: 'playing',
      difficulty: { level: 1 },
      run: { game: 'pisica', round: { id: 't_pisica' } },
    });
  });

  it('counts mistakes, ignores actions of another game and stops acting once solved', () => {
    const d = deps();
    let session = startSession('pisica', d);
    const other = actSession(
      session,
      { game: 'radio', action: { type: 'pick', product: 'plum' } },
      d,
    );
    expect(other).toMatchObject({ event: 'none', session: { mistakes: 0 } });
    for (const action of solution(session.run, true))
      session = actSession(session, action, d).session;
    expect(session).toMatchObject({ phase: 'solved', mistakes: 1 });
    const late = actSession(session, { game: 'pisica', action: { type: 'pick', place: 'on' } }, d);
    expect(late).toMatchObject({ event: 'none', session: { mistakes: 1 } });
  });

  it('serves only rounds of its own game, also when the authored ones run out', () => {
    for (const game of ['pisica', 'radio'] as const) {
      const d = deps();
      let session = startSession(game, d);
      for (let i = 0; i < 25; i++) {
        expect(session.run.game).toBe(game);
        session = session.phase === 'summary' ? continueSession(session, d) : playRound(session, d);
      }
    }
  });

  it('does not serve the same exercise twice in a row', () => {
    const d = deps();
    let session = startSession('pisica', d);
    let last = roundSignature(session.run.round);
    for (let i = 0; i < ROUNDS_PER_SET - 1; i++) {
      session = playRound(session, d, i % 2 === 0);
      expect(roundSignature(session.run.round)).not.toBe(last);
      last = roundSignature(session.run.round);
    }
  });

  it('brings a missed round back after other rounds, once', () => {
    const d = deps();
    let session = playRound(startSession('pisica', d), d, true);
    expect(session.reviews).toHaveLength(1);
    const served: string[] = [];
    for (let i = 0; i < 5; i++) {
      served.push(session.run.round.id);
      expect(session.review).toBe(session.run.round.id === 't_pisica_again');
      session = playRound(session, d);
    }
    expect(served.indexOf('t_pisica_again')).toBe(REVIEW_GAP);
    expect(served.filter((id) => id === 't_pisica_again')).toHaveLength(1);
    expect(session.reviews).toHaveLength(0);
  });

  it('does not queue a review of a review', () => {
    const d = deps();
    let session = playRound(startSession('pisica', d), d, true);
    while (!session.review) session = playRound(session, d);
    session = playRound(session, d, true);
    expect(session.reviews).toHaveLength(0);
  });

  it('raises the level after clean rounds and gives harder rounds', () => {
    const d = deps();
    let session = startSession('radio', d);
    for (let i = 0; i < 4; i++) session = playRound(session, d);
    expect(session.difficulty.level).toBe(2);
    expect(session.run.round.level).toBe(2);
  });

  it('shows a summary after ten rounds and carries the level on when the learner continues', () => {
    const d = deps();
    let session = startSession('pisica', d);
    for (let i = 0; i < ROUNDS_PER_SET; i++) session = playRound(session, d, i === 0);
    expect(session.phase).toBe('summary');
    expect(summaryOf(session)).toEqual({ rounds: 10, clean: 9, level: 3 });
    expect(nextRound(session, d)).toBe(session);
    const more = continueSession(session, d);
    expect(more).toMatchObject({
      phase: 'playing',
      inSet: 0,
      cleanInSet: 0,
      completed: 10,
      difficulty: { level: 3 },
    });
    expect(continueSession(more, d)).toBe(more);
  });

  it('keeps nothing between sessions and holds no reward of any kind', () => {
    const d = deps();
    let session = startSession('radio', d);
    for (let i = 0; i < 6; i++) session = playRound(session, d);
    const fresh = startSession('radio', d);
    expect(fresh).toMatchObject({
      completed: 0,
      difficulty: { level: 1, window: [] },
      reviews: [],
    });
    expect(Object.keys(fresh).sort()).toEqual(
      [
        'cleanInSet',
        'completed',
        'difficulty',
        'game',
        'inSet',
        'lastSignature',
        'mistakes',
        'phase',
        'played',
        'review',
        'reviews',
        'run',
        'serial',
      ].sort(),
    );
  });

  it('plays without any authored round at all', () => {
    const d = deps([]);
    let session = startSession('pisica', d);
    for (let i = 0; i < 12; i++) {
      expect(session.run.round.source.kind).toBe('generated');
      session = session.phase === 'summary' ? continueSession(session, d) : playRound(session, d);
    }
  });
});

describe('content validation', () => {
  const check = (rounds: readonly unknown[]) => validatePack({ ...pack([]), rounds }, TEST_LEXICON);
  const codes = (rounds: readonly unknown[]) => check(rounds)?.issues.map((issue) => issue.code);

  it('accepts the well-formed rounds of all nine games', () => {
    const result = check(Object.values(ROUNDS));
    expect(result?.issues).toEqual([]);
    expect(result?.pack.rounds.map((round) => round.game)).toEqual([...PRACTICE_GAME_IDS]);
  });

  it('rejects input that is not a pack', () => {
    for (const input of [
      null,
      'text',
      {},
      { ...pack([]), rounds: 'none' },
      { ...pack([]), id: 'Bad Id' },
    ]) {
      expect(validatePack(input, TEST_LEXICON)).toBeNull();
    }
  });

  it('leaves out and reports malformed rounds, unknown games and wrong levels', () => {
    const result = check([
      ROUNDS.pisica,
      { ...ROUNDS.fire, game: 'memory' },
      { ...ROUNDS.radio, id: 'r_level', level: 6 },
      { ...ROUNDS.radio, id: 'r_zero', level: 0 },
      { ...ROUNDS.pisica, id: 'p_place', places: ['behind'] },
      { ...ROUNDS.pisica, id: 'p_empty', places: [] },
      { ...ROUNDS.piata, id: 'Bad-Id' },
      'not a round',
    ]);
    expect(result?.pack.rounds.map((round) => round.id)).toEqual(['t_pisica']);
    expect(result?.issues.map((issue) => [issue.roundId, issue.code, issue.severity])).toEqual([
      ['t_fire', 'unsupported_game', 'error'],
      ['r_level', 'malformed_round', 'error'],
      ['r_zero', 'malformed_round', 'error'],
      ['p_place', 'malformed_round', 'error'],
      ['p_empty', 'malformed_round', 'error'],
      ['Bad-Id', 'malformed_round', 'error'],
      ['#8', 'unsupported_game', 'error'],
    ]);
  });

  it('leaves out and reports rounds that cannot be played', () => {
    const [first, second] = ROUNDS.fire.pairs;
    expect(codes([{ ...ROUNDS.traseu, trees: [6] }])).toEqual(['route_blocked']);
    expect(codes([{ ...ROUNDS.traseu, start: 3, steps: ['right'] }])).toEqual(['route_blocked']);
    expect(codes([{ ...ROUNDS.traseu, steps: ['right', 'left'] }])).toEqual([
      'route_returns_to_start',
    ]);
    expect(codes([{ ...ROUNDS.fire, pairs: [first, { ...second, hu: first.hu }] }])).toEqual([
      'pairs_words_repeat',
    ]);
    expect(codes([{ ...ROUNDS.fire, pairs: [first, { ...second, id: first.id }] }])).toEqual([
      'pairs_ids_repeat',
    ]);
    expect(codes([{ ...ROUNDS.piata, items: ['bread'] }])).toEqual(['product_without_plural']);
    expect(
      codes([{ ...ROUNDS.radio, items: ['apple', 'pear', 'plum', 'lemon', 'carrot'] }]),
    ).toEqual(['too_many_pictures']);
    const culori = ROUNDS.culori.text;
    expect(
      codes([{ ...ROUNDS.culori, text: { ...culori, ro: { ...culori.ro, answerId: 'c9' } } }]),
    ).toEqual(['answer_missing']);
    expect(
      codes([{ ...ROUNDS.culori, text: { ...culori, hu: { ...culori.hu, sentence: 'A ruha.' } } }]),
    ).toEqual(['gap_missing']);
    // The easel would show a notebook over a sentence about a dress.
    expect(codes([{ ...ROUNDS.culori, thing: 'caietul' }])).toEqual(['picture_not_in_sentence']);
    expect(codes([{ ...ROUNDS.culori, thing: 'mingea' }])).toEqual(['picture_not_in_sentence']);
    expect(check([{ ...ROUNDS.traseu, trees: [6] }])?.pack.rounds).toEqual([]);
  });

  it('serves and reports rounds the teaching team should look at', () => {
    const result = check([
      ROUNDS.pisica,
      { ...ROUNDS.pisica, id: 'p_twin' },
      { ...ROUNDS.pisica, id: 'p_repeat', places: ['on', 'on'] },
      { ...ROUNDS.pisica, id: 't_pisica' },
      { ...ROUNDS.traseu, id: 'tr_beside', start: 0, steps: ['right', 'down', 'left'], trees: [] },
    ]);
    expect(result?.pack.rounds.map((round) => round.id)).toEqual([
      't_pisica',
      'p_twin',
      'p_repeat',
      'tr_beside',
    ]);
    expect(result?.issues.map((issue) => [issue.roundId, issue.code, issue.severity])).toEqual([
      ['p_twin', 'same_exercise', 'warning'],
      ['p_repeat', 'same_place_twice_in_a_row', 'warning'],
      ['t_pisica', 'duplicate_id', 'error'],
      ['tr_beside', 'goal_beside_start', 'warning'],
    ]);
  });

  it('does not change what it is given', () => {
    const rounds = Object.values(ROUNDS);
    const before = JSON.stringify(rounds);
    check(rounds);
    const d = deps(rounds);
    let session = startSession('pisica', d);
    for (let i = 0; i < 6; i++) session = playRound(session, d, true);
    expect(JSON.stringify(rounds)).toBe(before);
  });
});
