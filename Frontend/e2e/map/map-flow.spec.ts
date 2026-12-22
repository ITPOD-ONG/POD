import { chooseMapLanguage, expect, test } from '../fixtures';

// The map's behaviour around the markup: document state, keyboard use, saved settings and the API states.
// The tests that walk the map's checkpoints run on the classic map (path=classic), which they were written for; the
// learning path, the map's default since D-038, has its own in map-path-flow.spec.ts.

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
  await page.goto('/hu');
  await page.getByRole('button', { name: 'Mintalecke indítása' }).waitFor();
  await expect(page).toHaveTitle('POD development foundation');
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
  await expect(page.getByRole('heading', { level: 1, name: 'Ismétlésre vár' })).toBeVisible();
  // The world selection is offered in the Profile tab only (D-045).
  await expect(page.locator('#worlds-open')).toHaveCount(0);
  await page.locator('.a-bottom [data-v="profile"]').focus();
  await page.keyboard.press('Enter');
  await page.locator('#worlds-open').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.w-worlds-h')).toBeFocused();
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

test('remembers calm mode on this device under the prototype key', async ({ page }) => {
  await page.goto('/map?world=ro0');
  await page.locator('.a-bottom [data-v="profile"]').click();
  await page.getByRole('switch').click();
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Nyugodt mód: ON');
  expect(await page.evaluate(() => localStorage.getItem('pod.book-dragon.motion'))).toBe('calm');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/is-calm/);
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
  await page.goto('/map?world=ro0&done=5&path=classic');
  const current = page.locator('#node-l6');
  await expect(current).toHaveAttribute('aria-current', 'step');
  await expect(current).toBeInViewport();
  const jump = page.locator('.a-jump');
  await expect(jump).not.toHaveClass(/is-on/);
  // Away from the lesson, the button shows and points to it.
  await page.evaluate(() => scrollTo(0, 0));
  await expect(jump).toHaveClass(/is-on/);
  await expect(jump).toHaveAttribute('data-dir', 'down');
  await jump.getByRole('button', { name: 'Ugrás a mai leckéhez' }).focus();
  await page.keyboard.press('Enter');
  await expect(current).toBeFocused();
  await expect(current).toBeInViewport();
  await expect(jump).not.toHaveClass(/is-on/);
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
  await expect(page.locator('.a-main .w-surprises .w-h2')).toHaveText('1/8 megtalálva');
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
  await page.goto('/map?world=ro0&done=3&calm&noscroll&path=classic');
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
  await page.locator('#studio-open').focus();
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
  await expect(page.locator('#studio-open')).toBeFocused();
  await expect(page.locator('.w-hello .a-kicker')).toContainText('Ana');
});

test('sets sound and animations from the keyboard, kept for the next visit, and returns to the gear', async ({
  page,
  browserName,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&path=classic');
  const gear = page.locator('#sound-btn');
  await gear.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Hang és animációk' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('#audio-title')).toBeFocused();
  // Focus stays inside: from the last control, Tab wraps to the first.
  await page.locator('#vol-voice').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#pod-overlay .icon-btn[data-action="close"]')).toBeFocused();
  // Calm keeps focus on its button and says so.
  await page.locator('#mo-calm').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mo-calm')).toBeFocused();
  await expect(page.locator('#mo-calm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Animációk: Nyugodt');
  await expect(page.locator('body')).toHaveClass(/is-calm/);
  // A slider moves with the arrow keys; its readout follows.
  await page.locator('#vol-music').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#vol-music')).toHaveAttribute('aria-valuetext', '50%');
  await expect(page.locator('output[for="vol-music"]')).toHaveText('50%');
  // Sound turns on inside the key press where the browser has Web Audio (Playwright's WebKit on Windows has none).
  await page.locator('#audio-on').focus();
  await page.keyboard.press('Enter');
  if (browserName === 'chromium') {
    await expect(page.locator('#audio-mute')).toBeFocused();
    await expect(gear).toHaveClass(/is-on/);
    await expect(page.locator('#pod-overlay .w-audio-now')).toContainText('Most szól:');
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
  await expect(page.locator('#vol-music')).toHaveAttribute('aria-valuetext', '50%');
});

test('talks with Podi from the keyboard and returns to its card', async ({ page, browserName }) => {
  await page.goto('/map?world=ro0&done=3&noscroll&calm&path=classic');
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

test('plays the roleplay from the keyboard, asks before leaving, and returns to the dock', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll&calm&path=classic');
  const dock = page.locator('.a-bottom [data-action="rphub"]');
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
  // Escape on the hub closes it, back to the dock's Podi
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(dock).toBeFocused();
});
