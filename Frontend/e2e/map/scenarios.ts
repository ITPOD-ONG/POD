// The map states compared with the prototype. Each opens /map?<query>, clicks the selectors in order and snapshots
// the regions (mapSnapshot). The goldens (golden/<name>.txt) were captured from the prototype at 390 × 844, in the
// Europe/Bucharest time zone. The map's weather, season and time of day follow the clock: a scenario with a clock
// fixes it (local time), and may preset the browser's storage (the map's detail setting). After the clicks, a scenario
// may choose an option in a select (selector, value).
export const MAP_TIMEZONE = 'Europe/Bucharest';
/** The nameplates are measured with the bundled web font: a scenario acts once the font has loaded and the plates'
 * re-measure after it (60 ms later) has run, so the order of the two never depends on how fast the page loaded. */
export const FONT_SETTLE_MS = 150;
/** CSS added to every scenario, in both apps, before the page draws:
 * - The map's animations are paused. The nameplates are placed around what is drawn on the map at the moment they are
 *   measured, and the sails, trees and smoke move, so the placement would depend on how fast the page loaded (in the
 *   prototype as much as here). Paused, both apps measure the same picture.
 * - Until the treasure chests arrive (slice 5), the prototype's chests are hidden. The plaques keep clear of them, and
 *   a hidden chest has no box, so they are placed as on a map without chests, which is what the port draws for now.
 *   No compared region contains a chest. */
export const SCENARIO_CSS =
  '.w-mapcard .map, .w-mapcard .map * { animation-play-state: paused !important; } ' +
  '.w-spot { display: none !important; }';
/** Differences from the prototype that the owner approved, as [prototype text, port text] per language. The goldens stay
 * the prototype's own capture; the spec applies these to them before comparing (snapshot text nodes are JSON strings).
 * - 2026-12-18: Podi's spring and autumn lines, where the prototype showed the key itself. */
export const APPROVED_CHANGES: Readonly<
  Record<'hu' | 'ro', readonly (readonly [string, string])[]>
> = {
  hu: [
    ['podi_bloom', 'Podi a virágokat szagolgatja. Jöhet egy lecke?'],
    ['podi_leaf', 'Podi a falevelekkel játszik, de egy leckére mindig kész.'],
  ],
  ro: [
    ['podi_bloom', 'Podi miroase florile. Facem o lecție?'],
    ['podi_leaf', 'Podi se joacă printre frunze, dar e mereu gata de o lecție.'],
  ],
};
/** The golden as the port should draw it: the prototype's capture with the approved changes. */
export function withApprovedChanges(golden: string, query: string): string {
  const lang = /(^|&)lang=ro(&|$)/.test(query) ? 'ro' : 'hu';
  return APPROVED_CHANGES[lang].reduce(
    (text, [from, to]) => text.split(JSON.stringify(from)).join(JSON.stringify(to)),
    golden,
  );
}
/** A scenario scrolls to each control and lets the page settle before it clicks: the prototype redrew inside the click,
 * before its scroll handlers ran, and Angular draws just after it, so a click in the same frame as the scroll would
 * race the jump button's check. */
export const CLICK_SETTLE_MS = 100;
/** Runs in the page: whether the map's display font has loaded (document.fonts.ready can resolve before the font is
 * even requested, in WebKit). The worlds screen loads it too. */
export const mapFontLoaded = (): boolean =>
  [...document.fonts].some(
    (f) => f.family.replace(/["']/g, '') === 'POD Baloo' && f.status === 'loaded',
  );
/** Runs in the page before its scripts (an init script): adds `css` to the head as soon as the head exists. */
export function addScenarioCss(css: string): void {
  const style = document.createElement('style');
  style.textContent = css;
  const add = () => {
    if (!document.head) return false;
    document.head.appendChild(style);
    return true;
  };
  if (!add())
    new MutationObserver((_records, observer) => {
      if (add()) observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
}
export type MapScenario = Readonly<{
  name: string;
  query: string;
  clicks?: readonly string[];
  select?: readonly [string, string];
  regions: readonly string[];
  width?: number;
  clock?: string;
  storage?: Readonly<Record<string, string>>;
}>;

const WORLD = 'world=ro0&done=3&time=day&wx=sunny&noscroll';
const SHELL = [
  '.a-top',
  '.a-side',
  '.a-main',
  '.a-rail .a-goal',
  '.a-bottom',
  '#pod-overlay',
  '.pod-toast',
];
/** The map card: its own tag, the time button and weather pill, the picture with its layers, the checkpoints with
 * their nameplates, the learner's marker, the tappable reactions and their signs; the jump button; Podi's greeting;
 * the bridge, journey and Design Lab cards (in the rail, and below the map on mobile). The treasure chests and card
 * arrive with their slice. */
const MAP_CARD = [
  '@.a-main .w-mapcard',
  '.a-main .w-mapcard > .w-timebtn',
  '.a-main .w-mapcard > .w-wxpill',
  '@.a-main .w-mapcard > .map',
  '.a-main .w-mapcard > .map > :not(.map-nodes, .pod-marker, .w-spots, pod-map-nodes)',
  '.a-main .w-mapcard .map-nodes',
  '.a-main .w-mapcard .pod-marker',
  '@.a-main .w-mapcard .w-spots',
  '.a-main .w-mapcard .w-spots > .w-react',
  '.a-main .a-jump',
  '.a-main .w-hello',
  '@.a-main .w-below',
  '.a-main .w-below .w-bridgecard',
  '.a-main .w-below .w-journey',
  '.a-main .w-below .w-lab',
  '.a-rail .w-bridgecard',
  '.a-rail .w-journey',
  '.a-rail .w-lab',
  '.pod-toast',
];
const SPRING = '2026-04-15T10:30:00';
const DETAIL_KEY = 'pod.design-lab.book-dragon.detail';
/** A map scenario; with `scroll`, the page scrolls today's checkpoint into view as the learner sees it. */
const map = (
  name: string,
  query: string,
  { scroll = false, ...extra }: Partial<MapScenario> & { scroll?: boolean } = {},
): MapScenario => ({
  name: `map-${name}`,
  query: `world=ro0&${query}${scroll ? '' : '&noscroll'}`,
  regions: MAP_CARD,
  clock: SPRING,
  ...extra,
});
const tab = (v: string) => `.a-bottom [data-action="tab"][data-v="${v}"]`;
/** A Design Lab control: in the rail on desktop, below the map on mobile. */
const lab = (action: string, v: string, desk = false) =>
  `${desk ? '.a-rail' : '.a-main .w-below'} [data-action="${action}"][data-v="${v}"]`;

export const MAP_SCENARIOS: readonly MapScenario[] = [
  { name: 'worlds', query: '', regions: ['.w-worlds', '#pod-overlay', '.pod-toast'] },
  { name: 'worlds-ro', query: 'lang=ro', regions: ['.w-worlds'] },
  {
    name: 'learn',
    query: WORLD,
    // The map card, the jump button, Podi's greeting and the bridge, journey and Design Lab cards are compared in
    // the map scenarios below.
    regions: [
      '.a-top',
      '.a-side',
      '.a-rail .a-goal',
      '.a-bottom',
      '.a-main .w-worldbtn',
      '.a-main .a-level',
      '.a-main .a-today',
      '.a-main .a-note',
    ],
  },
  { name: 'tab-practice', query: WORLD, clicks: [tab('practice')], regions: SHELL },
  { name: 'tab-practice-ro', query: `${WORLD}&lang=ro`, clicks: [tab('practice')], regions: SHELL },
  { name: 'tab-opps', query: WORLD, clicks: [tab('opps')], regions: SHELL },
  { name: 'tab-profile', query: WORLD, clicks: [tab('profile')], regions: SHELL },
  { name: 'tab-profile-ro', query: `${WORLD}&lang=ro`, clicks: [tab('profile')], regions: SHELL },
  {
    name: 'tab-profile-1280',
    query: WORLD,
    width: 1280,
    clicks: ['.a-sidenav [data-action="tab"][data-v="profile"]'],
    regions: SHELL,
  },
  {
    name: 'profile-done0',
    query: 'world=ro0&done=0&noscroll',
    clicks: [tab('profile')],
    regions: SHELL,
  },
  {
    name: 'profile-done9-calm',
    query: 'world=ro0&done=9&calm&noscroll',
    clicks: [tab('profile')],
    regions: SHELL,
  },
  {
    name: 'profile-stage-town',
    query: 'world=ro0&stage=town&noscroll',
    clicks: [tab('profile')],
    regions: SHELL,
  },
  {
    name: 'act-enter',
    query: '',
    clicks: ['[data-action="enter"]', tab('profile')],
    regions: SHELL,
  },
  {
    name: 'act-worlds',
    query: WORLD,
    clicks: [tab('opps'), '[data-action="worlds"]'],
    regions: ['.w-worlds'],
  },
  {
    name: 'act-concept',
    query: WORLD,
    clicks: [tab('practice'), '[data-action="concept"]'],
    regions: SHELL,
  },
  map('day', 'done=3&time=day&wx=sunny'),
  map('day-1280', 'done=3&time=day&wx=sunny', { width: 1280 }),
  map('auto-spring', 'stage=today'),
  map('auto-winter-night', 'done=5', { clock: '2026-12-20T21:00:00' }),
  map('auto-summer', 'done=7', { clock: '2026-07-10T14:00:00' }),
  map('auto-autumn-dawn', 'done=2', { clock: '2026-10-08T06:50:00' }),
  map('autumn-rain-dusk', 'done=0&time=dusk&wx=rain&season=autumn'),
  map('summer-fog-dawn', 'stage=bridge&time=dawn&wx=fog&season=summer'),
  map('winter-snow-night-festive', 'done=9&time=night&wx=snow&season=winter&festive=on', {}),
  map('winter-sunny-night', 'done=8&time=night&wx=sunny&season=winter&festive=off', {}),
  map('storm-ro', 'stage=town&time=day&wx=storm&lang=ro'),
  map('wind-lite', 'done=6&time=day&wx=wind&season=autumn', { storage: { [DETAIL_KEY]: 'lite' } }),
  map('cloudy-night-calm', 'done=4&time=night&wx=cloudy&calm'),
  map('summer-day-end', 'stage=end&time=day&wx=sunny&season=summer', {}),
  map('timecycle', 'done=3&time=day&wx=sunny', { clicks: ['#time-btn'] }),
  map('timecycle-night', 'done=3&time=day&wx=sunny&season=summer', {
    clicks: ['#time-btn', '#time-btn'],
  }),
  map('poke', 'done=3&time=day&wx=sunny', { clicks: ['.w-poke'] }),
  map('poke-3', 'done=3&time=dusk&wx=rain', { clicks: ['.w-poke', '.w-poke', '.w-poke'] }),
  map('react-mill', 'done=3&time=day&wx=sunny', {
    clicks: ['[data-action="react"][data-id="mill"]'],
  }),
  map('react-cat', 'done=7&time=day&wx=sunny&season=summer', {
    clicks: ['[data-action="react"][data-id="cat"]'],
  }),
  map('lab-time-night', 'done=3&time=day&wx=sunny', { clicks: [lab('time', 'night')] }),
  map('lab-time-auto', 'done=3&time=day&wx=sunny', { clicks: [lab('time', 'auto')] }),
  map('lab-weather', 'done=3&time=day', {
    width: 1280,
    clicks: [
      lab('wxmode', 'manual', true),
      lab('wxcond', 'snow', true),
      lab('season', 'winter', true),
      lab('festive', 'on', true),
    ],
  }),
  map('lab-weather-auto', 'done=3&time=day&wx=storm&season=summer', {
    clicks: [lab('wxmode', 'auto'), lab('season', 'auto')],
  }),
  map('lab-live', 'done=3&time=day&wx=sunny', { clicks: ['#wx-live-m'] }),
  map('lab-city', 'done=3', { select: ['#w-city-m', 'oradea'], clock: '2026-04-15T19:40:00' }),
  map('lab-detail-lite', 'done=3&time=day&wx=sunny', { clicks: [lab('detail', 'lite')] }),
  map('lab-stage-town', 'done=3&time=day&wx=sunny', {
    width: 1280,
    clicks: [lab('stage', 'town', true)],
  }),
  map('lab-stage-steps', 'stage=start&time=dusk&wx=cloudy', {
    clicks: [lab('stage', 'today'), lab('stage', 'bridge')],
  }),
  map('lab-stage-calm', 'stage=start&time=day&wx=sunny&calm', {
    clicks: [lab('stage', 'end')],
  }),
  // Slice 4a: the checkpoints at every state and the level test's medal, the marker with Podi at each form, the jump
  // button, and the bridge and journey cards.
  map('done1', 'done=1&time=day&wx=sunny'),
  map('done8-ro-1280', 'done=8&time=day&wx=sunny&lang=ro', { width: 1280 }),
  map('stage-end-1280', 'stage=end&time=dusk&wx=cloudy', { width: 1280 }),
  map('done6-360', 'done=6&time=day&wx=sunny', { width: 360 }),
  map('scroll', 'done=5&time=day&wx=sunny', { scroll: true }),
  map('jump', 'done=3&time=day&wx=sunny', { clicks: ['.a-jump.is-on .jump'] }),
  // The finished lesson's burst and the new planks last one drawing: Podi's next animation redraws without them.
  map('stage-then-poke', 'stage=start&time=day&wx=sunny', {
    clicks: [lab('stage', 'bridge'), '.w-poke'],
  }),
  map('tab-back', 'done=4&time=day&wx=sunny', {
    scroll: true,
    clicks: [tab('practice'), tab('learn')],
  }),
];
