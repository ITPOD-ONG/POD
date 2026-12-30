import { TestBed } from '@angular/core/testing';
import {
  FIXTURE_PACK,
  FIXTURE_RECORDINGS,
  fixed,
  HOUSE,
  SCHOOL,
} from '../../../core/domain/course/testing/fixtures';
import { assessedTerms, type CoursePack } from '../../../core/domain/course/types';
import { validateCourse } from '../../../core/domain/course/validate';
import { COURSE_CONTENT, COURSE_RANDOM, type CourseContent } from './course-content';
import { CourseSessionService } from './course-session.service';

const content = (pack: CoursePack = FIXTURE_PACK): CourseContent => ({
  packs: [pack],
  notes: (p) => validateCourse(p, FIXTURE_RECORDINGS),
});

function service(pack?: CoursePack): CourseSessionService {
  TestBed.configureTestingModule({
    providers: [
      CourseSessionService,
      { provide: COURSE_CONTENT, useValue: content(pack) },
      { provide: COURSE_RANDOM, useValue: fixed() },
    ],
  });
  return TestBed.inject(CourseSessionService);
}
/** Answers the step shown: every term it asks about, right or wrong. */
function answerStep(s: CourseSessionService, correct = true): void {
  const step = s.step();
  if (!step) return;
  const spec = step.spec;
  for (const t of assessedTerms(spec)) s.answer(t, correct);
}

describe('CourseSessionService', () => {
  it('opens a lesson at its first card, with nothing answered', () => {
    const s = service();
    expect(s.status()).toBe('idle');
    expect(s.step()).toBeNull();
    expect(s.open('P90L01')).toBe('ready');
    expect(s.lesson()?.id).toBe('P90L01');
    expect(s.step()?.spec).toMatchObject({ kind: 'intro', term: HOUSE });
    expect(s.resumed()).toBe(false);
    expect(s.complete()).toBe(false);
    expect(s.score()).toEqual({ first: 0, total: 20, percent: 0 });
    expect(s.term(SCHOOL)?.text.ro).toBe('Școală');
  });

  it('does not go on before the step has its answer, and counts a first answer once', () => {
    const s = service();
    s.open('P90L01');
    s.next(); // the card needs no answer
    expect(s.step()?.spec.kind).toBe('listen-image');
    const uid = s.step()?.uid;
    s.next();
    expect(s.step()?.uid).toBe(uid);
    expect(s.answered()).toBe(false);
    s.answer(HOUSE, true);
    s.answer(HOUSE, false); // a second tap changes nothing
    expect(s.answered()).toBe(true);
    expect(s.score().first).toBe(1);
    s.next();
    expect(s.step()?.uid).not.toBe(uid);
  });

  it('plays a lesson to its end: twenty baseline answers, every one right at once', () => {
    const s = service();
    s.open('P90L01');
    for (let guard = 0; !s.complete() && guard < 200; guard++) {
      answerStep(s);
      s.next();
    }
    expect(s.complete()).toBe(true);
    expect(s.step()).toBeNull();
    expect(s.score()).toEqual({ first: 20, total: 20, percent: 100 });
    expect(s.progress().done).toBe(s.progress().total);
  });

  it('takes an unfinished lesson up again where it was left, and starts another lesson afresh', () => {
    const s = service();
    s.open('P90L01');
    s.next();
    s.answer(HOUSE, true);
    s.next();
    const at = s.session()?.at;
    expect(at).toBe(2);
    // left and opened again
    expect(s.open('P90L01')).toBe('ready');
    expect(s.resumed()).toBe(true);
    expect(s.session()?.at).toBe(at);
    expect(s.score().first).toBe(1);
    // the learner starts over
    s.restart();
    expect(s.resumed()).toBe(false);
    expect(s.session()?.at).toBe(0);
    expect(s.score().first).toBe(0);
    // another lesson: nothing of the first one is carried over
    s.next();
    s.answer(HOUSE, false);
    expect(s.open('P90L02')).toBe('ready');
    expect(s.resumed()).toBe(false);
    expect(s.lesson()?.id).toBe('P90L02');
    expect(s.session()?.at).toBe(0);
    expect(s.session()?.missed).toEqual({});
  });

  it('does not resume a lesson that was only looked at, or one that was finished', () => {
    const s = service();
    s.open('P90L01');
    expect(s.open('P90L01')).toBe('ready');
    expect(s.resumed()).toBe(false);
    for (let guard = 0; !s.complete() && guard < 200; guard++) {
      answerStep(s);
      s.next();
    }
    s.open('P90L01');
    expect(s.resumed()).toBe(false);
    expect(s.complete()).toBe(false);
    expect(s.score().first).toBe(0);
  });

  it('forgets the lesson once its result was handed over', () => {
    const s = service();
    s.open('P90L01');
    s.next();
    s.forget();
    expect(s.status()).toBe('idle');
    expect(s.session()).toBeNull();
    expect(s.lesson()).toBeNull();
    s.answer(HOUSE, true); // nothing to answer: nothing happens
    s.next();
    s.restart();
    expect(s.session()).toBeNull();
  });

  it('refuses a lesson that does not exist, and a pack the validator has a note about', () => {
    const s = service();
    expect(s.open('P90L09')).toBe('failed');
    expect(s.status()).toBe('failed');
    expect(s.session()).toBeNull();
    TestBed.resetTestingModule();
    const broken: CoursePack = {
      ...FIXTURE_PACK,
      terms: FIXTURE_PACK.terms.map((t) => ({ ...t, text: { ...t.text, hu: 'Ház' } })),
    };
    const refused = service(broken);
    expect(refused.open('P90L01')).toBe('failed');
    expect(refused.step()).toBeNull();
  });
});
