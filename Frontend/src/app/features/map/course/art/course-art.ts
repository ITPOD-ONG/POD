/*
 * The course's illustrations (Phase 10, D-061): the pictures a term is shown with, named by a semantic id
 * (`hello.street`), never by a word. A picture must say its term without any writing in it, and two pictures
 * offered together must not be mistaken for one another.
 *
 * Greetings is drawn as thirty situations of one village (village-scenes*.ts, Phase 10.1), each in a 320 × 240
 * box: original vector drawings in the picture-book look of the map. A new chapter adds its drawings in a file of
 * its own that is listed in ART below.
 *
 * Draft artwork: it has to be reviewed like any other art before release (CLAUDE.md).
 *
 * Every drawing is markup without scripts or outside references. It is decorative by itself: whoever shows it gives
 * it a name (course.i18n.ts, `ART_NAMES`), which describes the picture and never says the word it stands for.
 */
import { VILLAGE_SCENES } from './village-scenes';

/** A plain picture for anything without a drawing yet: it shows that one is missing and never passes as content. */
const missing = (): string =>
  `<svg class="cl-art" viewBox="0 0 200 150" aria-hidden="true" focusable="false"><rect width="200" height="150" rx="16" fill="#EFE7D6"/>` +
  `<path d="M70 100l22-26 16 18 10-12 16 20z" fill="none" stroke="#C8B894" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="126" cy="58" r="8" fill="#C8B894"/></svg>`;

/** A village scene in its frame. It fills a box of another shape by being cropped, never stretched. */
const scene = (inner: string): string =>
  `<svg class="cl-art cl-art-scene" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${inner}</svg>`;

/** Every drawing by its id. `podi`: the stage of the learner's dragon, for the scenes Podi is in. */
const ART: Readonly<Record<string, (podi: number) => string>> = {
  ...Object.fromEntries(
    Object.entries(VILLAGE_SCENES).map(([id, made]) => [
      id,
      (podi: number) => scene(made.draw(podi)),
    ]),
  ),
};

export const ART_IDS: readonly string[] = Object.keys(ART);
export const hasArt = (id: string): boolean => id in ART;
/** The illustration with this id (the plain "missing" picture for an unknown one). */
export const courseArt = (id: string, podi = 0): string => (ART[id] ?? missing)(podi);
/**
 * Where the speech bubble of the scene's speaker points: a point above their head, as shares of the picture's width
 * and height. Null for a drawing nobody speaks in.
 */
export const artSays = (id: string): readonly [number, number] | null =>
  VILLAGE_SCENES[id]?.says ?? null;
