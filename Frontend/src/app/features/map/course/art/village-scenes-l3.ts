/*
 * The situations of Greetings, lesson 3 (Phase 10.1): five early mornings and five nights in the village.
 *
 * Here the hour is what the word is about, so the hour is what a picture must say beyond doubt, in more than one
 * way. A morning has the sun coming up behind the hills with its rays, a rosy sky, a rooster crowing, and someone
 * who has just got up. A night has a dark sky with the moon and stars, lit windows and lamps, and someone who goes
 * home or to bed. The places are the village's own (the street, the house, Podi's meadow, a child's room are each
 * drawn at both hours), so no place belongs to one of the two.
 *
 * A night is drawn in three layers: the place in the night's colours, then `nightfall()` over all of it, then what
 * shines and the people, who stay as bright as by day so that their faces and arms can be read.
 *
 * Draft artwork, like every scene of the village: drawn in code, to be reviewed before release.
 */
import { K } from '../../scene/palette';
import {
  ANA,
  backdrop,
  BAKER,
  basket,
  BUNICA,
  glow,
  houseLights,
  ILKA,
  inPyjamas,
  lampLight,
  lantern,
  loaf,
  MIHAI,
  moon,
  nightfall,
  person,
  rooster,
  stars,
  teddy,
  tree,
} from './village-kit';
import {
  above,
  bakery,
  bedding,
  bedroom,
  garden,
  gateway,
  house,
  meadow,
  MEET,
  PACK,
  PART,
  podi,
  podiRoom,
  ROOM_WINDOW,
  spark,
  street,
  trail,
  type Scene,
} from './village-places';

const ANA_PJ = inPyjamas(ANA, ['#BFD7F2', '#97B9E0']),
  ILKA_PJ = inPyjamas(ILKA, ['#F6C9D4', '#E0A2B6']);

/* ------------------------------------------------------------------ mornings ---------------------------------- */

/** Sunrise over the roofs, a rooster crowing: two children with school bags meet in the street and clap hands. */
const morningStreet: Scene = {
  says: above(229, 221, MEET),
  draw: () =>
    street('dawn', [203, 106]) +
    rooster(150, 102.5) +
    trail(96, 146, 221) +
    trail(300, 254, 221) +
    person(171, 221, ILKA, { stride: true, near: 132, pack: K.teal, s: MEET }) +
    person(229, 221, ANA, {
      dir: -1,
      stride: true,
      near: 132,
      speaks: true,
      pack: K.coral,
      s: MEET,
    }) +
    spark(200, 143),
};

/** Sunrise: the baker stands in her door with the first loaf, and a child arrives with a basket. */
const morningBakery: Scene = {
  says: above(90, 218, 1.15),
  draw: () =>
    bakery('dawn', true, [70, 128]) +
    person(171, 187, BAKER, {
      dir: -1,
      near: 72,
      hold: loaf(),
      hat: 'chef',
      apron: true,
      s: 0.98,
    }) +
    rooster(26, 232) +
    trail(40, 66, 219) +
    person(90, 218, ANA, {
      stride: true,
      near: 138,
      wave: 'near',
      speaks: true,
      holdFar: basket(),
      far: 24,
      s: 1.15,
    }),
};

/** Sunrise over the meadow, a rooster on the fence: a child comes to Podi with both arms out. */
const morningPodi: Scene = {
  says: above(184, 221, MEET),
  draw: (stage) =>
    meadow('dawn') +
    rooster(280, 167, -1) +
    podi(238, 216, stage, { left: true }) +
    trail(86, 168 - podiRoom(stage), 221) +
    person(192 - podiRoom(stage), 221, MIHAI, {
      stride: true,
      near: 75,
      far: 96,
      speaks: true,
      s: MEET,
    }),
};

/** Sunrise: a child in pyjamas stretches in the open door, and a friend with a school bag comes up the path. */
const morningDoor: Scene = {
  says: above(118, 206, MEET),
  draw: () =>
    backdrop('dawn', { horizon: 150, sun: [100, 128], clouds: [[236, 30, 0.8]] }) +
    tree(40, 178, 0.82, 'dawn') +
    house('dawn', true) +
    garden('dawn') +
    rooster(22, 177) +
    person(183, 184, ILKA_PJ, { view: 'front', near: 150, far: 150, s: 0.96 }) +
    trail(60, 92, 216) +
    person(118, 206, MIHAI, {
      stride: true,
      near: 138,
      wave: 'near',
      speaks: true,
      pack: PACK,
      s: MEET,
    }),
};

/** The sun comes up in the window: a child in pyjamas stretches beside the bed, and grandmother looks in. */
const morningBed: Scene = {
  says: above(116, 224, MEET),
  draw: () =>
    bedroom('dawn') +
    person(42, 188, BUNICA, { view: 'front', near: 138, wave: 'near', apron: true, s: 1 }) +
    person(116, 224, ANA_PJ, { view: 'front', near: 150, far: 150, speaks: true, s: MEET }),
};

/* ------------------------------------------------------------------ nights ------------------------------------ */

const SKY: readonly (readonly [number, number])[] = [
  [24, 30],
  [58, 62],
  [96, 22],
  [130, 54],
  [168, 28],
  [206, 60],
  [236, 20],
  [274, 52],
  [300, 26],
  [150, 84],
  [40, 92],
  [288, 88],
];

/** Moon and lit windows over the street: one child stays at her door, the other goes home with a lantern. */
const nightStreet: Scene = {
  says: above(232, 224, PART),
  draw: () =>
    street('night') +
    nightfall() +
    moon(52, 44) +
    stars(SKY.slice(2)) +
    houseLights(-6, 170, { w: 94, h: 46, windows: [0.74] }) +
    houseLights(108, 166, { w: 86, h: 40, windows: [0.26] }) +
    houseLights(214, 170, { w: 112, h: 48, windows: [0.66] }) +
    lampLight(304, 182) +
    person(166.5, 168, ILKA_PJ, { view: 'front', near: 138, wave: 'near', s: 0.62 }) +
    trail(140, 204, 223) +
    person(232, 224, MIHAI, {
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: lantern(),
      near: 30,
      s: PART,
    }),
};

/** Moon over the village gate, its lamp lit: one child stays in the gateway, the other walks home with a lantern. */
const nightGate: Scene = {
  says: above(280, 225, PART),
  draw: () =>
    gateway('night') +
    nightfall() +
    moon(262, 42) +
    stars(SKY.slice(0, 9)) +
    houseLights(-10, 174, { w: 78, h: 36, windows: [0.5] }) +
    houseLights(190, 174, { w: 104, h: 38, windows: [0.3, 0.72] }) +
    glow(121, 111.5, 18) +
    `<circle cx="121" cy="111.500" r="3.400" fill="#FFE9A3"/>` +
    person(121, 198, ILKA, { view: 'front', near: 138, wave: 'near', s: 0.88 }) +
    trail(160, 252, 223) +
    person(280, 225, ANA, {
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: lantern(),
      near: 30,
      s: PART,
    }),
};

/** Moon and stars over the meadow: the child walks away from Podi's fence with a lantern and looks back. */
const nightPodi: Scene = {
  says: above(42, 223, PART),
  draw: (stage) =>
    meadow('night') +
    nightfall() +
    moon(66, 46) +
    stars(SKY.slice(2)) +
    podi(238, 216, stage, { left: true }) +
    trail(196, 70, 222) +
    person(42, 223, ANA, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: lantern(),
      near: 30,
      s: PART,
    }),
};

/** Moon over the house, its windows lit: the friend in pyjamas waves from the door, the visitor goes home. */
const nightDoor: Scene = {
  says: above(40, 231, PART),
  draw: () =>
    backdrop('night', { horizon: 150 }) +
    tree(40, 178, 0.82, 'night') +
    house('night', true) +
    garden('night') +
    nightfall() +
    moon(84, 40) +
    stars(SKY.slice(3)) +
    houseLights(140, 180, {
      w: 172,
      h: 80,
      door: 0.24,
      doorW: 30,
      open: true,
      windows: [0.7],
      winW: 30,
      winH: 30,
    }) +
    glow(295.5, 132, 15) +
    `<path d="M292 128h7l-1.400 9h-4.200Z" fill="#FFE9A3"/>` +
    person(183, 184, ILKA_PJ, { view: 'front', far: 138, wave: 'far', s: 0.96 }) +
    trail(150, 68, 224) +
    person(40, 231, MIHAI, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: lantern(),
      near: 30,
      s: PART,
    }),
};

/** The moon in the window, the bedside lamp lit: a child lies in bed, and grandmother waves from the door. */
const nightBed: Scene = {
  says: above(42, 188, 1),
  draw: () =>
    bedroom('night', ANA) +
    nightfall() +
    moon(ROOM_WINDOW[0] + 14, ROOM_WINDOW[1] - 12, 11) +
    stars([
      [108, 48],
      [124, 92],
      [164, 100],
      [112, 70],
      [170, 46],
    ]) +
    `<rect x="17" y="89" width="50" height="97" fill="#F4C56B"/><path d="M17 186h50l14 14H3Z" fill="#FFE08A" opacity=".18"/>` +
    glow(163, 140, 44) +
    `<path d="M154 146h18l-4-14h-10Z" fill="#FFE9A3"/>` +
    bedding(ANA) +
    `<g transform="translate(206 150)">${teddy()}</g>` +
    person(42, 188, BUNICA, {
      view: 'front',
      near: 138,
      wave: 'near',
      speaks: true,
      apron: true,
      s: 1,
    }),
};

export const LESSON_3_SCENES: Readonly<Record<string, Scene>> = {
  'morning.street': morningStreet,
  'morning.bakery': morningBakery,
  'morning.podi': morningPodi,
  'morning.door': morningDoor,
  'morning.bed': morningBed,
  'night.street': nightStreet,
  'night.gate': nightGate,
  'night.podi': nightPodi,
  'night.door': nightDoor,
  'night.bed': nightBed,
};
