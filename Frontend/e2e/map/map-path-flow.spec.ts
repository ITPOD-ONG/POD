import { chooseMapLanguage, type Page, expect, test } from '../fixtures';

// The learning path (Phase 8, D-038) around its markup: keyboard use, what a step awards, where the map takes the
// learner, and what a chapter's media loads and when. The states' markup is compared in map-snapshots.spec.ts.

const XP = '.a-top .chip-xp b';
// The bridge card's plank count, below the map on a phone.
const PLANKS = '.a-top .chip-bridge .g-meter-txt';
const MAIN_BTN = '#pod-overlay .lesson-foot .btn';

/** Lesson 4's three questions (Színek / Culorile), answered right at the first attempt, to its reward screen. */
async function answerColours(page: Page): Promise<void> {
  for (const answer of ['verde', 'albastru']) {
    await page.locator(`#pod-overlay .opt[data-v="${answer}"]`).click();
    await page.locator(MAIN_BTN).click();
    await page.locator(MAIN_BTN).click();
  }
  await page.locator('#type-in').fill('roșu');
  await page.locator(MAIN_BTN).click();
  await page.locator(MAIN_BTN).click();
  await expect(page.locator('#done-title')).toHaveText('Lecke kész');
}

/*
 * TEST DATA ONLY, never shipped and never student-facing: an "approved" chapter in the content schema whose words
 * are placeholders and whose media paths point at no real file (the tests answer those requests themselves).
 */
const TEST_PACK = {
  chapters: {
    l4: {
      v: 1,
      id: 'l4',
      status: 'approved',
      objectives: { status: 'approved', items: [{ hu: 'TESZT cél', ro: 'TEST obiectiv' }] },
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
          id: 'w',
          type: 'vocab',
          status: 'approved',
          items: [
            { id: 'w1', ro: 'TESTRO', hu: 'TESZTHU', audio: 'assets/chapters/test/w1.mp3' },
            { id: 'w2', ro: 'TESTDOI', hu: 'TESZTKETTŐ', audio: 'assets/chapters/test/w2.mp3' },
          ],
        },
      ],
      source: {
        owner: 'test fixture',
        reviewedBy: 'test fixture',
        licence: 'test fixture',
        approvedAt: '2026-12-16',
      },
    },
  },
};

/** A synthetic test tone (TEST DATA ONLY, generated here and never stored): three seconds of 16-bit mono WAV. */
function testTone(): Buffer {
  const rate = 8000,
    n = rate * 3,
    wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    wav.writeInt16LE(Math.round(Math.sin((i / rate) * 2 * Math.PI * 220) * 800), 44 + i * 2);
  return wav;
}

/** Opens the map with the test chapter; returns the media files the page has asked for so far. */
async function withTestChapter(page: Page, query: string): Promise<string[]> {
  const asked: string[] = [];
  await page.addInitScript((pack) => {
    (window as unknown as { POD_CONTENT_PACK: unknown }).POD_CONTENT_PACK = pack;
  }, TEST_PACK);
  await page.route('**/assets/chapters/test/**', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    asked.push(name);
    return name === 'w1.mp3'
      ? route.fulfill({ status: 200, contentType: 'audio/wav', body: testTone() })
      : route.fulfill({ status: 404, body: '' });
  });
  await page.goto(`/map?world=ro0&noscroll&${query}`);
  await page.locator('#node-l4').click();
  await expect(page.getByRole('dialog', { name: 'Színek' })).toBeVisible();
  return asked;
}

test('draws eight chapters with their lessons, and only today’s lesson can be opened', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&steps=2&noscroll');
  // Greetings has three lessons (D-061), the seven other chapters five each
  await expect(page.locator('.w-mapcard .st')).toHaveCount(38);
  await expect(page.locator('.w-mapcard [id^="step-l1-"]')).toHaveCount(3);
  await expect(page.locator('.w-mapcard [aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('#step-l4-3')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('#step-l4-3')).toHaveAccessibleName('3. lecke · Következő');
  // A finished and a locked lesson are told in words, and are not buttons.
  await expect(page.locator('#step-l4-2')).toHaveAccessibleName('2. lecke · Teljesítve');
  await expect(page.locator('#step-l4-4')).toHaveAccessibleName('4. lecke · Zárolva');
  await expect(page.locator('.w-mapcard button.st')).toHaveCount(1);
  // The map never says "step": chapters and lessons, in both languages.
  const texts = async (): Promise<string> =>
    (await page.locator('.a-main').innerText()) +
    (
      await page
        .locator('.w-mapcard [aria-label]')
        .evaluateAll((all) => all.map((e) => e.getAttribute('aria-label')))
    ).join(' ');
  expect(await texts()).not.toMatch(/lépés|\b\d\.\d\b/i);
  await chooseMapLanguage(page, 'ro');
  await expect(page.locator('#step-l4-3')).toHaveAccessibleName('Lecția 3 · Urmează');
  expect(await texts()).not.toMatch(/\bpas(ul)?\b|\b\d\.\d\b/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('opens a chapter’s teaching page from the keyboard; Start walks to lesson 1 and awards nothing', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll');
  const planks = await page.locator(PLANKS).textContent();
  await expect(page.locator(XP)).toHaveText('340');
  // The chapter waits for its Start: none of its lessons is open yet.
  await expect(page.locator('.w-mapcard button.st')).toHaveCount(0);
  const chapter = page.locator('#node-l4');
  await expect(chapter).toHaveAttribute('aria-current', 'step');
  await chapter.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Színek' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('#sheet-title')).toBeFocused();
  await expect(page.locator('html')).toHaveClass(/pod-locked/);
  // Two tabs, moved between with the arrow keys; focus follows the selected one.
  const teach = page.getByRole('tab', { name: 'Tananyag' });
  const lessons = page.getByRole('tab', { name: /^Leckék/ });
  await expect(teach).toHaveAttribute('aria-selected', 'true');
  await teach.focus();
  await page.keyboard.press('ArrowRight');
  await expect(lessons).toBeFocused();
  await expect(lessons).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#ch-lessons .st-row')).toHaveCount(5);
  await expect(page.locator('#ch-teach')).toBeHidden();
  await page.keyboard.press('ArrowLeft');
  await expect(teach).toBeFocused();
  await expect(page.locator('#ch-teach')).toBeVisible();
  // No video has to be watched: Start is there at once.
  const start = page.getByRole('button', { name: 'Kezdjük: 1. lecke' });
  await start.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator('html')).not.toHaveClass(/pod-locked/);
  const first = page.locator('#step-l4-1');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-current', 'step');
  // The pair walks to the first stone (31.2 %, 66.6 % of 400 × 1768).
  await expect(page.locator('.pod-marker')).toHaveAttribute(
    'style',
    /left: ?31\.2%.*top: ?66\.6%/,
    {
      timeout: 8000,
    },
  );
  await expect(page.locator(XP)).toHaveText('340');
  await expect(page.locator(PLANKS)).toHaveText(planks ?? '');
  await expect(page.locator('.w-evo')).toHaveCount(0);
});

test('finishes a practice lesson: the next stone opens, nothing is awarded, Escape returns to the stone', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&steps=2&noscroll');
  const planks = await page.locator(PLANKS).textContent();
  const stone = page.locator('#step-l4-3');
  await stone.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sheet-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(stone).toBeFocused();
  await page.keyboard.press('Enter');
  await page.locator('#pod-overlay [data-action="stepdone"]').click();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  const next = page.locator('#step-l4-4');
  await expect(next).toBeFocused();
  await expect(next).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('#step-l4-3')).toHaveAccessibleName('3. lecke · Teljesítve');
  await expect(page.locator(XP)).toHaveText('340');
  await expect(page.locator(PLANKS)).toHaveText(planks ?? '');
  await expect(page.locator('.w-evo')).toHaveCount(0);
});

test('returns from a lesson to its chapter’s teaching page, which stays open to read', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&steps=2&noscroll');
  await page.locator('#step-l4-3').click();
  await page.locator('#pod-overlay [data-action="chapter"]').click();
  await expect(page.getByRole('tab', { name: 'Tananyag' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#sheet-title')).toHaveText('Színek');
  // A finished chapter's page opens too, with its lessons to revise.
  await page.keyboard.press('Escape');
  await page.locator('#node-l2').click();
  await expect(page.getByRole('dialog', { name: 'Számok' })).toBeVisible();
  await expect(page.locator('#pod-overlay .st-row')).toHaveCount(5);
});

test('scrolls today’s lesson into view on entry, and jumps back to its stone from the keyboard', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=5&steps=2');
  const current = page.locator('#step-l6-3');
  await expect(current).toHaveAttribute('aria-current', 'step');
  await expect(current).toBeInViewport();
  // The stone, not its chapter's checkpoint above it (which is not today's lesson while its lessons are under way).
  await expect(page.locator('#node-l6')).not.toHaveAttribute('aria-current');
  const jump = page.locator('.a-jump');
  await expect(jump).not.toHaveClass(/is-on/);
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

test('rewards a chapter once: its own lesson turns the stones mint, a replay gives the small reward only', async ({
  page,
}) => {
  test.slow(); // two whole lessons, each with its walk and its counters
  await page.goto('/map?world=ro0&done=3&steps=4&noscroll');
  await expect(page.locator(PLANKS)).toHaveText('7/12');
  await page.locator('#step-l4-5').click();
  await page.locator('#pod-overlay [data-action="start"]').click();
  await answerColours(page);
  await page.getByRole('button', { name: 'Vissza a térképhez' }).click();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator(XP)).toHaveText('370');
  // The milestone, as the reference counts it (340 → 370 XP, 7 → 9 planks): the next chapter opens and the five
  // stones turn mint in a wave that plays once.
  await expect(page.locator(PLANKS)).toHaveText('9/12');
  await expect(page.locator('#node-l4')).toHaveClass(/cp-done/);
  await expect(page.locator('#node-l5')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.w-mapcard .st-mintin[data-cat="l4"]')).toHaveCount(5);
  await expect(page.locator('.w-mapcard .st-mintin.is-go')).toHaveCount(5);
  await chooseMapLanguage(page, 'ro');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
  await expect(page.locator('.w-mapcard .st-mintin')).toHaveCount(0);
  await chooseMapLanguage(page, 'hu');
  // The replay, from the finished chapter's lessons.
  await page.locator('#node-l4').click();
  await page.locator('#pod-overlay .st-row:nth-child(5) .st-rowbtn').click();
  await page.locator('#pod-overlay [data-action="start"]').click();
  await answerColours(page);
  await page.getByRole('button', { name: 'Vissza a térképhez' }).click();
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(page.locator(XP)).toHaveText('375');
  await expect(page.locator(PLANKS)).toHaveText('9/12');
  await expect(page.locator('#node-l5')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.w-mapcard .st-mintin')).toHaveCount(0);
  await expect(page.locator('.w-evo')).toHaveCount(0);
});

test('keeps the level test after chapter 6 and the classic map behind path=classic', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=6&noscroll');
  await expect(page.locator('#node-p1')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.w-mapcard button.st')).toHaveCount(0);
  await expect(page.locator('.w-mapcard .map-art')).toHaveAttribute('viewBox', '0 0 400 1768');
  await page.goto('/map?world=ro0&done=6&noscroll&path=classic');
  await expect(page.locator('#node-p1')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.w-mapcard .st')).toHaveCount(0);
  await expect(page.locator('.w-mapcard .map-art')).toHaveAttribute('viewBox', '0 0 400 1400');
});

test('shows a chapter without approved content as a preview, with no media element', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=3&noscroll');
  await page.locator('#node-l4').click();
  await expect(page.locator('#ch-teach .ch-preview')).toBeVisible();
  await expect(page.locator('#pod-overlay video, #pod-overlay audio')).toHaveCount(0);
  await expect(page.locator('#pod-overlay button.ch-say')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Kezdjük: 1. lecke' })).toBeEnabled();
});

test('loads no video until it is played, with captions in both languages and a transcript', async ({
  page,
}) => {
  const asked = await withTestChapter(page, 'done=3');
  const video = page.locator('#ch-vid-v');
  await expect(video).toHaveAttribute('preload', 'none');
  await expect(video).toHaveAttribute('controls', '');
  await expect(video).toHaveAttribute('playsinline', '');
  await expect(video).not.toHaveAttribute('autoplay');
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused && v.currentTime === 0)).toBe(true);
  await expect(video.locator('source')).toHaveCount(2);
  await expect(video.locator('source').first()).toHaveAttribute('type', 'video/mp4');
  const tracks = video.locator('track[kind="subtitles"]');
  await expect(tracks).toHaveCount(2);
  await expect(video.locator('track[srclang="hu"]')).toHaveAttribute('default', '');
  await expect(video.locator('track[srclang="ro"]')).not.toHaveAttribute('default');
  // The transcript is there without the video: closed, opened from the keyboard, in both languages.
  const transcript = page.locator('#pod-overlay details.ch-trans');
  await expect(transcript).not.toHaveAttribute('open');
  await transcript.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(transcript.locator('p[lang="ro"]')).toHaveText('TEST transcriere');
  await expect(transcript.locator('p[lang="hu"]')).toHaveText('TESZT átirat');
  // Reading the page, changing its tab and closing it asked for no film.
  await page.getByRole('tab', { name: /^Leckék/ }).click();
  await page.getByRole('tab', { name: 'Tananyag' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  expect(asked.filter((f) => /\.(mp4|webm|mp3)$/.test(f))).toEqual([]);
  // In Romanian the Romanian captions are the default ones.
  await chooseMapLanguage(page, 'ro');
  await page.locator('#node-l4').click();
  await expect(page.locator('#ch-vid-v track[srclang="ro"]')).toHaveAttribute('default', '');
  await expect(page.locator('#ch-vid-v track[srclang="hu"]')).not.toHaveAttribute('default');
});

test('asks for sound before a pronunciation, and loads no recording while sound is off', async ({
  page,
}) => {
  const asked = await withTestChapter(page, 'done=3');
  const say = page.getByRole('button', { name: 'Kiejtés meghallgatása: TESTRO' });
  await say.click();
  await expect(page.locator('.pod-toast')).toHaveText(
    'Kapcsold be a hangot a beállításoknál, és meghallod a kiejtést.',
  );
  await expect(say).not.toHaveAttribute('aria-pressed');
  expect(asked.filter((f) => f.endsWith('.mp3'))).toEqual([]);
});

test('plays one pronunciation at a time and stops it when the page closes', async ({
  page,
  browserName,
}) => {
  // Playwright's WebKit on Windows has no Web Audio: sound cannot be turned on there.
  test.skip(browserName !== 'chromium', 'needs Web Audio');
  // The recordings the page creates, to see that they stop.
  await page.addInitScript(() => {
    const w = window as unknown as { Audio: typeof Audio; podTestAudios: HTMLAudioElement[] };
    const Native = w.Audio;
    w.podTestAudios = [];
    w.Audio = function (src?: string) {
      const el = new Native(src);
      w.podTestAudios.push(el);
      return el;
    } as unknown as typeof Audio;
  });
  const playing = (): Promise<number> =>
    page.evaluate(
      () =>
        (window as unknown as { podTestAudios: HTMLAudioElement[] }).podTestAudios.filter(
          (a) => !a.paused,
        ).length,
    );
  const asked: string[] = [];
  await page.addInitScript((pack) => {
    (window as unknown as { POD_CONTENT_PACK: unknown }).POD_CONTENT_PACK = pack;
  }, TEST_PACK);
  await page.route('**/assets/chapters/test/**', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    asked.push(name);
    return name.endsWith('.mp3')
      ? route.fulfill({ status: 200, contentType: 'audio/wav', body: testTone() })
      : route.fulfill({ status: 404, body: '' });
  });
  await page.goto('/map?world=ro0&noscroll&done=3');
  await page.locator('#sound-btn').click();
  await page.locator('#audio-toggle').click();
  await expect(page.locator('#sound-btn')).toHaveClass(/is-on/);
  await page.keyboard.press('Escape');
  await page.locator('#node-l4').click();
  const one = page.getByRole('button', { name: 'Kiejtés meghallgatása: TESTRO' });
  const two = page.getByRole('button', { name: 'Kiejtés meghallgatása: TESTDOI' });
  await one.click();
  await expect(one).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(playing).toBe(1);
  // A second recording takes the first one's place.
  await two.click();
  await expect(two).toHaveAttribute('aria-pressed', 'true');
  await expect(one).not.toHaveAttribute('aria-pressed');
  await expect.poll(playing).toBe(1);
  // Pressed again, it stops.
  await two.click();
  await expect(two).not.toHaveAttribute('aria-pressed');
  await expect.poll(playing).toBe(0);
  // Closing the page stops what plays, and it stays stopped.
  await one.click();
  await expect.poll(playing).toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect.poll(playing).toBe(0);
  expect(asked.filter((f) => /\.(mp4|webm)$/.test(f))).toEqual([]);
});

test('says when a recording cannot be played', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'needs Web Audio');
  await page.addInitScript((pack) => {
    (window as unknown as { POD_CONTENT_PACK: unknown }).POD_CONTENT_PACK = pack;
  }, TEST_PACK);
  await page.route('**/assets/chapters/test/**', (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  await page.goto('/map?world=ro0&noscroll&done=3');
  await page.locator('#sound-btn').click();
  await page.locator('#audio-toggle').click();
  await page.keyboard.press('Escape');
  await page.locator('#node-l4').click();
  const say = page.getByRole('button', { name: 'Kiejtés meghallgatása: TESTRO' });
  await say.click();
  await expect(page.locator('.pod-toast')).toHaveText(
    'A hangfelvételt most nem sikerült lejátszani.',
  );
  await expect(say).not.toHaveAttribute('aria-pressed');
});

// The rest of the map along the learning path. Each of these has its full test on the classic map (map-flow.spec.ts);
// here they show that the same feature still opens, works and returns focus when the stones are on the road.
test('keeps the treasures, the studio and the bridge cinematic working along the path', async ({
  page,
}) => {
  // With the Design Lab (an internal tool, ?lab) for the cinematic at the end.
  await page.goto('/map?world=ro0&done=3&steps=2&calm&noscroll&lab');
  // A treasure, from the keyboard.
  await page.locator('#spot-hives').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#spot-title')).toBeFocused();
  await page.getByRole('button', { name: 'Szuper' }).click();
  await expect(page.locator('#spot-hives')).toBeFocused();
  await expect(page.locator('#spot-hives')).toHaveClass(/is-found/);
  // The avatar studio opens from the Profile tab and returns to its button.
  await page.locator('.a-bottom [data-v="social"]').click();
  await page.locator('#studio-open-2').focus();
  await page.keyboard.press('Enter');
  const studio = page.getByRole('dialog', { name: 'Karaktered' });
  await expect(studio).toBeVisible();
  await expect(page.locator('#studio-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(studio).toBeHidden();
  await expect(page.locator('#studio-open-2')).toBeFocused();
  await page.locator('.a-bottom [data-v="learn"]').click();
  // The bridge cinematic from the Design Lab returns to today's lesson: the current stone.
  await page.locator('#cine-play-m').click();
  const cine = page.getByRole('dialog', { name: 'Város' });
  await expect(cine).toBeVisible();
  await expect(page.locator('.w-cine')).toHaveClass(/is-end/);
  await page.keyboard.press('Escape');
  await expect(cine).toBeHidden();
  await expect(page.locator('#step-l4-3')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('keeps the roleplay and the sound settings working along the path', async ({ page }) => {
  await page.goto('/map?world=ro0&done=3&steps=2&calm&noscroll');
  await page.locator('.a-bottom [data-v="practice"]').click();
  const dock = page.locator('.a-main [data-action="rphub"]');
  await dock.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#rp-hub-title')).toBeFocused();
  await page.locator('#pod-overlay [data-rp="start"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#pod-overlay .rp-opt').first()).toBeFocused();
  await page.keyboard.press('a');
  await expect(page.locator('#pod-overlay .rp-tip')).toBeVisible();
  await page.keyboard.press('2');
  await expect(page.locator('#pod-overlay .rp-root')).toHaveAttribute('data-state', 'awaiting');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.locator('#pod-overlay [data-rp="exit"]').click();
  await expect(page.locator('#rp-hub-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pod-overlay')).toBeHidden();
  await expect(dock).toBeFocused();
  // The map is as it was left: the same lesson is next.
  await page.locator('.a-bottom [data-v="learn"]').click();
  await expect(page.locator('#step-l4-3')).toHaveAttribute('aria-current', 'step');
  const gear = page.locator('#sound-btn');
  await gear.click();
  await expect(page.getByRole('dialog', { name: 'Beállítások' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(gear).toBeFocused();
});

for (const mode of ['calm', 'reduced'] as const)
  test(`shows a finished chapter mint at once, with no wave (${mode})`, async ({ page }) => {
    if (mode === 'reduced') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/map?world=ro0&done=3&steps=4&noscroll${mode === 'calm' ? '&calm' : ''}`);
    await page.locator('#step-l4-5').click();
    await page.locator('#pod-overlay [data-action="start"]').click();
    await answerColours(page);
    await page.getByRole('button', { name: 'Vissza a térképhez' }).click();
    await expect(page.locator('#pod-overlay')).toBeHidden();
    const mint = page.locator('.w-mapcard .st-mintin[data-cat="l4"]');
    await expect(mint).toHaveCount(5);
    // Every stone is mint already: nothing animates and nothing waits for its turn.
    expect(
      await mint.evaluateAll((all) =>
        all.map((el) => {
          const s = getComputedStyle(el);
          return [s.animationName, s.opacity];
        }),
      ),
    ).toEqual(Array.from({ length: 5 }, () => ['none', '1']));
  });

test('passes the level test on the path: the bridge cinematic, Podi’s growth, then chapter 7 waits for its Start', async ({
  page,
}) => {
  await page.goto('/map?world=ro0&done=6&noscroll&calm');
  await page.locator('#node-p1').click();
  await page.locator('#pod-overlay [data-action="start"]').click();
  for (const answer of ['te rog', 'verde', 'galben', 'pix']) {
    await page.locator(`#pod-overlay .opt[data-v="${answer}"]`).click();
    await page.locator(MAIN_BTN).click();
    await page.locator(MAIN_BTN).click();
  }
  await page.locator('#type-in').fill('doi');
  await page.locator(MAIN_BTN).click();
  await page.locator(MAIN_BTN).click();
  await page.locator(MAIN_BTN).click();
  // The bridge cinematic comes first, as on the classic map…
  const cine = page.getByRole('dialog', { name: 'Város' });
  await expect(cine).toBeVisible();
  await page.locator('#pod-overlay .w-cine-continue').click();
  await expect(cine).toBeHidden();
  // …then Podi's growth into the winged dragon, once…
  const evo = page.getByRole('dialog', { name: 'Kinőttek a szárnyai!' });
  await expect(evo).toBeVisible();
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-4/);
  await page.keyboard.press('Escape');
  await expect(evo).toBeHidden();
  await expect(page.locator('.w-evo')).toHaveCount(0);
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-5/);
  // …and chapter 7 is next, across the bridge: its checkpoint is the target and none of its lessons is open.
  await expect(page.locator('#node-p1')).toHaveClass(/cp-done/);
  await expect(page.locator('#node-l7')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.w-mapcard button.st')).toHaveCount(0);
});
