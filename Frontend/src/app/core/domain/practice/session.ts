import { adapt, firstDifficulty } from './difficulty';
import type { Difficulty } from './difficulty';
import { generateRound, roundSignature } from './generators';
import { actRun, startRun } from './run';
import type { PracticeAction, PracticeRun } from './run';
import type {
  PracticeGameId,
  PracticeLangs,
  PracticeLevel,
  PracticePack,
  PracticeRandom,
  PracticeRound,
  StepEvent,
} from './types';

// A practice session: one game, sets of ten rounds, a neutral summary after each set. It lives in memory only and
// holds nothing that is worth anything outside Practice: no XP, no streak, no reward, no map progress.

export const ROUNDS_PER_SET = 10;
/** A round with a mistake comes back after at least this many other rounds. */
export const REVIEW_GAP = 2;
export const REVIEW_LIMIT = 10;
const GENERATION_TRIES = 6;

export type SessionDeps = Readonly<{
  pack: PracticePack;
  langs: PracticeLangs;
  random: PracticeRandom;
}>;

export type PracticeSession = Readonly<{
  game: PracticeGameId;
  difficulty: Difficulty;
  /** Rounds finished since the session began, and within the current set. */
  completed: number;
  inSet: number;
  /** Rounds of the current set solved without a mistake. */
  cleanInSet: number;
  /** Authored rounds already served. */
  played: readonly string[];
  lastSignature: string | null;
  reviews: readonly Readonly<{ round: PracticeRound; due: number }>[];
  /** Counts generated rounds, for their ids. */
  serial: number;
  run: PracticeRun;
  /** Mistakes in the current round. */
  mistakes: number;
  /** The current round is a second look at a round the learner got wrong. */
  review: boolean;
  phase: 'playing' | 'solved' | 'summary';
}>;

export type SetSummary = Readonly<{ rounds: number; clean: number; level: PracticeLevel }>;

type Choice = Readonly<{
  round: PracticeRound;
  review: boolean;
  played: readonly string[];
  reviews: PracticeSession['reviews'];
  serial: number;
}>;

/** A second look at a missed round: the same exercise, its order turned where that keeps it valid. */
function reviewOf(round: PracticeRound): PracticeRound {
  const id = `${round.id}_again`;
  const turn = <T>(items: readonly T[]): readonly T[] =>
    items.length > 1 && items[0] !== items[items.length - 1]
      ? [...items.slice(1), ...items.slice(0, 1)]
      : items;
  if (round.game === 'pisica') return { ...round, id, places: turn(round.places) };
  if (round.game === 'radio') return { ...round, id, items: turn(round.items) };
  return { ...round, id };
}

/**
 * The next round, always of the session's own game: a due review first, then an authored round of the level that has
 * not been played, then a round recombined from the word tables. Never the exercise that was just played.
 */
function choose(
  from: Pick<
    PracticeSession,
    'game' | 'difficulty' | 'completed' | 'played' | 'lastSignature' | 'reviews' | 'serial'
  >,
  deps: SessionDeps,
): Choice {
  const { game, played, reviews, lastSignature } = from;
  const level = from.difficulty.level;
  const fresh = (round: PracticeRound) => roundSignature(round) !== lastSignature;
  const due = reviews.find((item) => item.due <= from.completed && fresh(item.round));
  if (due) {
    return {
      round: due.round,
      review: true,
      played,
      reviews: reviews.filter((item) => item !== due),
      serial: from.serial,
    };
  }
  const authored = deps.pack.rounds.find(
    (round) =>
      round.game === game && round.level === level && !played.includes(round.id) && fresh(round),
  );
  if (authored) {
    return {
      round: authored,
      review: false,
      played: [...played, authored.id],
      reviews,
      serial: from.serial,
    };
  }
  let serial = from.serial + 1;
  let round = generateRound(game, level, deps.pack.lexicon, deps.random, serial);
  for (let attempt = 1; attempt < GENERATION_TRIES && !fresh(round); attempt++) {
    serial += 1;
    round = generateRound(game, level, deps.pack.lexicon, deps.random, serial);
  }
  return { round, review: false, played, reviews, serial };
}

const context = (deps: SessionDeps) => ({
  langs: deps.langs,
  lexicon: deps.pack.lexicon,
  random: deps.random,
});

function serve(
  session: Omit<PracticeSession, 'run' | 'mistakes' | 'review' | 'phase'>,
  deps: SessionDeps,
): PracticeSession {
  const next = choose(session, deps);
  return {
    ...session,
    played: next.played,
    reviews: next.reviews,
    serial: next.serial,
    lastSignature: roundSignature(next.round),
    run: startRun(next.round, context(deps)),
    mistakes: 0,
    review: next.review,
    phase: 'playing',
  };
}

/** A fresh session: level 1, nothing remembered from any earlier session or any other game. */
export function startSession(game: PracticeGameId, deps: SessionDeps): PracticeSession {
  return serve(
    {
      game,
      difficulty: firstDifficulty(),
      completed: 0,
      inSet: 0,
      cleanInSet: 0,
      played: [],
      lastSignature: null,
      reviews: [],
      serial: 0,
    },
    deps,
  );
}

export type SessionStep = Readonly<{ session: PracticeSession; event: StepEvent; reason?: string }>;

/** Applies what the learner did to the round in play. */
export function actSession(
  session: PracticeSession,
  input: PracticeAction,
  deps: SessionDeps,
): SessionStep {
  if (session.phase !== 'playing') return { session, event: 'none' };
  const result = actRun(session.run, input, context(deps));
  const next: PracticeSession = {
    ...session,
    run: result.run,
    mistakes: session.mistakes + (result.event === 'mistake' ? 1 : 0),
    phase: result.event === 'solved' ? 'solved' : 'playing',
  };
  return result.reason === undefined
    ? { session: next, event: result.event }
    : { session: next, event: result.event, reason: result.reason };
}

/** After a solved round: records the result, adapts the level, and serves the next round or the set's summary. */
export function nextRound(session: PracticeSession, deps: SessionDeps): PracticeSession {
  if (session.phase !== 'solved') return session;
  const clean = session.mistakes === 0;
  const completed = session.completed + 1;
  const missed = !clean && !session.review && session.reviews.length < REVIEW_LIMIT;
  const recorded = {
    ...session,
    difficulty: adapt(session.difficulty, clean),
    completed,
    inSet: session.inSet + 1,
    cleanInSet: session.cleanInSet + (clean ? 1 : 0),
    reviews: missed
      ? [...session.reviews, { round: reviewOf(session.run.round), due: completed + REVIEW_GAP }]
      : session.reviews,
  };
  if (recorded.inSet >= ROUNDS_PER_SET) return { ...recorded, phase: 'summary' };
  return serve(recorded, deps);
}

/** From the summary: another set of the same game. The level, the result window and the reviews carry on. */
export function continueSession(session: PracticeSession, deps: SessionDeps): PracticeSession {
  if (session.phase !== 'summary') return session;
  return serve({ ...session, inSet: 0, cleanInSet: 0 }, deps);
}

export const summaryOf = (session: PracticeSession): SetSummary => ({
  rounds: session.inSet,
  clean: session.cleanInSet,
  level: session.difficulty.level,
});
