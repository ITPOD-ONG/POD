import {
  defineCompanionJourney,
  evolutionStages,
  type CompanionJourney,
} from './companion-evolution';

// Ported from the former src/content/companion-journeys.ts. The same binding is stored in PostgreSQL from
// content/world-structure.json; companion-journeys.spec.ts keeps the two identical. Progress is local (D-037)
// and reconciles synchronously on load, so the browser keeps its own copy.

// Verified order of the approved map. Keys describe slots, independent of coordinates and lesson bindings.
const roZeroSlots = [
  ['l1', 'village'],
  ['l2', 'village'],
  ['l3', 'village'],
  ['l4', 'fields'],
  ['l5', 'fields'],
  ['l6', 'fields'],
  ['p1', 'river'],
  ['l7', 'town'],
  ['l8', 'town'],
] as const;
export type RoZeroSlot = (typeof roZeroSlots)[number][0];

export function bindRoZeroCompanionJourney(
  lessonIds: Readonly<Partial<Record<RoZeroSlot, string>>>,
): CompanionJourney {
  return defineCompanionJourney({
    id: 'ro_zero',
    worldId: 'ro_zero',
    checkpoints: roZeroSlots.map(([key, regionKey], index) => ({
      key,
      regionKey,
      stage: evolutionStages[index] ?? 'intact_egg',
      completedLessonId: lessonIds[key] ?? null,
    })),
  });
}

// The introduction CSV row is illustrative and isn't the map's Numbers checkpoint.
export const roZeroCompanionJourney = bindRoZeroCompanionJourney({
  l1: 'example_lesson_greetings_001',
});
export const companionJourneys: readonly CompanionJourney[] = [roZeroCompanionJourney];
