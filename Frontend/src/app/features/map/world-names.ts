import type { AccountLocale } from '../../core/domain/locale';
import type { WorldId } from './art/world-art';

/**
 * The learning worlds' names, in the interface's language (D-052). Kept apart from map.i18n.ts, whose tables are the
 * prototype's text, string for string. The API's world structure (content/world-structure.json) names the worlds in
 * Romanian and Hungarian only.
 */
export const WORLD_NAMES: Readonly<Record<AccountLocale, Readonly<Record<WorldId, string>>>> = {
  en: { ro0: 'Romanian from zero', school: 'School', job: 'Job' },
  hu: { ro0: 'Román nulláról', school: 'Iskola', job: 'Munka' },
  ro: { ro0: 'Română de la 0', school: 'Școală', job: 'Job' },
};
