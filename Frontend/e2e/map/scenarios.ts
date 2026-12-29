// The map states with reference snapshots (map-snapshots.spec.ts). Each opens /map?<query>, clicks the selectors in
// order and snapshots the regions (mapSnapshot). The goldens (golden/<name>.txt) were captured from the prototype the
// map was ported from (archived), at 390 × 844, in the
// Europe/Bucharest time zone. The map's weather, season and time of day follow the clock: a scenario with a clock
// fixes it (local time), and may preset the browser's storage (the map's detail setting). After the clicks, a scenario
// may choose an option in a select (selector, value).
//
// The references show the map's estimate of the weather, as the prototype drew it. Since the map shows the real
// weather (D-044), every scenario runs with live=off (MAP_SCENARIOS), which shows that estimate unchanged and asks
// the network and the device for nothing; the real weather has its own tests (map-weather.spec.ts).
export const MAP_TIMEZONE = 'Europe/Bucharest';
/** The day the map last greeted a learner on the device (D-054; src/app/core/domain/saved-progress.ts). */
const GREETED_KEY = 'pod.map.greeted.v1';
/** Playwright's page.clock.setFixedTime(string) parses a naive date-time string (no offset, as every clock below
 * is written) in the test runner process's own time zone, not the browser's emulated one set below. Pinning the
 * process to MAP_TIMEZONE here keeps that parse correct regardless of the host machine or CI runner's default zone
 * (GitHub Actions runners default to UTC, which shifted every fixed clock here by the zone's offset and changed the
 * simulated weather/time of day the goldens were captured against). */
process.env['TZ'] = MAP_TIMEZONE;
/** The nameplates are measured with the bundled web font: a scenario acts once the font has loaded and the plates'
 * re-measure after it (60 ms later) has run, so the order of the two never depends on how fast the page loaded. */
export const FONT_SETTLE_MS = 150;
/** CSS added to every scenario, in both apps, before the page draws: the map's animations are paused. The nameplates
 * are placed around what is drawn on the map at the moment they are measured, and the sails, trees and smoke move, so
 * the placement would depend on how fast the page loaded (in the prototype as much as here). Paused, both apps measure
 * the same picture. */
export const SCENARIO_CSS =
  '.w-mapcard .map, .w-mapcard .map * { animation-play-state: paused !important; }';
/** Differences from the prototype that the owner approved, as [prototype text, port text]: whole sentences of one
 * language. The goldens keep the prototype's wording; the spec applies these to them before comparing, wherever a
 * reference shows them, also where a scenario changes the language inside the page (snapshot text nodes are JSON
 * strings).
 * - 2026-12-22: the Design Lab's description of live weather, which the prototype announced for later and the map now
 *   has (D-044): it says what is read, how the position is used, and names the weather source; and the label of the
 *   place, which promised "no GPS".
 * - 2026-12-22: the settings gear's name (D-047). The gear opens every setting now, the interface's language with
 *   the sound and the animations, so it is named Settings.
 * Podi's spring and autumn lines, where the prototype showed the key itself (2026-12-18), are in no reference since
 * the greeting's line about what Podi is doing was removed (D-054). */
export const APPROVED_TEXT_CHANGES: readonly (readonly [string, string])[] = [
  [
    'Később: városszintű adat, kb. 30 percenként frissítve, hiba esetén szimulált tartalékkal. Ebben a prototípusban nincs hálózati kérés.',
    'A valódi időjárás a készülék helyén (ha megosztod a böngészővel), különben a választott városban, kb. 15 percenként frissítve. A helyedet csak kerekítve, kb. 10 km pontossággal használjuk. Hiba esetén szimulált tartalék. Adatok: Open-Meteo.',
  ],
  [
    'Mai târziu: date la nivel de oraș, actualizate cam la 30 de minute, cu rezervă simulată la erori. În acest prototip nu există cereri în rețea.',
    'Vremea reală din locul în care se află dispozitivul (dacă îl partajezi cu browserul), altfel din orașul ales, actualizată cam la 15 minute. Locația ta este folosită doar rotunjită, cu o precizie de circa 10 km. La erori, rezervă simulată. Date: Open-Meteo.',
  ],
  ['Város – kézi választás, GPS nélkül', 'Hely – a készülék helye vagy egy választott város'],
  ['Oraș – ales manual, fără GPS', 'Loc – locul dispozitivului sau un oraș ales'],
  ['Hang és animációk · hang bekapcsolva', 'Beállítások · hang bekapcsolva'],
  ['Hang és animációk · hang kikapcsolva', 'Beállítások · hang kikapcsolva'],
  ['Hang és animációk · némítva', 'Beállítások · némítva'],
  ['Sunet și animații · sunet pornit', 'Setări · sunet pornit'],
  ['Sunet și animații · sunet oprit', 'Setări · sunet oprit'],
  ['Sunet și animații · fără sunet', 'Setări · fără sunet'],
];
/** The golden as the port should draw it: the prototype's capture with the approved changes. */
export function withApprovedChanges(golden: string): string {
  return APPROVED_TEXT_CHANGES.reduce(
    (text, [from, to]) => text.split(JSON.stringify(from)).join(JSON.stringify(to)),
    golden,
  );
}
/** A scenario scrolls to each control and lets the page settle before it clicks: the prototype redrew inside the click,
 * before its scroll handlers ran, and Angular draws just after it, so a click in the same frame as the scroll would
 * race the jump button's check. */
export const CLICK_SETTLE_MS = 100;
/** A check that no scenario depends on the machine's speed: with MAP_SLOW_MS set, that much real time passes after
 * every step and before the snapshot, as it would on a machine that slow, and every scenario must still match
 * (Frontend/README.md). A scenario that fails it captures a passing state: give it a `pause` step. */
const SLOW_MS = Number(process.env['MAP_SLOW_MS'] ?? 0);
/** The pages whose timers a `pause` step has stopped. */
const paused = new WeakSet<object>();
type Settling = {
  waitForTimeout(ms: number): Promise<void>;
  clock: { runFor(ms: number): Promise<void> };
};
/** Lets the page settle for a time: real time, or the page's own once a `pause` step has stopped its timers (it
 * then draws, and its motion goes on, only as far as they are advanced). What the browser itself delivers (a scroll
 * event) still comes in real time, so a paused page gets a settle of that first. */
export async function settle(page: Settling, ms: number): Promise<void> {
  await page.waitForTimeout(paused.has(page) ? Math.min(ms, CLICK_SETTLE_MS) : ms);
  if (paused.has(page)) await page.clock.runFor(ms);
}
/** The time a scenario waits after its steps. Paused, the page has not drawn its last step yet, so it settles at
 * least once. */
export async function settleAfterSteps(page: Settling, wait = 0): Promise<void> {
  if (paused.has(page)) await settle(page, Math.max(wait, CLICK_SETTLE_MS));
  else if (wait) await page.waitForTimeout(wait);
  if (SLOW_MS) await page.waitForTimeout(SLOW_MS);
}
/**
 * The browser storage a scenario starts with: its own, and the day the device last greeted its learner (D-054).
 * That day is the scenario's own (its clock's, else today's), so the map itself is shown as before the greeting
 * was a pop-up; for a scenario of the greeting it is a day long past.
 */
export function scenarioStorage(scenario: MapScenario): Record<string, string> {
  const today =
    scenario.clock?.slice(0, 10) ??
    new Intl.DateTimeFormat('en-CA', { timeZone: MAP_TIMEZONE }).format(new Date());
  return { [GREETED_KEY]: scenario.greeting ? '2000-01-01' : today, ...scenario.storage };
}
/** Runs a step in a Playwright page (typed loosely, so the capture tool can use it too). */
export async function runStep(
  page: {
    locator(sel: string): {
      first(): {
        scrollIntoViewIfNeeded(): Promise<void>;
        click(options?: { force?: boolean; position?: { x: number; y: number } }): Promise<void>;
        fill(text: string): Promise<void>;
        focus(): Promise<void>;
        waitFor(): Promise<void>;
      };
    };
    keyboard: { press(key: string): Promise<void> };
    waitForTimeout(ms: number): Promise<void>;
    evaluate(fn: () => number): Promise<number>;
    clock: { pauseAt(time: number): Promise<void>; runFor(ms: number): Promise<void> };
  },
  step: Step,
): Promise<void> {
  // The page settles before each step: Angular draws just after a click, the prototype drew inside it.
  await settle(page, CLICK_SETTLE_MS);
  if (typeof step === 'string') {
    const control = page.locator(step).first();
    await control.scrollIntoViewIfNeeded();
    await settle(page, CLICK_SETTLE_MS);
    await control.click();
  } else if ('force' in step) {
    // A control marked aria-disabled still answers a click in the map (a locked cosmetic says how to find it), but
    // Playwright waits for it to be enabled.
    const control = page.locator(step.force).first();
    await control.scrollIntoViewIfNeeded();
    await settle(page, CLICK_SETTLE_MS);
    await control.click({ force: true });
  } else if ('click' in step) {
    const [selector, x, y] = step.click;
    await page.locator(selector).first().click({ position: { x, y } });
  } else if ('fill' in step) await page.locator(step.fill[0]).first().fill(step.fill[1]);
  else if ('focus' in step) await page.locator(step.focus).first().focus();
  else if ('wait' in step) await settle(page, step.wait);
  else if ('pause' in step) {
    // Angular draws on the page's timers, so what the steps before led to must be drawn before they stop. The page's
    // date is fixed (the spec fixes it for every scenario that pauses), so pausing at it moves nothing.
    await page.locator(step.pause).first().waitFor();
    await page.clock.pauseAt(await page.evaluate(() => Date.now()));
    paused.add(page);
  } else await page.keyboard.press(step.press);
  if (SLOW_MS) await page.waitForTimeout(SLOW_MS);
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
/** A scenario step: a click on a selector (forced on an aria-disabled control; at a point of it, for a backdrop
 * whose middle a dialog covers), text typed into a field, focus moved
 * to a control (a slider, then moved with the arrow keys), a key pressed, or a wait for motion to end.
 *
 * A state that lasts only a moment (a toast, Podi's cheer, the camera's return, a cinematic's shot) is gone by the
 * time a slow machine takes the snapshot. A scenario that captures one has a `pause` step before the step that
 * starts it: once its selector is shown, the page's timers stop (Playwright's clock), and from then on every wait of
 * the scenario, between its steps and after them, advances them by exactly that time instead of letting real time
 * pass. The snapshot is then taken at the same moment of the page's own time however fast the machine runs. */
export type Step =
  | string
  | Readonly<{ force: string }>
  | Readonly<{ click: readonly [selector: string, x: number, y: number] }>
  | Readonly<{ fill: readonly [string, string] }>
  | Readonly<{ focus: string }>
  | Readonly<{ press: string }>
  | Readonly<{ wait: number }>
  | Readonly<{ pause: string }>;
export type MapScenario = Readonly<{
  name: string;
  query: string;
  clicks?: readonly Step[];
  /** Extra time before the snapshot, for motion that ends later (a count-up, the marker's walk); the page's own time
   * once a step has paused its timers. */
  wait?: number;
  select?: readonly [string, string];
  regions: readonly string[];
  width?: number;
  clock?: string;
  storage?: Readonly<Record<string, string>>;
  /** The device asks for reduced motion. */
  reducedMotion?: boolean;
  /** A content pack for the chapters' teaching pages, set as window.POD_CONTENT_PACK before the page loads. */
  pack?: unknown;
  /** The day's first entry (D-054): Podi's greeting opens over the map. Every other scenario starts on the map. */
  greeting?: boolean;
  /** Only in these engines (Playwright's WebKit on Windows has no Web Audio, so sound never turns on there). */
  engines?: readonly ('chromium' | 'webkit')[];
  /** After a moment captured with the timers paused: they advance `run` ms more, past its end, and the regions must
   * then equal the reference with `changes` made ([reference text, final text]); `focused` then has focus. */
  ends?: Readonly<{
    run: number;
    changes: readonly (readonly [string, string])[];
    focused?: string;
  }>;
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
 * button; the journey, Surprises and Design Lab cards (below the map; the desktop rail is a region still, and the
 * references record that nothing is there, D-060); the bridge's
 * planks, a meter in the header since its card left the Learn tab (D-055). Podi's greeting is no longer a card
 * above the map (D-054): the hello-* scenarios show its pop-up. */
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
  '@.a-main .w-below',
  '.a-top .chip-bridge',
  '.a-main .w-below .w-journey',
  '.a-main .w-below .w-surprises',
  '.a-main .w-below .w-lab',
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
/** Podi's greeting: the pop-up, the header behind it, the toast and where focus is (classic map, a spring day). */
const HELLO = ['#pod-overlay', '@:focus', '.a-top', '.pod-toast'];
const hello = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `hello-${name}`,
  query: `world=ro0&${query}&noscroll`,
  regions: HELLO,
  clock: SPRING,
  greeting: true,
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
/** A section of the Social tab, in its bar (D-068). */
const social = (v: string) => `.a-main [data-action="social"][data-v="${v}"]`;
/** A Design Lab control, below the map at every width (the desktop rail went with the side rail, D-060). */
const lab = (action: string, v: string) =>
  `.a-main .w-below [data-action="${action}"][data-v="${v}"]`;
/** A click whose passing effect the scenario captures (a toast, Podi's cheer, an emote, a region arriving, the camera's
 * return): the page's timers are paused before it, see Step. */
const held = (selector: string): readonly Step[] => [{ pause: selector }, selector];

/** The avatar studio: the overlay, the header behind it, the toast and the Profile tab's card (the character behind). */
const STUDIO = ['#pod-overlay', '.a-top', '.pod-toast', '.a-main .w-profile-char'];
/** The studio's door is the Profile tab's "Edit your character" (the greeting's button went with its card, D-054). */
const STUDIO_BTN = '#studio-open-2';
const OPEN_STUDIO: readonly Step[] = [tab('social'), STUDIO_BTN];
const studioBtn = (action: string, v: string) =>
  `#pod-overlay [data-action="${action}"][data-v="${v}"]`;
const av = (k: string, v: string) =>
  `#pod-overlay [data-action="av"][data-k="${k}"][data-v="${v}"]`;

/** The sound and animation settings: the overlay, the header with its gear, the toast and the Design Lab card (its
 * sound row). The side rail and the desktop rail are regions still: the references record that nothing is there
 * (D-060). */
const AUDIO = [
  '#pod-overlay',
  '.a-top',
  '.a-side',
  '.pod-toast',
  '.a-main .w-below .w-lab',
  '.a-rail .w-lab',
];
/** The gear opens the settings, and their one "Sounds" switch turns sound on (D-063). */
const AUDIO_ON = ['#sound-btn', '#audio-toggle'];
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

/**
 * "Talk with Podi": opened from the Practice tab's card, which only the internal tool shows (?lab): learners have
 * no entry to it, and the conversation is kept for later.
 */
const TALK = [tab('practice'), '[data-action="talk"]'];
const tk = (t: string, v?: string) =>
  `#talk-root [data-t="${t}"]${v === undefined ? '' : `[data-v="${v}"]`}`;
/** A Talk scenario: the overlay, the header behind it and the toast. Calm unless said: Podi's lines come at once. */
const talk = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `talk-${name}`,
  query: `world=ro0&done=3&noscroll&time=day&wx=sunny&lab&${query}`,
  regions: OVERLAY,
  clock: SPRING,
  ...extra,
});
/** Waits for the answers to be offered (focusing one waits until it is there) before a key is pressed. */
const ANSWERS: Step = { focus: '#talk-root .t-opt[data-v="0"]' };
/** The shop dialog in calm mode up to its typed answer (the first choice right at once). */
const SHOP_TO_TYPE: readonly Step[] = [...TALK, tk('start'), tk('pick', '0')];

/** The roleplay: its card in the Practice tab opens the hub (the dock's Podi button did, until D-061), and the hub's
 * card starts the Mama Manu scene. */
const HUB = [tab('practice'), '.a-main [data-action="rphub"]'];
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

const CLASSIC_SCENARIOS: readonly MapScenario[] = [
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
      '.a-main .a-level',
      '.a-main .a-today',
      '.a-main .a-note',
    ],
  },
  { name: 'tab-practice', query: WORLD, clicks: [tab('practice')], regions: SHELL },
  { name: 'tab-practice-ro', query: `${WORLD}&lang=ro`, clicks: [tab('practice')], regions: SHELL },
  // Podi's tab (D-061): the preview of Podi's story, its two buttons unavailable.
  // Podi's item answers the press with a wiggle that lasts 900 ms: the state is captured once it is over.
  { name: 'tab-podi', query: WORLD, clicks: [tab('podi')], regions: SHELL, wait: 1000 },
  {
    name: 'tab-podi-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [tab('podi')],
    regions: SHELL,
    wait: 1000,
  },
  { name: 'tab-opps', query: WORLD, clicks: [tab('opps')], regions: SHELL },
  { name: 'tab-profile', query: WORLD, clicks: [tab('social')], regions: SHELL },
  { name: 'tab-profile-ro', query: `${WORLD}&lang=ro`, clicks: [tab('social')], regions: SHELL },
  {
    name: 'tab-profile-1280',
    query: WORLD,
    width: 1280,
    clicks: [tab('social')],
    regions: SHELL,
  },
  // The Social tab's other sections (D-068): each a preview of what is to come.
  { name: 'social-chat', query: WORLD, clicks: [tab('social'), social('chat')], regions: SHELL },
  {
    name: 'social-ranking',
    query: WORLD,
    clicks: [tab('social'), social('ranking')],
    regions: SHELL,
  },
  {
    name: 'social-ranking-total-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [tab('social'), social('ranking'), '#rank-total'],
    regions: SHELL,
  },
  { name: 'social-teams', query: WORLD, clicks: [tab('social'), social('teams')], regions: SHELL },
  {
    name: 'social-class-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [tab('social'), social('class')],
    regions: SHELL,
  },
  {
    name: 'social-back',
    query: WORLD,
    clicks: [tab('social'), social('teams'), social('profile')],
    regions: SHELL,
  },
  {
    name: 'profile-done0',
    query: 'world=ro0&done=0&noscroll',
    clicks: [tab('social')],
    regions: SHELL,
  },
  {
    name: 'profile-done9-calm',
    query: 'world=ro0&done=9&calm&noscroll',
    clicks: [tab('social')],
    regions: SHELL,
  },
  {
    name: 'profile-stage-town',
    query: 'world=ro0&stage=town&noscroll',
    clicks: [tab('social')],
    regions: SHELL,
  },
  {
    name: 'act-enter',
    query: '',
    clicks: ['[data-action="enter"]', tab('social')],
    regions: SHELL,
  },
  {
    name: 'act-worlds',
    query: WORLD,
    clicks: [tab('social'), '[data-action="worlds"]'],
    regions: ['.w-worlds'],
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
  // Podi's greeting (D-054): the pop-up the day's first entry opens over the map. Podi answers each press with the
  // next animation; "Start the lesson" opens the next lesson's sheet and the close button, a press outside it and
  // Escape close it; no start button once every lesson is done; Romanian, the small phone, desktop and calm mode.
  hello('open', 'done=3&time=day&wx=sunny'),
  hello('open-ro-night', 'done=5&time=night&wx=snow&lang=ro'),
  hello('poke', 'done=3&time=day&wx=sunny', { clicks: ['.w-poke'] }),
  hello('poke-3', 'done=3&time=dusk&wx=rain', { clicks: ['.w-poke', '.w-poke', '.w-poke'] }),
  hello('start', 'done=3&time=day&wx=sunny', { clicks: ['#hello-start'] }),
  hello('close', 'done=3&time=day&wx=sunny', { clicks: ['#pod-overlay .w-hellopop-x'] }),
  hello('outside', 'done=3&time=day&wx=sunny', {
    clicks: [{ click: ['#pod-overlay .pod-backdrop', 12, 12] }],
  }),
  hello('escape', 'done=3&time=day&wx=sunny', { clicks: [{ press: 'Escape' }] }),
  hello('done9-ro', 'done=9&time=day&wx=sunny&lang=ro'),
  hello('320', 'done=3&time=day&wx=sunny', { width: 320 }),
  hello('1280', 'done=3&time=dusk&wx=cloudy', { width: 1280 }),
  hello('calm-360', 'done=3&time=day&wx=sunny&calm', { width: 360 }),
  map('react-mill', 'done=3&time=day&wx=sunny', {
    clicks: held('[data-action="react"][data-id="mill"]'),
  }),
  map('react-cat', 'done=7&time=day&wx=sunny&season=summer', {
    clicks: held('[data-action="react"][data-id="cat"]'),
  }),
  map('lab-time-night', 'done=3&time=day&wx=sunny', { clicks: [lab('time', 'night')] }),
  map('lab-time-auto', 'done=3&time=day&wx=sunny', { clicks: [lab('time', 'auto')] }),
  map('lab-weather', 'done=3&time=day', {
    width: 1280,
    clicks: [
      lab('wxmode', 'manual'),
      lab('wxcond', 'snow'),
      lab('season', 'winter'),
      lab('festive', 'on'),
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
    clicks: held(lab('stage', 'town')),
  }),
  map('lab-stage-steps', 'stage=start&time=dusk&wx=cloudy', {
    clicks: [...held(lab('stage', 'today')), lab('stage', 'bridge')],
  }),
  map('lab-stage-calm', 'stage=start&time=day&wx=sunny&calm', {
    clicks: held(lab('stage', 'end')),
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
  // The finished lesson's burst and the new planks last one drawing: the next one shows the map without them. The
  // Design Lab's detail button, pressed for the detail the map already has, draws the map again and changes nothing
  // (Podi's next animation did, while the greeting was a card on the tab).
  map('stage-then-redraw', 'stage=start&time=day&wx=sunny', {
    clicks: [...held(lab('stage', 'bridge')), lab('detail', 'rich')],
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
    clicks: held('#spot-bakery'),
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-opened', 'done=3&time=day&wx=sunny', {
    clicks: ['#spot-bakery', ...held('#pod-overlay .sheet-foot .btn')],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-calm', 'done=3&time=day&wx=sunny&calm', {
    clicks: held('#spot-bakery'),
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  map('spot-again-ro', 'done=3&time=day&wx=sunny&lang=ro', {
    clicks: [
      '#spot-bakery',
      '#pod-overlay .sheet-foot .btn',
      '#spot-bakery',
      // Paused before the found chest's sheet closes: the camera's return from it (1400 ms) ends 1200 ms after the
      // next chest is pressed, and Podi's cheer for that one 1560 ms after it.
      { pause: '#pod-overlay .sheet-foot .btn' },
      { press: 'Escape' },
      '#spot-well',
    ],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 1400,
  }),
  map('spot-wear', 'done=3&time=day&wx=sunny', {
    clicks: [
      '#spot-hives',
      '#pod-overlay .sheet-foot .btn',
      '#spot-crow',
      ...held('#pod-overlay [data-action="wear"]'),
    ],
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-river', 'done=6&time=day&wx=sunny', {
    clicks: held('#spot-boat'),
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  map('spot-town-1280', 'stage=end&time=day&wx=sunny', {
    width: 1280,
    clicks: held('#spot-fountain'),
    regions: [...MAP_CARD, '#pod-overlay'],
    wait: 600,
  }),
  // Slice 6: Podi's growth and travel. The Design Lab's forms, evolution replays and "replay the move"; a lesson that
  // makes Podi grow (the evolution sheet first, then the walk in the new form; calm: at once and still); the winged
  // form flying to the next lesson, and its victory lap once every lesson is done.
  map('lab-dstage-winged', 'done=3&time=day&wx=sunny', { clicks: held(lab('dstage', '5')) }),
  map('lab-dstage-egg-1280', 'done=3&time=day&wx=sunny', {
    width: 1280,
    clicks: [lab('dstage', '0')],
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
  // Skipped: the map eases back from the zoom for 1400 ms (is-returning). Captured 1000 ms into it, then the return
  // ends at rest.
  map('cine-lab-skip', 'done=3&time=day&wx=sunny', {
    clicks: ['#cine-play-m', ...held('#pod-overlay .w-cine-skip')],
    wait: 1000,
    regions: [...MAP_CARD, '#pod-overlay'],
    ends: { run: 1000, changes: [['class="is-returning map"', 'class="map"']] },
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
    clicks: ['#cine-play-m'],
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  // After the test's reward screen closes the walk ends and the cinematic opens (4.5 s later) on its first shot, which
  // holds for 8.6 s. Captured 3.5 s into it (8 s after the click), then it ends on its second shot with Continue
  // focused (10.4 s after it opens).
  map('cine-milestone', 'done=6&time=day&wx=sunny', {
    clicks: [...P1_GOLD, MAIN_BTN, { pause: '#pod-overlay .w-cine' }],
    wait: 3500,
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    ends: {
      run: 15000,
      changes: [
        ['class="is-book w-cine"', 'class="is-book is-end w-cine"'],
        ['data-shot="a"', 'data-shot="b"'],
      ],
      focused: '#pod-overlay .w-cine-continue',
    },
  }),
  map('cine-milestone-evolve', 'done=6&time=day&wx=sunny&calm', {
    clicks: [...P1_GOLD, MAIN_BTN, '#pod-overlay .w-cine-continue'],
    regions: [...MAP_CARD, '.a-top', '#pod-overlay'],
    wait: 1500,
  }),
  // Slice 8: the avatar studio. Opened from the Profile tab (the greeting's button is gone, D-054); each tab and its choices (a
  // locked cosmetic only says so; a found one can be chosen); the name field, which the page shows from its next
  // drawing on; closing with Ready and Escape; Romanian, desktop and calm mode.
  { name: 'studio-open', query: WORLD, clicks: OPEN_STUDIO, regions: STUDIO },
  {
    name: 'studio-look',
    query: WORLD,
    clicks: [...OPEN_STUDIO, av('hair', 'curly'), av('hairC', '3'), av('skin', '4')],
    regions: STUDIO,
  },
  {
    name: 'studio-clothes-ro',
    query: `${WORLD}&lang=ro`,
    clicks: [
      ...OPEN_STUDIO,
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
      ...OPEN_STUDIO,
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
    clicks: [
      ...OPEN_STUDIO,
      studioBtn('stab', 'extras'),
      { pause: av('hat', 'strawhat') },
      { force: av('hat', 'strawhat') },
    ],
    regions: STUDIO,
  },
  map('studio-found', 'done=3&time=day&wx=sunny', {
    clicks: [
      '#spot-hives',
      '#pod-overlay .sheet-foot .btn',
      '#spot-crow',
      '#pod-overlay .sheet-head .icon-btn',
      ...OPEN_STUDIO,
      studioBtn('stab', 'extras'),
      av('hat', 'strawhat'),
    ],
    regions: STUDIO,
    wait: 600,
  }),
  {
    name: 'studio-name',
    query: WORLD,
    clicks: [...OPEN_STUDIO, { fill: ['#w-name', ' <Ana>   Maria '] }],
    regions: STUDIO,
  },
  {
    name: 'studio-name-drawn',
    query: WORLD,
    clicks: [
      ...OPEN_STUDIO,
      { fill: ['#w-name', ' <Ana>   Maria '] },
      studioBtn('stab', 'clothes'),
    ],
    regions: STUDIO,
  },
  {
    name: 'studio-name-ready',
    query: WORLD,
    clicks: [...OPEN_STUDIO, { fill: ['#w-name', 'Ana'] }, '#pod-overlay .w-studio-done'],
    regions: STUDIO,
  },
  {
    name: 'studio-name-empty',
    query: WORLD,
    clicks: [...OPEN_STUDIO, { fill: ['#w-name', '   '] }, av('hair', 'bun'), { press: 'Escape' }],
    regions: STUDIO,
  },
  {
    name: 'studio-profile-escape',
    query: WORLD,
    clicks: [
      tab('social'),
      '#studio-open-2',
      studioBtn('stab', 'clothes'),
      av('top', 'tee'),
      { press: 'Escape' },
    ],
    regions: SHELL,
  },
  {
    name: 'studio-tab-kept',
    query: WORLD,
    clicks: [...OPEN_STUDIO, studioBtn('stab', 'extras'), { press: 'Escape' }, STUDIO_BTN],
    regions: STUDIO,
  },
  {
    name: 'studio-1280',
    query: `${WORLD}&time=night`,
    width: 1280,
    clicks: [...OPEN_STUDIO, studioBtn('stab', 'clothes'), av('bottom', 'shorts')],
    regions: STUDIO,
  },
  {
    name: 'studio-calm-360',
    query: `${WORLD}&calm`,
    width: 360,
    clicks: [...OPEN_STUDIO, av('hair', 'braids')],
    regions: STUDIO,
  },
  // Slice 9: the sound and animation settings. Opened from the header's gear and the Design Lab's sound row; sound
  // turned on (inside the click) and off by the one "Sounds" switch (D-063), which also ends a mute saved before it
  // existed; the volumes, shown while sound is on, from the keyboard, kept when sound is turned off and on again; the
  // three animation modes (Rich also restores the full detail), whose change draws the page again when the sheet
  // closes; what plays now (night snow, the camp); a returning learner's saved settings; Romanian and desktop.
  audio('open', 'time=day&wx=sunny', { clicks: ['#sound-btn'] }),
  audio('open-ro', 'time=day&wx=sunny&lang=ro', { clicks: ['#sound-btn'] }),
  audio('on', 'time=day&wx=sunny', { clicks: AUDIO_ON, wait: 300 }),
  audio('on-ro', 'time=dusk&wx=rain&lang=ro', { clicks: AUDIO_ON, wait: 300 }),
  // A returning learner whose sound was muted: the first press on the gear resumes the sound, the second opens the
  // settings, and the switch (shown off) ends the mute.
  audio('unmute', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', '#sound-btn', '#audio-toggle'],
    storage: {
      [OPTIN_KEY]: '1',
      [AUDIO_KEY]: JSON.stringify({ version: 1, muted: true, volumes: { music: 0.2, voice: 0 } }),
    },
    wait: 300,
    engines: ['chromium'],
  }),
  audio('off', 'time=day&wx=sunny', {
    clicks: [...AUDIO_ON, '#audio-toggle'],
    wait: 300,
    engines: ['chromium'],
  }),
  audio('on-escape', 'time=day&wx=sunny', {
    clicks: [...AUDIO_ON, { press: 'Escape' }],
    wait: 300,
  }),
  audio('volume', 'time=day&wx=sunny', {
    engines: ['chromium'],
    wait: 300,
    clicks: [
      ...AUDIO_ON,
      { focus: '#vol-music' },
      { press: 'ArrowLeft' },
      { press: 'ArrowLeft' },
      { focus: '#vol-effects' },
      { press: 'End' },
    ],
  }),
  audio('volume-kept', 'time=day&wx=sunny', {
    clicks: [
      ...AUDIO_ON,
      { focus: '#vol-ambience' },
      { press: 'Home' },
      '#audio-toggle',
      '#audio-toggle',
    ],
    wait: 300,
    engines: ['chromium'],
  }),
  audio('motion-calm', 'time=day&wx=sunny', { clicks: ['#sound-btn', ...held('#mo-calm')] }),
  audio('motion-rich-lite', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', ...held('#mo-rich')],
    storage: { [DETAIL_KEY]: 'lite' },
  }),
  audio('motion-auto-saved', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', ...held('#mo-auto')],
    storage: { [MOTION_KEY]: 'calm' },
  }),
  audio('motion-close', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', ...held('#mo-calm'), { press: 'Escape' }],
    regions: [...AUDIO, ...MAP_CARD],
  }),
  // The accessibility options (D-069), each switched on: the box's switches and the one-handed choice.
  audio('access', 'time=day&wx=sunny', {
    clicks: [
      '#sound-btn',
      '#access-largeText',
      '#access-highContrast',
      '#access-soundFree',
      '#hand-left',
    ],
  }),
  audio('lab', 'time=day&wx=sunny', { clicks: ['#audio-lab-m'] }),
  audio('lab-escape', 'time=day&wx=sunny', {
    clicks: ['#audio-lab-m', '#audio-toggle', { press: 'Escape' }],
    wait: 300,
  }),
  audio('lab-1280', 'time=night&wx=sunny', {
    width: 1280,
    clicks: ['#audio-lab-m', ...AUDIO_ON.slice(1)],
    wait: 300,
  }),
  audio('gear-1280', 'time=day&wx=fog', {
    width: 1280,
    clicks: AUDIO_ON,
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
    clicks: AUDIO_ON,
    wait: 300,
    engines: ['chromium'],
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
  // D-047: the interface's language is the settings' first row: its list open, and Romanian chosen in it (the sheet
  // and the page behind it are drawn again in Romanian).
  audio('lang-list', 'time=day&wx=sunny', { clicks: ['#sound-btn', '#language-button'] }),
  audio('lang-ro', 'time=day&wx=sunny', {
    clicks: ['#sound-btn', '#language-button', '[data-locale="ro"]'],
    regions: [...AUDIO, '.a-bottom'],
  }),
  // Slice 10a: Talk with Podi. The setup (audiences, situations, the Hungarian help), each kind of step (choices with
  // a miss, typed answers right, without diacritics, missed twice, the hint), the end, the conversation in Romanian,
  // Escape and reopening (the conversation is kept), with motion, in Romanian and at 1280 px.
  talk('setup', '', { clicks: TALK }),
  talk('setup-ro-1280', 'lang=ro', {
    clicks: [tab('practice'), '[data-action="talk"]'],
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
  talk('chat-ro', 'calm&lang=ro', {
    clicks: [...TALK, tk('start')],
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
  rp('hub-1280', 'calm', { width: 1280, clicks: HUB }),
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

/* ------------------------------------------------------------------------------------------------------------------
 * The learning path (Phase 8, D-038): chapters, their five lessons on the map, the chapter's teaching page.
 * These references were captured from the Phase 8 prototype itself (the legacy project, commit b59cf7c, served
 * read-only), with this file's steps and the same snapshot function: they say what the prototype drew, not what
 * the port draws.
 * ---------------------------------------------------------------------------------------------------------------- */
/** A learning-path sheet: the overlay, where focus is, the header behind it and the toast. */
const PATH_SHEET = ['#pod-overlay', '@:focus', '.a-top', '.pod-toast'];
/** The map with the learning path, any sheet over it, and where focus is. */
const PATH_MAP = [...MAP_CARD, '#pod-overlay', '@:focus'];
const path = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario => ({
  name: `path-${name}`,
  query: `world=ro0&noscroll&time=day&wx=sunny&${query}`,
  regions: PATH_MAP,
  clock: SPRING,
  ...extra,
});
const pathSheet = (name: string, query: string, extra: Partial<MapScenario> = {}): MapScenario =>
  path(name, query, { regions: PATH_SHEET, ...extra });
const LESSONS_TAB = '#ch-tab-lessons';
/** The row of the chapter's lesson n on its sheet or its page's Lessons tab. */
const row = (n: number) => `#pod-overlay .st-row:nth-child(${String(n)}) .st-rowbtn`;
const MARK_DONE = '#pod-overlay [data-action="stepdone"]';
/** The chapter's own lesson (its fifth) answered right at the first attempt, from its stone to its reward screen. */
const own = (stone: string, lesson: readonly Step[]): readonly Step[] => [
  stone,
  ...lesson.slice(1),
];
/**
 * TEST DATA ONLY, never shipped and never student-facing: a complete "approved" chapter in the content schema, with
 * placeholder words and media paths that point at no real file. It shows how approved content is drawn (video with
 * subtitles and transcript, text, figure, vocabulary with and without a recording, example sentences).
 */
const TEST_PACK = {
  chapters: {
    l4: {
      v: 1,
      id: 'l4',
      status: 'approved',
      objectives: {
        status: 'approved',
        items: [
          { hu: 'TESZT cél egy', ro: 'TEST obiectiv unu' },
          { hu: 'TESZT cél kettő', ro: 'TEST obiectiv doi' },
        ],
      },
      sections: [
        {
          id: 'v',
          type: 'video',
          status: 'approved',
          src: { mp4: 'assets/chapters/test/intro.mp4', webm: 'assets/chapters/test/intro.webm' },
          poster: 'assets/chapters/test/poster.jpg',
          captions: { hu: 'assets/chapters/test/hu.vtt', ro: 'assets/chapters/test/ro.vtt' },
          transcript: { hu: 'TESZT átirat', ro: 'TEST transcriere' },
          duration: 95,
        },
        {
          id: 't',
          type: 'text',
          status: 'approved',
          title: { hu: 'TESZT cím', ro: 'TEST titlu' },
          body: { hu: ['TESZT bekezdés egy', 'TESZT bekezdés kettő'], ro: ['TEST paragraf unu'] },
        },
        {
          id: 'f',
          type: 'figure',
          status: 'approved',
          src: 'assets/chapters/test/fig.png',
          alt: { hu: 'TESZT kép', ro: 'TEST imagine' },
          caption: { hu: 'TESZT képaláírás', ro: 'TEST legendă' },
        },
        {
          id: 'w',
          type: 'vocab',
          status: 'approved',
          items: [
            { id: 'w1', ro: 'TESTRO', hu: 'TESZTHU', audio: 'assets/chapters/test/w1.mp3' },
            {
              id: 'w2',
              ro: 'TESTDOI',
              hu: 'TESZTKETTŐ',
              note: { hu: 'TESZT megjegyzés', ro: 'TEST notă' },
            },
          ],
        },
        { id: 'e', type: 'examples', status: 'pending', slots: 2 },
      ],
      source: {
        owner: 'test fixture',
        reviewedBy: 'test fixture',
        licence: 'test fixture',
        approvedAt: '2026-12-16',
      },
    },
  },
} as const;

const PATH_SCENARIOS: readonly MapScenario[] = [
  // Podi's greeting on the learning path (D-054): "Start the lesson" opens the next place, a chapter's teaching page
  // to read first, or the current lesson's sheet once the chapter is under way.
  pathSheet('hello-open', 'done=3&steps=2', { greeting: true }),
  pathSheet('hello-start-chapter', 'done=0', { greeting: true, clicks: ['#hello-start'] }),
  pathSheet('hello-start-step-ro', 'done=3&steps=2&lang=ro', {
    greeting: true,
    clicks: ['#hello-start'],
  }),
  // The map: a fresh learner (chapter 1 waits for Start), a chapter under way, the level test, after the bridge, the
  // late map and everything finished; day, night, rain and snow; Hungarian and Romanian; the widths the map is built for
  path('map-fresh', 'done=0'),
  path('map-started-ro', 'done=0&chapter=start&lang=ro'),
  path('map-steps2', 'done=3&steps=2'),
  path('map-steps4-320', 'done=3&steps=4', { width: 320 }),
  path('map-steps1-360', 'done=3&steps=1', { width: 360 }),
  path('map-steps3-412-ro', 'done=5&steps=3&lang=ro', { width: 412 }),
  path('map-768', 'done=4', { width: 768 }),
  path('map-steps2-1366', 'done=3&steps=2', { width: 1366 }),
  path('map-test', 'done=6'),
  path('map-bridge', 'done=7&steps=2'),
  path('map-late', 'done=8&steps=3'),
  path('map-complete', 'done=9'),
  path('map-complete-ro-1366', 'done=9&lang=ro', { width: 1366 }),
  {
    ...path('map-night', 'done=4&steps=1'),
    query: 'world=ro0&noscroll&time=night&wx=sunny&done=4&steps=1',
  },
  {
    ...path('map-rain', 'done=2&steps=3'),
    query: 'world=ro0&noscroll&time=day&wx=rain&done=2&steps=3',
  },
  {
    ...path('map-snow-ro', 'done=5'),
    query: 'world=ro0&noscroll&time=day&wx=snow&season=winter&done=5&lang=ro',
  },
  path('map-lite', 'done=3&steps=2', { storage: { [DETAIL_KEY]: 'lite' } }),
  path('map-calm', 'done=3&steps=2&calm'),
  {
    ...path('map-scroll', ''),
    query: 'world=ro0&time=day&wx=sunny&done=3&steps=2',
    wait: 1000,
  },
  // The Design Lab still presets the whole map: the lessons of the path start over with it. (Focus is left out, as in
  // the classic map's Design Lab scenarios: WebKit does not focus a button that is clicked.)
  path('lab-stage-bridge', 'done=3&steps=2', {
    clicks: held(lab('stage', 'bridge')),
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  path('lab-dstage-winged', 'done=3&steps=2', {
    clicks: held(lab('dstage', '5')),
    regions: [...MAP_CARD, '#pod-overlay'],
  }),
  // A chapter's checkpoint: its teaching page once unlocked (two tabs), its sheet while locked
  pathSheet('chapter-open', 'done=3', { clicks: ['#node-l4'] }),
  pathSheet('chapter-open-360', 'done=3', { clicks: ['#node-l4'], width: 360 }),
  pathSheet('chapter-open-1366', 'done=3', { clicks: ['#node-l4'], width: 1366 }),
  pathSheet('chapter-lessons-ro', 'done=3&lang=ro', { clicks: ['#node-l4', LESSONS_TAB] }),
  pathSheet('chapter-progress', 'done=3&steps=2', { clicks: ['#node-l4'] }),
  pathSheet('chapter-done', 'done=3', { clicks: ['#node-l1'] }),
  pathSheet('chapter-done-teach-ro', 'done=3&lang=ro', { clicks: ['#node-l1', '#ch-tab-teach'] }),
  pathSheet('chapter-locked', 'done=3', { clicks: ['#node-l6'] }),
  pathSheet('chapter-tab-keys', 'done=3', {
    clicks: ['#node-l4', { focus: '#ch-tab-teach' }, { press: 'ArrowRight' }],
  }),
  pathSheet('chapter-content', 'done=3', { clicks: ['#node-l4'], pack: TEST_PACK }),
  pathSheet('chapter-content-ro', 'done=3&steps=1&lang=ro', {
    clicks: ['#node-l4', '#ch-tab-teach'],
    pack: TEST_PACK,
  }),
  pathSheet('test-sheet', 'done=6', { clicks: ['#node-p1'] }),
  // A lesson's sheet: the current one, the chapter's own, locked ones, a finished one, and back to the teaching page
  pathSheet('lesson-current', 'done=3&steps=2', { clicks: ['#step-l4-3'] }),
  pathSheet('lesson-own-ro', 'done=3&steps=4&lang=ro', { clicks: ['#step-l4-5'] }),
  pathSheet('lesson-locked', 'done=3&steps=1', { clicks: ['#node-l4', row(4)] }),
  pathSheet('lesson-waiting', 'done=3', { clicks: ['#node-l4', LESSONS_TAB, row(1)] }),
  pathSheet('lesson-done', 'done=3&steps=2', { clicks: ['#node-l4', row(1)] }),
  pathSheet('lesson-revise', 'done=3&steps=2', {
    clicks: ['#node-l4', row(1), '#pod-overlay .ch-back'],
  }),
  pathSheet('lesson-own-done', 'done=3', { clicks: ['#node-l2', row(5)] }),
  path('lesson-escape', 'done=3&steps=1', { clicks: ['#step-l4-2', { press: 'Escape' }] }),
  // Moving along the path: Start walks to lesson 1, a finished lesson walks to the next stone; neither awards anything
  path('start', 'done=3', {
    clicks: ['#node-l4', '#pod-overlay .ch-start'],
    regions: [...PATH_MAP, '.a-top'],
    wait: 3600,
  }),
  path('mark-done', 'done=3&steps=2', {
    clicks: ['#step-l4-3', MARK_DONE],
    regions: [...PATH_MAP, '.a-top'],
    wait: 3600,
  }),
  path('mark-done-reduced', 'done=3&steps=1', {
    clicks: ['#step-l4-2', MARK_DONE],
    regions: [...PATH_MAP, '.a-top'],
    reducedMotion: true,
    wait: 600,
  }),
  // The chapter's own lesson is its milestone, once: the reward, the walk on, the stones turning mint in a wave
  pathSheet('own-reward', 'done=3&steps=4', {
    clicks: own('#step-l4-5', L4_RIGHT),
    regions: OVERLAY,
    wait: 1200,
  }),
  path('finish-wave', 'done=3&steps=4', {
    clicks: [...own('#step-l4-5', L4_RIGHT), MAIN_BTN],
    regions: [...PATH_MAP, '.a-top'],
    wait: 5200,
  }),
  // the wave has played: another drawing (the language, chosen in the settings) shows the stones mint, and plays
  // nothing again
  path('finish-wave-lang', 'done=3&steps=4', {
    clicks: [
      ...own('#step-l4-5', L4_RIGHT),
      MAIN_BTN,
      { wait: 5200 },
      '#sound-btn',
      '#language-button',
      '[data-locale="ro"]',
      '#pod-overlay .icon-btn[data-action="close"]',
    ],
    regions: [...MAP_CARD, '#pod-overlay', '.a-top'],
    wait: 1200,
  }),
  path('finish-calm', 'done=3&steps=4&calm', {
    clicks: [...own('#step-l4-5', L4_RIGHT), MAIN_BTN],
    regions: [...PATH_MAP, '.a-top'],
    wait: 1500,
  }),
  // Podi grows after chapter 5: its sheet comes first, the wave waits under it and plays once it is closed
  path('finish-evo', 'done=4&steps=4', {
    clicks: [...own('#step-l5-5', L5_RIGHT), MAIN_BTN],
    regions: [...PATH_MAP, '.a-top'],
    wait: 2400,
  }),
  path('finish-evo-closed', 'done=4&steps=4', {
    clicks: [...own('#step-l5-5', L5_RIGHT), MAIN_BTN, { wait: 2400 }, EVO_CLOSE],
    regions: [...PATH_MAP, '.a-top'],
    wait: 5200,
  }),
  // A finished chapter's own lesson replays for the small reward; nothing else happens again
  pathSheet('replay-reward', 'done=4', {
    clicks: ['#node-l4', row(5), ...L4_RIGHT.slice(1)],
    regions: OVERLAY,
    wait: 1200,
  }),
  path('replay-after', 'done=4', {
    clicks: ['#node-l4', row(5), ...L4_RIGHT.slice(1), MAIN_BTN],
    regions: [...PATH_MAP, '.a-top'],
    wait: 3000,
  }),
];

/** A scenario of the classic map: the same address with path=classic (the map before the learning path, D-038). */
const classic = (s: MapScenario): MapScenario => ({
  ...s,
  query: s.query ? `${s.query}&path=classic` : 'path=classic',
});
/** A scenario with the map's estimate of the weather: the same address with live=off (the map before D-044). */
const estimated = (s: MapScenario): MapScenario => ({
  ...s,
  query: s.query ? `${s.query}&live=off` : 'live=off',
});
/**
 * The Design Lab, the map's time button (D-050) and the roleplay's Venue panel (D-052) are an internal tool, shown
 * only with ?lab outside production builds: a scenario that presses one of their controls opens the map with it.
 * Every other scenario sees the map as learners do.
 */
const LAB_CONTROL =
  /\.w-below \[data-action|#time-btn|#wx-live|#w-city|#audio-lab|#cine-play|#dmove|#evo-play|data-rp=\\"brand/;
const withLab = (s: MapScenario): MapScenario =>
  LAB_CONTROL.test(JSON.stringify([s.clicks ?? [], s.select ?? []]))
    ? { ...s, query: `${s.query}&lab` }
    : s;
/**
 * Every state with a reference. The classic map's scenarios keep the references captured from the prototype the map
 * was ported from (2026-12, D-037): since the learning path became the map's default (D-038) they run with
 * path=classic, which shows that map unchanged. The learning path's scenarios follow, with their own references.
 * All of them run with live=off, which shows the weather the references were captured with (D-044).
 */
export const MAP_SCENARIOS: readonly MapScenario[] = [
  ...CLASSIC_SCENARIOS.map(classic),
  ...PATH_SCENARIOS,
].map((s) => estimated(withLab(s)));
