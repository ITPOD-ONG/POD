import {
  check,
  completeLesson,
  fixCedilla,
  isFinished,
  makeQuestions,
  next,
  norm,
  pick,
  startLesson,
  type,
  type LessonSession,
} from './lesson-session';
import { applyDone, initialProgress, type MapProgress } from './map-progress';
import { MAP_LESSONS } from './testing/map-lessons';

const lesson = (key: string) => {
  const l = MAP_LESSONS.find((x) => x.key === key);
  if (!l) throw new Error(key);
  return l;
};
const seed = initialProgress(MAP_LESSONS);
function started(key = 'l4', p: MapProgress = seed): LessonSession {
  const s = startLesson(MAP_LESSONS, p, key);
  if (!s) throw new Error('not started');
  return s;
}
/** Answers every question right at the first attempt. */
function answerAll(s0: LessonSession, wrongFirst = 0): LessonSession {
  let s = s0;
  while (!isFinished(s)) {
    const q = s.qs[s.i];
    if (!q) break;
    for (let miss = 0; miss < (s.i < wrongFirst ? 1 : 0); miss++) {
      s = q.type === 'choice' ? pick(s, q.options.find((o) => o !== q.answer) ?? '') : type(s, 'x');
      s = check(s).session;
    }
    s = q.type === 'choice' ? pick(s, q.answer) : type(s, q.answer);
    s = next(check(s).session);
  }
  return s;
}

describe('the lesson rules', () => {
  it('compares answers without case, diacritics, cedillas or extra spaces', () => {
    expect(norm('  Bună   Ziua ')).toBe('buna ziua');
    expect(norm('roşu')).toBe(norm('roșu'));
    expect(fixCedilla('ŞŢşţ')).toBe('ȘȚșț');
  });

  it('asks two choices and one typed word, the same for every visit', () => {
    const qs = makeQuestions(MAP_LESSONS, lesson('l4'));
    expect(qs.map((q) => q.type)).toEqual(['choice', 'choice', 'type']);
    expect(qs[0]).toEqual({
      type: 'choice',
      prompt: 'zöld',
      answer: 'verde',
      options: ['verde', 'galben', 'roșu'],
    });
    // The typed word is the first with a diacritic.
    expect(qs[2]).toEqual({ type: 'type', prompt: 'piros', answer: 'roșu' });
    expect(makeQuestions(MAP_LESSONS, lesson('l4'))).toEqual(qs);
    // Without a diacritic, the fourth word is typed.
    expect(makeQuestions(MAP_LESSONS, lesson('l2'))[2]).toEqual({
      type: 'type',
      prompt: 'öt',
      answer: 'cinci',
    });
  });

  it('builds the level test from five words of lessons 1–6, one of them typed', () => {
    const qs = makeQuestions(MAP_LESSONS, lesson('p1'));
    expect(qs.map((q) => q.answer)).toEqual(['te rog', 'verde', 'galben', 'pix', 'doi']);
    expect(qs.filter((q) => q.type === 'type')).toHaveLength(1);
  });

  it('refuses to start a locked lesson', () => {
    expect(startLesson(MAP_LESSONS, seed, 'l6')).toBeNull();
    expect(startLesson(MAP_LESSONS, seed, 'nope')).toBeNull();
    expect(startLesson(MAP_LESSONS, seed, 'l1')?.i).toBe(0);
  });

  it('gives two attempts, then shows the answer', () => {
    let s = started();
    expect(check(s).outcome).toBe('empty');
    s = pick(s, 'galben');
    let r = check(s);
    expect(r.outcome).toBe('retry');
    expect(r.session).toMatchObject({ att: 2, wrong: 'galben', pick: null, phase: 'answer' });
    s = pick(r.session, 'roșu');
    expect(s.fb).toBeNull();
    r = check(s);
    expect(r.outcome).toBe('reveal');
    expect(r.session).toMatchObject({ phase: 'feedback', ok: false, first: 0 });
    // No picking once the answer is shown.
    expect(pick(r.session, 'verde')).toBe(r.session);
  });

  it('accepts a typed answer without its diacritics, and says so', () => {
    let s = started();
    s = { ...s, i: 2 };
    expect(check(type(s, '   ')).outcome).toBe('empty');
    expect(check(type(s, 'rosu')).outcome).toBe('dia');
    expect(check(type(s, 'roşu')).outcome).toBe('ok');
    expect(check(type(s, ' Roșu ')).outcome).toBe('ok');
    expect(check(type(s, 'rosa')).outcome).toBe('retry');
  });

  it('completes a lesson: XP, the next lesson, the walk and today’s plank', () => {
    const s = answerAll(started());
    expect(s.first).toBe(3);
    const done = completeLesson(MAP_LESSONS, seed, s);
    expect(done.session.result).toEqual({ gain: 30, plank: true, tier: null });
    expect(done.progress.status['l4']).toBe('done');
    expect(done.progress.status['l5']).toBe('current');
    expect(done.progress).toMatchObject({ xp: 370, today: 30, streak: 5 });
    expect(done.progress.week[seed.todayIdx]).toBe(1);
    expect(done.markerFrom).toBe(3);
    // A second lesson the same day lays no new plank.
    const again = completeLesson(
      MAP_LESSONS,
      done.progress,
      answerAll(started('l5', done.progress)),
    );
    expect(again.session.result?.plank).toBe(false);
    expect(again.progress.streak).toBe(5);
  });

  it('gives a replay 5 XP and changes nothing else', () => {
    const done = completeLesson(MAP_LESSONS, seed, answerAll(started('l1')));
    expect(done.session.result?.gain).toBe(5);
    expect(done.progress.status).toEqual(seed.status);
    expect(done.markerFrom).toBeNull();
  });

  it('medals the level test by first-attempt answers: gold 5, silver 4, else bronze', () => {
    const p = applyDone(MAP_LESSONS, seed, 6);
    const tier = (misses: number) =>
      completeLesson(MAP_LESSONS, p, answerAll(started('p1', p), misses));
    expect(tier(0).session.result).toMatchObject({ gain: 50, tier: 'gold' });
    expect(tier(0).progress.tier).toBe('gold');
    expect(tier(1).session.result?.tier).toBe('silver');
    expect(tier(2).session.result?.tier).toBe('bronze');
  });
});
