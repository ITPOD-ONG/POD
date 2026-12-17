import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { selectNextExercise } from '../../../core/domain/adaptive-learning';
import {
  completeEducationalLesson,
  recordExerciseAttempt,
} from '../../../core/domain/educational-progress';
import type { EvaluationResult, ExerciseSubmission } from '../../../core/domain/evaluation';
import type { ProgressState } from '../../../core/domain/progress-state';
import { ProgressStoreService } from '../../../core/services/progress-store.service';
import {
  isPlayable,
  type DevelopmentContent,
  type LessonFeedback,
  type PlayableExercise,
} from '../models/development-content';
import { DevelopmentLessonApiService } from './development-lesson-api.service';

export type LessonPhase = 'loading' | 'failed' | 'idle' | 'active' | 'complete';

type ContentState =
  | Readonly<{ status: 'loading' }>
  | Readonly<{ status: 'ready'; content: DevelopmentContent }>
  | Readonly<{ status: 'failed' }>;

/**
 * One visit to the development lesson page: the state and rules of the former DevelopmentLessonPanel. Provided by
 * the page component, so it starts fresh whenever the page is created (including on a HU ↔ RO switch).
 */
@Injectable()
export class LessonSessionService {
  readonly #store = inject(ProgressStoreService);
  readonly #api = inject(DevelopmentLessonApiService);
  readonly #destroyRef = inject(DestroyRef);

  readonly #progress = signal<ProgressState | null>(null);
  readonly #content = signal<ContentState>({ status: 'loading' });
  readonly #stage = signal<'idle' | 'active' | 'complete'>('idle');
  readonly #exerciseIndex = signal(0);
  readonly #exerciseId = signal('');
  readonly #feedback = signal<LessonFeedback | null>(null);
  readonly #busy = signal(false);
  /** Set synchronously, so a second click in the same tick is ignored (the former busyRef). */
  #working = false;
  #sessionId = '';

  readonly progress = this.#progress.asReadonly();
  readonly exerciseIndex = this.#exerciseIndex.asReadonly();
  readonly feedback = this.#feedback.asReadonly();
  readonly busy = this.#busy.asReadonly();

  readonly #ready = computed(() => {
    const state = this.#content();
    return state.status === 'ready' ? state.content : null;
  });
  readonly lesson = computed(() => this.#ready()?.lesson ?? null);
  readonly phase = computed<LessonPhase>(() => {
    const content = this.#content();
    if (content.status === 'failed') return 'failed';
    if (!this.#progress() || content.status !== 'ready') return 'loading';
    return this.#stage();
  });
  readonly #exercise = computed(() =>
    this.lesson()?.exercises.find(({ id }) => id === this.#exerciseId()),
  );
  /** The current exercise when this page can play it; null shows "unavailable". */
  readonly playableExercise = computed<PlayableExercise | null>(() => {
    const exercise = this.#exercise();
    return isPlayable(exercise) ? exercise : null;
  });

  constructor() {
    void this.#store.load().then((state) => {
      this.#progress.set(state);
    });
    this.#fetchContent();
  }

  /** Loads the lesson again after a failed request. */
  retry(): void {
    if (this.#content().status === 'failed') this.#fetchContent();
  }

  start(): void {
    const progress = this.#progress();
    const lesson = this.lesson();
    if (!progress || !lesson || this.#working) return;
    this.#sessionId = crypto.randomUUID();
    this.#exerciseId.set(
      selectNextExercise(lesson.exercises, progress, () => new Date())?.id ?? '',
    );
    this.#exerciseIndex.set(0);
    this.#feedback.set(null);
    this.#stage.set('active');
  }

  /** Checks `submission`, or moves on (and completes the lesson) once the current answer is correct. */
  async submit(submission: ExerciseSubmission | null): Promise<void> {
    const exercise = this.#exercise();
    const progress = this.#progress();
    const content = this.#ready();
    if (!exercise || !progress || !content || this.#working) return;
    const { lesson } = content;
    const activeSession = this.#sessionId;
    const catalog = { worlds: content.worlds };
    const now = new Date();
    const clock = () => now;
    this.#working = true;
    this.#busy.set(true);
    try {
      if (this.#feedback()?.correct) {
        const solvedIds = progress.educational.attempts
          .filter((attempt) => attempt.sessionId === activeSession && attempt.score === 1)
          .map(({ exerciseId }) => exerciseId);
        const upcoming = selectNextExercise(lesson.exercises, progress, clock, {
          excludedIds: solvedIds,
        });
        if (upcoming) {
          this.#exerciseId.set(upcoming.id);
          this.#exerciseIndex.update((index) => index + 1);
          this.#feedback.set(null);
          return;
        }
        const outcome = { completed: false };
        const next = await this.#store.update((current) => {
          const result = completeEducationalLesson(current, lesson, activeSession, catalog, clock);
          outcome.completed = result.completed;
          return result.state;
        });
        this.#progress.set(next);
        if (outcome.completed) this.#stage.set('complete');
        else {
          this.#feedback.set({
            correct: false,
            message: { kind: 'text', text: null, checkDiacritics: false },
          });
        }
        return;
      }
      if (!submission) return;
      const command = {
        attemptId: crypto.randomUUID(),
        sessionId: activeSession,
        exerciseId: exercise.id,
        submission,
      };
      let response: EvaluationResult | undefined;
      const next = await this.#store.update((current) => {
        const attempt = recordExerciseAttempt(current, lesson, command, catalog, clock);
        response = attempt.result;
        return attempt.state;
      });
      this.#progress.set(next);
      this.#feedback.set({
        correct: response?.correct ?? false,
        message: {
          kind: 'text',
          text: response?.feedback ?? null,
          checkDiacritics: Boolean(response?.spellingHint),
        },
      });
    } catch {
      this.#feedback.set({ correct: false, message: { kind: 'storage_error' } });
    } finally {
      this.#working = false;
      this.#busy.set(false);
    }
  }

  /** The learner changed the answer: the previous verdict no longer applies. */
  clearFeedback(): void {
    this.#feedback.set(null);
  }

  /** Clears the stored progress (no confirmation, as before). */
  async reset(): Promise<void> {
    if (this.#working) return;
    const state = await this.#store.reset();
    this.#progress.set(state);
    this.#stage.set('idle');
    this.#exerciseIndex.set(0);
    this.#feedback.set(null);
  }

  #fetchContent(): void {
    this.#content.set({ status: 'loading' });
    this.#api
      .getContent()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: (content) => {
          this.#content.set({ status: 'ready', content });
        },
        error: () => {
          this.#content.set({ status: 'failed' });
        },
      });
  }
}
