// The map states compared with the prototype. Each opens /map?<query>, clicks the selectors in order and snapshots
// the regions (mapSnapshot). The goldens (golden/<name>.txt) were captured from the prototype at 390 × 844.
export type MapScenario = Readonly<{
  name: string;
  query: string;
  clicks?: readonly string[];
  regions: readonly string[];
  width?: number;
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
];
