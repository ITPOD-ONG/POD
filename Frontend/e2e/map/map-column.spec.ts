import { closeMapSheet, expect, openMapSettings, test, type Page } from '../fixtures';

// D-060: one layout at every size, the phone's. A window wider than the widest phone (480 px) shows the same screen
// as a column of that width in its middle: no side bar, the header above and the dock below, and whatever stays fixed
// on the screen (the dock, the sheets, the lesson, a practice game) inside the column too.

const COLUMN = 480;
/** Windows wider than a phone: a tablet held upright, a laptop, a large monitor, a phone held sideways. */
const WIDE = [
  [768, 1024],
  [1280, 800],
  [1920, 1080],
  [844, 390],
] as const;
const MAP = '/map?world=ro0&done=3&noscroll&calm&path=classic';
const tab = (v: string) => `.a-bottom [data-action="tab"][data-v="${v}"]`;

/** How far the page itself is scrolled and could be, and how much wider than the window it is. */
const pageScroll = (page: Page) =>
  page.evaluate(() => ({
    y: Math.round(window.scrollY),
    room: document.documentElement.scrollHeight - window.innerHeight,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));

/** The parts of the screen that stay fixed on it and are shown now, each with its left and right edge. */
const fixedParts = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return (
          style.position === 'fixed' &&
          style.visibility !== 'hidden' &&
          box.width > 0 &&
          box.height > 0 &&
          el.checkVisibility()
        );
      })
      .map((el) => {
        const box = el.getBoundingClientRect();
        return {
          part: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`,
          left: Math.round(box.left),
          right: Math.round(box.right),
        };
      }),
  );

/** The shell's parts, by what they are, each with its box. */
const SHELL = [
  '.a-top',
  '.a-top .a-brand',
  '.a-top .chip-bridge',
  '.a-top .chip-xp',
  '#sound-btn',
  '.a-main',
  '.a-bottom',
  '.a-bottom .nav-item',
  '.a-bottom .nav-slime',
];
const measure = (page: Page, selectors: readonly string[]) =>
  page.evaluate(
    (list) =>
      list.flatMap((selector) =>
        [...document.querySelectorAll(selector)].map((el, i) => {
          const box = el.getBoundingClientRect();
          const r = (n: number) => Math.round(n * 10) / 10;
          return {
            part: `${selector} ${String(i)}`,
            x: r(box.x),
            y: r(box.y),
            w: r(box.width),
            h: r(box.height),
          };
        }),
      ),
    selectors,
  );
/** Movements that end (a sheet arriving, the dock's selection travelling) and have not ended yet. */
const moving = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState !== 'finished' &&
            animation.effect?.getComputedTiming().iterations !== Infinity,
        ).length,
  );
/** The boxes once the page has settled: the fonts are in, nothing is on its way any more, and two measurements a
 * moment apart are alike. (WebKit starts a sheet's arrival up to a quarter of a second after the sheet is there.) */
async function boxes(page: Page, selectors: readonly string[]) {
  await page.evaluate(() => document.fonts.ready);
  let last = '';
  for (let tries = 0; tries < 40; tries++) {
    await page.waitForTimeout(300);
    const next = await measure(page, selectors);
    if ((await moving(page)) === 0 && JSON.stringify(next) === last) return next;
    last = JSON.stringify(next);
  }
  throw new Error('the page did not settle');
}

/** The states a wide window is checked in: the Learn tab, a page that scrolls, a sheet, a lesson, a practice game. */
const STATES: readonly (readonly [
  string,
  (page: Page) => Promise<unknown>,
  (page: Page) => Promise<unknown>,
])[] = [
  ['the Learn tab', async () => undefined, async () => undefined],
  [
    'the Profile tab',
    (page) => page.locator(tab('profile')).click(),
    (page) => page.locator(tab('learn')).click(),
  ],
  ['the settings sheet', openMapSettings, closeMapSheet],
  [
    'a lesson',
    async (page) => {
      await page.locator('#node-l4').click();
      await page.locator('#pod-overlay [data-action="start"]').click();
      await page.locator('#pod-overlay .pod-lesson').waitFor();
    },
    async (page) => {
      await page.locator('#pod-overlay .pod-lesson [data-action="close"]').first().click();
      await page.locator('#pod-overlay .pod-lesson').waitFor({ state: 'hidden' });
    },
  ],
  [
    'a practice game',
    async (page) => {
      await page.locator(tab('practice')).click();
      await page.locator('[data-practice-card]').first().click();
      await page.locator('.pg-layer').waitFor();
    },
    async () => undefined,
  ],
];

for (const [width, height] of WIDE) {
  test(`shows the phone's screen as a ${String(COLUMN)} px column in the middle of a ${String(width)} × ${String(height)} window (D-060)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(MAP);
    await page.locator('.w-world .cp-plate').first().waitFor();
    const left = (width - COLUMN) / 2;
    // No side bar and no rail: the header and the dock are the only navigation, as on a phone.
    await expect(page.locator('.a-side, .a-sidenav, .a-rail')).toHaveCount(0);
    await expect(page.locator('.a-top')).toBeVisible();
    await expect(page.locator('.a-bottom')).toBeVisible();
    // The Learn tab is one screen: the page has nowhere to scroll to, and is no wider than the window.
    expect(await pageScroll(page)).toEqual({ y: 0, room: 0, overflow: 0 });
    // The map scrolls inside its frame, which shows no scrollbar, as on a phone (D-055).
    await expect(page.locator('.w-mapcard')).toHaveCSS('scrollbar-width', 'none');
    for (const [state, open, close] of STATES) {
      await open(page);
      // The page's own content: the column, in the middle.
      const body = await page.locator('body').boundingBox();
      expect([body?.x, body?.width], state).toEqual([left, COLUMN]);
      // What stays fixed on the screen is over the column, never beside it.
      const parts = await fixedParts(page);
      expect(parts.length, state).toBeGreaterThan(0);
      for (const { part, left: from, right: to } of parts) {
        expect(from, `${state}: ${part}`).toBeGreaterThanOrEqual(left);
        expect(to, `${state}: ${part}`).toBeLessThanOrEqual(left + COLUMN);
      }
      expect((await pageScroll(page)).overflow, state).toBe(0);
      await close(page);
    }
  });
}

test('lays the shell out in a wide window exactly as on a 480 px phone (D-060)', async ({
  page,
}) => {
  const shell = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await page.goto(MAP);
    await page.locator('.w-world .cp-plate').first().waitFor();
    const learn = await boxes(page, [...SHELL, '.w-mapcard']);
    await page.locator(tab('profile')).click();
    await page.locator('.w-profile-char').waitFor();
    const profile = await boxes(page, [...SHELL, '.w-profile-char']);
    await openMapSettings(page);
    const sheet = await boxes(page, ['.pod-sheet', '.pod-backdrop', '#audio-title']);
    return [...learn, ...profile, ...sheet];
  };
  const phone = await shell(COLUMN, 800);
  expect(phone.length).toBeGreaterThan(20);
  for (const width of [768, 1280, 1920]) {
    const left = (width - COLUMN) / 2;
    const wide = await shell(width, 800);
    // The same boxes, moved to the column.
    expect(
      wide.map((box) => ({ ...box, x: Math.round((box.x - left) * 10) / 10 })),
      `${String(width)} px`,
    ).toEqual(phone);
  }
});

test('keeps a phone as it was: no column, edge to edge (D-060)', async ({ page }) => {
  for (const width of [320, 390, COLUMN]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(MAP);
    await page.locator('.w-world .cp-plate').first().waitFor();
    const body = await page.locator('body').boundingBox();
    expect([body?.x, body?.width], `${String(width)} px`).toEqual([0, width]);
    // The dock is a bar from edge to edge, flush with the bottom of the screen (D-062).
    const dock = await page.locator('.a-bottom').boundingBox();
    expect([dock?.x, dock?.width], `${String(width)} px`).toEqual([0, width]);
    expect((dock?.y ?? 0) + (dock?.height ?? 0), `${String(width)} px`).toBe(800);
  }
});
