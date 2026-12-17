import worldStructure from '../../../../../content/world-structure.json';
import { companionJourneys } from './companion-journeys';

// The browser's copy of the journey must equal the one the API stores from content/world-structure.json.

describe('companion journeys', () => {
  it('match content/world-structure.json', () => {
    expect(
      companionJourneys.map(({ id, worldId, checkpoints }) => ({
        key: id,
        worldKey: worldId,
        checkpoints: checkpoints.map(({ key, regionKey, stage, completedLessonId }) => ({
          key,
          regionKey,
          stage,
          lessonKey: completedLessonId,
        })),
      })),
    ).toEqual(worldStructure.companionJourneys);
  });
});
