/*
 * The icon of the settings' Accessibility box (D-073), which the prototype's library does not have: a person with
 * open arms on a teal disc. Drawn with that library's helpers and materials (game-icons.ts), in its visual language.
 * Original artwork for POD, unapproved like the rest (D-018).
 */
import { C, circ, fill, line, solid } from './game-icons';

/** Inline illustrated icon, decorative: the box's heading beside it carries the name. */
export const ACCESS_ICON =
  `<svg class="gi gi-access" viewBox="0 0 32 32" aria-hidden="true" focusable="false">` +
  solid(circ(16, 15.4, 11.6), C.teal, 2.2) +
  fill(circ(16, 9.6, 2.3), C.cream.base) +
  line(
    'M9.4 13.6c4.4 1.2 8.8 1.2 13.2 0M16 14.6v5M16 19.6l-3.4 5.6M16 19.6l3.4 5.6',
    C.cream.base,
    2.4,
  ) +
  `</svg>`;
