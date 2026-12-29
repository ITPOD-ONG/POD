/*
 * The situations of Greetings, lesson 2 (Phase 10.1): five places where people meet, and five where they take their
 * leave of someone. They follow the rule of lesson 1's scenes (village-scenes.ts): a meeting is two who have come up
 * to each other and whose hands meet; a leave-taking is one who stays where they belong and one who walks out of
 * the picture and looks back. Light and place decide nothing: the market, the bakery and the gate are each drawn in
 * both kinds.
 *
 * The leave-takings are from grown-ups (the baker, the man at the market, grandmother) or from a friend at her
 * door: that is where a child says the longer, more polite word.
 *
 * Draft artwork, like every scene of the village: drawn in code, to be reviewed before release.
 */
import {
  ANA,
  apple,
  backdrop,
  BAKER,
  ball,
  basket,
  birds,
  BUNICA,
  ILKA,
  ION,
  loaf,
  MIHAI,
  person,
  tree,
} from './village-kit';
import {
  above,
  bakery,
  garden,
  gateway,
  hillPath,
  house,
  marketBack,
  marketCounter,
  MEET,
  PACK,
  park,
  PART,
  spark,
  street,
  trail,
  type Scene,
} from './village-places';

/* ------------------------------------------------------------------ meetings ---------------------------------- */

/** Two children have met on the way before the village gate and shake hands. */
const hiGate: Scene = {
  says: above(277.4, 224, MEET),
  draw: () =>
    gateway('day') +
    trail(150, 190, 224) +
    trail(322, 304, 224) +
    person(214, 224, ILKA, { stride: true, near: 80, s: MEET }) +
    person(277.4, 224, MIHAI, {
      dir: -1,
      stride: true,
      near: 80,
      speaks: true,
      pack: PACK,
      s: MEET,
    }) +
    spark(245.7, 162),
};

/** Two children have met at the signpost where the path leaves the village, and clap hands. */
const hiPath: Scene = {
  says: above(112, 226, MEET),
  draw: () =>
    hillPath('gold') +
    trail(40, 88, 226) +
    trail(236, 196, 226) +
    person(112, 226, ANA, { stride: true, near: 132, speaks: true, s: MEET }) +
    person(170, 226, ILKA, { dir: -1, stride: true, near: 132, s: MEET }) +
    spark(141, 148),
};

/** A child has come to the market stall with her basket; the man behind it holds out an apple. */
const hiMarket: Scene = {
  says: above(128, 216, MEET),
  draw: () =>
    marketBack('day') +
    person(192, 190, ION, { dir: -1, near: 72, hold: apple(), hat: 'straw', s: 1.25 }) +
    marketCounter() +
    trail(20, 102, 216) +
    person(128, 216, ANA, {
      stride: true,
      near: 120,
      speaks: true,
      holdFar: basket(),
      far: 24,
      s: MEET,
    }),
};

/** A child has come to the bakery door with both arms out; the baker holds out a loaf. */
const hiBakery: Scene = {
  says: above(110, 214, 1.15),
  draw: () =>
    bakery('gold') +
    person(171, 187, BAKER, {
      dir: -1,
      near: 72,
      hold: loaf(),
      hat: 'chef',
      apron: true,
      s: 0.98,
    }) +
    trail(14, 86, 215) +
    person(110, 214, MIHAI, {
      stride: true,
      near: 75,
      far: 96,
      speaks: true,
      pack: PACK,
      s: 1.15,
    }),
};

/** Two children have come up to each other in the park; one holds out the ball. */
const hiPark: Scene = {
  says: above(133, 221, MEET),
  draw: () =>
    park('day') +
    trail(60, 108, 221) +
    trail(284, 222, 221) +
    person(133, 221, MIHAI, {
      stride: true,
      near: 82,
      hold: ball(1, 3, 6.4),
      speaks: true,
      pack: PACK,
      s: MEET,
    }) +
    person(196, 221, ANA, { dir: -1, stride: true, near: 75, far: 96, s: MEET }),
};

/* ------------------------------------------------------------------ leave-takings ----------------------------- */

/** The child walks away from the market with apples in her basket and looks back; the man waves from his stall. */
const goodbyeMarket: Scene = {
  says: above(42, 224, PART),
  draw: () =>
    marketBack('gold') +
    birds(120, 52) +
    person(238, 190, ION, { view: 'front', near: 138, wave: 'near', hat: 'straw', s: 1.25 }) +
    marketCounter() +
    trail(156, 70, 223) +
    person(42, 224, ANA, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: basket(),
      near: 26,
      s: PART,
    }),
};

/** The child walks away from the bakery with a loaf and looks back; the baker waves from her door. */
const goodbyeBakery: Scene = {
  says: above(44, 224, PART),
  draw: () =>
    bakery('day') +
    person(170, 187, BAKER, {
      view: 'front',
      far: 138,
      wave: 'far',
      s: 0.98,
      hat: 'chef',
      apron: true,
    }) +
    trail(150, 72, 223) +
    person(44, 224, MIHAI, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: loaf(),
      near: 30,
      pack: PACK,
      s: PART,
    }),
};

/** One child stays at her door in the street; the other walks out of the street and looks back. */
const goodbyeStreet: Scene = {
  says: above(258, 224, PART),
  draw: () =>
    street('day') +
    person(166.5, 168, ILKA, { view: 'front', near: 138, wave: 'near', s: 0.62 }) +
    trail(160, 230, 223) +
    person(258, 224, MIHAI, {
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      pack: PACK,
      s: PART,
    }),
};

/** The child leaves grandmother's garden and looks back; grandmother waves from the door. */
const goodbyeHouse: Scene = {
  says: above(40, 231, PART),
  draw: () =>
    backdrop('day', { horizon: 150, sun: [54, 38], clouds: [[132, 30, 0.8]] }) +
    tree(40, 178, 0.82) +
    house('day', true) +
    garden('day') +
    person(183, 184, BUNICA, { view: 'front', far: 138, wave: 'far', apron: true, s: 0.98 }) +
    trail(150, 68, 224) +
    person(40, 231, ANA, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      hold: basket(),
      near: 26,
      s: PART,
    }),
};

/** The child has gone out through the village gate and looks back; grandmother stays in the gateway. */
const goodbyeGate: Scene = {
  says: above(280, 225, PART),
  draw: () =>
    gateway('gold', [284, 112]) +
    person(121, 198, BUNICA, { view: 'front', near: 138, wave: 'near', apron: true, s: 0.9 }) +
    trail(160, 252, 223) +
    person(280, 225, MIHAI, {
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      pack: PACK,
      s: PART,
    }),
};

export const LESSON_2_SCENES: Readonly<Record<string, Scene>> = {
  'hi.gate': hiGate,
  'hi.path': hiPath,
  'hi.market': hiMarket,
  'hi.bakery': hiBakery,
  'hi.park': hiPark,
  'goodbye.market': goodbyeMarket,
  'goodbye.bakery': goodbyeBakery,
  'goodbye.street': goodbyeStreet,
  'goodbye.house': goodbyeHouse,
  'goodbye.gate': goodbyeGate,
};
