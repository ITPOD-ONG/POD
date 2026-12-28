import type { PodiContext } from '../../../core/domain/map/life';
import type { DragonMood } from './dragon';
import { icon, type IconKey } from './icons';

/*
 * Podi's companion cue and mood for the living world's state (prototype features/marker.js podiCue and podiMood):
 * a small vector sign next to Podi, purely cosmetic. Used by the greeting (D-054), and by the map marker later.
 */

const PODI_CUE: Partial<Record<PodiContext, IconKey>> = {
  yawn: 'zz',
  snowplay: 'snow',
  sunny: 'sun',
  leaf: 'leaf',
  bloom: 'flower',
};

export function podiCue(k: PodiContext): string {
  const ic = PODI_CUE[k];
  return ic ? `<i class="w-pcue is-${k}" aria-hidden="true">${icon(ic)}</i>` : '';
}

export const podiMood = (k: PodiContext): DragonMood | undefined =>
  k === 'sunny' ? 'happy' : undefined;
