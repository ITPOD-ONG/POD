/*
 * The picture-book art palette (prototype config/art-palette.js), verbatim. K is the drawing palette for every map
 * illustration; each colour has a lit tone and, where it has a suffix S, its shade tone (two-tone art, light from the
 * top-left). The four official POD colours (#127370 teal, #FFC83D yellow, #1E2A3B ink, #FBF8F3 cream) are K.teal,
 * K.yel, K.ink and K.cream; interface colours are CSS custom properties, not this table (DESIGN_SYSTEM.md).
 */
import type { RegionId } from '../../../core/domain/map/world-map';

export type Pair = readonly [string, string];

/* Opus art direction: the same two-tone language, but a rich storybook palette derived from the four brand colours
 * (deep emerald → forest → sage → mint; honey → amber → copper → terracotta; lavender and frost blue for shade). */
export const K = {
  ink: '#1E2A3B',
  cream: '#FBF8F3',
  teal: '#127370',
  tealS: '#0B4F4A',
  tealL: '#2A9A8F',
  yel: '#FFC83D',
  yelS: '#E5A325',
  wall: '#FCF2DE',
  wallS: '#E6CCA2',
  terra: '#D9623F',
  terraS: '#AE472C',
  ochre: '#F0B447',
  ochreS: '#C98A27',
  wood: '#B97F47',
  woodS: '#7A5030',
  stone: '#DDD2BD',
  stoneS: '#B5A58A',
  water: '#56B2B8',
  waterS: '#3A8E9C',
  waterL: '#A4E0D8',
  leaf: '#4E9A57',
  leafS: '#2E7346',
  grey: '#DAD4C6',
  greyS: '#BBB19C',
  coral: '#E2603F',
  lilac: '#9C8CC9',
} as const;

export type RegionPalette = Readonly<{ g: string; gs: string; roofs: readonly Pair[] }>;
/** Region palettes: ground, ground shade (tufts, field edges) and the roof set used there. */
export const RP: Readonly<Record<RegionId, RegionPalette>> = {
  village: {
    g: '#D2E29E',
    gs: '#A9C86F',
    roofs: [
      [K.terra, K.terraS],
      [K.ochre, K.ochreS],
      [K.tealL, K.tealS],
    ],
  },
  fields: { g: '#DCE59C', gs: '#B4C966', roofs: [[K.terra, K.terraS]] },
  river: { g: '#C2DFA0', gs: '#93C178', roofs: [[K.tealL, K.tealS]] },
  town: {
    g: '#EADDB6',
    gs: '#CDBA88',
    roofs: [
      [K.tealL, K.tealS],
      [K.yel, K.yelS],
      [K.coral, K.terraS],
    ],
  },
  camp: { g: '#D9D9B6', gs: '#B9B98F', roofs: [[K.yel, K.yelS]] },
};
