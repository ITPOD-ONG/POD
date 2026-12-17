import { earnedStages, evolutionStages, reconcileEvolution } from './companion-evolution';
import { bindRoZeroCompanionJourney, roZeroCompanionJourney } from './companion-journeys';

// Ported from the "companion milestones" tests of the former src/world/companion.test.ts.

const journey = bindRoZeroCompanionJourney({
  l1: 'lesson_1',
  l2: 'lesson_2',
  l3: 'lesson_3',
  l4: 'lesson_4',
  l5: 'lesson_5',
  l6: 'lesson_6',
  p1: 'lesson_test',
  l7: 'lesson_7',
  l8: 'lesson_8',
});
const lessonIds = journey.checkpoints.flatMap(({ completedLessonId }) =>
  completedLessonId ? [completedLessonId] : [],
);

describe('companion milestones', () => {
  it('uses the verified nine map slots, including the river assessment and no camp lesson', () => {
    expect(
      roZeroCompanionJourney.checkpoints.map(({ key, regionKey }) => [key, regionKey]),
    ).toEqual([
      ['l1', 'village'],
      ['l2', 'village'],
      ['l3', 'village'],
      ['l4', 'fields'],
      ['l5', 'fields'],
      ['l6', 'fields'],
      ['p1', 'river'],
      ['l7', 'town'],
      ['l8', 'town'],
    ]);
    expect(earnedStages(roZeroCompanionJourney, ['example_lesson_introduction_002'])).toEqual([]);
    expect(earnedStages(roZeroCompanionJourney, ['example_lesson_greetings_001'])).toEqual([
      'cracked_egg',
    ]);
  });

  it.each(evolutionStages.map((stage, index) => [index, stage] as const))(
    'derives stage after completing %i distinct prior checkpoints',
    (count, stage) => {
      const progress = reconcileEvolution({}, [journey], lessonIds.slice(0, count), 'pending')[
        'ro_zero'
      ];
      expect(progress?.stage).toBe(stage);
      expect(progress?.milestones).toHaveLength(count);
    },
  );

  it('ignores duplicate and out-of-order lesson IDs and emits at most one ceremony per stage', () => {
    expect(earnedStages(journey, ['lesson_test', 'lesson_1', 'lesson_1', 'lesson_1'])).toEqual([
      'cracked_egg',
    ]);
    const earned = reconcileEvolution({}, [journey], lessonIds, 'pending');
    expect(earned['ro_zero']?.milestones).toHaveLength(8);
    expect(reconcileEvolution(earned, [journey], lessonIds, 'pending')).toBe(earned);
    expect(() => bindRoZeroCompanionJourney({ l1: 'lesson_1', l2: 'lesson_1' })).toThrow();
  });
});
