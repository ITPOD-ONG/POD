/*
 * The lived-in countryside of the learning-path map (Phase 8, proposed; the prototype's config/hamlets.js). The path
 * stretched the map between the chapters (lesson-path.ts `grow`), and the stretched land was bare meadow. These are
 * small composed scenes that fill it: each a little place with a story (a cottage with its garden, a duck pond, a sheep
 * pasture, an orchard, a workshop, a fisher's hut), never single objects scattered about. Each region keeps its own
 * character: plastered townhouses, a flower stall and a workshop in the town; a fisher's hut on the river bank;
 * pasture, orchard, hen yard and hay cart in the fields; ponds, wells, gardens and a swing tree in the village.
 *
 * Positions are WORLD units of the path map (400 × 1770), the ground line of each scene's main piece: the scene art
 * (features/map/scene/hamlets.ts) draws every piece of a scene around it. The scenes exist only on the path map; the
 * classic map is drawn as it was. Each spot was chosen clear of the road, the stones, the checkpoints, their plaques,
 * the chests and the tappable map reactions.
 */
import type { Point } from './geometry';

/** The scene kinds the scene art can draw. */
export const HAMLET_KINDS = [
  'townPark',
  'townGarden',
  'flowerCorner',
  'townCorner',
  'workshop',
  'fisherHut',
  'pasture',
  'orchard',
  'hayCart',
  'barrowCorner',
  'rocks',
  'grove',
  'henYard',
  'beekeeper',
  'gardenCottage',
  'meadowRocks',
  'duckPond',
  'wellCottage',
  'eastFarm',
  'swingTree',
  'pumpkinPatch',
] as const;
export type HamletKind = (typeof HAMLET_KINDS)[number];
/** One scene: its id (data-scene in the markup), its kind, and where its main piece stands (world units). */
export type HamletScene = Readonly<{ id: string; kind: HamletKind; at: Point }>;

export const SCENES: readonly HamletScene[] = [
  // Town (top): a little park, two townhouses with their kitchen garden, a flower stall, a corner of tall houses, the workshop
  { id: 'town-park', kind: 'townPark', at: [14, 276] },
  { id: 'town-garden', kind: 'townGarden', at: [40, 228] },
  { id: 'town-flowers', kind: 'flowerCorner', at: [258, 253] },
  { id: 'town-corner', kind: 'townCorner', at: [20, 425] },
  { id: 'town-workshop', kind: 'workshop', at: [364, 450] },
  // River bank: the fisher's hut, with the boat turned over to dry
  { id: 'river-fisher', kind: 'fisherHut', at: [24, 710] },
  // Fields: the sheep pasture, the orchard, a hay cart, a wheelbarrow of produce, rocks, a grove, the hen yard, the
  // beekeeper's cottage, a cottage garden
  { id: 'fields-pasture', kind: 'pasture', at: [12, 798] },
  { id: 'fields-orchard', kind: 'orchard', at: [300, 818] },
  { id: 'fields-haycart', kind: 'hayCart', at: [282, 966] },
  { id: 'fields-barrow', kind: 'barrowCorner', at: [62, 955] },
  { id: 'fields-rocks', kind: 'rocks', at: [16, 1016] },
  { id: 'fields-grove', kind: 'grove', at: [10, 1092] },
  { id: 'fields-hens', kind: 'henYard', at: [374, 1012] },
  { id: 'fields-bees', kind: 'beekeeper', at: [54, 1228] },
  { id: 'fields-cottage', kind: 'gardenCottage', at: [377, 1262] },
  // Village: rocks and wildflowers, the duck pond, the cottage with its well, the east farm, the swing tree, a vegetable patch
  { id: 'village-rocks', kind: 'meadowRocks', at: [258, 1247] },
  { id: 'village-pond', kind: 'duckPond', at: [315, 1284] },
  { id: 'village-well', kind: 'wellCottage', at: [30, 1357] },
  { id: 'village-farm', kind: 'eastFarm', at: [378, 1338] },
  { id: 'village-swing', kind: 'swingTree', at: [50, 1563] },
  { id: 'village-patch', kind: 'pumpkinPatch', at: [132, 1740] },
];
