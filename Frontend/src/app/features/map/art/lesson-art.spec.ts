import type {
  LessonStatus,
  MapLesson,
  MedalTier,
  RegionState,
} from '../../../core/domain/map/map-progress';
import { checkpoint, checkpointBase } from './checkpoints';
import { plateSVG } from './nameplates';
import { bridgeArt, regionMedal } from './progress-cards';
import { chestArt } from './treasure-art';
import type { TreasureKind } from '../../../core/domain/map/treasures';
import golden from './testing/lesson-art.golden.json';
import { goldenCases } from './testing/golden';

type CheckpointInput = {
  key: string;
  number: number;
  podium: boolean;
  st: LessonStatus;
  tier: MedalTier | null;
};
const lesson = (i: CheckpointInput): MapLesson => ({
  key: i.key,
  number: i.number,
  kind: i.podium ? 'podium' : 'lesson',
  title: { ro: '', hu: '' },
  minutes: 3,
  words: [],
});

describe('the lesson art of the map', () => {
  it.each(goldenCases<CheckpointInput>(golden, 'checkpoint:'))(
    '%s matches the prototype',
    (_name, { input, out }) => {
      expect(checkpoint(lesson(input), input.st, input.tier)).toBe(out);
    },
  );

  it.each(goldenCases<CheckpointInput>(golden, 'base:'))(
    '%s matches the prototype',
    (_name, { input, out }) => {
      expect(checkpointBase(lesson(input), input.st, input.tier)).toBe(out);
    },
  );

  it.each(
    goldenCases<{
      key: string;
      w: number;
      h: number;
      st: LessonStatus;
      side: string;
      pod: boolean;
    }>(golden, 'plate:'),
  )('%s matches the prototype', (_name, { input, out }) => {
    expect(plateSVG(input.key, input.w, input.h, input.st, input.side, input.pod)).toBe(out);
  });

  it.each(goldenCases<RegionState>(golden, 'medal:'))(
    '%s matches the prototype',
    (_name, { input, out }) => {
      expect(regionMedal(input)).toBe(out);
    },
  );

  it.each(goldenCases<{ built: number; fresh: number[] }>(golden, 'bridge:'))(
    '%s matches the prototype',
    (_name, { input, out }) => {
      expect(bridgeArt(input.built, input.fresh)).toBe(out);
    },
  );

  it.each(
    goldenCases<{ kind: TreasureKind | null; opening: boolean; wet: boolean }>(golden, 'chest:'),
  )('%s matches the prototype', (_name, { input, out }) => {
    expect(chestArt(input.kind, input.opening, input.wet)).toBe(out);
  });
});
