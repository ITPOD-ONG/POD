// The map states compared with the prototype. Each opens /map?<query>, clicks the selectors in order and snapshots
// the regions (mapSnapshot). The goldens (golden/<name>.txt) were captured from the prototype at 390 × 844, in the
// Europe/Bucharest time zone. The map's weather, season and time of day follow the clock: a scenario with a clock
// fixes it (local time), and may preset the browser's storage (the map's detail setting). After the clicks, a scenario
// may choose an option in a select (selector, value).
export const MAP_TIMEZONE = 'Europe/Bucharest';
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
/** The map card: its own tag, the time button and weather pill, the picture with its layers, the tappable reactions
 * and their signs; Podi's greeting and the Design Lab card (in the rail, and below the map on mobile). The
 * checkpoints, the marker, the treasure chests and the other cards below the map arrive with their slices. */
const MAP_CARD = [
  '@.a-main .w-mapcard',
  '.a-main .w-mapcard > .w-timebtn',
  '.a-main .w-mapcard > .w-wxpill',
  '@.a-main .w-mapcard > .map',
  '.a-main .w-mapcard > .map > :not(.map-nodes, .pod-marker, .w-spots)',
  '@.a-main .w-mapcard .w-spots',
  '.a-main .w-mapcard .w-spots > .w-react',
  '.a-main .w-hello',
  '@.a-main .w-below',
  '.a-main .w-below .w-lab',
  '.a-rail .w-lab',
  '.pod-toast',
];
const SPRING = '2026-04-15T10:30:00';
const DETAIL_KEY = 'pod.design-lab.book-dragon.detail';
const map = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `map-${name}`,
  query: `world=ro0&${query}&noscroll`,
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
    // The map card, Podi's greeting and the Design Lab are compared in the map scenarios below; the jump button
    // and the progress cards arrive with their slices.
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
  map('winter-snow-night-festive', 'done=9&time=night&wx=snow&season=winter&festive=on'),
  map('winter-sunny-night', 'done=8&time=night&wx=sunny&season=winter&festive=off'),
  map('storm-ro', 'stage=town&time=day&wx=storm&lang=ro'),
  map('wind-lite', 'done=6&time=day&wx=wind&season=autumn', { storage: { [DETAIL_KEY]: 'lite' } }),
  map('cloudy-night-calm', 'done=4&time=night&wx=cloudy&calm'),
  map('summer-day-end', 'stage=end&time=day&wx=sunny&season=summer'),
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
  map('lab-stage-calm', 'stage=start&time=day&wx=sunny&calm', { clicks: [lab('stage', 'end')] }),
];
