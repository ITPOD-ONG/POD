import { rng } from './geometry';
import type { LessonStatus, MapLesson, MapProgress, MedalTier } from './map-progress';

/*
 * A lesson on the learning map, from start to the reward (the prototype's shared/core.js lesson engine and
 * complete()). The questions are seeded per lesson, so the same lesson always asks the same questions in the same
 * order. An answer gets two attempts; after the second miss the answer is shown. Every rule is pure: it takes the
 * session (and the progress) and returns the next one.
 */

export type ChoiceQuestion = Readonly<{
  type: 'choice';
  /** The Hungarian word asked about. */
  prompt: string;
  /** The Romanian answer. */
  answer: string;
  options: readonly string[];
}>;
export type TypeQuestion = Readonly<{ type: 'type'; prompt: string; answer: string }>;
export type Question = ChoiceQuestion | TypeQuestion;

/** ok = correct, dia = correct without the diacritics, retry = wrong once, reveal = wrong twice. */
export type FeedbackKind = 'ok' | 'dia' | 'retry' | 'reveal';

export type LessonResult = Readonly<{ gain: number; plank: boolean; tier: MedalTier | null }>;

export type LessonSession = Readonly<{
  key: string;
  qs: readonly Question[];
  /** The question shown. */
  i: number;
  /** The attempt at it, 1 or 2. */
  att: number;
  /** The option picked (choice questions). */
  pick: string | null;
  /** What is typed in the answer field (type questions). */
  typed: string;
  phase: 'answer' | 'feedback';
  fb: FeedbackKind | null;
  /** The wrong option picked ('' for a wrong typed answer). */
  wrong: string | null;
  ok: boolean;
  /** Questions answered right at the first attempt. */
  first: number;
  /**
   * A chapter closed by a lesson of the course (D-061): that lesson's baseline answers and how many of them were right
   * at the first attempt. The reward screen shows it instead of this session's own questions, which were not asked.
   */
  score?: Readonly<{ first: number; total: number }>;
  done: boolean;
  result: LessonResult | null;
}>;

type Word = MapLesson['words'][number];

const DIACRITIC = /[ăâîșțşţ]/i;
/** Whether a Romanian word has a diacritic (the typed question asks for one if it can). */
export const hasDia = (w: string): boolean => DIACRITIC.test(w);
/** The cedilla forms ş ţ, still common on keyboards, as the correct comma-below letters ș ț. */
export const fixCedilla = (s: string): string =>
  s.replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț');
/** An answer for comparison: lower case, without diacritics, single spaces, trimmed. */
export const norm = (s: string): string =>
  fixCedilla(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Fisher–Yates with the given random source, on a copy. */
export function shuffle<T>(arr: readonly T[], r: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const x = a[i] as T;
    a[i] = a[j] as T;
    a[j] = x;
  }
  return a;
}

const choiceQ = (w: Word, pool: readonly Word[], r: () => number): ChoiceQuestion => ({
  type: 'choice',
  prompt: w.hu,
  answer: w.ro,
  options: shuffle(
    [
      w.ro,
      ...shuffle(
        pool.filter((x) => x !== w),
        r,
      )
        .slice(0, 2)
        .map((x) => x.ro),
    ],
    r,
  ),
});
const typeQ = (w: Word): TypeQuestion => ({ type: 'type', prompt: w.hu, answer: w.ro });

const isTest = (l: MapLesson): boolean => l.kind === 'podium';

/**
 * The lesson's questions: two choices and one typed answer (a word with a diacritic if there is one). The level test
 * asks five words from lessons 1–6, one of them typed.
 */
export function makeQuestions(lessons: readonly MapLesson[], les: MapLesson): Question[] {
  const r = rng(les.number * 97 + (isTest(les) ? 7 : 13));
  if (isTest(les)) {
    const pool = lessons
      .filter((l) => !isTest(l) && l.number <= 6)
      .flatMap((l) => l.words.map((w) => ({ w, from: l })));
    const picks = shuffle(pool, r).slice(0, 5);
    const typed = picks.findIndex((p) => hasDia(p.w.ro));
    return picks.map((p, i) =>
      i === (typed < 0 ? 4 : typed) ? typeQ(p.w) : choiceQ(p.w, p.from.words, r),
    );
  }
  const typed = les.words.find((w) => hasDia(w.ro)) ?? les.words[3];
  const rest = les.words.filter((w) => w !== typed);
  const [a, b] = rest;
  if (!a || !b || !typed) throw new Error(`lesson ${les.key}: too few words`);
  return [choiceQ(a, les.words, r), choiceQ(b, les.words, r), typeQ(typed)];
}

/** Starts a lesson; a locked lesson cannot be started (null). */
export function startLesson(
  lessons: readonly MapLesson[],
  p: MapProgress,
  key: string,
): LessonSession | null {
  const les = lessons.find((l) => l.key === key);
  if (!les || p.status[key] === 'locked') return null;
  return {
    key,
    qs: makeQuestions(lessons, les),
    i: 0,
    att: 1,
    pick: null,
    typed: '',
    phase: 'answer',
    fb: null,
    wrong: null,
    ok: false,
    first: 0,
    done: false,
    result: null,
  };
}

/** The question shown. */
export function question(s: LessonSession): Question {
  const q = s.qs[s.i];
  if (!q) throw new Error('lesson: no question');
  return q;
}

/** Picks an option; only while answering. A pick after a miss clears the "try again". */
export function pick(s: LessonSession, v: string): LessonSession {
  if (s.phase !== 'answer' || s.done) return s;
  return { ...s, pick: v, fb: s.fb === 'retry' ? null : s.fb };
}

export function type(s: LessonSession, typed: string): LessonSession {
  return { ...s, typed };
}

/**
 * Checks the answer. Nothing happens without one (`empty`). Right: feedback. Wrong at the first attempt: a second
 * attempt. Wrong again: the answer is shown.
 */
export function check(s: LessonSession): {
  session: LessonSession;
  outcome: FeedbackKind | 'empty';
} {
  const q = question(s);
  let ok: boolean,
    dia = false;
  if (q.type === 'choice') {
    if (!s.pick) return { session: s, outcome: 'empty' };
    ok = s.pick === q.answer;
  } else {
    const v = s.typed;
    if (!v.trim()) return { session: s, outcome: 'empty' };
    ok = norm(v) === norm(q.answer);
    dia = ok && fixCedilla(v.trim().toLowerCase()) !== q.answer;
  }
  if (ok) {
    const fb = dia ? 'dia' : 'ok';
    return {
      session: {
        ...s,
        first: s.att === 1 ? s.first + 1 : s.first,
        phase: 'feedback',
        ok: true,
        wrong: null,
        fb,
      },
      outcome: fb,
    };
  }
  if (s.att < 2)
    return {
      session: {
        ...s,
        att: s.att + 1,
        wrong: q.type === 'choice' ? s.pick : '',
        pick: null,
        fb: 'retry',
      },
      outcome: 'retry',
    };
  return {
    session: {
      ...s,
      phase: 'feedback',
      ok: false,
      wrong: q.type === 'choice' ? s.pick : '',
      fb: 'reveal',
    },
    outcome: 'reveal',
  };
}

/** The next question, with a fresh attempt; past the last one the lesson is complete (`done` still false). */
export function next(s: LessonSession): LessonSession {
  return {
    ...s,
    i: s.i + 1,
    att: 1,
    pick: null,
    typed: '',
    phase: 'answer',
    fb: null,
    wrong: null,
    ok: false,
  };
}

export const isFinished = (s: LessonSession): boolean => s.i >= s.qs.length;

/**
 * Completes a lesson: 30 XP (the level test 50, a replay 5), the level test's medal (gold for at least 5 answers right
 * at the first attempt, silver for 4, else bronze), the current lesson done and the next one current, and today's
 * plank of the streak bridge once a day. `markerFrom` is where the learner walks from (the lesson just finished), or
 * null for a replay.
 */
export function completeLesson(
  lessons: readonly MapLesson[],
  p: MapProgress,
  s: LessonSession,
): { progress: MapProgress; session: LessonSession; markerFrom: number | null } {
  const idx = lessons.findIndex((l) => l.key === s.key),
    les = lessons[idx];
  if (!les) throw new Error(`lesson ${s.key}: unknown`);
  const was = p.status[les.key];
  const gain = was === 'done' ? 5 : isTest(les) ? 50 : 30;
  const tier: MedalTier | null = isTest(les)
    ? s.first >= 5
      ? 'gold'
      : s.first >= 4
        ? 'silver'
        : 'bronze'
    : null;
  let status: Readonly<Record<string, LessonStatus>> = p.status,
    markerFrom: number | null = null;
  if (was === 'current') {
    const nx = lessons[idx + 1];
    status = {
      ...status,
      [les.key]: 'done',
      ...(nx && status[nx.key] === 'locked' ? { [nx.key]: 'current' } : {}),
    };
    markerFrom = idx;
  }
  const plank = !p.week[p.todayIdx];
  const progress: MapProgress = {
    ...p,
    status,
    tier: tier ?? p.tier,
    xp: p.xp + gain,
    today: p.today + gain,
    week: plank ? p.week.map((v, i) => (i === p.todayIdx ? 1 : v)) : p.week,
    streak: plank ? p.streak + 1 : p.streak,
  };
  return { progress, session: { ...s, done: true, result: { gain, plank, tier } }, markerFrom };
}
