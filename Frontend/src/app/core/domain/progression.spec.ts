import type { Lesson } from './model';
import { completeLesson } from './progression';
import { createInitialProgress } from './progress-state';
import { learningWorlds } from './testing/former-content';

// Ported from the former src/domain/progression.test.ts (its cinematic test went with the unused helpers).

const lesson: Lesson = {
  id: 'lesson_one',
  version: '1.0.0',
  worldId: 'ro_zero',
  regionId: 'ro_zero_village',
  title: { ro: 'Lecție', hu: 'Lecke' },
  summary: { ro: 'Exemplu', hu: 'Példa' },
  xpReward: 100,
  bridgeUnits: 1,
  prerequisiteLessonIds: [],
  illustrative: true,
  exercises: [
    {
      id: 'choice',
      lessonId: 'lesson_one',
      type: 'single_choice',
      instruction: { ro: 'Alege', hu: 'Válassz' },
      prompt: { ro: 'Salut', hu: 'Köszönés' },
      feedbackCorrect: { ro: 'Corect', hu: 'Helyes' },
      feedbackIncorrect: { ro: 'Nu', hu: 'Nem' },
      options: [
        { id: 'a', text: { ro: 'Da', hu: 'Igen' } },
        { id: 'b', text: { ro: 'Nu', hu: 'Nem' } },
      ],
      correctChoiceIds: ['a'],
    },
  ],
};

describe('progression', () => {
  it('grants lesson XP, rewards and region unlocks once', () => {
    const first = completeLesson(
      createInitialProgress(new Date('2026-01-01T00:00:00Z')),
      { eventId: 'event_one', lesson, completedAt: new Date('2026-01-02T00:00:00Z') },
      learningWorlds,
    );
    expect(first.state.learning.xp).toBe(100);
    expect(first.state.learning.unlockedRegionIds).toContain('ro_zero_town');
    expect(first.state.learning.unlockedRegionIds).not.toContain('school_start');
    expect(first.state.learning.unlockedRegionIds).not.toContain('job_start');
    expect(first.state.learning.achievementIds).toEqual(['first_lesson']);
    expect(first.state.learning.cosmeticIds).toEqual(['podi_bronze_medal']);

    const replay = completeLesson(
      first.state,
      { eventId: 'event_one', lesson, completedAt: new Date('2026-01-03T00:00:00Z') },
      learningWorlds,
    );
    expect(replay.state).toBe(first.state);
    expect(replay.events).toEqual([]);

    const newEventSameLesson = completeLesson(
      first.state,
      { eventId: 'event_two', lesson, completedAt: new Date('2026-01-03T00:00:00Z') },
      learningWorlds,
    );
    expect(newEventSameLesson.state.learning.xp).toBe(100);
    expect(newEventSameLesson.state.learning.cosmeticIds).toHaveLength(1);
  });
});
