import AxeBuilder from '@axe-core/playwright';
import { expect, GREETED_KEY, test, type Page } from '../fixtures';

// Podi's greeting (D-054): a pop-up over the Learn tab on the day's first entry on a device. Its states are compared
// with their references in map-snapshots.spec.ts (hello-*); here, when it opens, how it closes and where it leads.
// On the classic map (path=classic) where a test walks to a lesson, as in map-flow.spec.ts.

// The day's first entry: the device has not greeted its learner yet.
test.use({ greeting: true });

const MAP = '/map?world=ro0&done=3&noscroll&live=off';
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const greeting = (page: Page) => page.locator('#pod-overlay .w-hellopop');
const greetedDay = (page: Page) => page.evaluate((key) => localStorage.getItem(key), GREETED_KEY);
/** The greeting has arrived: it grows into place for a quarter of a second (hello.css, hello-in), and a size or a
 * place read on the way is a little short of the one it settles on. */
const arrived = (page: Page) =>
  greeting(page).evaluate((card) =>
    Promise.all(card.getAnimations().map((animation) => animation.finished)),
  );

test('greets on the day’s first entry, from the keyboard, and not again that day', async ({
  page,
}) => {
  await page.goto(MAP);
  const dialog = page.getByRole('dialog', { name: 'Szia, Bence!' });
  await expect(dialog).toBeVisible();
  await expect(page.locator('#hello-title')).toBeFocused();
  // The card above the map is gone, and with it the "Character" button and the line about what Podi is doing.
  await expect(page.locator('.a-main .w-hello, #studio-open, .w-podictx')).toHaveCount(0);
  await expect(dialog.getByRole('button')).toHaveCount(3);
  // The page behind it does not scroll, and Tab stays inside: from the last control it wraps to the first.
  await expect(page.locator('html')).toHaveClass(/pod-locked/);
  const [close, podi, start] = [
    dialog.getByRole('button', { name: 'Bezárás' }),
    dialog.getByRole('button', { name: 'Integess Podinak' }),
    dialog.getByRole('button', { name: 'Lecke indítása' }),
  ];
  // From the greeting, the first Tab reaches what follows it: the start button.
  await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(podi).toBeFocused();
  // Podi answers a press with the next animation and keeps the focus.
  await page.keyboard.press('Enter');
  await expect(podi.locator('svg.dragon')).toHaveClass(/podi-anim-nod/);
  await expect(podi).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(start).toBeFocused();
  // Escape closes it: the learner is on the map.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('main')).toBeFocused();
  await expect(page.locator('html')).not.toHaveClass(/pod-locked/);
  expect(await greetedDay(page)).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  // The same day, the next entry: the map itself.
  await page.reload();
  await page.locator('.w-mapcard').waitFor();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  // Another day: greeted again.
  await page.evaluate((key) => {
    localStorage.setItem(key, '2000-01-01');
  }, GREETED_KEY);
  await page.reload();
  await page.evaluate((key) => {
    localStorage.setItem(key, '2026-01-01');
  }, GREETED_KEY);
  await page.reload();
  await expect(dialog).toBeVisible();
  expect(await greetedDay(page)).not.toBe('2026-01-01');
});

test('closes with its close button and with a press outside it, not with one inside', async ({
  page,
}) => {
  await page.goto(MAP);
  await expect(greeting(page)).toBeVisible();
  // Inside: the text, the card's own edge.
  await page.locator('.w-hellopop-line').click();
  await greeting(page).click({ position: { x: 6, y: 60 } });
  await expect(greeting(page)).toBeVisible();
  // Outside, where the map shows through.
  await page.mouse.click(8, 8);
  await expect(greeting(page)).toBeHidden();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator('main')).toBeFocused();

  await page.evaluate((key) => {
    localStorage.removeItem(key);
  }, GREETED_KEY);
  await page.reload();
  await page.locator('.w-hellopop-x').click();
  await expect(greeting(page)).toBeHidden();
  await expect(page.locator('main')).toBeFocused();
  // The map is the learner's again: a checkpoint opens its sheet.
  await page.locator('#node-l1').click();
  await expect(page.locator('#pod-overlay .pod-sheet')).toBeVisible();
});

test('starts the lesson: the next lesson’s sheet opens, and closing it returns to its checkpoint', async ({
  page,
}) => {
  await page.goto(`${MAP}&path=classic`);
  await page.getByRole('button', { name: 'Lecke indítása' }).click();
  await expect(greeting(page)).toBeHidden();
  const sheet = page.getByRole('dialog', { name: 'Színek' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { name: 'Színek' })).toBeFocused();
  await expect(page.locator('#pod-overlay [data-action="start"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.locator('#node-l4')).toBeFocused();
});

test('starts the chapter’s current lesson on the learning path', async ({ page }) => {
  await page.goto(`${MAP}&steps=2`);
  await page.getByRole('button', { name: 'Lecke indítása' }).click();
  await expect(greeting(page)).toBeHidden();
  await expect(page.locator('#pod-overlay .st-sheet')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#step-l4-3')).toBeFocused();
});

test('greets once the world is entered from the world selection', async ({ page }) => {
  await page.goto('/map?live=off');
  await expect(page.locator('.w-worlds')).toBeVisible();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  expect(await greetedDay(page)).toBeNull();
  await page.locator('.w-wcard [data-action="enter"]').click();
  await expect(greeting(page)).toBeVisible();
  await expect(page.locator('#hello-title')).toBeFocused();
});

test('leaves the greeting for the next entry when the address opens the roleplay', async ({
  page,
}) => {
  await page.goto(`${MAP}&calm&rp=mama-manu`);
  await page.locator('#pod-overlay .rp-root').waitFor({ state: 'attached' });
  await expect(greeting(page)).toHaveCount(0);
  expect(await greetedDay(page)).toBeNull();
  await page.goto(MAP);
  await expect(greeting(page)).toBeVisible();
});

for (const [lang, hello, start] of [
  ['ro', 'Salut, Bence!', 'Începe lecția'],
  ['hu', 'Szia, Bence!', 'Lecke indítása'],
  ['en', 'Hi, Bence!', 'Start the lesson'],
] as const)
  test(`fits a 320 px screen, with touch targets and no accessibility violation (${lang})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`${MAP}&lang=${lang}`);
    const card = greeting(page);
    await expect(card.getByRole('heading', { level: 2, name: hello })).toBeVisible();
    await expect(card.getByRole('button', { name: start })).toBeVisible();
    await arrived(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    // The card is inside the screen and nothing in it is wider than it.
    const box = await card.boundingBox();
    if (!box) throw new Error('no greeting');
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(568);
    expect(
      await card.evaluate((el) =>
        [...el.querySelectorAll('*:not(svg *)')].every(
          (x) =>
            x.getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.5 &&
            x.getBoundingClientRect().left >= el.getBoundingClientRect().left - 0.5,
        ),
      ),
    ).toBe(true);
    for (const control of ['.w-hellopop-x', '.w-poke', '#hello-start']) {
      const target = await card.locator(control).boundingBox();
      expect(target?.width, control).toBeGreaterThanOrEqual(44);
      expect(target?.height, control).toBeGreaterThanOrEqual(44);
    }
    const scan = await new AxeBuilder({ page }).include('.w-hellopop').analyze();
    expect(
      scan.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical'),
    ).toEqual([]);
  });

test('scrolls inside itself on a screen shorter than its content', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto(`${MAP}&lang=ro`);
  const card = greeting(page);
  await expect(card).toBeVisible();
  await arrived(page);
  const box = await card.boundingBox();
  if (!box) throw new Error('no greeting');
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(320);
  // The start button is reached by scrolling the card, not the page.
  await page.locator('#hello-start').scrollIntoViewIfNeeded();
  await expect(page.locator('#hello-start')).toBeInViewport({ ratio: 0.95 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('appears at once under a reduced-motion request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(MAP);
  await expect(greeting(page)).toBeVisible();
  expect(
    await greeting(page).evaluate((el) => parseFloat(getComputedStyle(el).animationDuration)),
  ).toBeLessThan(0.01);
  await page.locator('.w-poke').click();
  await expect(page.locator('.w-poke svg.dragon')).toHaveClass(/podi-anim-nod/);
});
