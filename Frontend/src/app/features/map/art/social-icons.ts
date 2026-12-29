/*
 * The Social tab's three icons that the prototype's library does not have (D-068): a team, a classroom and a
 * microphone. Drawn
 * with that library's own helpers and materials (game-icons.ts), in its visual language: rounded silhouettes on a
 * 32-unit grid, flat fills, a darker lower edge, a contour in the object's deep tone. Original artwork for POD,
 * unapproved like the rest (D-018). Kept apart from game-icons.ts, which is the prototype's, icon for icon.
 */
import { C, circ, fill, line, rr, solid } from './game-icons';

const I = {
  // Three people: two behind in teal, one in front in honey yellow.
  team: () =>
    solid(circ(9.4, 10.6, 3.5), C.teal, 2) +
    solid('M3.2 23.4c.6-4.6 2.9-6.8 6.2-6.8s5.6 2.2 6.2 6.8Z', C.teal, 2) +
    solid(circ(22.6, 10.6, 3.5), C.teal, 2) +
    solid('M16.4 23.4c.6-4.6 2.9-6.8 6.2-6.8s5.6 2.2 6.2 6.8Z', C.teal, 2) +
    solid(circ(16, 13.2, 4.3), C.gold, 2.2) +
    solid('M7.8 27c.8-5.6 3.9-8.2 8.2-8.2s7.4 2.6 8.2 8.2Z', C.gold, 2.2) +
    fill(circ(14.6, 11.8, 1), C.gold.hi),
  // A schoolhouse: cream walls, a teal roof, a door and two windows.
  school: () =>
    solid(rr(5.4, 13.4, 21.2, 12.6, 1.8), C.cream, 2.2) +
    solid('M3 14.4 16 5l13 9.4Z', C.teal, 2.2) +
    fill(rr(13.4, 18.6, 5.2, 7.4, 1.2), C.teal.shade) +
    fill(rr(7.8, 17, 3.6, 3.6, 0.8), C.sky.shade) +
    fill(rr(20.6, 17, 3.6, 3.6, 0.8), C.sky.shade) +
    fill(circ(16, 10.6, 1.5), C.gold.base),
  // A microphone: a teal capsule in its cradle, on a short stand.
  mic: () =>
    line('M8.4 14.4a7.6 7.6 0 0 0 15.2 0M16 22v4.6M11.4 27h9.2', C.navy.shade, 2.4) +
    solid(rr(12.2, 4.2, 7.6, 14.2, 3.8), C.teal, 2.2) +
    line('M14.4 7.6v3.4', C.teal.hi, 1.6, 0.9),
} as const;

export type SocialIconName = keyof typeof I;

const cache = new Map<SocialIconName, string>();

/** Inline illustrated icon, decorative: the control or the heading beside it carries the name. */
export function socialIcon(name: SocialIconName, cls = ''): string {
  let inner = cache.get(name);
  if (inner === undefined) {
    inner = I[name]();
    cache.set(name, inner);
  }
  return `<svg class="gi gi-${name}${cls ? ' ' + cls : ''}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${inner}</svg>`;
}
