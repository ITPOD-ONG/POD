import type { AccountLocale } from '../locale';
import type { Point } from './geometry';
import type { RegionInfo } from './map-progress';
import {
  BAKERY,
  BOAT,
  CROW,
  FOUNTAIN,
  HIVES,
  regionAt,
  SIGN,
  STALLS,
  WELL,
  type RegionId,
} from './world-map';
import type { WorldSpace } from './world-space';

/*
 * The discoverable treasures on the world map (the prototype's config/treasures.js and features/treasure.js
 * visibleSpots()), verbatim: bonus words, a short dialogue, culture facts and cosmetics for the learner's character.
 * What was found and what is owned is saved with the account (D-039).
 */

export type TreasureKind = 'words' | 'culture' | 'dialog' | 'cosmetic';
/** A title or a note about the treasure: interface text, in every interface language. */
type Text = Readonly<Record<AccountLocale, string>>;
/** An avatar item a cosmetic treasure gives: the avatar slot and the item. */
export type TreasureItem = readonly ['hat' | 'extra', 'strawhat' | 'bandana' | 'starpin'];

export type Treasure = Readonly<{
  /** The map button is #spot-<id>. */
  id: string;
  /** The landmark it belongs to (its region is the landmark's). */
  at: Point;
  /** The chest's position in map units (its 44 × 44 hit area is centred on it). */
  btn: Point;
  /** With the learning path only: the chest's position there, where the stones push a plaque against it. */
  pbtn?: Point;
  /** The chest half under water in the river. */
  wet?: boolean;
  kind: TreasureKind;
  title: Text;
  /** Text of culture and cosmetic treasures. */
  body?: Text;
  /** [ro, hu] pairs of word treasures. */
  words?: readonly (readonly [string, string])[];
  /** [ro, hu] lines of the dialogue treasure. */
  lines?: readonly (readonly [string, string])[];
  item?: TreasureItem;
}>;

export const TREASURES: readonly Treasure[] = [
  {
    id: 'bakery',
    at: BAKERY,
    btn: [362, 1226],
    kind: 'words',
    title: { en: 'At the bakery', hu: 'A pékségben', ro: 'La brutărie' },
    words: [
      ['brutărie', 'pékség'],
      ['covrig', 'perec'],
      ['cozonac', 'kalács'],
    ],
  },
  {
    id: 'well',
    at: WELL,
    btn: [256, 1312],
    kind: 'culture',
    title: {
      en: 'Greetings by time of day',
      hu: 'Köszönés napszak szerint',
      ro: 'Salutul după momentul zilei',
    },
    body: {
      en: 'In the morning: bună dimineața. During the day: bună ziua. In the evening: bună seara. “Noapte bună” is said when parting, before going to bed.',
      hu: 'Reggel: bună dimineața. Napközben: bună ziua. Este: bună seara. A „noapte bună” elköszönéskor, lefekvés előtt hangzik el.',
      ro: 'Dimineața: bună dimineața. Ziua: bună ziua. Seara: bună seara. „Noapte bună” se spune la despărțire, înainte de culcare.',
    },
  },
  {
    id: 'hives',
    at: HIVES,
    btn: [64, 950],
    kind: 'words',
    title: { en: 'At the apiary', hu: 'A méhesnél', ro: 'La stupină' },
    words: [
      ['albină', 'méh'],
      ['miere', 'méz'],
      ['floare', 'virág'],
    ],
  },
  {
    id: 'crow',
    at: CROW,
    btn: [360, 884],
    kind: 'cosmetic',
    item: ['hat', 'strawhat'],
    title: { en: 'Straw hat', hu: 'Szalmakalap', ro: 'Pălărie de paie' },
    body: {
      en: 'The scarecrow lent you its hat. From now on your character can wear it too.',
      hu: 'A madárijesztő kölcsönadta a kalapját. Mostantól a karaktered is viselheti.',
      ro: 'Sperietoarea ți-a împrumutat pălăria. De acum o poate purta și personajul tău.',
    },
  },
  {
    id: 'boat',
    at: BOAT,
    btn: [296, 546],
    wet: true,
    kind: 'dialog',
    title: { en: 'With the angler', hu: 'A horgásznál', ro: 'La pescar' },
    lines: [
      ['Bună ziua! Ce faceți aici?', 'Jó napot! Mit csinál itt?'],
      ['Pescuiesc. E liniște la râu.', 'Horgászom. Csend van a folyónál.'],
      ['Mult noroc!', 'Sok szerencsét!'],
    ],
  },
  {
    id: 'sign',
    at: SIGN,
    btn: [30, 606],
    kind: 'cosmetic',
    item: ['hat', 'bandana'],
    title: { en: 'The word “pod”', hu: 'A „pod” szó', ro: 'Cuvântul „pod”' },
    body: {
      en: 'In Romanian, “pod” means bridge. So the name POD says two things: a programme and a bridge between two languages. The builders gave you their bandana.',
      hu: 'Románul a „pod” hidat jelent. A POD név így két dolgot mond: egy programot és egy hidat két nyelv között. Az építők neked adták a kendőjüket.',
      ro: 'În maghiară, podul se numește „híd”. Numele POD spune deci două lucruri: un program și un pod între două limbi. Constructorii ți-au dat bandana lor.',
    },
  },
  {
    id: 'fountain',
    at: FOUNTAIN,
    btn: [372, 200],
    kind: 'cosmetic',
    item: ['extra', 'starpin'],
    title: { en: 'Star pin', hu: 'Csillagkitűző', ro: 'Insigna-stea' },
    body: {
      en: 'Someone left a star on the rim of the fountain. From now on it is yours.',
      hu: 'Valaki egy csillagot hagyott a szökőkút peremén. Mostantól a tiéd.',
      ro: 'Cineva a lăsat o stea pe marginea fântânii. De acum e a ta.',
    },
  },
  {
    id: 'market',
    at: STALLS,
    btn: [316, 266],
    pbtn: [316, 284],
    kind: 'culture',
    title: { en: 'Mărțișor', hu: 'Mărțișor', ro: 'Mărțișorul' },
    body: {
      en: 'On 1 March, people in Romania give a mărțișor: a small charm tied with a red and white cord that welcomes the arrival of spring.',
      hu: 'Március 1-jén Romániában mărțișort ajándékoznak: piros-fehér zsinórra kötött kis díszt, amely a tavasz érkezését köszönti.',
      ro: 'Pe 1 martie, în România se oferă mărțișoare: mici obiecte legate cu șnur roșu-alb, care vestesc venirea primăverii.',
    },
  },
];

export const treasureById = (id: string): Treasure | undefined =>
  TREASURES.find((t) => t.id === id);

/**
 * The chest button's spot in world units (features/treasure.js spotAt()): beside its landmark, moved with the
 * landmark's ground line. On the learning path a chest may sit a little apart (`pbtn`), clear of the stones' plaques.
 */
export function spotAt(t: Treasure, ws: WorldSpace): Point {
  const [bx, by] = (ws.plain ? undefined : t.pbtn) ?? t.btn;
  return [bx, by + ws.dy(t.at[1])];
}

/** The region a treasure is in (its landmark's). */
export const treasureRegion = (t: Treasure): RegionId => regionAt(t.at[1]).id;

/**
 * The discovery rule: chests appear only in open regions (current or done). In each region every found chest stays
 * as a keepsake and only the next unfound chest, in the order above, is offered, so the map is never noisy.
 */
export function visibleTreasures(
  regions: Readonly<Record<RegionId, RegionInfo>>,
  found: ReadonlySet<string>,
): Treasure[] {
  const next = new Set<RegionId>();
  return TREASURES.filter((t) => {
    const r = treasureRegion(t),
      st = regions[r].st;
    if (st !== 'now' && st !== 'done') return false;
    if (found.has(t.id)) return true;
    if (next.has(r)) return false;
    next.add(r);
    return true;
  });
}
