// The map states with reference snapshots (map-snapshots.spec.ts). Each opens /map?<query>, clicks the selectors in
// order and snapshots the regions (mapSnapshot). The goldens (golden/<name>.txt) were captured from the prototype the
// map was ported from (archived), at 390 × 844, in the
// Europe/Bucharest time zone. The map's weather, season and time of day follow the clock: a scenario with a clock
// fixes it (local time), and may preset the browser's storage (the map's detail setting). After the clicks, a scenario
// may choose an option in a select (selector, value).
export const MAP_TIMEZONE = 'Europe/Bucharest';
/** The nameplates are measured with the bundled web font: a scenario acts once the font has loaded and the plates'
 * re-measure after it (60 ms later) has run, so the order of the two never depends on how fast the page loaded. */
export const FONT_SETTLE_MS = 150;
/** CSS added to every scenario, in both apps, before the page draws: the map's animations are paused. The nameplates
 * are placed around what is drawn on the map at the moment they are measured, and the sails, trees and smoke move, so
 * the placement would depend on how fast the page loaded (in the prototype as much as here). Paused, both apps measure
 * the same picture. */
export const SCENARIO_CSS =
  '.w-mapcard .map, .w-mapcard .map * { animation-play-state: paused !important; }';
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
/** Runs a step in a Playwright page (typed loosely, so the capture tool can use it too). */
export async function runStep(
  page: {
    locator(sel: string): {
      first(): {
        scrollIntoViewIfNeeded(): Promise<void>;
        click(options?: { force?: boolean }): Promise<void>;
        fill(text: string): Promise<void>;
        focus(): Promise<void>;
      };
    };
    keyboard: { press(key: string): Promise<void> };
    waitForTimeout(ms: number): Promise<void>;
  },
  step: Step,
): Promise<void> {
  // The page settles before each step: Angular draws just after a click, the prototype drew inside it.
  await page.waitForTimeout(CLICK_SETTLE_MS);
  if (typeof step === 'string') {
    const control = page.locator(step).first();
    await control.scrollIntoViewIfNeeded();
    await page.waitForTimeout(CLICK_SETTLE_MS);
    await control.click();
  } else if ('force' in step) {
    // A control marked aria-disabled still answers a click in the map (a locked cosmetic says how to find it), but
    // Playwright waits for it to be enabled.
    const control = page.locator(step.force).first();
    await control.scrollIntoViewIfNeeded();
    await page.waitForTimeout(CLICK_SETTLE_MS);
    await control.click({ force: true });
  } else if ('fill' in step) await page.locator(step.fill[0]).first().fill(step.fill[1]);
  else if ('focus' in step) await page.locator(step.focus).first().focus();
  else await page.keyboard.press(step.press);
}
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
/** A scenario step: a click on a selector (forced on an aria-disabled control), text typed into a field, focus moved
 * to a control (a slider, then moved with the arrow keys), or a key pressed. */
export type Step =
  | string
  | Readonly<{ force: string }>
  | Readonly<{ fill: readonly [string, string] }>
  | Readonly<{ focus: string }>
  | Readonly<{ press: string }>;
export type MapScenario = Readonly<{
  name: string;
  query: string;
  clicks?: readonly Step[];
  /** Extra time before the snapshot, for motion that ends later (a count-up, the marker's walk). */
  wait?: number;
  select?: readonly [string, string];
  regions: readonly string[];
  width?: number;
  clock?: string;
  storage?: Readonly<Record<string, string>>;
  /** Only in these engines (Playwright's WebKit on Windows has no Web Audio, so sound never turns on there). */
  engines?: readonly ('chromium' | 'webkit')[];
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
 * their nameplates, the learner's marker, the treasure chests, the tappable reactions and their signs; the jump
 * button; Podi's greeting; the bridge, journey, Surprises and Design Lab cards (in the rail, and below the map on
 * mobile). */
const MAP_CARD = [
  '@.a-main .w-mapcard',
  '.a-main .w-mapcard > .w-timebtn',
  '.a-main .w-mapcard > .w-wxpill',
  '@.a-main .w-mapcard > .map',
  '.a-main .w-mapcard > .map > :not(.map-nodes, .pod-marker, .w-spots, pod-map-nodes)',
  '.a-main .w-mapcard .map-nodes',
  '.a-main .w-mapcard .pod-marker',
  '@.a-main .w-mapcard .w-spots',
  '.a-main .w-mapcard .w-spots > .w-spot',
  '.a-main .w-mapcard .w-spots > .w-react',
  '.a-main .a-jump',
  '.a-main .w-hello',
  '@.a-main .w-below',
  '.a-main .w-below .w-bridgecard',
  '.a-main .w-below .w-journey',
  '.a-main .w-below .w-surprises',
  '.a-main .w-below .w-lab',
  '.a-rail .w-bridgecard',
  '.a-rail .w-journey',
  '.a-rail .w-surprises',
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
/** The lesson overlay's parts. */
const opt = (v: string) => `#pod-overlay .opt[data-v="${v}"]`;
const MAIN_BTN = '#pod-overlay .lesson-foot .btn';
const START = '#pod-overlay [data-action="start"]';
const fill = (text: string): Step => ({ fill: ['#type-in', text] });
/** Lesson 4 (Színek / Culorile, current at done=3), answered right at the first attempt, to its reward screen. */
const L4_RIGHT: readonly Step[] = [
  '#node-l4',
  START,
  opt('verde'),
  MAIN_BTN,
  MAIN_BTN,
  opt('albastru'),
  MAIN_BTN,
  MAIN_BTN,
  fill('roșu'),
  MAIN_BTN,
  MAIN_BTN,
];
/** The level test (current at done=6), five answers right at the first attempt: gold. */
const P1_GOLD: readonly Step[] = [
  '#node-p1',
  START,
  ...['te rog', 'verde', 'galben', 'pix'].flatMap((v) => [opt(v), MAIN_BTN, MAIN_BTN]),
  fill('doi'),
  MAIN_BTN,
  MAIN_BTN,
];
/** Lesson 5 (current at done=4), right at the first attempt, to its reward screen: Podi grows to the young dragon. */
const L5_RIGHT: readonly Step[] = [
  '#node-l5',
  START,
  opt('carte'),
  MAIN_BTN,
  MAIN_BTN,
  opt('scaun'),
  MAIN_BTN,
  MAIN_BTN,
  fill('pix'),
  MAIN_BTN,
  MAIN_BTN,
];
/** Lesson 7 (current at done=7, Podi winged), right at the first attempt, to its reward screen. */
const L7_RIGHT: readonly Step[] = [
  '#node-l7',
  START,
  opt('pisică'),
  MAIN_BTN,
  MAIN_BTN,
  opt('cal'),
  MAIN_BTN,
  MAIN_BTN,
  fill('câine'),
  MAIN_BTN,
  MAIN_BTN,
];
const EVO_CLOSE = '#pod-overlay .w-evo .sheet-foot .btn';
const OVERLAY = ['#pod-overlay', '.a-top', '.pod-toast'];
const tab = (v: string) => `.a-bottom [data-action="tab"][data-v="${v}"]`;
/** A Design Lab control: in the rail on desktop, below the map on mobile. */
const lab = (action: string, v: string, desk = false) =>
  `${desk ? '.a-rail' : '.a-main .w-below'} [data-action="${action}"][data-v="${v}"]`;

/** The avatar studio: the overlay, the header behind it, the toast and Podi's greeting (the character behind). */
const STUDIO = ['#pod-overlay', '.a-top', '.pod-toast', '.a-main .w-hello'];
const studioBtn = (action: string, v: string) =>
  `#pod-overlay [data-action="${action}"][data-v="${v}"]`;
const av = (k: string, v: string) =>
  `#pod-overlay [data-action="av"][data-k="${k}"][data-v="${v}"]`;

/** The sound and animation settings: the overlay, the header and side rail with their gears, the toast and the
 * Design Lab cards (their sound row). */
const AUDIO = [
  '#pod-overlay',
  '.a-top',
  '.a-side',
  '.pod-toast',
  '.a-main .w-below .w-lab',
  '.a-rail .w-lab',
];
const AUDIO_ON = ['#sound-btn', '#audio-on'];
/** A settings scenario: the world on a spring day (the sheet says what plays, which follows the season). */
const audio = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `audio-${name}`,
  query: `world=ro0&done=3&noscroll&${query}`,
  regions: AUDIO,
  clock: SPRING,
  ...extra,
});
const AUDIO_KEY = 'pod.audio-settings.v1',
  OPTIN_KEY = 'pod.design-lab.audio-optin.v1',
  MOTION_KEY = 'pod.book-dragon.motion';

/** "Talk with Podi": opened from the Practice tab's card. */
const TALK = [tab('practice'), '[data-action="talk"]'];
const tk = (t: string, v?: string) =>
  `#talk-root [data-t="${t}"]${v === undefined ? '' : `[data-v="${v}"]`}`;
/** A Talk scenario: the overlay, the header behind it and the toast. Calm unless said: Podi's lines come at once. */
const talk = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `talk-${name}`,
  query: `world=ro0&done=3&noscroll&time=day&wx=sunny&${query}`,
  regions: OVERLAY,
  clock: SPRING,
  ...extra,
});
/** Waits for the answers to be offered (focusing one waits until it is there) before a key is pressed. */
const ANSWERS: Step = { focus: '#talk-root .t-opt[data-v="0"]' };
/** The shop dialog in calm mode up to its typed answer (the first choice right at once). */
const SHOP_TO_TYPE: readonly Step[] = [...TALK, tk('start'), tk('pick', '0')];

/** The roleplay: the dock's Podi button opens the hub, its card starts the Mama Manu scene. */
const HUB = ['.a-bottom [data-action="rphub"]'];
const rpBtn = (a: string, extra = '') => `#pod-overlay [data-rp="${a}"]${extra}`;
const START_RP = [...HUB, rpBtn('start')];
/** Waits for the answers of the step to be offered (in calm mode the scene lands at once). */
const RP_ANSWERS: Step = { focus: '#pod-overlay .rp-opt' };
const rp = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `rp-${name}`,
  query: `world=ro0&done=3&noscroll&time=day&wx=sunny&${query}`,
  regions: OVERLAY,
  clock: SPRING,
  ...extra,
});
/** The accepted answers, step by step (s1 B · s2 B · s3 A · s4 B · s5 C · s6 A). */
const RP_RIGHT: readonly Step[] = ['b', 'b', 'a', 'b', 'c', 'a'].flatMap((k) => [
  RP_ANSWERS,
  { press: k },
]);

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
    wait: 1000,
  }),
  // Slice 4a: the checkpoints at every state and the level test's medal, the marker with Podi at each form, the jump
  // button, and the bridge and journey cards.
  map('done1', 'done=1&time=day&wx=sunny'),
  map('done8-ro-1280', 'done=8&time=day&wx=sunny&lang=ro', { width: 1280 }),
  map('stage-end-1280', 'stage=end&time=dusk&wx=cloudy', { width: 1280 }),
  map('done6-360', 'done=6&time=day&wx=sunny', { width: 360 }),
  // The jump button settles after a scroll (its re-check runs 450 ms after a drawing), so these wait for it.
  map('scroll', 'done=5&time=day&wx=sunny', { scroll: true, wait: 1000 }),
  map('jump', 'done=3&time=day&wx=sunny', { clicks: ['.a-jump.is-on .jump'], wait: 1000 }),
  // The finished lesson's burst and the new planks last one drawing: Podi's next animation redraws without them.
  map('stage-then-poke', 'stage=start&time=day&wx=sunny', {
    clicks: [lab('stage', 'bridge'), '.w-poke'],
    wait: 1000,
  }),
  // Slice 4b: the lesson flow. Sheets (current, locked, done, the level test before and after), the lesson's
  // questions (pick, a miss with Podi's encouragement, two misses, right, a typed answer without its diacritic, the
  // keyboard), the reward screen, and the map after it: the marker's walk, the burst, the new progress.
  { name: 'sheet-current', query: WORLD, clicks: ['#node-l4'], regions: OVERLAY },
  { name: 'sheet-locked', query: WORLD, clicks: ['#node-l6'], regions: OVERLAY },
  { name: 'sheet-done-ro', query: `${WORLD}&lang=ro`, clicks: ['#node-l1'], regions: OVERLAY },
  {
    name: 'sheet-test',
    query: 'world=ro0&done=6&time=day&wx=sunny&noscroll',
    clicks: ['#node-p1'],
    regions: OVERLAY,
  },
  {
    name: 'sheet-test-silver-1280',
    query: 'world=ro0&stage=town&time=day&wx=sunny&noscroll',
    width: 1280,
    clicks: ['#node-p1'],
    regions: OVERLAY,
  },
  {
    name: 'sheet-escape',
    query: WORLD,
    clicks: ['#node-l4', { press: 'Escape' }],
    regions: OVERLAY,
  },
  { name: 'lesson-start', query: WORLD, clicks: ['#node-l4', START], regions: OVERLAY },
  {
    name: 'lesson-pick',
    query: WORLD,
    clicks: ['#node-l4', START, opt('galben')],
    regions: OVERLAY,
  },
  {
    name: 'lesson-miss',
    query: WORLD,
    clicks: ['#node-l4', START, opt('galben'), MAIN_BTN],
    regions: OVERLAY,
  },
  {
    name: 'lesson-miss-pick',
    query: WORLD,
    clicks: ['#node-l4', START, opt('galben'), MAIN_BTN, opt('roșu')],
    regions: OVERLAY,
  },
  {
    name: 'lesson-reveal',
    query: WORLD,
    clicks: ['#node-l4', START, opt('galben'), MAIN_BTN, opt('roșu'), MAIN_BTN],
    regions: OVERLAY,
  },
  {
    name: 'lesson-right',
    query: WORLD,
    clicks: ['#node-l4', START, opt('verde'), MAIN_BTN],
    regions: OVERLAY,
  },
  {
    name: 'lesson-typed-dia',
    query: WORLD,
    clicks: [...L4_RIGHT.slice(0, 8), fill('rosu'), MAIN_BTN],
    regions: OVERLAY,
  },
  {
    name: 'lesson-typed-keys-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [
      ...L4_RIGHT.slice(0, 8),
      fill('ro'),
      '#pod-overlay [data-c="ș"]',
      { press: 'u' },
      { press: 'Enter' },
    ],
    regions: OVERLAY,
  },
  {
    name: 'lesson-keyboard',
    query: WORLD,
    clicks: ['#node-l4', START, { press: '3' }, { press: '1' }],
    regions: OVERLAY,
  },
  { name: 'lesson-done', query: WORLD, clicks: L4_RIGHT, regions: OVERLAY, wait: 1200 },
  {
    name: 'lesson-test-gold',
    query: 'world=ro0&done=6&time=day&wx=sunny&noscroll',
    clicks: P1_GOLD,
    regions: OVERLAY,
    wait: 1200,
  },
  map('lesson-walk', 'done=3&time=day&wx=sunny', {
    clicks: [...L4_RIGHT, MAIN_BTN],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 6000,
  }),
  map('lesson-walk-calm-ro', 'done=3&time=day&wx=sunny&calm&lang=ro', {
    clicks: [...L4_RIGHT, MAIN_BTN],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 1000,
  }),
  map('lesson-replay', 'done=3&time=day&wx=sunny', {
    clicks: [
      '#node-l2',
      START,
      opt('doi'),
      MAIN_BTN,
      MAIN_BTN,
      opt('trei'),
      MAIN_BTN,
      MAIN_BTN,
    ].concat([fill('cinci'), MAIN_BTN, MAIN_BTN, MAIN_BTN]),
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 2000,
  }),
  // Slice 5: the treasures. A chest's wobble, the camera leaning in and the sheet of each kind (words, culture fact,
  // the river chest's dialogue, cosmetics with "wear it"), the chest opening once its sheet closes and the next chest
  // of the region appearing, a found chest pressed again, calm mode, the rail at 1280 px.
  map('spot-open', 'done=3&time=day&wx=sunny', {
    clicks: ['#spot-bakery'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-opened', 'done=3&time=day&wx=sunny', {
    clicks: ['#spot-bakery', '#pod-overlay .sheet-foot .btn'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-calm', 'done=3&time=day&wx=sunny&calm', {
    clicks: ['#spot-bakery'],
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('spot-again-ro', 'done=3&time=day&wx=sunny&lang=ro', {
    clicks: [
      '#spot-bakery',
      '#pod-overlay .sheet-foot .btn',
      '#spot-bakery',
      { press: 'Escape' },
      '#spot-well',
    ],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-wear', 'done=3&time=day&wx=sunny', {
    clicks: [
      '#spot-hives',
      '#pod-overlay .sheet-foot .btn',
      '#spot-crow',
      '#pod-overlay [data-action="wear"]',
    ],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-river', 'done=6&time=day&wx=sunny', {
    clicks: ['#spot-boat'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-town-1280', 'stage=end&time=day&wx=sunny', {
    width: 1280,
    clicks: ['#spot-fountain'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  // Slice 6: Podi's growth and travel. The Design Lab's forms, evolution replays and "replay the move"; a lesson that
  // makes Podi grow (the evolution sheet first, then the walk in the new form; calm: at once and still); the winged
  // form flying to the next lesson, and its victory lap once every lesson is done.
  map('lab-dstage-winged', 'done=3&time=day&wx=sunny', { clicks: [lab('dstage', '5')] }),
  map('lab-dstage-egg-1280', 'done=3&time=day&wx=sunny', {
    width: 1280,
    clicks: [lab('dstage', '0', true)],
  }),
  map('lab-evoplay-hatch', 'done=3&time=day&wx=sunny', {
    clicks: [lab('evoplay', '3')],
    wait: 1000,
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('lab-evoplay-closed', 'done=3&time=day&wx=sunny', {
    clicks: [lab('evoplay', '5'), EVO_CLOSE],
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('lesson-evolve', 'done=4&time=day&wx=sunny', {
    clicks: [...L5_RIGHT, MAIN_BTN],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 2200,
  }),
  map('lesson-evolve-walk', 'done=4&time=day&wx=sunny', {
    clicks: [...L5_RIGHT, MAIN_BTN, EVO_CLOSE],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 6000,
  }),
  map('lesson-evolve-calm', 'done=4&time=day&wx=sunny&calm', {
    clicks: [...L5_RIGHT, MAIN_BTN],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 1000,
  }),
  map('lesson-fly', 'done=7&time=day&wx=sunny', {
    clicks: [...L7_RIGHT, MAIN_BTN],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 7000,
  }),
  map('lab-dmove-fly', 'done=7&time=day&wx=sunny', {
    clicks: ['#dmove-m'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 7000,
  }),
  map('lab-dmove-lap', 'done=9&time=day&wx=sunny', {
    clicks: ['#dmove-m'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 9000,
  }),
  // Slice 7: the bridge cinematic. From the Design Lab with and without motion (the zoom onto the learner, the first
  // shot, the end with Continue), skipped, at night in the snow in Romanian at 1280 px, and as the milestone of the
  // level test: the walk, then the cinematic, then Podi's waiting evolution once it closes.
  map('cine-lab-calm', 'done=3&time=day&wx=sunny&calm', {
    clicks: ['#cine-play-m'],
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('cine-lab-skip', 'done=3&time=day&wx=sunny', {
    clicks: ['#cine-play-m', '#pod-overlay .w-cine-skip'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 1000,
  }),
  map('cine-lab-shot-a', 'done=3&time=day&wx=sunny', {
    clicks: ['#cine-play-m'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 3000,
  }),
  map('cine-lab-end', 'done=3&time=dusk&wx=rain&season=autumn', {
    clicks: ['#cine-play-m'],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 13000,
  }),
  map('cine-lab-continue', 'done=3&time=day&wx=sunny&calm', {
    clicks: ['#cine-play-m', '#pod-overlay .w-cine-continue'],
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('cine-night-snow-ro-1280', 'stage=end&time=night&wx=snow&season=winter&lang=ro&calm', {
    width: 1280,
    clicks: ['#cine-play'],
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('cine-milestone', 'done=6&time=day&wx=sunny', {
    clicks: [...P1_GOLD, MAIN_BTN],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 8000,
  }),
  map('cine-milestone-evolve', 'done=6&time=day&wx=sunny&calm', {
    clicks: [...P1_GOLD, MAIN_BTN, '#pod-overlay .w-cine-continue'],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 1500,
  }),
  // Slice 8: the avatar studio. Opened from Podi's greeting and from the Profile tab; each tab and its choices (a
  // locked cosmetic only says so; a found one can be chosen); the name field, which the page shows from its next
  // drawing on; closing with Ready and Escape; Romanian, desktop and calm mode.
  { name: 'studio-open', query: WORLD, clicks: ['#studio-open'], regions: STUDIO },
  {
    name: 'studio-look',
    query: WORLD,
    clicks: ['#studio-open', av('hair', 'curly'), av('hairC', '3'), av('skin', '4')],
    regions: STUDIO,
  },
  {
    name: 'studio-clothes-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [
      '#studio-open',
      studioBtn('stab', 'clothes'),
      av('top', 'tee'),
      av('topC', '3'),
      av('bottom', 'skirt'),
    ],
    regions: STUDIO,
  },
  {
    name: 'studio-extras',
    query: WORLD,
    clicks: [
      '#studio-open',
      studioBtn('stab', 'extras'),
      av('hat', 'cap'),
      av('eyes', 'glasses'),
      av('extra', 'scarf'),
    ],
    regions: STUDIO,
  },
  {
    name: 'studio-locked',
    query: WORLD,
    clicks: ['#studio-open', studioBtn('stab', 'extras'), { force: av('hat', 'strawhat') }],
    regions: STUDIO,
  },
  map('studio-found', 'done=3&time=day&wx=sunny', {
    clicks: [
      '#spot-hives',
      '#pod-overlay .sheet-foot .btn',
      '#spot-crow',
      '#pod-overlay .sheet-head .icon-btn',
      '#studio-open',
      studioBtn('stab', 'extras'),
      av('hat', 'strawhat'),
    ],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  {
    name: 'studio-about',
    query: WORLD,
    clicks: [
      '#studio-open',
      studioBtn('stab', 'about'),
      studioBtn('age', 'adult'),
      studioBtn('job', 'doctor'),
    ],
    regions: STUDIO,
  },
  {
    name: 'studio-about-kid-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [
      '#studio-open',
      studioBtn('stab', 'about'),
      studioBtn('job', 'police'),
      studioBtn('age', 'kid'),
    ],
    regions: STUDIO,
  },
  {
    name: 'studio-name',
    query: WORLD,
    clicks: ['#studio-open', { fill: ['#w-name', ' <Ana>   Maria '] }],
    regions: STUDIO,
  },
  {
    name: 'studio-name-drawn',
    query: WORLD,
    clicks: [
      '#studio-open',
      { fill: ['#w-name', ' <Ana>   Maria '] },
      studioBtn('stab', 'clothes'),
    ],
    regions: STUDIO,
  },
  {
    name: 'studio-name-ready',
    query: WORLD,
    clicks: ['#studio-open', { fill: ['#w-name', 'Ana'] }, '#pod-overlay .w-studio-done'],
    regions: STUDIO,
  },
  {
    name: 'studio-name-empty',
    query: WORLD,
    clicks: ['#studio-open', { fill: ['#w-name', '   '] }, av('hair', 'bun'), { press: 'Escape' }],
    regions: STUDIO,
  },
  {
    name: 'studio-profile-escape',
    query: WORLD,
    clicks: [
      tab('profile'),
      '#studio-open-2',
      studioBtn('stab', 'about'),
      studioBtn('job', 'builder'),
      { press: 'Escape' },
    ],
    regions: SHELL,
  },
  {
    name: 'studio-tab-kept',
    query: WORLD,
    clicks: ['#studio-open', studioBtn('stab', 'extras'), { press: 'Escape' }, '#studio-open'],
    regions: STUDIO,
  },
  {
    name: 'studio-1280',
    query: `${WORLD}&time=night`,
    width: 1280,
    clicks: ['#studio-open', studioBtn('stab', 'clothes'), av('bottom', 'shorts')],
    regions: STUDIO,
  },
  {
    name: 'studio-calm-360',
    query: `${WORLD}&calm`,
    width: 360,
    clicks: ['#studio-open', av('hair', 'braids')],
    regions: STUDIO,
  },
  // Slice 9: the sound and animation settings. Opened from the header's gear and the Design Lab's sound row; sound
  // turned on (inside the click), muted, unmuted and off; the volumes from the keyboard, kept by the next drawing; the
  // three animation modes (Rich also restores the full detail), whose change draws the page again when the sheet
  // closes; what plays now (night snow, the camp); a returning learner's saved settings; Romanian and desktop.
  audio('open', 'time=day&wx=sunny', { clicks: ['#sound-btn'] }),
  audio('open-ro', 'time=day&wx=sunny&lang=ro', { clicks: ['#sound-btn'] }),
  audio('on', 'time=day&wx=sunny', { clicks: AUDIO_ON, wait: 300 }),
  audio('on-ro', 'time=dusk&wx=rain&lang=ro', { clicks: AUDIO_ON, wait: 300 }),
  audio('mute', 'time=day&wx=sunny', { clicks: [...AUDIO_ON, '#audio-mute'], wait: 300 }),
  audio('unmute', 'time=day&wx=sunny', {
    clicks: [...AUDIO_ON, '#audio-mute', '#audio-mute'],
    wait: 300,
  }),
  audio('off', 'time=day&wx=sunny', {
    clicks: [...AUDIO_ON, '#audio-off'],
    wait: 300,
    engines: ['chromium'],
  }),
  audio('on-escape', 'time=day&wx=sunny', {
    clicks: [...AUDIO_ON, { press: 'Escape' }],
    wait: 300,
  }),
  audio('volume', 'time=day&wx=sunny', {
    clicks: [
      '#sound-btn',
      { focus: '#vol-music' },
      { press: 'ArrowLeft' },
      { press: 'ArrowLeft' },
      { focus: '#vol-effects' },
      { press: 'End' },
    ],
  }),
  audio('volume-kept', 'time=day&wx=sunny', {
    clicks: [...AUDIO_ON, { focus: '#vol-ambience' }, { press: 'Home' }, '#audio-mute'],
    wait: 300,
  }),
  audio('motion-calm', 'time=day&wx=sunny', { clicks: ['#sound-btn', '#mo-calm'] }),
  audio('motion-rich-lite', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', '#mo-rich'],
    storage: { [DETAIL_KEY]: 'lite' },
  }),
  audio('motion-auto-saved', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', '#mo-auto'],
    storage: { [MOTION_KEY]: 'calm' },
  }),
  audio('motion-close', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', '#mo-calm', { press: 'Escape' }],
    regions: [...AUDIO, ...MAP_CARD],
  }),
  audio('lab', 'time=day&wx=sunny', { clicks: ['#audio-lab-m'] }),
  audio('lab-escape', 'time=day&wx=sunny', {
    clicks: ['#audio-lab-m', '#audio-on', { press: 'Escape' }],
    wait: 300,
  }),
  audio('lab-1280', 'time=night&wx=sunny', {
    width: 1280,
    clicks: ['#audio-lab', ...AUDIO_ON.slice(1)],
    wait: 300,
  }),
  audio('side-1280', 'time=day&wx=fog', {
    width: 1280,
    clicks: ['#sound-btn-d', '#audio-on'],
    wait: 300,
  }),
  audio('returning', 'time=day&wx=sunny', {
    clicks: ['#sound-btn'],
    storage: {
      [OPTIN_KEY]: '1',
      [AUDIO_KEY]: JSON.stringify({ version: 1, muted: true, volumes: { music: 0.2, voice: 0 } }),
    },
    wait: 300,
  }),
  audio('returning-twice', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', '#sound-btn'],
    storage: { [OPTIN_KEY]: '1' },
    wait: 300,
    engines: ['chromium'],
  }),
  audio('returning-lab', 'time=day&wx=sunny', {
    clicks: ['#audio-lab-m'],
    storage: { [OPTIN_KEY]: '1' },
    wait: 300,
  }),
  audio('saved-volumes', 'time=day&wx=sunny', {
    clicks: ['#sound-btn'],
    storage: {
      [AUDIO_KEY]: JSON.stringify({
        version: 1,
        muted: false,
        volumes: { music: 0.1, effects: 2 },
      }),
    },
  }),
  audio('now-night-snow', 'time=night&wx=snow&season=winter', { clicks: AUDIO_ON, wait: 300 }),
  audio('now-camp', 'time=dusk&wx=wind&season=autumn', {
    clicks: [tab('opps'), ...AUDIO_ON],
    regions: SHELL,
    wait: 300,
  }),
  audio('calm-360', 'time=day&wx=sunny&calm', { width: 360, clicks: AUDIO_ON, wait: 300 }),
  // Slice 10a: Talk with Podi. The setup (audiences, situations, the Hungarian help), each kind of step (choices with
  // a miss, typed answers right, without diacritics, missed twice, the hint), the end, the language switched inside,
  // Escape and reopening (the conversation is kept), with motion, in Romanian and at 1280 px.
  talk('setup', '', { clicks: TALK }),
  talk('setup-ro-1280', 'lang=ro', {
    clicks: ['.a-sidenav [data-action="tab"][data-v="practice"]', '[data-action="talk"]'],
    width: 1280,
  }),
  talk('setup-kid', '', {
    clicks: [...TALK, tk('age', 'adult'), tk('scen', 'police'), tk('age', 'kid')],
  }),
  talk('setup-adult-police', '', {
    clicks: [...TALK, tk('age', 'adult'), tk('scen', 'police'), tk('hu')],
  }),
  talk('chat-calm', 'calm', { clicks: [...TALK, tk('start')], wait: 300 }),
  talk('chat-motion', '', { clicks: [...TALK, tk('start')], wait: 4500 }),
  talk('choice-miss', 'calm', { clicks: [...TALK, tk('start'), tk('pick', '1')], wait: 300 }),
  talk('choice-keys', 'calm', {
    clicks: [
      ...TALK,
      tk('start'),
      ANSWERS,
      { press: '3' },
      { focus: '#talk-root .t-opt.is-wrong' },
      { press: '1' },
    ],
    wait: 300,
  }),
  talk('type-right', 'calm', {
    clicks: [
      ...SHOP_TO_TYPE,
      { fill: ['#t-in', 'Aș vrea și o pâine, vă rog.'] },
      { press: 'Enter' },
    ],
    wait: 300,
  }),
  talk('type-no-dia', 'calm', {
    clicks: [...SHOP_TO_TYPE, { fill: ['#t-in', 'as vrea o paine'] }, tk('send')],
    wait: 300,
  }),
  talk('type-missed', 'calm', {
    clicks: [
      ...SHOP_TO_TYPE,
      { fill: ['#t-in', 'vreau'] },
      { press: 'Enter' },
      { fill: ['#t-in', 'pâine'] },
      { press: 'Enter' },
    ],
    wait: 300,
  }),
  talk('type-hint-dia', 'calm', {
    clicks: [
      ...SHOP_TO_TYPE,
      { fill: ['#t-in', 'Aș vrea'] },
      tk('hint'),
      '#talk-root [data-t="dia"][data-c="ă"]',
    ],
    wait: 300,
  }),
  talk('done', 'calm', {
    clicks: [
      ...SHOP_TO_TYPE,
      { fill: ['#t-in', 'Aș vrea o pâine'] },
      { press: 'Enter' },
      tk('pick', '1'),
      tk('pick', '0'),
    ],
    wait: 300,
  }),
  talk('lang-inside', 'calm', {
    clicks: [...TALK, tk('lang', 'ro'), tk('start')],
    regions: [...OVERLAY, '.a-main'],
    wait: 300,
  }),
  talk('escape', 'calm', {
    clicks: [...TALK, tk('start'), ANSWERS, { press: 'Escape' }],
    regions: SHELL,
    wait: 300,
  }),
  talk('reopen', 'calm', {
    clicks: [
      ...TALK,
      tk('age', 'teen'),
      tk('start'),
      ANSWERS,
      { press: 'Escape' },
      '[data-action="talk"]',
    ],
    wait: 300,
  }),
  // Slice 10b: the roleplay. The hub (both languages, the neutral brand, desktop), the scene in calm mode (its first
  // question, a wrong answer with its tip, a right one, the whole conversation to its completion card), Escape asking
  // first, help and translation, Talk from the hub, and the address that opens the scene.
  rp('hub', '', { clicks: HUB }),
  rp('hub-ro-neutral', 'lang=ro', { clicks: [...HUB, rpBtn('brand', '[data-v="neutral"]')] }),
  rp('hub-1280', 'calm', { width: 1280, clicks: ['.a-sidenav [data-action="rphub"]'] }),
  rp('first-calm', 'calm', { clicks: [...START_RP, RP_ANSWERS], wait: 300 }),
  rp('wrong-calm', 'calm', {
    clicks: [...START_RP, RP_ANSWERS, { press: 'a' }, RP_ANSWERS],
    wait: 300,
  }),
  rp('right-calm', 'calm', {
    clicks: [...START_RP, RP_ANSWERS, { press: 'b' }, RP_ANSWERS],
    wait: 300,
  }),
  rp('done-calm', 'calm', { clicks: [...START_RP, ...RP_RIGHT], wait: 600 }),
  rp('done-again-ro', 'calm&lang=ro', {
    clicks: [...START_RP, ...RP_RIGHT, rpBtn('tohub')],
    wait: 300,
  }),
  rp('escape-calm', 'calm', { clicks: [...START_RP, RP_ANSWERS, { press: 'Escape' }], wait: 300 }),
  rp('escape-stay-calm', 'calm', {
    clicks: [...START_RP, RP_ANSWERS, { press: 'Escape' }, rpBtn('stay')],
    wait: 300,
  }),
  rp('help-tr-calm', 'calm', {
    clicks: [...START_RP, RP_ANSWERS, rpBtn('help'), rpBtn('tr'), { press: 'c' }, RP_ANSWERS],
    wait: 300,
  }),
  rp('legacy', '', { clicks: [...HUB, rpBtn('legacy')], wait: 300 }),
  rp('deep-link', 'calm&rp=mama-manu', { clicks: [RP_ANSWERS], wait: 300 }),
  rp('close-hub', '', {
    clicks: [...HUB, '#pod-overlay .rp-icbtn[data-action="close"]'],
    regions: SHELL,
  }),
  map('tab-back', 'done=4&time=day&wx=sunny', {
    scroll: true,
    clicks: [tab('practice'), tab('learn')],
    wait: 1000,
  }),
];
