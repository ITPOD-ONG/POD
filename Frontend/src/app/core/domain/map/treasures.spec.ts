import { applyDone, initialProgress, regionInfo, type RegionInfo } from './map-progress';
import { MAP_LESSONS } from './testing/map-lessons';
import { TREASURES, treasureRegion, visibleTreasures } from './treasures';
import { REGIONS, type RegionId } from './world-map';

const regions = (done: number): Record<RegionId, RegionInfo> => {
  const p = applyDone(MAP_LESSONS, initialProgress(MAP_LESSONS), done);
  return Object.fromEntries(REGIONS.map((r) => [r.id, regionInfo(MAP_LESSONS, p, r)])) as Record<
    RegionId,
    RegionInfo
  >;
};
const ids = (done: number, found: string[] = []) =>
  visibleTreasures(regions(done), new Set(found)).map((t) => t.id);

describe('the treasures', () => {
  it('has eight treasures of four kinds across the regions', () => {
    expect(TREASURES.map((t) => [t.id, treasureRegion(t), t.kind])).toEqual([
      ['bakery', 'village', 'words'],
      ['well', 'village', 'culture'],
      ['hives', 'fields', 'words'],
      ['crow', 'fields', 'cosmetic'],
      ['boat', 'river', 'dialog'],
      ['sign', 'river', 'cosmetic'],
      ['fountain', 'town', 'cosmetic'],
      ['market', 'town', 'culture'],
    ]);
  });

  it('offers only the next unfound chest of each open region', () => {
    expect(ids(0)).toEqual(['bakery']);
    expect(ids(3)).toEqual(['bakery', 'hives']);
    expect(ids(9)).toEqual(['bakery', 'hives', 'boat', 'fountain']);
  });

  it('keeps found chests as keepsakes and offers the next one', () => {
    expect(ids(3, ['bakery'])).toEqual(['bakery', 'well', 'hives']);
    expect(ids(3, ['bakery', 'well', 'hives'])).toEqual(['bakery', 'well', 'hives', 'crow']);
  });

  it('shows nothing in a region that is not open, found or not', () => {
    expect(ids(3, ['fountain'])).not.toContain('fountain');
  });
});
