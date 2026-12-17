import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, type Observable } from 'rxjs';
import type { ExerciseSubmission } from '../../../core/domain/evaluation';
import { formerContent } from '../../../core/domain/testing/former-content';
import {
  PROGRESS_LOCKS,
  PROGRESS_STORAGE,
  PROGRESS_STORAGE_KEY,
} from '../../../core/services/progress-store.service';
import { MemoryStorage } from '../../../core/services/testing/memory-storage';
import { DevelopmentContentSchema, type DevelopmentContent } from '../models/development-content';
import { DevelopmentLessonApiService } from './development-lesson-api.service';
import { LessonSessionService } from './lesson-session.service';

// The rules of the former DevelopmentLessonPanel, against the real progress store and the real lesson.

const content = DevelopmentContentSchema.parse(formerContent);
const CHOICE: ExerciseSubmission = { type: 'single_choice', selectedChoiceIds: ['option_a'] };
const WRONG_CHOICE: ExerciseSubmission = {
  type: 'single_choice',
  selectedChoiceIds: ['option_b'],
};
const typed = (answer: string): ExerciseSubmission => ({ type: 'typed_answer', answer });

@Component({ selector: 'pod-host', template: '', providers: [LessonSessionService] })
class HostComponent {
  readonly session = inject(LessonSessionService);
}

function setup(storage = new MemoryStorage()) {
  // A fresh response stream per request, like HttpClient.
  let responses = new Subject<DevelopmentContent>();
  let requests = 0;
  TestBed.configureTestingModule({
    providers: [
      { provide: PROGRESS_STORAGE, useValue: storage },
      { provide: PROGRESS_LOCKS, useValue: null },
      {
        provide: DevelopmentLessonApiService,
        useValue: {
          getContent: (): Observable<DevelopmentContent> => {
            requests++;
            responses = new Subject<DevelopmentContent>();
            return responses;
          },
        },
      },
    ],
  });
  const session = TestBed.createComponent(HostComponent).componentInstance.session;
  const stored = () => JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? 'null') as unknown;
  return { session, responses: () => responses, storage, stored, requests: () => requests };
}

/** Lets the progress load (a resolved promise) settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

async function ready() {
  const context = setup();
  context.responses().next(content);
  await settle();
  return context;
}

describe('LessonSessionService', () => {
  it('is loading until both the progress and the lesson are there', async () => {
    const { session, responses } = setup();
    expect(session.phase()).toBe('loading');
    await settle();
    expect(session.progress()?.learning.xp).toBe(0);
    expect(session.phase()).toBe('loading');
    responses().next(content);
    expect(session.phase()).toBe('idle');
    expect(session.lesson()?.id).toBe('example_lesson_greetings_001');
  });

  it('reports a failed lesson request and retries it', async () => {
    const { session, responses, requests } = setup();
    await settle();
    responses().error(new Error('offline'));
    expect(session.phase()).toBe('failed');
    session.retry();
    expect(requests()).toBe(2);
    expect(session.phase()).toBe('loading');
  });

  it('plays the lesson: feedback, retry, next exercise, completion and one award', async () => {
    const { session, stored } = await ready();
    session.start();
    expect(session.phase()).toBe('active');
    expect(session.playableExercise()?.type).toBe('single_choice');

    await session.submit(WRONG_CHOICE);
    expect(session.feedback()).toEqual({
      correct: false,
      message: {
        kind: 'text',
        text: { ro: 'Mai încearcă o dată.', hu: 'Próbáld meg még egyszer.' },
        checkDiacritics: false,
      },
    });
    session.clearFeedback();
    await session.submit(CHOICE);
    expect(session.feedback()?.correct).toBe(true);

    await session.submit(null);
    expect(session.exerciseIndex()).toBe(1);
    expect(session.playableExercise()?.type).toBe('typed_answer');
    expect(session.feedback()).toBeNull();

    await session.submit(typed('Bună ziuă'));
    expect(session.feedback()).toMatchObject({
      correct: false,
      message: { kind: 'text', checkDiacritics: true },
    });
    await session.submit(typed('Bună ziua!'));
    await session.submit(null);
    expect(session.phase()).toBe('complete');
    expect(session.progress()?.learning).toMatchObject({
      xp: 100,
      bridgeUnits: 1,
      unlockedRegionIds: ['ro_zero_village', 'ro_zero_town'],
    });
    expect(stored()).toMatchObject({
      companions: { ro_zero: { stage: 'cracked_egg' } },
      educational: { attempts: [{ score: 0 }, { score: 1 }, { score: 0 }, { score: 1 }] },
    });

    session.start();
    expect(session.exerciseIndex()).toBe(0);
    expect(session.feedback()).toBeNull();
  });

  it('ignores an empty answer and a second click while the first is saving', async () => {
    const { session, stored } = await ready();
    session.start();
    await session.submit(null);
    expect(stored()).toMatchObject({ educational: { attempts: [] } });
    const first = session.submit(CHOICE);
    expect(session.busy()).toBe(true);
    const second = session.submit(CHOICE);
    await Promise.all([first, second]);
    expect(session.busy()).toBe(false);
    expect(stored()).toMatchObject({ educational: { attempts: [{ score: 1 }] } });
  });

  it('shows the storage error when progress cannot be saved', async () => {
    const storage = new MemoryStorage();
    const context = setup(storage);
    context.responses().next(content);
    await settle();
    context.session.start();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    await context.session.submit(CHOICE);
    expect(context.session.feedback()).toEqual({
      correct: false,
      message: { kind: 'storage_error' },
    });
    expect(context.session.busy()).toBe(false);
  });

  it('resets the stored profile and returns to the start', async () => {
    const { session, stored } = await ready();
    session.start();
    await session.submit(CHOICE);
    await session.reset();
    expect(session.phase()).toBe('idle');
    expect(session.feedback()).toBeNull();
    expect(stored()).toMatchObject({ educational: { attempts: [] }, learning: { xp: 0 } });
  });
});
