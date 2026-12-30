/*
 * The situations of Greetings, lesson 1 (Phase 10.1): five places in the village where people meet, and five where
 * they part. Original vector drawings, put together from village-kit.ts.
 *
 * What a scene must do. It shows a meeting or a parting without a word in it, and without a shortcut: no colour, sky
 * or place belongs to one of the two. The house, the meadow by the fence and the park are each drawn twice, once
 * with someone arriving and once with someone leaving, and the light of late afternoon falls on scenes of both
 * kinds. A raised hand does not tell them apart either: people wave when they come and when they go.
 *
 * What does tell them apart is where the people are and which way they go (MEET and PART below):
 *   - a meeting: the two are in the foreground, an arm's length apart, turned to each other, and their hands meet
 *     (a clap, a handshake, open arms, flowers held out). The dust of their steps lies behind each of them, so they
 *     have come towards each other.
 *   - a parting: one stays where they belong (a door, a gateway, the nest), the other is at the far side of the
 *     picture and walks out of it, the body turned away and the head looking back. The dust lies between them, on
 *     the way the leaver has gone, and a gate or a path shows where the way leads.
 *
 * Podi is the map's own dragon (art/dragon.ts) at the stage the learner has seen. Podi does not walk in or out of
 * these scenes, because for a new learner Podi is still an egg: the child is the one who arrives and leaves.
 *
 * Each scene names where its speaker's speech bubble points (`says`: a point above the speaker's head, as shares of
 * the picture's width and height), for the exercises that put words into the picture.
 *
 * Draft artwork: original and consistent, but drawn in code, not by an illustrator. It has to be reviewed like any
 * other art before release (CLAUDE.md).
 */
import {
  ANA,
  backdrop,
  BAKER,
  ball,
  basket,
  birds,
  cloud,
  dust,
  ILKA,
  MIHAI,
  person,
  tree,
} from './village-kit';
import {
  above,
  bakery,
  bouquet,
  garden,
  gateway,
  hillPath,
  house,
  meadow,
  MEET,
  PACK,
  park,
  PART,
  podi,
  podiRoom,
  spark,
  street,
  trail,
  type Scene,
} from './village-places';
import { LESSON_2_SCENES } from './village-scenes-l2';
import { LESSON_3_SCENES } from './village-scenes-l3';

/* ------------------------------------------------------------------ meetings ---------------------------------- */

/** Two friends have walked up to each other on the village street and clap hands. */
const helloStreet: Scene = {
  says: above(171, 221, MEET),
  draw: () =>
    street('day') +
    trail(96, 146, 221) +
    trail(300, 254, 221) +
    person(171, 221, ANA, { stride: true, near: 132, speaks: true, s: MEET }) +
    person(229, 221, MIHAI, { dir: -1, stride: true, near: 132, pack: PACK, s: MEET }) +
    spark(200, 143),
};

/** A child has come up the garden path with flowers; the friend stands in the open door. */
const helloDoor: Scene = {
  says: above(134, 202, MEET),
  draw: () =>
    backdrop('day', { horizon: 150, sun: [54, 38], clouds: [[132, 30, 0.8]] }) +
    tree(40, 178, 0.82) +
    house('day', true) +
    garden('day') +
    person(183, 184, ILKA, { view: 'front', near: 138, wave: 'near', far: 30, s: 0.96 }) +
    trail(64, 108, 214) +
    person(134, 202, MIHAI, {
      stride: true,
      near: 80,
      hold: bouquet(),
      speaks: true,
      pack: PACK,
      s: MEET,
    }),
};

/** Two children shake hands in front of the bakery; the baker greets them from the door. */
const helloBakery: Scene = {
  says: above(58, 222, MEET),
  draw: () => {
    return (
      bakery('day') +
      person(170, 187, BAKER, {
        view: 'front',
        far: 138,
        wave: 'far',
        s: 0.98,
        hat: 'chef',
        apron: true,
      }) +
      trail(4, 34, 222) +
      trail(184, 148, 222) +
      person(58, 222, ANA, {
        stride: true,
        near: 80,
        speaks: true,
        holdFar: basket(),
        far: 24,
        s: MEET,
      }) +
      person(121.4, 222, ILKA, { dir: -1, stride: true, near: 80, s: MEET }) +
      spark(89.7, 160)
    );
  },
};

/** A child has come along the path to the fence where Podi is, and reaches out with both arms. */
const helloPodi: Scene = {
  // between where the child stands beside the egg and beside the grown dragon
  says: above(184, 221, MEET),
  draw: (stage) =>
    meadow('day') +
    podi(238, 216, stage, { left: true }) +
    trail(86, 168 - podiRoom(stage), 221) +
    person(192 - podiRoom(stage), 221, ANA, {
      stride: true,
      near: 75,
      far: 96,
      speaks: true,
      s: MEET,
    }),
};

/** Two children run up to each other in the park with open arms; their ball lies beside them. */
const helloPark: Scene = {
  says: above(191, 221, MEET),
  draw: () =>
    park('gold') +
    birds(120, 44) +
    ball(234, 217, 7) +
    trail(60, 108, 221) +
    trail(284, 216, 221) +
    person(133, 221, ILKA, { stride: true, near: 75, far: 96, s: MEET }) +
    person(191, 221, MIHAI, {
      dir: -1,
      stride: true,
      near: 75,
      far: 96,
      speaks: true,
      s: MEET,
    }),
};

/* ------------------------------------------------------------------ partings ---------------------------------- */

/** One child has gone out through the village gate and looks back; the other stays in the gateway. */
const byeGate: Scene = {
  says: above(280, 225, PART),
  draw: () =>
    gateway('day') +
    person(121, 198, ILKA, { view: 'front', near: 138, wave: 'near', s: 0.88 }) +
    trail(160, 252, 223) +
    person(280, 225, ANA, {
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

/** The visitor walks out of the garden and looks back; the friend waves from the door. */
const byeDoor: Scene = {
  says: above(40, 231, PART),
  draw: () =>
    backdrop('gold', { horizon: 150, sun: [52, 112], clouds: [[250, 30, 0.8]] }) +
    tree(40, 178, 0.82, 'gold') +
    house('gold', true) +
    garden('gold') +
    person(183, 184, ILKA, { view: 'front', far: 138, wave: 'far', s: 0.96 }) +
    birds(236, 58) +
    trail(150, 68, 224) +
    person(40, 231, MIHAI, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      pack: PACK,
      s: PART,
    }),
};

/** One child walks away up the path over the hill and looks back; the other waves after them. */
const byePath: Scene = {
  says: above(84, 227, MEET),
  draw: () =>
    hillPath('day') +
    dust(184, 214, 1) +
    dust(204, 190, 1) +
    dust(212, 174, 1) +
    person(232, 170, MIHAI, {
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      pack: PACK,
      s: 0.66,
    }) +
    person(84, 227, ANA, { view: 'back', near: 140, wave: 'near', s: MEET }),
};

/** The child walks away from the fence and looks back at Podi. */
const byePodi: Scene = {
  says: above(42, 223, PART),
  draw: (stage) =>
    meadow('gold') +
    birds(150, 60) +
    podi(238, 216, stage, { left: true }) +
    trail(196, 70, 222) +
    person(42, 223, ANA, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      s: PART,
    }),
};

/** The game is over: the two children leave the park by different ways, each looking back. */
const byePark: Scene = {
  says: above(282, 223, PART),
  draw: () =>
    park('day') +
    trail(150, 68, 222) +
    person(42, 223, ILKA, {
      dir: -1,
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      hold: ball(-2, 4, 6.4),
      near: 30,
      s: PART,
    }) +
    trail(170, 252, 222) +
    person(282, 223, MIHAI, {
      stride: true,
      lookBack: true,
      far: -140,
      wave: 'far',
      speaks: true,
      pack: PACK,
      s: PART,
    }) +
    cloud(84, 40, 0.8),
};

export const VILLAGE_SCENES: Readonly<Record<string, Scene>> = {
  'hello.street': helloStreet,
  'hello.door': helloDoor,
  'hello.bakery': helloBakery,
  'hello.podi': helloPodi,
  'hello.park': helloPark,
  'bye.gate': byeGate,
  'bye.door': byeDoor,
  'bye.path': byePath,
  'bye.podi': byePodi,
  'bye.park': byePark,
  ...LESSON_2_SCENES,
  ...LESSON_3_SCENES,
};
