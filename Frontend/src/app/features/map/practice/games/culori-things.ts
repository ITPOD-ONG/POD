import type { ColourThing } from '../../../../core/domain/practice/types';

/** A part of a drawing that keeps its own colour whatever is mixed: a wheel, a pencil's tip, a clasp. */
type Part = Readonly<{ d: string; fill?: string; stroke?: string }>;

/**
 * What a Colour Workshop sentence is about, drawn on the easel (120 × 132, the canvas is 14–106 by 10–98): `body`
 * is the part that takes the paint, its left half first and its right half second; `parts` keep their colours;
 * `lines` are the faint folds and seams. One drawing per object the content can name: the record is exhaustive, so
 * an object without a drawing does not compile.
 */
export const COLOUR_THING_ART: Readonly<
  Record<ColourThing, Readonly<{ body: string; parts: readonly Part[]; lines: string }>>
> = {
  rochia: {
    body: 'M48 18h7c1 6 9 6 10 0h7l-3 17 22 47c-19 8-43 8-62 0l22-47Z',
    parts: [],
    lines: 'M51 35h18M52 41 45 84M60 39v49M68 41l7 43',
  },
  masina: {
    body: 'M20 66c0-6 4-9 10-10l7-14c2-4 5-6 9-6h28c4 0 7 2 9 6l7 14c6 1 10 4 10 10v10c0 2-2 4-4 4H24c-2 0-4-2-4-4Z',
    parts: [
      { d: 'M41 56l5-11c1-2 2-3 4-3h8v14Z', fill: '#EAF6FB' },
      { d: 'M62 42h8c2 0 3 1 4 3l5 11H62Z', fill: '#EAF6FB' },
      { d: 'M30 80a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z', fill: '#2B3648' },
      { d: 'M74 80a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z', fill: '#2B3648' },
      { d: 'M35 80a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z', fill: '#C9D2DC' },
      { d: 'M79 80a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z', fill: '#C9D2DC' },
    ],
    lines: 'M60 57v20',
  },
  mingea: {
    body: 'M30 54a30 30 0 1 0 60 0a30 30 0 1 0-60 0Z',
    parts: [],
    lines: 'M32 44c18 8 38 8 56 0M32 64c18-8 38-8 56 0M60 24c-10 18-10 42 0 60',
  },
  geanta: {
    body: 'M28 46h64l5 38c0 4-3 6-6 6H29c-3 0-6-2-6-6Z',
    parts: [
      { d: 'M44 46c0-24 32-24 32 0', stroke: '#8A5A2B' },
      { d: 'M54 46h12v9c0 2-2 4-4 4h-4c-2 0-4-2-4-4Z', fill: '#C98B4A' },
    ],
    lines: 'M30 58h60',
  },
  caietul: {
    body: 'M34 18h52c2 0 4 2 4 4v64c0 2-2 4-4 4H34c-2 0-4-2-4-4V22c0-2 2-4 4-4Z',
    parts: [{ d: 'M46 34h32v16H46Z', fill: '#FFF8EA' }],
    lines: 'M40 18v72M51 40h22M51 45h16',
  },
  tricoul: {
    body: 'M44 22c4 7 28 7 32 0l22 12-8 17-12-6v45H42V45l-12 6-8-17Z',
    parts: [],
    lines: 'M42 45c1-5 0-9-2-13M78 45c-1-5 0-9 2-13',
  },
  creionul: {
    body: 'M46 25h28v45H46Z',
    parts: [
      { d: 'M46 70h28l-14 20Z', fill: '#E8C690' },
      { d: 'M55 83h10l-5 7Z', fill: '#2B3648' },
      { d: 'M46 13h28v8H46Z', fill: '#F2A0A8' },
      { d: 'M46 20h28v5H46Z', fill: '#C9D2DC' },
    ],
    lines: 'M55 25v45M65 25v45',
  },
  pantoful: {
    body: 'M22 74c0-9 5-12 13-12 7 0 9-13 17-18l11 6c3 10 14 16 25 18 7 1 10 4 10 9v5H22Z',
    parts: [{ d: 'M22 79h76v5c0 2-2 4-4 4H26c-2 0-4-2-4-4Z', fill: '#FFF8EA' }],
    lines: 'M56 51l8 5M60 57l8 4M50 63c8 2 14 2 20 0',
  },
};
