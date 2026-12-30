import { computed, inject, Injectable, signal } from '@angular/core';
import {
  advance,
  currentStep,
  isAnswered,
  isComplete,
  progress,
  record,
  score,
  startSession,
  type CourseSession,
} from '../../../core/domain/course/session';
import {
  termOf,
  type CourseLesson,
  type CoursePack,
  type Term,
} from '../../../core/domain/course/types';
import { COURSE_CONTENT, COURSE_RANDOM, findLesson } from './course-content';

export type CourseStatus = 'idle' | 'ready' | 'failed';

/**
 * The course lesson being played (Phase 10, D-061): the session and the rules applied to it (core/domain/course/).
 * One per visit of the map. A lesson left before its end is kept in memory, so opening it again goes on where the
 * learner stopped; another lesson, or the same one finished, starts afresh. A reload starts afresh too: like every
 * lesson on the map, a session is not saved until it is complete.
 *
 * It knows nothing of XP, the path or the map: what a finished lesson earns is the map store's to decide.
 */
@Injectable()
export class CourseSessionService {
  readonly #content = inject(COURSE_CONTENT);
  readonly #random = inject(COURSE_RANDOM);
  readonly #session = signal<CourseSession | null>(null);
  readonly #found = signal<Readonly<{ pack: CoursePack; lesson: CourseLesson }> | null>(null);
  readonly #status = signal<CourseStatus>('idle');
  /** Whether the lesson opened now was taken up again where it was left. */
  readonly #resumed = signal(false);

  readonly session = this.#session.asReadonly();
  readonly status = this.#status.asReadonly();
  readonly resumed = this.#resumed.asReadonly();
  readonly pack = computed(() => this.#found()?.pack ?? null);
  readonly lesson = computed(() => this.#found()?.lesson ?? null);
  /** The step shown; null before a lesson is open and when it is complete. */
  readonly step = computed(() => {
    const s = this.#session();
    return s ? currentStep(s) : null;
  });
  readonly complete = computed(() => {
    const s = this.#session();
    return !!s && isComplete(s);
  });
  /** Whether the step shown has every answer it asks for. */
  readonly answered = computed(() => {
    const s = this.#session(),
      step = this.step();
    return !!s && !!step && isAnswered(s, step);
  });
  readonly score = computed(() => {
    const s = this.#session();
    return s ? score(s) : { first: 0, total: 0, percent: 0 };
  });
  readonly progress = computed(() => {
    const s = this.#session();
    return s ? progress(s) : { done: 0, total: 0 };
  });

  /** Opens a lesson: the one left unfinished is taken up again, any other starts from its first card. */
  open(lessonId: string): CourseStatus {
    const found = findLesson(this.#content.packs, lessonId);
    // A pack the validator has a note about is not played: it would teach something false.
    if (!found || this.#content.notes(found.pack).length) {
      this.#found.set(null);
      this.#session.set(null);
      this.#status.set('failed');
      return 'failed';
    }
    const kept = this.#session(),
      resume = !!kept && kept.lesson === lessonId && !isComplete(kept) && kept.at > 0;
    this.#found.set(found);
    this.#resumed.set(resume);
    if (!resume) this.#session.set(startSession(found.pack, lessonId, this.#random));
    this.#status.set(this.#session() ? 'ready' : 'failed');
    return this.#status();
  }

  /** The lesson from its first card again (the learner chose to start over). */
  restart(): void {
    const found = this.#found();
    if (!found) return;
    this.#resumed.set(false);
    this.#session.set(startSession(found.pack, found.lesson.id, this.#random));
  }

  term(id: string): Term | undefined {
    const pack = this.pack();
    return pack ? termOf(pack, id) : undefined;
  }

  /** The first answer about `term` in the step shown; anything later about it changes nothing. */
  answer(term: string, correct: boolean): void {
    const s = this.#session(),
      pack = this.pack();
    if (s && pack) this.#session.set(record(pack, s, term, correct, this.#random));
  }

  /** The next step, once the step shown has its answers. */
  next(): void {
    const s = this.#session();
    if (s) this.#session.set(advance(s));
  }

  /** The lesson was finished and what it earned was handed over: it is forgotten. */
  forget(): void {
    this.#session.set(null);
    this.#found.set(null);
    this.#status.set('idle');
    this.#resumed.set(false);
  }
}
