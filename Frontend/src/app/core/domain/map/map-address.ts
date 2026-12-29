/*
 * The addresses of the learning map (D-059): the world selection is /worlds, and each tab of a world has its own,
 * /ro-zero/learn. Everything that opens over the map (lessons, sheets, settings, the roleplay) has none.
 */

export const MAP_TABS = ['learn', 'practice', 'podi', 'opps', 'social'] as const;
export type MapTab = (typeof MAP_TABS)[number];

/** Where the learner is: on the world selection (no world), or on a tab of a world. */
export type MapPlace = Readonly<{ world: null }> | Readonly<{ world: 'ro0'; tab: MapTab }>;

const WORLDS_SEGMENT = 'worlds';
/** The worlds that can be entered. A world that opens gets its address here, and in the edge's list of pages. */
export const RO_ZERO_SEGMENT = 'ro-zero';
const TAB_SEGMENTS: Readonly<Record<MapTab, string>> = {
  learn: 'learn',
  practice: 'practice',
  podi: 'podi',
  opps: 'opportunities',
  social: 'social',
};
/** The Social tab's address while it was the Profile tab (before D-068): the app leads it to the new one. */
export const FORMER_PROFILE_SEGMENT = 'profile';

/** The world selection's address: the app's home page. */
export const WORLDS_PATH = `/${WORLDS_SEGMENT}`;

/** The address of a place, without a query string. */
export function addressOf(place: MapPlace): string {
  return place.world === null ? WORLDS_PATH : `/${RO_ZERO_SEGMENT}/${TAB_SEGMENTS[place.tab]}`;
}

/** The place an address's path segments name, or null when they name none. */
export function placeAt(segments: readonly string[]): MapPlace | null {
  const [first, second] = segments;
  if (segments.length === 1 && first === WORLDS_SEGMENT) return { world: null };
  if (segments.length !== 2 || first !== RO_ZERO_SEGMENT) return null;
  const tab = MAP_TABS.find((key) => TAB_SEGMENTS[key] === second);
  return tab ? { world: 'ro0', tab } : null;
}
