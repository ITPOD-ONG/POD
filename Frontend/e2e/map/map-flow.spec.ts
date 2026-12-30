import AxeBuilder from '@axe-core/playwright';
import {
  chooseMapLanguage,
  expect,
  greetedOn,
  openMapSettings,
  test,
  type Page,
} from '../fixtures';

// The map's behaviour around the markup: document state, keyboard use, saved settings and the API states.
// The tests that walk the map's checkpoints run on the classic map (path=classic), which they were written for; the
// learning path, the map's default since D-038, has its own in map-path-flow.spec.ts.

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** No serious accessibility violation inside `within` (the rest of the map is the prototype's markup). */
async function expectAccessible(page: Page, within: string) {
  const scan = await new AxeBuilder({ page }).include(within).analyze();
  expect(
    scan.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical'),
  ).toEqual([]);
}

test('opens on the world selection with the prototype page metadata', async ({ page }) => {
  await page.goto('/map');
  await expect(page).toHaveTitle(
    'POD Design Lab · Concept A · Living Picture-Book Dragon · Opus art direction',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0B4F4A');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.locator('body')).toHaveClass(/is-worlds/);
  await expect(page.getByRole('heading', { level: 1, name: 'Válassz világot' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('leaves no trace on the other pages', async ({ page }) => {
  await page.goto('/map?world=ro0');
  await page.locator('.w-world').waitFor();
  await page.goto('/no/such/page');
  await page.getByRole('heading', { level: 1, name: '404' }).waitFor();
  await expect(page).toHaveTitle('404: Ez az oldal nem található.');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#127370');
  await expect(page.locator('link[href="map.css"]')).toHaveCount(0);
});

test('works from the keyboard: enter a world, change tabs, go back', async ({ page }) => {
  await page.goto('/map');
  const enter = page.getByRole('button', { name: 'Folytatás' });
  await enter.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.w-world main')).toBeFocused();
  const practice = page.locator('.a-bottom [data-v="practice"]');
  await practice.focus();
  await page.keyboard.press('Enter');
  await expect(practice).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByRole('heading', { level: 1, name: 'Gyakorlás' })).toBeVisible();
  // The bar of the current world is in the Profile tab only (D-045); the logo leads there from every tab (D-057).
  await expect(page.locator('#worlds-open')).toHaveCount(0);
  await page.locator('.a-bottom [data-v="social"]').focus();
  await page.keyboard.press('Enter');
  await page.locator('#worlds-open').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.w-worlds-h')).toBeFocused();
});

for (const [width, height, lang] of [
  [320, 568, 'en'],
  [320, 568, 'hu'],
  [320, 568, 'ro'],
  [360, 640, 'en'],
  [360, 640, 'hu'],
  [390, 844, 'ro'],
  [480, 900, 'en'],
] as const)
  test(`shows the four worlds on one screen at ${String(width)} × ${String(height)} px (${lang}), with no scrolling (D-076)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/map?done=3&path=classic&lang=${lang}`);
    const cards = page.locator('.w-wcard');
    await expect(cards).toHaveCount(4);
    await expect(cards.locator('h2')).toHaveText(
      {
        en: ['Romanian from zero', 'Hungarian from zero', 'School', 'Job'],
        hu: ['Román nulláról', 'Magyar nulláról', 'Iskola', 'Munka'],
        ro: ['Română de la 0', 'Maghiară de la 0', 'Școală', 'Job'],
      }[lang],
    );
    // Only the first is open; the new one, like school and job, says that it is coming.
    await expect(page.locator('.w-wcard [data-action="enter"]')).toHaveCount(1);
    await expect(cards.nth(1).getByRole('button')).toBeDisabled();
    await expect(cards.nth(1).getByRole('button')).toHaveText(
      { en: 'Coming soon', hu: 'Hamarosan', ro: 'În curând' }[lang],
    );
    // The page is no taller and no wider than the window, and every card is whole inside it, two by two.
    const fit = await page.evaluate(() => {
      const root = document.documentElement;
      const boxes = [...document.querySelectorAll('.w-wcard')].map((card) =>
        card.getBoundingClientRect(),
      );
      const [first, second, third] = boxes;
      return {
        tall: root.scrollHeight - innerHeight,
        wide: root.scrollWidth - innerWidth,
        lowest: Math.max(...boxes.map((box) => box.bottom)) - innerHeight,
        note:
          (document.querySelector('.w-worlds .a-note')?.getBoundingClientRect().bottom ?? 0) -
          innerHeight,
        sideBySide: first?.top === second?.top && (second?.left ?? 0) > (first?.right ?? 0),
        twoRows: (third?.top ?? 0) > (first?.bottom ?? 0),
        // What a card holds stays inside it: a picture that still shows, and no word cut off.
        pictures: [...document.querySelectorAll('.w-wcard-art')].map((art) =>
          Math.round(art.getBoundingClientRect().height),
        ),
        cut: [...document.querySelectorAll<HTMLElement>('.w-wcard-body *')]
          .filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
          .map((el) => el.className || el.tagName),
      };
    });
    expect(fit.tall).toBeLessThanOrEqual(0);
    expect(fit.wide).toBeLessThanOrEqual(0);
    expect(fit.lowest).toBeLessThanOrEqual(0);
    expect(fit.note).toBeLessThanOrEqual(0);
    expect(fit.sideBySide).toBe(true);
    expect(fit.twoRows).toBe(true);
    expect(Math.min(...fit.pictures)).toBeGreaterThanOrEqual(48);
    expect(fit.cut).toEqual([]);
    for (const button of await page.locator('.w-wcard .btn').all()) {
      const box = await button.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
    await expectAccessible(page, '.w-worlds');
    // The open world is entered from its card, as before.
    await page.locator('#enter-ro0').click();
    await expect(page.locator('.w-world')).toBeVisible();
  });

test('keeps every world within reach when the text is enlarged: the page scrolls, nothing is cut (D-076)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'pod.map.access.v1',
      JSON.stringify({ largeText: true, highContrast: true, soundFree: false, hand: 'right' }),
    );
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/map?done=3&path=classic&lang=hu');
  await expect(page.locator('.w-wcard')).toHaveCount(4);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const last = page.locator('.w-wcard').nth(3).getByRole('button');
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expectAccessible(page, '.w-worlds');
});

test('opens the world selection from the logo, by touch and from the keyboard', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&noscroll');
  await page.locator('.w-world .cp-plate').first().waitFor();
  // One logo: the header's, at every width (D-060).
  const logo = page.getByRole('button', { name: 'POD – Válassz világot' });
  await expect(logo).toHaveCount(1);
  await logo.click();
  await expect(page.locator('body')).toHaveClass(/is-worlds/);
  await expect(page.getByRole('heading', { level: 1, name: 'Válassz világot' })).toBeFocused();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // Back in the world, from another tab and from the keyboard, in the language of the interface.
  await page.getByRole('button', { name: 'Folytatás' }).click();
  await chooseMapLanguage(page, 'ro');
  await page.locator('.a-bottom [data-v="practice"]').click();
  const logoRo = page.getByRole('button', { name: 'POD – Alege o lume' });
  await logoRo.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Alege o lume' })).toBeFocused();
});

test('gives the logo a touch target of 44 px on a narrow phone, where it is drawn smaller', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/map?world=ro0&noscroll');
  await page.locator('.w-world .cp-plate').first().waitFor();
  const hits = await page.evaluate(() => {
    const logo = document.querySelector('.a-top .a-brand');
    if (!logo) return null;
    const r = logo.getBoundingClientRect();
    const reach = (44 - Math.min(r.width, r.height)) / 2;
    const at = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest('.a-brand') === logo;
    const cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    return {
      size: Math.min(r.width, r.height) + 2 * reach,
      left: at(r.left - reach + 0.5, cy),
      right: at(r.right + reach - 0.5, cy),
      top: at(cx, r.top - reach + 0.5),
      bottom: at(cx, r.bottom + reach - 0.5),
    };
  });
  expect(hits).toEqual({ size: 44, left: true, right: true, top: true, bottom: true });
});

test('switches the language in the settings, English included', async ({ page }) => {
  await page.goto('/map?world=ro0');
  // Nowhere else: the header has no language switch.
  await expect(page.locator('[data-action="lang"], .lang-menu')).toHaveCount(0);
  await chooseMapLanguage(page, 'en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'Your way to the camp' })).toBeVisible();
  await chooseMapLanguage(page, 'ro');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Drumul tău spre tabără' }),
  ).toBeVisible();
});

test('keeps the list of languages open under Escape without closing the settings', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&noscroll');
  await openMapSettings(page);
  const sheet = page.getByRole('dialog', { name: 'Beállítások' });
  // The language is the sheet's first setting, above the animations and the sound.
  await expect(sheet.locator('.sheet-body > :first-child #language-button')).toBeVisible();
  await page.locator('#language-button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu', { name: 'A felület nyelve' })).toBeVisible();
  await expect(page.getByRole('menuitemradio', { name: 'Magyar' })).toBeFocused();
  await expectAccessible(page, '.w-langrow');
  // The whole list is inside the sheet: nothing of it is cut off.
  const list = await page.locator('#language-menu').boundingBox();
  const box = await sheet.boundingBox();
  expect(list && box && list.y + list.height <= box.y + box.height).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(sheet).toBeVisible();
  await expect(page.locator('#language-button')).toBeFocused();
  // Chosen from the keyboard: the sheet is in Romanian at once, and the focus stays on the language. The list is
  // drawn just after the key that opens it: each key waits for what the one before it did, as a learner's does.
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitemradio', { name: 'Magyar' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitemradio', { name: 'Română' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Setări' })).toBeVisible();
  await expect(page.locator('#language-button')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator('#sound-btn')).toBeFocused();
  await expect(page.locator('#sound-btn')).toHaveAttribute('aria-label', 'Setări · sunet oprit');
});

test('remembers calm mode on this device under the prototype key', async ({ page }) => {
  await page.goto('/map?world=ro0');
  await openMapSettings(page);
  await page.locator('#mo-calm').click();
  await expect(page.locator('#mo-calm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Animációk: Nyugodt');
  expect(await page.evaluate(() => localStorage.getItem('pod.book-dragon.motion'))).toBe('calm');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/is-calm/);
});

test('shows the learner in one character card, with one button to the avatar studio', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  await page.locator('.a-bottom [data-v="social"]').click();
  const card = page.locator('.w-profile-char');
  await expect(card.getByRole('heading', { level: 1, name: 'Bence' })).toBeVisible();
  // No age group, no job or goal on the card (D-069).
  await expect(card.locator('.w-profile-facts')).toHaveCount(0);
  // The figures are in the progress panel below the card (D-048).
  await expect(card.locator('.stat-grid')).toHaveCount(0);
  await expect(page.locator('.w-progress .stat-grid dd')).toHaveText(['340', '4', '3/8']);
  // The settings and the wardrobe left the tab (D-047): the card, the progress, then the account section.
  await expect(page.locator('.a-main .lang-menu, .a-main .acc-grid, .a-main .switch')).toHaveCount(
    0,
  );
  await expect(page.locator('.a-main .panel')).toHaveCount(1);
  await expectAccessible(page, '.w-profile-char');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  // One button, to the avatar studio: "Edit Podi" and its sheet are gone (D-068).
  await expect(card.locator('.w-profile-actions .btn')).toHaveCount(1);
  await expect(page.locator('#podi-open')).toHaveCount(0);
  expect((await page.locator('#studio-open-2').boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

for (const [lang, editChar] of [
  ['ro', 'Editează personajul'],
  ['hu', 'Karakter szerkesztése'],
] as const)
  test(`fits the character card at 320 px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/map?world=ro0&done=3&noscroll&lang=${lang}`);
    await page.locator('.a-bottom [data-v="social"]').click();
    const card = page.locator('.w-profile-char');
    await expect(card.getByRole('button', { name: editChar })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    // Nothing in the card is wider than the card.
    expect(
      await card.evaluate((el) =>
        [...el.querySelectorAll('*')].every(
          (x) => x.getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.5,
        ),
      ),
    ).toBe(true);
  });

test('opens the Social tab on Profile, and shows each other section as a preview (D-072)', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic&lang=en');
  const dock = page.locator('.a-bottom [data-v="social"]');
  await expect(dock).toHaveAccessibleName('Social');
  await dock.click();
  await expect(page).toHaveURL(/\/ro-zero\/social\?/);
  const bar = page.getByRole('navigation', { name: 'Sections of Social' });
  const sections = bar.getByRole('button');
  // Four sections: the classroom, once the fifth, is removed (D-075).
  await expect(sections).toHaveCount(4);
  await expect(page.locator('#social-class')).toHaveCount(0);
  // Each section's name stands under its icon (D-074): one short word, which is also the button's name.
  for (const [i, name] of ['Profile', 'Chat', 'Ranking', 'Teams'].entries()) {
    await expect(sections.nth(i)).toHaveAccessibleName(name);
    await expect(sections.nth(i).getByText(name, { exact: true })).toBeVisible();
  }
  await expect(sections.nth(0)).toHaveAttribute('aria-current', 'true');
  // Profile is what the Profile tab was.
  await expect(page.locator('.w-profile-char h1')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Progress' })).toBeVisible();
  for (const section of await sections.all()) {
    const box = await section.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
  await expectAccessible(page, '.w-social-bar');

  // From the keyboard: each section opens under the bar, and the focus stays on its button.
  for (const [name, title] of [
    ['Chat', 'Talk to Podi, by voice or in writing'],
    ['Ranking', 'Who has the most XP?'],
    ['Teams', 'Learn in a team of five'],
  ] as const) {
    const section = bar.getByRole('button', { name, exact: true });
    await section.focus();
    await page.keyboard.press('Enter');
    await expect(section).toBeFocused();
    await expect(section).toHaveAttribute('aria-current', 'true');
    await expect(sections.nth(0)).not.toHaveAttribute('aria-current');
    const preview = page.getByRole('region', { name: title });
    await expect(preview.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(preview.locator('.w-soc-soon')).toHaveText('Coming soon');
    await expect(preview.locator('#soc-note')).toHaveText(
      'This is a preview. Nothing here works yet.',
    );
    await expect(page.locator('.w-profile-char')).toHaveCount(0);
    await expectAccessible(page, '.w-soc');
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    for (const control of await preview.getByRole('button').all()) {
      const box = await control.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
    // What is not built says so: every button but the leaderboard's period is unavailable.
    for (const control of await preview.locator('button:not([data-action="rank-period"])').all()) {
      await expect(control).toHaveAttribute('aria-disabled', 'true');
      await expect(control).toHaveAccessibleDescription(
        'This is a preview. Nothing here works yet.',
      );
    }
  }

  // The leaderboard: example data, labelled; ten places and the learner's own; two periods.
  await bar.getByRole('button', { name: 'Ranking', exact: true }).click();
  const board = page.getByRole('region', { name: 'Who has the most XP?' });
  await expect(board.locator('.w-soc-example')).toHaveText('Example data');
  await expect(board.locator('ol.w-rank > li')).toHaveCount(10);
  await expect(board.locator('ol.w-rank > li').first()).toHaveText('1Brave Fox640 XP');
  await expect(board.locator('.w-rank-row.is-own')).toContainText('(You)');
  const periods = board.getByRole('group', { name: 'Period' }).getByRole('button');
  await expect(periods).toHaveText(['This week', 'All time']);
  await expect(periods.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await periods.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(periods.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(periods.nth(1)).toBeFocused();
  await expect(board.locator('ol.w-rank > li').first()).toHaveText('1Brave Fox9820 XP');

  // Back on Profile, and the tab is left and entered again: it opens on Profile.
  await bar.getByRole('button', { name: 'Profile' }).click();
  await expect(page.locator('.w-profile-char')).toBeVisible();
  await bar.getByRole('button', { name: 'Teams' }).click();
  await page.locator('.a-bottom [data-v="learn"]').click();
  await dock.click();
  await expect(sections.nth(0)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.w-profile-char')).toBeVisible();
});

for (const [width, lang] of [
  [320, 'ro'],
  [320, 'hu'],
  [360, 'en'],
  [480, 'hu'],
] as const)
  test(`fits every section of the Social tab at ${String(width)} px (${lang}) (D-072)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(`/map?world=ro0&done=3&noscroll&path=classic&lang=${lang}`);
    await page.locator('.a-bottom [data-v="social"]').click();
    for (const section of ['profile', 'chat', 'ranking', 'teams']) {
      await page.locator(`#social-${section}`).click();
      await page.locator(section === 'profile' ? '.w-profile-char' : '.w-soc').waitFor();
      expect(await overflow(page), section).toBeLessThanOrEqual(0);
      // Nothing is cut off inside the preview either.
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.w-soc *, .w-social-bar *')]
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 && !el.closest('.w-chat-field, .sr-only, svg'),
          )
          .map((el) => el.className),
      );
      expect(cut, section).toEqual([]);
    }
  });

test('counts the day’s learning time in the progress panel, and changes what it suggests', async ({
  page,
}) => {
  const at = (minutes: number) => new Date(2026, 11, 22, 9, minutes);
  await page.clock.setFixedTime(at(0));
  await greetedOn(page, at(0));
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  const profile = page.locator('.a-bottom [data-v="social"]');
  await profile.click();
  const panel = page.getByRole('region', { name: 'Haladás' });
  await expect(panel.locator('.stat-grid dd')).toHaveText(['340', '4', '3/8']);
  await expect(panel.locator('.w-goal-value')).toHaveText('0 / 10 perc');
  await expect(panel.locator('.w-goal-lead')).toHaveText('Ma még nem tanultál. 10 perc elég.');
  await expect(panel.locator('.w-suggest-name')).toHaveText(['Színek', 'Család']);
  await expect(panel.locator('.w-suggest-why')).toHaveText([
    'Egy mai lecke új deszkát tesz a hidadra.',
    'Ismételj át egy kész leckét, hogy megmaradjanak a szavak.',
  ]);
  await expectAccessible(page, '.w-progress');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const go = panel.getByRole('button', { name: 'Ugrás a leckéhez: Színek' });
  for (const button of await panel.getByRole('button').all())
    expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);

  // From the keyboard: the suggestion leads to its lesson on the Learn tab, and its title takes the focus.
  await go.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Színek' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('#pod-overlay [tabindex="-1"]').first()).toBeFocused();
  await expect(page.locator('.a-bottom [data-v="learn"]')).toHaveAttribute('aria-current', 'page');
  // Four minutes in the lesson, then out of it.
  await sheet.getByRole('button', { name: 'Lecke indítása' }).click();
  await expect(page.locator('#pod-overlay')).toHaveAttribute('data-kind', 'lesson');
  await page.clock.setFixedTime(at(4));
  await page.locator('#pod-overlay [data-action="close"]').first().click();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator('#node-l4')).toBeFocused();
  await profile.click();
  await expect(panel.locator('.w-goal-value')).toHaveText('4 / 10 perc');
  await expect(panel.locator('.w-goal-lead')).toHaveText('Még 6 perc a mai célig.');

  // The goal reached: the next lesson is an extra, and no repeat is asked for.
  await go.click();
  await sheet.getByRole('button', { name: 'Lecke indítása' }).click();
  await expect(page.locator('#pod-overlay')).toHaveAttribute('data-kind', 'lesson');
  await page.clock.setFixedTime(at(11));
  await page.locator('#pod-overlay [data-action="close"]').first().click();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await profile.click();
  await expect(panel.locator('.w-goal-value')).toHaveText('10 / 10 perc');
  await expect(panel.locator('.w-goal-lead')).toHaveText('A mai cél megvan. Szép munka!');
  await expect(panel.locator('.w-suggest-why')).toHaveText([
    'A cél megvan. Ha van még kedved, folytasd.',
  ]);
  await expectAccessible(page, '.w-progress');
});

test('leads from a suggestion to the chapter’s lesson on the learning path', async ({ page }) => {
  await page.goto('/map?world=ro0&done=3&steps=2&noscroll&lang=ro');
  await page.locator('.a-bottom [data-v="social"]').click();
  const panel = page.getByRole('region', { name: 'Progres' });
  await expect(panel.locator('.w-suggest-meta')).toHaveText([
    'Lecția 3 din 5',
    'Lecția 5 din 5 · cam 3 min',
  ]);
  await panel.getByRole('button', { name: 'Mergi la lecție: Culorile' }).click();
  await expect(page.locator('#pod-overlay')).toHaveAttribute('data-kind', 'step');
  await expect(page.locator('#pod-overlay [tabindex="-1"]').first()).toBeFocused();
  await expect(page.locator('.a-bottom [data-v="learn"]')).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  // Back on the map, at that lesson's stone.
  await expect(page.locator('#step-l4-3')).toBeFocused();
});

for (const [lang, title] of [
  ['ro', 'Progres'],
  ['hu', 'Haladás'],
] as const)
  test(`fits the progress panel at 320 px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/map?world=ro0&done=3&steps=2&noscroll&lang=${lang}`);
    await page.locator('.a-bottom [data-v="social"]').click();
    const panel = page.getByRole('region', { name: title });
    await expect(panel.getByRole('button')).toHaveCount(2);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    // Nothing in the panel is wider than the panel.
    expect(
      await panel.evaluate((el) =>
        [...el.querySelectorAll('*')].every(
          (x) => x.getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.5,
        ),
      ),
    ).toBe(true);
    await expectAccessible(page, '.w-progress');
  });

test('explains a still map under a reduced-motion request and turns animations on', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/map?world=ro0');
  const note = page.getByRole('note');
  await expect(note).toBeVisible();
  await note.getByRole('button').click();
  await expect(note).toHaveCount(0);
  await expect(page.locator('html')).toHaveClass(/pod-motion/);
  expect(await page.evaluate(() => localStorage.getItem('pod.book-dragon.motion'))).toBe('on');
});

test('says when the map cannot be loaded and loads it on retry', async ({ page }) => {
  let fail = true;
  await page.route('**/api/v1/map/lessons', (route) =>
    fail
      ? route.fulfill({ status: 503, json: { success: false, message: 'down' } })
      : route.fallback(),
  );
  await page.goto('/map');
  await expect(page.locator('main [role="alert"]')).toContainText('A térkép nem tölthető be.');
  fail = false;
  await page.getByRole('button', { name: 'Próbáld újra' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Válassz világot' })).toBeVisible();
});

test('scrolls today’s lesson into view on entry, and jumps back to it from the keyboard', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&path=classic');
  const current = page.locator('#node-l4');
  await expect(current).toHaveAttribute('aria-current', 'step');
  await expect(current).toBeInViewport();
  const jump = page.locator('.a-jump');
  await expect(jump).not.toHaveClass(/is-on/);
  // Away from the lesson (at the top of the map, the lesson is below its frame), the button shows and points to it.
  await page.locator('.w-mapcard').evaluate((frame) => {
    frame.scrollTo(0, 0);
  });
  await expect(jump).toHaveClass(/is-on/);
  await expect(jump).toHaveAttribute('data-dir', 'down');
  await jump.getByRole('button', { name: 'Ugrás a mai leckéhez' }).focus();
  await page.keyboard.press('Enter');
  await expect(current).toBeFocused();
  await expect(current).toBeInViewport();
  await expect(jump).not.toHaveClass(/is-on/);
});

/** How far the page itself is scrolled and could be, and how much wider than the screen it is. */
const pageScroll = (page: Page) =>
  page.evaluate(() => ({
    y: Math.round(window.scrollY),
    room: document.documentElement.scrollHeight - window.innerHeight,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));

test('fills the screen with the map, which scrolls inside its frame while the page stays (D-055)', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  await page.locator('.w-world .cp-plate').first().waitFor();
  const frame = page.locator('.w-mapcard');
  const top = () => frame.evaluate((el) => Math.round(el.scrollTop));
  // One screen: the page has nowhere to scroll to, and the frame takes the room between the header and the dock.
  expect(await pageScroll(page)).toEqual({ y: 0, room: 0, overflow: 0 });
  const [box, header, dock] = await Promise.all(
    ['.w-mapcard', '.a-top', '.a-bottom'].map((s) => page.locator(s).boundingBox()),
  );
  if (!box || !header || !dock) throw new Error('no layout');
  expect(box.y).toBeGreaterThanOrEqual(header.y + header.height);
  expect(box.y + box.height).toBeLessThanOrEqual(dock.y);
  expect(box.height).toBeGreaterThan(dock.y - (header.y + header.height) - 48);
  // The map is taller than its frame, and moves inside it: to its last lesson, which is clear of the dock.
  expect(await top()).toBe(0);
  await expect(page.locator('#node-l1')).not.toBeInViewport();
  await frame.evaluate((el) => {
    el.scrollBy(0, 400);
  });
  expect(await top()).toBe(400);
  await frame.evaluate((el) => {
    el.scrollTo(0, el.scrollHeight);
  });
  await expect(page.locator('#node-l1')).toBeInViewport({ ratio: 1 });
  // The page did not move, and cannot be moved.
  await page.evaluate(() => {
    window.scrollBy(0, 500);
  });
  expect(await pageScroll(page)).toEqual({ y: 0, room: 0, overflow: 0 });

  // The bridge is a small meter beside the XP in the header, and no longer a card around the map.
  const bridge = page.locator('.a-top .chip-bridge');
  await expect(bridge).toBeVisible();
  await expect(bridge).toHaveAttribute('title', 'A híd épül · 7/12 palló');
  await expect(bridge.locator('.g-meter-txt')).toHaveText('7/12');
  await expect(page.locator('.a-top .chip-bridge + .chip-xp')).toBeVisible();
  await expect(page.locator('.w-bridgecard, .a-rail, .a-main .w-below')).toHaveCount(0);

  // The other tabs are pages that scroll, with the same header; back on the map, the page is one screen again.
  await page.locator('.a-bottom [data-v="social"]').click();
  await page.locator('pod-profile-tab').waitFor({ state: 'attached' });
  await expect(bridge).toBeVisible();
  expect((await pageScroll(page)).room).toBeGreaterThan(0);
  await page.locator('.a-bottom [data-v="learn"]').click();
  await frame.waitFor();
  expect(await pageScroll(page)).toEqual({ y: 0, room: 0, overflow: 0 });
});

for (const lang of ['ro', 'hu', 'en'] as const)
  test(`fits the header’s meters and the map’s frame at 320 px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/map?world=ro0&done=3&noscroll&lang=${lang}`);
    await page.locator('.w-world .cp-plate').first().waitFor();
    expect(await pageScroll(page)).toEqual({ y: 0, room: 0, overflow: 0 });
    // The logo, the two meters and the gear stand side by side inside the header, none over another.
    const boxes = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.a-top .a-brand, .a-top .chip-bridge, .a-top .chip-xp, .a-top .w-soundbtn',
        ),
      ].map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right };
      }),
    );
    expect(boxes).toHaveLength(4);
    for (const [i, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
      if (i) expect(box.left).toBeGreaterThanOrEqual((boxes[i - 1]?.right ?? 0) - 0.5);
    }
    // The frame keeps a usable height on a small phone.
    expect((await page.locator('.w-mapcard').boundingBox())?.height).toBeGreaterThan(320);
    await expectAccessible(page, '.a-top');
  });

test('places every lesson nameplate inside the map, without overlaps', async ({ page }) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  await page.locator('.w-world .cp-plate').first().waitFor();
  const boxes = await page.evaluate(() => {
    const map = document.querySelector('.w-mapcard .map')?.getBoundingClientRect();
    return {
      map: map && { l: map.left, r: map.right },
      labels: [...document.querySelectorAll('.w-mapcard .cp-label')].map((l) => {
        const b = l.getBoundingClientRect();
        return { l: b.left, r: b.right, t: b.top, b: b.bottom };
      }),
    };
  });
  expect(boxes.labels).toHaveLength(9);
  for (const [i, a] of boxes.labels.entries()) {
    expect(a.l).toBeGreaterThanOrEqual((boxes.map?.l ?? 0) - 1);
    expect(a.r).toBeLessThanOrEqual((boxes.map?.r ?? 0) + 1);
    for (const b of boxes.labels.slice(i + 1))
      expect(
        Math.min(a.r, b.r) > Math.max(a.l, b.l) && Math.min(a.b, b.b) > Math.max(a.t, b.t),
      ).toBe(false);
  }
});

test('takes a lesson from the keyboard and walks on to the next one', async ({ page }) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  const node = page.locator('#node-l4');
  await node.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Színek' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('#sheet-title')).toBeFocused();
  await expect(page.locator('html')).toHaveClass(/pod-locked/);
  await page.getByRole('button', { name: 'Lecke indítása' }).click();
  await expect(page.locator('#lesson-title')).toBeFocused();
  // Two choices with their number keys, then the typed word with a diacritic key.
  // The number keys choose (focus goes to the option chosen); Tab reaches the check button. After a right answer
  // focus is on the next button.
  for (const [i, n, v] of [
    [1, '1', 'verde'],
    [2, '3', 'albastru'],
  ] as const) {
    await expect(page.locator('.lesson-count')).toHaveText(`${String(i)}/3`);
    await page.keyboard.press(n);
    await expect(page.locator(`.opt[data-v="${v}"]`)).toBeFocused();
    await page.locator('.lesson-foot .btn').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.q-feedback')).toHaveText('Helyes.');
    await expect(page.locator('.lesson-foot .btn')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.lesson-count')).toHaveText('3/3');
  const field = page.locator('#type-in');
  await field.fill('ro');
  await page.locator('[data-c="ș"]').click();
  await field.press('u');
  await field.press('Enter');
  await expect(page.locator('.q-feedback')).toHaveText('Helyes.');
  await field.press('Enter');
  await expect(page.locator('#done-title')).toHaveText('Lecke kész');
  await expect(page.locator('.done-stats dd').nth(1)).toHaveText('3/3');
  await page.getByRole('button', { name: 'Vissza a térképhez' }).click();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator('html')).not.toHaveClass(/pod-locked/);
  await expect(node).toBeFocused();
  await expect(page.locator('#node-l5')).toHaveAttribute('aria-current', 'step');
  // The marker walks to lesson 5 (N[4] = 92, 846 of 400 × 1400).
  await expect(page.locator('.pod-marker')).toHaveAttribute('style', /left: ?23%.*top: ?60\.4%/, {
    timeout: 8000,
  });
  await expect(page.locator('.a-top .chip-xp b')).toHaveText('370');
});

test('refuses to start a locked lesson and closes its sheet with Escape', async ({ page }) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  await page.locator('#node-l6').click();
  const start = page.locator('.sheet-foot .btn');
  await expect(start).toBeDisabled();
  await expect(page.locator('.sheet-lock')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator('#node-l6')).toBeFocused();
});

test('finds a treasure from the keyboard, wears its item and returns to its chest', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  await page.locator('#spot-hives').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#spot-title')).toBeFocused();
  await page.getByRole('button', { name: 'Szuper' }).click();
  await expect(page.locator('#spot-hives')).toBeFocused();
  await expect(page.locator('#spot-hives')).toHaveClass(/is-found/);
  // The fields' next chest appears: the scarecrow's hat.
  await page.locator('#spot-crow').click();
  await page.getByRole('button', { name: 'Felveszem' }).click();
  await expect(page.locator('.pod-toast')).toHaveText('Feloldva: Szalmakalap');
  await expect(page.locator('#spot-crow')).toBeFocused();
});

test('lets Podi grow after a lesson, then walks on in the new form', async ({ page }) => {
  await page.goto('/map?world=ro0&done=4&noscroll&path=classic');
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-3/);
  await page.locator('#node-l5').click();
  await page.getByRole('button', { name: 'Lecke indítása' }).click();
  for (const answer of ['carte', 'scaun']) {
    await page.locator(`.opt[data-v="${answer}"]`).click();
    await page.locator('.lesson-foot .btn').click();
    await page.locator('.lesson-foot .btn').click();
  }
  await page.locator('#type-in').fill('pix');
  await page.locator('#type-in').press('Enter');
  await page.locator('#type-in').press('Enter');
  await page.getByRole('button', { name: 'Vissza a térképhez' }).click();
  // Podi grows first: the evolution sheet opens and takes focus; the marker waits on lesson 5.
  const evo = page.getByRole('dialog', { name: 'Podi megnőtt!' });
  await expect(evo).toBeVisible();
  await expect(page.locator('#evo-title')).toBeFocused();
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-3/);
  await page.keyboard.press('Escape');
  await expect(evo).toBeHidden();
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-4/);
  // …and then walks to lesson 6 (N[5] = 256, 744 of 400 × 1400).
  await expect(page.locator('.pod-marker')).toHaveAttribute('style', /left: ?64%.*top: ?53\.1%/, {
    timeout: 8000,
  });
});

test('plays the bridge cinematic from the Design Lab and returns to today’s lesson', async ({
  page,
}) => {
  // The Design Lab is an internal tool, shown with ?lab outside production builds.
  await page.goto('/map?world=ro0&done=3&calm&noscroll&path=classic&lab');
  await page.locator('#cine-play-m').click();
  const cine = page.getByRole('dialog', { name: 'Város' });
  await expect(cine).toBeVisible();
  await expect(page.locator('#cine-title')).toBeFocused();
  await expect(page.locator('.w-cine')).toHaveClass(/is-end/);
  await page.keyboard.press('Escape');
  await expect(cine).toBeHidden();
  await expect(page.locator('#node-l4')).toBeFocused();
});

test('dresses the character in the studio from the keyboard and returns to its button', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  // The studio's door is the Profile tab's button: the greeting's went with its card (D-054).
  await expect(page.locator('#studio-open')).toHaveCount(0);
  await page.locator('.a-bottom [data-v="social"]').click();
  await page.locator('#studio-open-2').focus();
  await page.keyboard.press('Enter');
  const studio = page.getByRole('dialog', { name: 'Karaktered' });
  await expect(studio).toBeVisible();
  await expect(page.locator('#studio-title')).toBeFocused();
  // Focus stays inside: from the last control, Tab wraps to the first.
  await page.locator('#pod-overlay [data-k="hairC"][data-v="5"]').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#pod-overlay .icon-btn[data-action="close"]')).toBeFocused();
  // A choice keeps focus on it; a cosmetic still to be found is refused with a hint.
  const curly = page.locator('#pod-overlay [data-k="hair"][data-v="curly"]');
  await curly.focus();
  await page.keyboard.press('Enter');
  await expect(curly).toBeFocused();
  await expect(curly).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#pod-overlay [data-action="stab"][data-v="extras"]').click();
  const strawhat = page.locator('#pod-overlay [data-k="hat"][data-v="strawhat"]');
  await strawhat.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.pod-toast')).toHaveText('Keresd a térképen');
  await expect(strawhat).toHaveAttribute('aria-pressed', 'false');
  // The name shows on the page once the studio closes.
  await page.locator('#w-name').fill('Ana');
  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
  await expect(page.locator('#studio-open-2')).toBeFocused();
  await expect(page.locator('.w-profile-char h1')).toHaveText('Ana');
});

test('sets the graphics quality in the settings, kept on the device (D-070)', async ({ page }) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  const card = page.locator('.w-mapcard');
  await expect(card).toHaveAttribute('data-detail', 'rich');
  await openMapSettings(page);
  const choices = page.getByRole('group', { name: 'Grafikai minőség' }).getByRole('button');
  await expect(choices).toHaveText(['Automatikus', 'Magas', 'Alacsony']);
  await expect(page.locator('#q-auto')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.w-set-quality .w-motion-now')).toHaveText(
    'Most: a térkép minden részlettel.',
  );
  for (const choice of await choices.all())
    expect((await choice.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expectAccessible(page, '.w-set-quality');
  await expectAccessible(page, '.w-motionset');
  // Low, from the keyboard: the choice keeps the focus, says so, and the map behind is the simpler one.
  await page.locator('#q-low').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#q-low')).toBeFocused();
  await expect(page.locator('#q-low')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Grafikai minőség: Alacsony');
  await expect(page.locator('.w-set-quality .w-motion-now')).toHaveText('Most: egyszerűbb térkép.');
  await expect(card).toHaveAttribute('data-detail', 'lite');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  // The next visit keeps it; High brings every detail back.
  await page.reload();
  await expect(card).toHaveAttribute('data-detail', 'lite');
  await openMapSettings(page);
  await expect(page.locator('#q-low')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#q-high').click();
  await expect(card).toHaveAttribute('data-detail', 'rich');
});

/** The page's marks for the accessibility options that are on (D-073). */
const accessMarks = (page: Page) =>
  page
    .locator('pod-map-page')
    .evaluate((el) => ['data-text', 'data-contrast', 'data-hand'].map((a) => el.getAttribute(a)));

test('sets the accessibility options in the settings, kept on the device (D-073)', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic&lang=en');
  expect(await accessMarks(page)).toEqual([null, null, null]);
  await openMapSettings(page);
  const box = page.getByRole('region', { name: 'Accessibility' });
  const switches = box.getByRole('switch');
  await expect(switches).toHaveCount(3);
  for (const [i, name] of ['Larger text', 'High contrast', 'Sound-free mode'].entries()) {
    await expect(switches.nth(i)).toHaveAccessibleName(name);
    await expect(switches.nth(i)).toHaveAttribute('aria-checked', 'false');
  }
  await expect(switches.nth(0)).toHaveAccessibleDescription(
    'Text and buttons are drawn a fifth larger on the pages and in the sheets.',
  );
  const hands = box.getByRole('group', { name: 'One-handed mode' }).getByRole('button');
  await expect(hands).toHaveText(['Off', 'Left hand', 'Right hand']);
  for (const hand of await hands.all())
    expect((await hand.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expectAccessible(page, '.w-set-access');
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // Larger text, from the keyboard: the switch keeps the focus and says so; the sheet is a fifth larger and whole.
  const title = page.locator('#audio-title');
  const before = (await title.boundingBox())?.height ?? 0;
  await switches.nth(0).focus();
  await page.keyboard.press('Enter');
  await expect(switches.nth(0)).toBeFocused();
  await expect(switches.nth(0)).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Larger text: on');
  expect(await accessMarks(page)).toEqual(['large', null, null]);
  expect(((await title.boundingBox())?.height ?? 0) / before).toBeCloseTo(1.2, 1);
  expect((await page.locator('.pod-sheet').boundingBox())?.y).toBeGreaterThan(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // High contrast: the notes under the options are ink on white.
  await switches.nth(1).click();
  expect(await accessMarks(page)).toEqual(['large', 'high', null]);
  await expect(page.locator('#access-largeText-desc')).toHaveCSS('color', 'rgb(30, 42, 59)');
  await expectAccessible(page, '.w-set-access');
  await expectAccessible(page, '.w-set-quality');

  // One-handed, left: the sheet is lower and its close button is at the left.
  const screen = page.viewportSize() ?? { width: 0, height: 0 };
  await page.locator('#hand-left').click();
  await expect(page.locator('#hand-left')).toBeFocused();
  await expect(page.locator('#hand-left')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('One-handed mode: Left hand');
  expect(await accessMarks(page)).toEqual(['large', 'high', 'left']);
  const sheet = await page.locator('.pod-sheet').boundingBox();
  expect(sheet?.y).toBeGreaterThanOrEqual(screen.height * 0.35);
  const close = page.locator('.pod-sheet .sheet-head [data-action="close"]');
  expect((await close.boundingBox())?.x).toBeLessThan(screen.width / 2);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await close.click();

  // A lesson's sheet is lower too, and its main button stays in sight, under the thumb.
  await page.locator('#node-l4').click();
  await expect(page.locator('#pod-overlay .sheet-foot .btn-primary')).toBeInViewport({ ratio: 1 });
  await page.locator('#pod-overlay .sheet-head [data-action="close"]').click();
  await expect(page.locator('#pod-overlay .pod-sheet')).toHaveCount(0);

  // The header is above the dock, with the settings gear at the left; the map's frame ends above it.
  const reach = async () => {
    const top = await page.locator('.a-top').boundingBox();
    const gear = await page.locator('#sound-btn').boundingBox();
    const dock = await page.locator('.a-bottom').boundingBox();
    return { top, gear, dock };
  };
  let at = await reach();
  expect(at.top?.y).toBeGreaterThan(screen.height / 2);
  expect((at.top?.y ?? 0) + (at.top?.height ?? 0)).toBeLessThanOrEqual((at.dock?.y ?? 0) + 1);
  expect((at.gear?.x ?? 0) + (at.gear?.width ?? 0) / 2).toBeLessThan(screen.width / 2);
  // A page that scrolls starts lower, so that its first controls are within reach.
  await page.locator('.a-bottom [data-v="social"]').click();
  expect((await page.locator('#social-profile').boundingBox())?.y).toBeGreaterThanOrEqual(
    screen.height * 0.28,
  );
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // The next visit keeps the options; the right hand has the gear and the close button at the right.
  await page.reload();
  await page.locator('.w-world').waitFor();
  expect(await accessMarks(page)).toEqual(['large', 'high', 'left']);
  await openMapSettings(page);
  await expect(switches.nth(0)).toHaveAttribute('aria-checked', 'true');
  await expect(switches.nth(1)).toHaveAttribute('aria-checked', 'true');
  await page.locator('#hand-right').click();
  await expect(page.locator('#hand-right')).toBeFocused();
  await expect(page.locator('#hand-right')).toHaveAttribute('aria-pressed', 'true');
  await expect(close).toBeVisible();
  expect(await close.evaluate((el) => el.getBoundingClientRect().x)).toBeGreaterThan(
    screen.width / 2,
  );
  await close.click();
  at = await reach();
  expect((at.gear?.x ?? 0) + (at.gear?.width ?? 0) / 2).toBeGreaterThan(screen.width / 2);
  // Off again: the page is as it was.
  await openMapSettings(page);
  await page.locator('#hand-both').click();
  await expect(page.locator('#hand-both')).toHaveAttribute('aria-pressed', 'true');
  await switches.nth(0).click();
  await expect(switches.nth(0)).toHaveAttribute('aria-checked', 'false');
  await switches.nth(1).click();
  await expect(switches.nth(1)).toHaveAttribute('aria-checked', 'false');
  expect(await accessMarks(page)).toEqual([null, null, null]);
  await close.click();
  expect((await page.locator('.a-top').boundingBox())?.y).toBeLessThan(10);
});

test('high contrast leaves no text below the contrast of WCAG AA on the main screens (D-073)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'pod.map.access.v1',
      JSON.stringify({ largeText: false, highContrast: true, soundFree: false, hand: 'both' }),
    );
  });
  // The dock's current name (D-074) stands on the sliding gold tile, which a pseudo-element draws: axe cannot see it
  // and would measure the name against the bar's teal. It is left out of the scan and measured against the tile here.
  const CURRENT_NAME = '.a-bottom .nav-item.is-on > span:last-child';
  const contrast = async (screen: string) => {
    const scan = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .exclude(CURRENT_NAME)
      .analyze();
    expect(
      scan.violations.flatMap((v) => v.nodes.map((n) => n.html.slice(0, 80))),
      screen,
    ).toEqual([]);
    const ratio = await page.evaluate((selector) => {
      const name = document.querySelector(selector),
        tile = document.querySelector('.a-bottom .nav-slime');
      if (!name || !tile) return 0;
      const luminance = (colour: string) => {
        const [r = 0, g = 0, b = 0] = (colour.match(/[\d.]+/g) ?? []).map((v) => {
          const c = Number(v) / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [light, dark] = [
        luminance(getComputedStyle(name).color),
        luminance(getComputedStyle(tile, '::before').backgroundColor),
      ].sort((a, b) => b - a);
      return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
    }, CURRENT_NAME);
    expect(ratio, `${screen}: the dock's current name on its tile`).toBeGreaterThanOrEqual(4.5);
  };
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic&lang=en');
  await page.locator('.w-world').waitFor();
  await contrast('learn');
  for (const tab of ['practice', 'podi', 'opps', 'social']) {
    await page.locator(`.a-bottom [data-v="${tab}"]`).click();
    await expect(page.locator('.w-world')).toHaveAttribute('data-tab', tab);
    await contrast(tab);
  }
  for (const section of ['chat', 'ranking', 'teams']) {
    await page.locator(`#social-${section}`).click();
    await page.locator('.w-soc').waitFor();
    await contrast(section);
  }
  await openMapSettings(page);
  await contrast('settings');
  await page.locator('.pod-sheet .sheet-head [data-action="close"]').click();
  // A lesson: its sheet, a question, and the answer's feedback with the button that follows it.
  await page.locator('.a-bottom [data-v="learn"]').click();
  await page.locator('#node-l4').click();
  await expect(page.locator('#pod-overlay .sheet-foot .btn-primary')).toBeVisible();
  await contrast('lesson sheet');
  await page.locator('#pod-overlay .sheet-foot .btn-primary').click();
  await expect(page.locator('#pod-overlay')).toHaveAttribute('data-kind', 'lesson');
  await contrast('question');
  await page.locator('#pod-overlay .opt').first().click();
  await page.locator('#pod-overlay .lesson-foot .btn').click();
  await expect(page.locator('#pod-overlay .q-feedback')).toBeVisible();
  await contrast('feedback');
});

test('the sound-free mode turns the sound off and shows what would be heard as a caption (D-073)', async ({
  page,
  browserName,
}) => {
  // Sound can be on only where the browser has Web Audio (Playwright's WebKit on Windows has none).
  const audible = browserName === 'chromium';
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic&lang=en');
  await openMapSettings(page);
  const sounds = page.locator('#audio-toggle');
  const mode = page.getByRole('switch', { name: 'Sound-free mode' });
  if (audible) {
    await sounds.click();
    await expect(sounds).toHaveAttribute('aria-checked', 'true');
  }
  await mode.click();
  await expect(mode).toHaveAttribute('aria-checked', 'true');
  await expect(sounds).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#sounds-held')).toHaveText(
    'Sound-free mode is on. Turning the sounds on turns it off.',
  );
  await expect(page.locator('#sound-btn')).toHaveAccessibleName(/sound off/);
  await page.locator('.pod-sheet .sheet-head [data-action="close"]').click();

  // A lesson's answer: what the sound would say is written at the top of the screen, for a moment.
  await page.locator('#node-l4').click();
  await page.locator('#pod-overlay .sheet-foot .btn-primary').click();
  await expect(page.locator('#pod-overlay')).toHaveAttribute('data-kind', 'lesson');
  await expect(page.locator('.pod-caption')).toHaveCount(0);
  await page.locator('#pod-overlay .opt').first().click();
  await page.locator('#pod-overlay .lesson-foot .btn').click();
  const caption = page.locator('.pod-caption');
  await expect(caption).toHaveText(/^(Correct answer|Try again)$/);
  // It is over the lesson's bar, not over the question, and a press goes through it.
  expect((await caption.boundingBox())?.y).toBeLessThan(60);
  await expect(caption).toHaveCSS('pointer-events', 'none');
  await expect(caption).toHaveCount(0, { timeout: 6000 });
  await page.locator('#pod-overlay [data-action="close"]').first().click();

  // The next visit keeps the mode; turning the sounds on ends it.
  await page.reload();
  await openMapSettings(page);
  await expect(mode).toHaveAttribute('aria-checked', 'true');
  if (!audible) return;
  await sounds.click();
  await expect(sounds).toHaveAttribute('aria-checked', 'true');
  await expect(mode).toHaveAttribute('aria-checked', 'false');
});

for (const [width, lang] of [
  [320, 'hu'],
  [360, 'ro'],
  [480, 'en'],
] as const)
  test(`fits the tabs and the settings with larger text, high contrast and one hand at ${String(width)} px (${lang}) (D-073)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(() => {
      localStorage.setItem(
        'pod.map.access.v1',
        JSON.stringify({ largeText: true, highContrast: true, soundFree: false, hand: 'right' }),
      );
    });
    await page.goto(`/map?world=ro0&done=3&noscroll&path=classic&lang=${lang}`);
    expect(await accessMarks(page)).toEqual(['large', 'high', 'right']);
    expect(await overflow(page), 'learn').toBeLessThanOrEqual(0);
    for (const tab of ['practice', 'podi', 'opps', 'social']) {
      await page.locator(`.a-bottom [data-v="${tab}"]`).click();
      await expect(page.locator('.w-world')).toHaveAttribute('data-tab', tab);
      expect(await overflow(page), tab).toBeLessThanOrEqual(0);
    }
    for (const section of ['chat', 'ranking', 'teams']) {
      await page.locator(`#social-${section}`).click();
      await page.locator('.w-soc').waitFor();
      expect(await overflow(page), section).toBeLessThanOrEqual(0);
    }
    await openMapSettings(page);
    expect(await overflow(page), 'settings').toBeLessThanOrEqual(0);
    // Nothing in the settings is wider than the sheet.
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.pod-sheet .sheet-body *')]
        // A switch's touch area is larger than the switch (an 8 px margin around it), which is not text cut off.
        .filter(
          (el) =>
            el.scrollWidth > el.clientWidth + 1 &&
            !el.closest('.sr-only, svg, .switch') &&
            !el.querySelector('.switch'),
        )
        .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${el.textContent}`),
    );
    expect(cut).toEqual([]);
  });

test('Automatic makes the map simpler on a device that does not keep 30 frames a second (D-070)', async ({
  page,
}) => {
  // The tests' browser says that it is automated, and the map does not measure one: this visit says that it is a
  // learner's. Its frames come every 60 ms, as on a device too slow for the full detail.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => {
        callback(performance.now());
      }, 60);
    window.cancelAnimationFrame = (id) => {
      window.clearTimeout(id);
    };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  const card = page.locator('.w-mapcard');
  await expect(card).toHaveAttribute('data-detail', 'rich');
  await expect(card).toHaveAttribute('data-detail', 'lite', { timeout: 15_000 });
  await expect(page.locator('.pod-toast')).toHaveText(
    'A térkép most egyszerűbb, hogy simán fusson.',
  );
  // The settings say why, and High takes the full detail back for good: nothing lowers it again.
  await openMapSettings(page);
  await expect(page.locator('#q-auto')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.w-set-quality .w-motion-now')).toHaveText(
    'Most: egyszerűbb térkép, mert ez az eszköz lassan futott.',
  );
  await page.locator('#q-high').click();
  await page.keyboard.press('Escape');
  await expect(card).toHaveAttribute('data-detail', 'rich');
  await page.waitForTimeout(8000);
  await expect(card).toHaveAttribute('data-detail', 'rich');
});

test('sets sound and animations in the settings from the keyboard, kept for the next visit, and returns to the gear', async ({
  page,
  browserName,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  const gear = page.locator('#sound-btn');
  await gear.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Beállítások' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('#audio-title')).toBeFocused();
  // Focus stays inside: from the last control (the sounds' switch while sound is off), Tab wraps to the first.
  await page.locator('#audio-toggle').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#pod-overlay .icon-btn[data-action="close"]')).toBeFocused();
  // Calm keeps focus on its button and says so.
  await page.locator('#mo-calm').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mo-calm')).toBeFocused();
  await expect(page.locator('#mo-calm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Animációk: Nyugodt');
  await expect(page.locator('body')).toHaveClass(/is-calm/);
  // One switch for the sounds (D-067), and no volumes while sound is off.
  const toggle = page.getByRole('switch', { name: 'Hangok' });
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#pod-overlay .w-vols')).toHaveCount(0);
  // Sound turns on inside the key press where the browser has Web Audio (Playwright's WebKit on Windows has none).
  await toggle.focus();
  await page.keyboard.press('Enter');
  if (browserName === 'chromium') {
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(gear).toHaveClass(/is-on/);
    await expect(page.locator('#pod-overlay .w-audio-now')).toContainText('Most szól:');
    // The volumes show now. A slider moves with the arrow keys; its readout follows.
    await page.locator('#vol-music').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#vol-music')).toHaveAttribute('aria-valuetext', '50%');
    await expect(page.locator('output[for="vol-music"]')).toHaveText('50%');
  } else await expect(gear).toHaveClass(/is-off/);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(gear).toBeFocused();
  // The next visit keeps the volume and the animations.
  await page.reload();
  if (browserName === 'chromium') {
    // Sound was on: the first press on the gear's icon only resumes it, as in the prototype.
    await page.locator('#sound-btn').click();
    await expect(page.locator('#sound-btn')).toHaveClass(/is-on/);
    await expect(sheet).toBeHidden();
  }
  await page.locator('#sound-btn').click();
  await expect(page.locator('#mo-calm')).toHaveAttribute('aria-pressed', 'true');
  if (browserName === 'chromium')
    await expect(page.locator('#vol-music')).toHaveAttribute('aria-valuetext', '50%');
});

// Talk with Podi is kept for later use: learners have no entry to it, and its card is an internal tool (?lab).
test('talks with Podi from the keyboard and returns to its card', async ({ page, browserName }) => {
  await page.goto('/map?world=ro0&done=3&noscroll&calm&path=classic&lab');
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  const card = page.locator('[data-action="talk"]');
  await card.focus();
  await page.keyboard.press('Enter');
  const talk = page.getByRole('dialog', { name: 'Beszélgetés Podival' });
  await expect(talk).toBeVisible();
  await expect(page.locator('#t-title')).toBeFocused();
  await page.locator('#talk-root [data-t="start"]').focus();
  await page.keyboard.press('Enter');
  // Podi's first lines come at once in calm mode; the answers take focus; the keys 1–3 pick one.
  await expect(page.locator('#talk-root .t-opt').first()).toBeFocused();
  await page.keyboard.press('2');
  await expect(page.locator('#talk-root .t-opt[data-v="1"]')).toBeDisabled();
  await page.keyboard.press('1');
  const input = page.locator('#t-in');
  await expect(input).toBeFocused();
  // After a drawing (the hint) the field's caret is at its start, as in the prototype: ă goes in front (WebKit selects
  // the whole text instead, in the prototype too, so ă replaces it).
  await input.fill('Aș vrea');
  await page.locator('#talk-root [data-t="hint"]').click();
  await expect(page.locator('#talk-root .t-msg.k-hint')).toHaveCount(1);
  await page.locator('#talk-root [data-t="dia"][data-c="ă"]').click();
  await expect(page.locator('#t-in')).toHaveValue(browserName === 'webkit' ? 'ă' : 'ăAș vrea');
  await page.locator('#t-in').fill('Aș vrea și o pâine');
  await page.keyboard.press('Enter');
  await expect(page.locator('#talk-root .t-msg.t-me.is-ok').last()).toHaveText(
    'Aș vrea și o pâine',
  );
  await page.keyboard.press('Escape');
  await expect(talk).toBeHidden();
  await expect(card).toBeFocused();
});

test('plays the roleplay from the keyboard, asks before leaving, and returns to its card', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&calm&path=classic');
  // The scenes' card is in the Practice tab (D-065).
  await page.locator('.a-bottom [data-v="practice"]').click();
  const dock = page.locator('.a-main [data-action="rphub"]');
  await dock.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Beszélgetés Podival' })).toBeVisible();
  await expect(page.locator('#rp-hub-title')).toBeFocused();
  await page.locator('#pod-overlay [data-rp="start"]').focus();
  await page.keyboard.press('Enter');
  // calm: the scene lands at once and the answers take focus; A–C (or 1–3) answer
  await expect(page.locator('#pod-overlay .rp-opt').first()).toBeFocused();
  await page.keyboard.press('a');
  await expect(page.locator('#pod-overlay .rp-tip')).toBeVisible();
  await page.keyboard.press('2');
  await expect(page.locator('#pod-overlay .rp-root')).toHaveAttribute('data-state', 'awaiting');
  await expect(page.locator('#pod-overlay .rp-steps li').nth(1)).toHaveClass('is-now');
  // Escape asks first; Stay keeps the conversation
  await page.keyboard.press('Escape');
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toBeVisible();
  await expect(page.locator('#pod-overlay [data-rp="stay"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(confirm).toBeHidden();
  await page.keyboard.press('Escape');
  await page.locator('#pod-overlay [data-rp="exit"]').click();
  await expect(page.locator('#rp-hub-title')).toBeFocused();
  // Escape on the hub closes it, back to the card that opened it
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(dock).toBeFocused();
});
