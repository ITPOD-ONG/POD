// The map states compared with the prototype. Each opens /map?<query>, clicks the selectors in order and snapshots
// the regions (mapSnapshot). The goldens (golden/<name>.txt) were captured from the prototype at 390 × 844, in the
// Europe/Bucharest time zone. The map's weather, season and time of day follow the clock: a scenario with a clock
// fixes it (local time), and may preset the browser's storage (the map's detail setting).
export const MAP_TIMEZONE = 'Europe/Bucharest';
export type MapScenario = Readonly<{
  name: string;
  query: string;
  clicks?: readonly string[];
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
/** The map card: its own tag, the time button and weather pill, and the picture with its layers. The checkpoints,
 * the marker and the tappable spots arrive with their slices. */
const MAP_CARD = [
  '@.a-main .w-mapcard',
  '.a-main .w-mapcard > .w-timebtn',
  '.a-main .w-mapcard > .w-wxpill',
  '@.a-main .w-mapcard > .map',
  '.a-main .w-mapcard > .map > :not(.map-nodes, .pod-marker, .w-spots)',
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

export const MAP_SCENARIOS: readonly MapScenario[] = [
  { name: 'worlds', query: '', regions: ['.w-worlds', '#pod-overlay', '.pod-toast'] },
  { name: 'worlds-ro', query: 'lang=ro', regions: ['.w-worlds'] },
  {
    name: 'learn',
    query: WORLD,
    // The map, Podi's greeting and the cards below the map arrive with their slices.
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
];
