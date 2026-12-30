import type { AccountLocale } from '../../core/domain/locale';
import type { WorldId } from './art/world-art';

/**
 * The learning worlds' names, in the interface's language (D-052). Kept apart from map.i18n.ts, whose tables are the
 * prototype's text, string for string. The API's world structure (content/world-structure.json) names the worlds in
 * Romanian and Hungarian only, and does not have Hungarian from zero (D-076), which is a card of the selection only.
 */
export const WORLD_NAMES: Readonly<Record<AccountLocale, Readonly<Record<WorldId, string>>>> = {
  en: { ro0: 'Romanian from zero', hu0: 'Hungarian from zero', school: 'School', job: 'Job' },
  hu: { ro0: 'Román nulláról', hu0: 'Magyar nulláról', school: 'Iskola', job: 'Munka' },
  ro: { ro0: 'Română de la 0', hu0: 'Maghiară de la 0', school: 'Școală', job: 'Job' },
};

/**
 * The world selection's own text (D-076), not the prototype's: the line under the title, which counts four worlds
 * (the prototype's worldsSub counts three), what Hungarian from zero is, and the short word on a small card's button
 * (the prototype's "Enter the world" does not fit one).
 */
export const WORLDS_COPY: Readonly<
  Record<AccountLocale, Readonly<{ sub: string; hu0: string; enter: string }>>
> = {
  en: {
    sub: 'Four worlds, one character and one Podi.',
    hu0: 'General Hungarian from zero, for speakers of Romanian.',
    enter: 'Enter',
  },
  hu: {
    sub: 'Négy világ, egy karakter és egy Podi.',
    hu0: 'Általános magyar nyelvtanulás a nulláról, románul beszélőknek.',
    enter: 'Belépés',
  },
  ro: {
    sub: 'Patru lumi, un singur personaj și un singur Podi.',
    hu0: 'Maghiară generală de la zero, pentru vorbitorii de română.',
    enter: 'Intră',
  },
};
