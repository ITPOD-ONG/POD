import { expect, greetedOn, test, type Page } from '../fixtures';

// The real weather and the device's clock on the map (D-044). The weather's answer is the test's own (the API would
// read it from the weather source), so each test knows the sky: what the map asks for, what it shows of the answer,
// what it does without one, and that the time of day follows the clock. The estimate the map falls back to is what
// the reference snapshots show (map-snapshots.spec.ts, with live=off).

test.use({ timezoneId: 'Europe/Bucharest' });

/** A real reading of 22 December 2026: the sun up from 08:07 to 16:40 in Bucharest's time. */
const READING = {
  code: 71,
  tempC: -2.6,
  windKmh: 6.1,
  gustKmh: 13.3,
  sunrise: 1797919673,
  sunset: 1797950402,
  observedAt: 1797935400,
};
/** 12:30 that day, and 19:30. */
const MIDDAY = new Date(1797935400 * 1000);
const EVENING_MS = 7 * 3600 * 1000;

// The weather pill, its status line and the Design Lab's live-weather controls are an internal tool on this branch
// (D-050): learners see the weather in the map's picture only. The map is opened with them (lab).
const MAP = '/map?world=ro0&noscroll&lab';
const PILL = '.w-wxpill';
const CARD = 'section.w-mapcard';
const STATUS = '.w-wxstatus';

/** Answers the map's weather requests with `reading` (or says it is not available), and lists what was asked. */
async function weather(page: Page, reading: typeof READING | null = READING): Promise<string[]> {
  const asked: string[] = [];
  await page.route('**/api/v1/weather?*', (route) => {
    const url = new URL(route.request().url());
    asked.push(url.search);
    const lat = Number(url.searchParams.get('lat')),
      lon = Number(url.searchParams.get('lon'));
    return reading
      ? route.fulfill({ json: { success: true, payload: { ...reading, lat, lon } } })
      : route.fulfill({
          status: 503,
          json: { success: false, message: 'The weather is not available' },
        });
  });
  return asked;
}

test.describe('where the device shares its position', () => {
  // Budapest, to more decimals than the map may keep.
  test.use({
    geolocation: { latitude: 47.4979, longitude: 19.0402 },
    permissions: ['geolocation'],
  });

  test('shows the real weather there, asked for with a rounded position only', async ({ page }) => {
    const asked = await weather(page);
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.clock.setFixedTime(MIDDAY);
    await greetedOn(page, MIDDAY);
    await page.goto(MAP);

    await expect(page.locator(PILL)).toHaveClass(/is-live/);
    await expect(page.locator(PILL)).toHaveAttribute(
      'aria-label',
      'Időjárás: Hó, -3 °C. Forrás: Élő',
    );
    await expect(page.locator(`${PILL} span`)).toHaveText('-3°');
    await expect(page.locator(`${PILL} em`)).toHaveText('Élő');
    await expect(page.locator(CARD)).toHaveAttribute('data-wx', 'snow');
    await expect(page.locator(CARD)).toHaveAttribute('data-season', 'winter');
    await expect(page.locator(CARD)).toHaveAttribute('data-time', 'day');

    // one request, for the tenth of a degree the device is in; the position itself went nowhere
    expect(asked).toEqual(['?lat=47.5&lon=19']);
    expect(requests.filter((url) => /47\.49|19\.04/.test(url))).toEqual([]);
    expect(
      await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }])),
    ).not.toMatch(/47\.|19\.0/);

    // the Design Lab names the source, the day's own sun times, and the device's place
    const status = page.locator(STATUS).first();
    await expect(status).toHaveClass(/is-live/);
    await expect(status.locator('b')).toHaveText('Hó · -3 °C · Tél');
    await expect(status.locator('small')).toHaveText(
      'Forrás: Élő · Napkelte 08:07 · napnyugta 16:40',
    );
    await expect(page.locator('#w-city-m')).toHaveValue('device');
    await expect(page.locator('#w-city-m option').first()).toHaveText('A készülék helye');
    await expect(page.locator('#wx-live-m')).toHaveAttribute('aria-checked', 'true');
  });

  test('reads a city’s weather when one is chosen, and the device’s again on request', async ({
    page,
  }) => {
    const asked = await weather(page);
    await page.goto(MAP);
    await expect(page.locator(PILL)).toHaveClass(/is-live/);
    await page.locator('#w-city-m').selectOption('oradea');
    await expect.poll(() => asked).toEqual(['?lat=47.5&lon=19', '?lat=47.07&lon=21.92']);
    await expect(page.locator('#w-city-m')).toHaveValue('oradea');
    await page.locator('#w-city-m').selectOption('device');
    await expect
      .poll(() => asked)
      .toEqual(['?lat=47.5&lon=19', '?lat=47.07&lon=21.92', '?lat=47.5&lon=19']);
    await expect(page.locator(PILL)).toHaveClass(/is-live/);
  });
});

test('shows the chosen city’s real weather when the device gives no position', async ({ page }) => {
  const asked = await weather(page, { ...READING, code: 61, tempC: 4.4 });
  await page.clock.setFixedTime(MIDDAY);
  await greetedOn(page, MIDDAY);
  await page.goto(`${MAP}&lang=ro`);
  await expect(page.locator(PILL)).toHaveClass(/is-live/);
  await expect(page.locator(PILL)).toHaveAttribute(
    'aria-label',
    'Vremea: Ploaie, 4 °C. Sursa: Live',
  );
  await expect(page.locator(CARD)).toHaveAttribute('data-wx', 'rain');
  // Cluj-Napoca, the first city: public coordinates, not the learner's
  expect(asked[0]).toBe('?lat=46.77&lon=23.6');
  await expect(page.locator('#w-city-m')).toHaveValue('cluj');
  await expect(page.locator('#w-city-m option[value="device"]')).toHaveCount(0);
});

test('follows the device’s clock: evening comes, and the weather is read again', async ({
  page,
}) => {
  const asked = await weather(page);
  await page.clock.install({ time: MIDDAY });
  await greetedOn(page, MIDDAY);
  await page.goto(MAP);
  await expect(page.locator(PILL)).toHaveClass(/is-live/);
  await expect(page.locator(CARD)).toHaveAttribute('data-time', 'day');
  await expect(page.locator('#time-btn')).toHaveText('Nappal');
  const before = asked.length;

  // seven hours pass on the device: nothing is clicked
  await page.clock.fastForward(EVENING_MS);
  await expect(page.locator(CARD)).toHaveAttribute('data-time', 'night');
  await expect(page.locator('#time-btn')).toHaveText('Éjjel');
  await expect.poll(() => asked.length).toBe(before + 1);
  await expect(page.locator(PILL)).toHaveClass(/is-live/);
});

test('names its estimate when the weather cannot be read, and reads it once the network is back', async ({
  page,
}) => {
  // the fixture's answer: not available
  await page.goto(MAP);
  await expect(page.locator(PILL)).toHaveClass(/is-fallback/);
  await expect(page.locator(PILL)).toHaveAttribute(
    'aria-label',
    /Forrás: Szimulált · élő nem elérhető$/,
  );
  await expect(page.locator(`${PILL} em`)).toHaveText('Szimulált');
  await expect(page.locator(STATUS).first().locator('small')).toContainText('(becsült)');

  const asked = await weather(page);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator(PILL)).toHaveClass(/is-live/);
  expect(asked).toHaveLength(1);
});

test('asks for nothing with live weather off, until the learner turns it on', async ({ page }) => {
  const asked = await weather(page);
  await page.goto(`${MAP}&live=off`);
  await expect(page.locator(PILL)).toHaveClass(/is-simulated/);
  await expect(page.locator('#wx-live-m')).toHaveAttribute('aria-checked', 'false');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForTimeout(300);
  expect(asked).toEqual([]);

  await page.locator('#wx-live-m').click();
  await expect(page.locator('#wx-live-m')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator(PILL)).toHaveClass(/is-live/);
  expect(asked).toHaveLength(1);

  await page.locator('#wx-live-m').click();
  await expect(page.locator(PILL)).toHaveClass(/is-simulated/);
});

test('says where the live weather comes from, without overflowing a phone', async ({ page }) => {
  await weather(page);
  for (const [lang, source] of [
    ['hu', 'Adatok: Open-Meteo.'],
    ['ro', 'Date: Open-Meteo.'],
    ['en', 'Data: Open-Meteo.'],
  ] as const) {
    await page.goto(`${MAP}&lang=${lang}`);
    await expect(page.locator('.w-liverow small').first()).toContainText(source);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  }
});
