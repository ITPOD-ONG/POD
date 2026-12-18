import type { PodiContext } from '../../../core/domain/map/life';
import { MOVE } from '../../../core/domain/map/podi-growth';
import { render as renderAvatar, type AvatarConfig } from './avatar';
import { podiCue, podiMood } from './companion';
import { render as renderDragon, ride } from './dragon';

/*
 * The learner's marker on the map (the prototype's features/marker.js marker()), verbatim: the avatar with Podi in the
 * form the learner has seen. The egg stages are carried by the learner, from the hatchling on Podi walks beside with
 * the living world's cue, and the winged form is ridden.
 */

/** Podi's size beside the learner, per stage (the egg stages are carried). */
const DSIZE = [0, 0, 0, 34, 48, 58] as const;

export type MarkerArt = Readonly<{
  /** The form of Podi the learner has seen, 0–5. */
  stage: number;
  /** Podi's companion behaviour for the time, season and weather. */
  podi: PodiContext;
  avatar: AvatarConfig;
  /** The characters' weather gear. */
  gear: string;
}>;

/** The marker's content. */
export function markerArt({ stage: s, podi: k, avatar, gear }: MarkerArt): string {
  const av = renderAvatar(avatar, { size: 34, weather: gear });
  const held =
    s <= 2
      ? `<span class="w-carry">${renderDragon({ stage: s, size: s ? 21 : 13, tight: true, anim: 'carry' })}</span>`
      : '';
  const mood = podiMood(k);
  const pal =
    s >= 3
      ? `<span class="w-podi pc-${k}">${renderDragon({ stage: s, size: DSIZE[s] ?? 0, ...(mood ? { mood } : {}) })}${podiCue(k)}</span>`
      : '';
  const rider = s === 5 ? ride(renderAvatar(avatar, { size: 26, anim: 'still' })) : '';
  return `<span class="marker-shadow w-mshadow"></span><span class="w-duo ds-${String(s)} mv-${MOVE[s] ?? ''}">${pal}<span class="w-av">${av}${held}</span></span>${rider}`;
}
