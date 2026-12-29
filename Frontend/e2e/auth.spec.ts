import AxeBuilder from '@axe-core/playwright';
import { chooseMapLanguage, closeMapSheet, greetedToday, openMapSettings } from './fixtures';
import { expect, test, type Page, type Response } from '@playwright/test';

// Accounts against the real API (D-039): the sign-in pages in their three languages, registration, signing in and
// out, the page a visitor asked for, a new account's empty map, progress that follows the account to another device,
// the one language of signing in and of the app, and deleting the account. Nothing here is answered by the test: every
// request goes to the API, except the one for the real weather (D-044), which the API would read from the weather
// source, another company's server: the map shows its estimate. The tests of one
// browser run in order and share one synthetic account, which the last test deletes. Together they sign in or
// register nine times, inside the API's strict limit (20 in 15 minutes for both browsers and the setup; raise
// AUTH_RATE_LIMIT in Backend/.env to run them repeatedly).

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ context }) => {
  await context.route('**/api/v1/weather?*', (route) =>
    route.fulfill({
      status: 503,
      json: { success: false, message: 'The weather is not available' },
    }),
  );
});

// 8 characters or more, an uppercase letter and a special character.
const PASSWORD = 'Synthetic-e2e-password1';
const account = { firstName: 'Zsófi', lastName: 'Teszt', email: '' };

test.beforeAll(() => {
  account.email = `e2e-${test.info().project.name}-${String(Date.now())}@pod.test`;
});

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** No serious accessibility violation on the page, or inside `within` when the rest of the page is not under test. */
async function expectAccessible(page: Page, within?: string) {
  const builder = new AxeBuilder({ page });
  const scan = await (within ? builder.include(within) : builder).analyze();
  expect(
    scan.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical'),
  ).toEqual([]);
}

/** The language menu: opens it and chooses a language by its own name. */
async function chooseLanguage(page: Page, name: 'English' | 'Română' | 'Magyar') {
  await page.locator('#language-button').click();
  await page.getByRole('menuitemradio', { name }).click();
}

/** Signs in on the sign-in page, which opens in English. */
async function signIn(page: Page, password = PASSWORD) {
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

/** From the world selection into Română de la 0, then to the Profile tab. */
async function openProfile(page: Page) {
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.locator('.w-world').waitFor();
  await page.locator('.a-bottom [data-v="profile"]').click();
  await expect(page.locator('#account-logout')).toBeVisible();
}

type SavedProgress = { status: Record<string, string>; xp: number };

const savedMap = (page: Page, saved: (progress: SavedProgress) => boolean) =>
  page.waitForResponse((response: Response) => {
    const request = response.request();
    if (request.method() !== 'PUT' || !response.url().endsWith('/api/v1/progress/map'))
      return false;
    const body = request.postDataJSON() as { state: { progress: SavedProgress } };
    return response.ok() && saved(body.state.progress);
  });

type SavedMap = {
  path?: { done: Record<string, number> };
  lang?: string;
  settings?: { motion?: string };
};
/** The answer (`status`) to the save of a map document that `holds` what was just done. */
const saves = (page: Page, status: number, holds: (state: SavedMap) => boolean) =>
  page.waitForResponse((response: Response) => {
    const request = response.request();
    return (
      request.method() === 'PUT' &&
      response.url().endsWith('/api/v1/progress/map') &&
      response.status() === status &&
      holds((request.postDataJSON() as { state: SavedMap }).state)
    );
  });
/** Marks lesson `n` (1 to 4, which have no exercises yet) of chapter 2, the current one, as done. */
async function markLessonDone(page: Page, n: number) {
  await page.locator(`#step-l2-${String(n)}`).click();
  await page.locator('#pod-overlay [data-action="stepdone"]').click();
  await expect(page.locator(`#step-l2-${String(n + 1)}`)).toHaveAttribute('aria-current', 'step');
}

test('sends a visitor to the sign-in page: in English, fitting a phone, with no serious accessibility problem', async ({
  page,
}) => {
  await page.goto('/map');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fmap$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await expect(page).toHaveTitle('Sign in · POD');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('pod-start-screen')).toHaveCount(0);
  await expectAccessible(page);

  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 700 });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
  // Every control is at least 44 × 44 CSS px.
  for (const control of await page.locator('main button, main a, main input').all()) {
    const box = await control.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  }

  // Resetting the password is announced, not offered.
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByText('Password reset is coming soon.')).toBeVisible();
});

test('offers English, Romanian and Hungarian in a menu, each with its flag, and remembers the choice', async ({
  page,
}) => {
  await page.goto('/login');
  const button = page.locator('#language-button');
  await expect(button).toHaveText('English');
  await expect(button.locator('svg.lang-menu-flag')).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(0);

  await button.click();
  const options = page.getByRole('menuitemradio');
  await expect(options).toHaveText(['English', 'Română', 'Magyar']);
  for (const option of await options.all()) {
    await expect(option.locator('svg.lang-menu-flag')).toBeVisible();
    expect((await option.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await expect(options.nth(0)).toHaveAttribute('aria-checked', 'true');
  await expect(options.nth(0)).toBeFocused();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expectAccessible(page);

  // From the keyboard: down to Romanian, Enter chooses it, and the focus returns to the button.
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toHaveText('Română');
  await expect(button).toBeFocused();
  await expect(page.getByRole('heading', { level: 1, name: 'Autentificare' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');

  // Escape closes the menu without changing anything.
  await button.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toHaveText('Română');

  // Romanian and Hungarian, with their longer strings, still fit the narrowest phone.
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Înregistrează-te' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Creează un cont' })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expectAccessible(page);
  await chooseLanguage(page, 'Magyar');
  await expect(page.getByRole('heading', { level: 1, name: 'Fiók létrehozása' })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expectAccessible(page);

  // The choice is kept for the next visit.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Fiók létrehozása' })).toBeVisible();
  await expect(page.locator('#language-button')).toHaveText('Magyar');
});

test('says what is wrong under each field, in red text with an icon, before anything is sent', async ({
  page,
}) => {
  await page.goto('/register');
  // Every field shows an example, under a label that stays.
  await expect(page.getByLabel('First name')).toHaveAttribute('placeholder', 'e.g. Anna');
  await expect(page.getByLabel('Last name')).toHaveAttribute('placeholder', 'e.g. Kovács');
  await expect(page.getByLabel('Email address')).toHaveAttribute('placeholder', 'name@example.com');
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
    'placeholder',
    'Your password',
  );
  await expect(page.getByLabel('Confirm password')).toHaveAttribute(
    'placeholder',
    'The same password again',
  );
  await expect(page.getByLabel('Phone number')).toHaveAttribute('placeholder', '+40 740 123 456');

  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.locator('#firstName-error')).toHaveText('Enter your first name.');
  await expect(page.locator('#lastName-error')).toHaveText('Enter your last name.');
  await expect(page.locator('#email-error')).toHaveText('Enter your email address.');
  await expect(page.locator('#password-error')).toHaveText('Enter your password.');
  await expect(page.locator('#confirm-error')).toHaveText('Enter the password again.');
  await expect(page.locator('#phone-error')).toBeHidden();
  await expect(page.getByLabel('First name')).toBeFocused();
  await expect(page.getByLabel('First name')).toHaveAttribute('aria-invalid', 'true');
  // Red (the error token), below the field, and not by colour alone.
  const error = page.locator('#email-error');
  await expect(error).toHaveCSS('color', 'rgb(165, 42, 42)');
  await expect(error.locator('svg')).toBeVisible();
  const field = await page.getByLabel('Email address').boundingBox();
  const message = await error.boundingBox();
  expect(message?.y ?? 0).toBeGreaterThanOrEqual((field?.y ?? 0) + (field?.height ?? 0));

  // The password's rules, one at a time: 8 characters, an uppercase letter, a special character.
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('Ab!');
  await expect(page.locator('#password-error')).toHaveText(
    'The password must be at least 8 characters.',
  );
  await password.fill('abcdefgh!');
  await expect(page.locator('#password-error')).toHaveText(
    'The password must contain at least one uppercase letter.',
  );
  await password.fill('Abcdefgh1');
  await expect(page.locator('#password-error')).toHaveText(
    'The password must contain at least one special character.',
  );
  await password.fill('Abcdefgh1!');
  await expect(page.locator('#password-error')).toBeHidden();
  // …and the same password a second time.
  await page.getByLabel('Confirm password').fill('Abcdefgh1?');
  await expect(page.locator('#confirm-error')).toHaveText('The two passwords do not match.');
  await page.getByLabel('Confirm password').fill('Abcdefgh1!');
  await expect(page.locator('#confirm-error')).toBeHidden();

  await page.getByLabel('Phone number').fill('12345');
  await page.getByLabel('Phone number').blur();
  await expect(page.locator('#phone-error')).toHaveText('This is not a valid phone number.');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expectAccessible(page);
});

test('registers an account, which starts the map from nothing, saves its first lesson and signs out', async ({
  page,
}) => {
  await page.goto('/register');
  await page.getByLabel('First name').fill(account.firstName);
  await page.getByLabel('Last name').fill(account.lastName);
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);

  // The request is held back for a moment, so the button's working state can be seen.
  await page.route('**/api/v1/auth/register', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  const registered = page.waitForResponse('**/api/v1/auth/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  const busy = page.getByRole('button', { name: 'Creating your account…' });
  await expect(busy).toBeDisabled();
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await expect(busy.locator('.auth-spinner')).toBeVisible();

  // The names are stored separately, and the password is sent once.
  const sent = (await registered).request().postDataJSON() as Record<string, unknown>;
  expect(sent).toEqual({
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
    password: PASSWORD,
    phone: null,
    locale: 'en',
  });

  await expect(page).toHaveURL(/\/worlds$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a world' })).toBeVisible();
  // The session is a cookie JavaScript cannot read, and the browser's storage holds nothing about the account.
  expect(await page.evaluate(() => document.cookie)).not.toContain('pod_session');
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(stored).not.toContain(account.email);
  expect(stored).not.toContain(PASSWORD);

  // Still signed in after a reload; the sign-in page now leads back to the map.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a world' })).toBeVisible();
  await page.goto('/login');
  await expect(page).toHaveURL(/\/worlds$/);

  // A new account starts from nothing: no XP, no lesson done, the first lesson waiting, Podi still an egg. On the
  // classic map (path=classic), where a checkpoint is its lesson: on the learning path, the map's default since D-038,
  // it opens the chapter, whose own lesson comes fifth (map-path-flow.spec.ts). What is saved is the same on both.
  await page.goto('/map?world=ro0&noscroll&path=classic');
  // The day's first entry on this device: Podi greets the learner by the account's first name (D-054).
  const greeting = page.getByRole('dialog', { name: `Hi, ${account.firstName}!` });
  await expect(greeting).toBeVisible();
  await greeting.getByRole('button', { name: 'Close' }).click();
  await expect(greeting).toBeHidden();
  await expect(page.locator('.a-top .chip-xp b')).toHaveText('0');
  await expect(page.locator('#node-l1')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-0/);

  // Its first lesson.
  await page.locator('#node-l1').click();
  await page.getByRole('button', { name: 'Start the lesson' }).click();
  const main = page.locator('#pod-overlay .lesson-foot .btn');
  for (const word of ['la revedere', 'mulțumesc']) {
    await page.locator(`#pod-overlay .opt[data-v="${word}"]`).click();
    await main.click();
    await expect(page.locator('.q-feedback')).toHaveText('Correct.');
    await main.click();
  }
  await page.locator('#type-in').fill('bună ziua');
  await main.click();
  await expect(page.locator('.q-feedback')).toHaveText('Correct.');
  // The lesson is saved the moment it is completed: its reward screen need not be closed first (D-040).
  const saved = savedMap(page, ({ status, xp }) => status['l1'] === 'done' && xp === 30);
  await main.click();
  await expect(page.locator('#done-title')).toHaveText('Lesson done');
  await saved;
  await page.getByRole('button', { name: 'Back to the map' }).click();
  // The egg cracks: Podi's evolution plays, then the map goes on.
  await expect(page.locator('#evo-title')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#evo-title')).toBeHidden();
  await expect(page.locator('.a-top .chip-xp b')).toHaveText('30');
  await expect(page.locator('#node-l2')).toHaveAttribute('aria-current', 'step');

  // The Profile tab calls the learner by the account's first name and ends with the account section.
  await page.locator('.a-bottom [data-v="profile"]').click();
  await expect(page.locator('.w-profile-name')).toHaveText(account.firstName);
  await expect(page.locator('main > *').last()).toContainText('Delete account');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  // The account section only: the rest of the tab is the map's own, earlier markup.
  await expectAccessible(page, '.account-panel');

  // Log out asks first; Cancel changes nothing.
  await page.locator('#account-logout').click();
  const dialog = page.getByRole('dialog', { name: 'Sign out?' });
  await expect(dialog).toBeVisible();
  await expectAccessible(page, '.account-dialog');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#account-logout')).toBeFocused();

  await page.locator('#account-logout').click();
  await dialog.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  // Signed out for good: the app's pages lead back to signing in, and the device keeps none of the progress.
  await page.goto('/map');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fmap$/);
  expect(await page.evaluate(() => localStorage.getItem('pod.progress.v1'))).toBeNull();
});

test('rejects a wrong password, then signs in and returns to the page that was asked for', async ({
  page,
}) => {
  await greetedToday(page.context());
  await page.goto('/map?world=ro0');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fmap%3Fworld%3Dro0$/);
  await signIn(page, 'not the password');
  const error = page.locator('.auth-form-error');
  await expect(error).toHaveText('Wrong email address or password.');
  await expect(error).toHaveAttribute('role', 'alert');
  await expect(error).toHaveCSS('color', 'rgb(165, 42, 42)');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fmap%3Fworld%3Dro0$/);
  // What was typed is still there to be corrected.
  await expect(page.getByLabel('Email address')).toHaveValue(account.email);

  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  // The former address leads to the world's own (D-059).
  await expect(page).toHaveURL(/\/ro-zero\/learn$/);
  await page.locator('.w-world').waitFor();
});

test('finds the lesson, the XP, Podi and the name again on another device', async ({ browser }) => {
  // A new browser context: nothing of the first one's storage or cookies.
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  await greetedToday(context);
  const page = await context.newPage();
  await page.goto('/login');
  await signIn(page);
  await expect(page).toHaveURL(/\/worlds$/);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#node-l1')).not.toHaveAttribute('aria-current', 'step');
  await expect(page.locator('#node-l2')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.a-top .chip-xp b')).toHaveText('30');
  // Podi's cracked egg, as it was left; its evolution does not play a second time.
  await expect(page.locator('.pod-marker .w-duo')).toHaveClass(/ds-1/);
  await expect(page.locator('#evo-title')).toBeHidden();
  await page.locator('.a-bottom [data-v="profile"]').click();
  await expect(page.locator('.w-profile-name')).toHaveText(account.firstName);
  await context.close();
});

test('keeps a chapter’s lessons and the language with the account, and a device left open never loses newer progress', async ({
  browser,
}) => {
  // The longest journey here: two devices and some twenty presses on the map, which WebKit answers in about a
  // second each. It took 28 s of the usual 30 on a fast machine and never fitted on CI's runners.
  test.slow();
  // Two devices of the same learner: a phone that stays open on the map, and a laptop.
  const phoneContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  await greetedToday(phoneContext);
  const phone = await phoneContext.newPage();
  await phone.goto('/login');
  await signIn(phone);
  await expect(phone).toHaveURL(/\/worlds$/);
  const laptopContext = await browser.newContext({
    storageState: await phoneContext.storageState(),
  });
  await greetedToday(laptopContext);
  const laptop = await laptopContext.newPage();
  const MAP = '/map?world=ro0&noscroll';
  /** Marks the chapter's current lesson (1 to 4, which have no exercises yet) as done. */
  const doLesson = async (page: Page, n: number) => {
    const saved = saves(page, 200, ({ path }) => path?.done[`l2.${String(n)}`] === 1);
    await markLessonDone(page, n);
    await saved;
  };

  // Both open the map: lesson 1 is done, and chapter 2 waits for its Start.
  await phone.goto(MAP);
  await laptop.goto(MAP);
  for (const page of [phone, laptop]) {
    // Two maps load at once: each is waited for as a page is, not for the few seconds an assertion waits.
    await page.locator('.w-world').waitFor();
    await expect(page.locator('#node-l2')).toHaveAttribute('aria-current', 'step');
    await expect(page.locator('.w-mapcard button.st')).toHaveCount(0);
  }

  // On the laptop: the chapter is started, its first lesson done, and the map switched to Romanian.
  await laptop.locator('#node-l2').click();
  await laptop.locator('#pod-overlay [data-action="chstart"]').click();
  await expect(laptop.locator('#step-l2-1')).toHaveAttribute('aria-current', 'step');
  await doLesson(laptop, 1);
  const romanian = saves(laptop, 200, ({ lang }) => lang === 'ro');
  await chooseMapLanguage(laptop, 'ro');
  await romanian;

  // Back on the phone (its page is shown again): it continues from what the laptop saved, and says so.
  await phone.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(phone.locator('#step-l2-2')).toHaveAttribute('aria-current', 'step');
  await expect(phone.locator('html')).toHaveAttribute('lang', 'ro');
  await expect(phone.locator('.pod-toast')).toHaveText(
    'Ți-am actualizat progresul din cont: ai învățat și pe alt dispozitiv.',
  );

  // The laptop goes on; the phone, which has not looked at the account since, changes something: its save is
  // refused instead of replacing the laptop's lesson. The phone then continues from the account, keeps the one
  // thing it changed itself (the language), and saves the two together.
  await doLesson(laptop, 2);
  const refused = saves(phone, 409, ({ lang }) => lang === 'hu');
  const together = saves(phone, 200, ({ lang, path }) => lang === 'hu' && path?.done['l2.2'] === 1);
  await chooseMapLanguage(phone, 'hu');
  await refused;
  await together;
  await expect(phone.locator('#step-l2-3')).toHaveAttribute('aria-current', 'step');
  await expect(phone.locator('html')).toHaveAttribute('lang', 'hu');

  // A third look, after a reload: the chapter and its two lessons from the laptop, the language from the phone,
  // and the first lesson's XP untouched.
  await laptop.reload();
  await expect(laptop.locator('#step-l2-3')).toHaveAttribute('aria-current', 'step');
  await expect(laptop.locator('#step-l2-2')).toHaveAccessibleName('2. lecke · Teljesítve');
  await expect(laptop.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(laptop.locator('.a-top .chip-xp b')).toHaveText('30');
  await phoneContext.close();
  await laptopContext.close();
});

test('plays on with no network, keeps the progress on the device, and saves it once the network is back', async ({
  browser,
}) => {
  const PENDING = 'pod.progress.pending.map.v1';
  const MAP = '/map?world=ro0&noscroll';
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  await greetedToday(context);
  const page = await context.newPage();
  await page.goto('/login');
  await signIn(page);
  await expect(page).toHaveURL(/\/worlds$/);
  await page.goto(MAP);
  await expect(page.locator('#step-l2-3')).toHaveAttribute('aria-current', 'step');
  const pending = (p: Page) => p.evaluate((key) => localStorage.getItem(key), PENDING);
  expect(await pending(page)).toBeNull();

  // The network goes: the lesson is still done, the map says the progress is kept, and the device holds it.
  await context.setOffline(true);
  await markLessonDone(page, 3);
  await expect(page.locator('.pod-toast')).toHaveText(
    'Nincs internetkapcsolat. A haladásodat ezen az eszközön őrizzük, és elmentjük, amint újra lesz.',
  );
  const kept = JSON.parse((await pending(page)) ?? 'null') as { state: SavedMap } | null;
  expect(kept?.state.path?.done['l2.3']).toBe(1);

  // The page is closed with no network. Online again later, the map opens with the lesson done, sends it, says
  // so, and removes it from the device.
  await page.close();
  await context.setOffline(false);
  const back = await context.newPage();
  const sent = saves(back, 200, ({ path }) => path?.done['l2.3'] === 1);
  await back.goto(MAP);
  await expect(back.locator('#step-l2-4')).toHaveAttribute('aria-current', 'step');
  await sent;
  await expect(back.locator('.pod-toast')).toHaveText(
    'Újra van kapcsolat: a haladásod elmentve a fiókodba.',
  );
  await expect.poll(() => pending(back)).toBeNull();

  // The network goes while the page stays open: the next lesson waits on the device and is sent by itself when
  // the network returns.
  await context.setOffline(true);
  await markLessonDone(back, 4);
  expect(await pending(back)).toContain('"l2.4":1');
  const resent = saves(back, 200, ({ path }) => path?.done['l2.4'] === 1);
  await context.setOffline(false);
  await resent;
  await expect.poll(() => pending(back)).toBeNull();

  // A setting follows the account too: calm mode, chosen in the settings here, is on for the next device.
  await openMapSettings(back);
  const calm = saves(back, 200, ({ settings }) => settings?.motion === 'calm');
  await back.locator('#mo-calm').click();
  await calm;

  // The other device has the session and nothing else: what it shows comes from the account.
  const { cookies } = await context.storageState();
  const other = await browser.newContext({ storageState: { cookies, origins: [] } });
  await greetedToday(other);
  const otherPage = await other.newPage();
  await otherPage.goto(MAP);
  await expect(otherPage.locator('#step-l2-5')).toHaveAttribute('aria-current', 'step');
  await expect(otherPage.locator('body')).toHaveClass(/is-calm/);
  // Calm off again, for the test that follows.
  await openMapSettings(otherPage);
  const auto = saves(otherPage, 200, ({ settings }) => settings?.motion !== 'calm');
  await otherPage.locator('#mo-auto').click();
  await auto;
  await context.close();
  await other.close();
});

test('has one language for signing in and for the app, chosen in either', async ({ page }) => {
  await greetedToday(page.context());
  await page.goto('/login');
  await chooseLanguage(page, 'Română');
  await page.getByLabel('Adresă de e-mail').fill(account.email);
  await page.getByLabel('Parolă', { exact: true }).fill(PASSWORD);
  // The account had Hungarian (the test before): the language chosen on the sign-in page replaces it.
  const saved = saves(page, 200, ({ lang }) => lang === 'ro');
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Alege o lume' })).toBeVisible();
  await saved;
  await page.getByRole('button', { name: 'Continuă' }).click();
  // The settings sheet, which the gear opens, has the language; the Profile tab has not (D-047).
  await openMapSettings(page);
  await expect(page.getByRole('heading', { name: 'Setări' })).toBeVisible();
  await expect(page.locator('#language-button')).toHaveText('Română');

  // Hungarian is chosen in the settings: the app changes at once, and so does the next sign-in.
  await chooseLanguage(page, 'Magyar');
  await expect(page.getByRole('heading', { name: 'Beállítások' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.locator('#language-button')).toBeFocused();
  await expectAccessible(page, '.lang-menu');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await closeMapSheet(page);
  await page.locator('.a-bottom [data-v="profile"]').click();
  await expect(page.locator('.a-main .lang-menu')).toHaveCount(0);
  await page.locator('#account-logout').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Kijelentkezés' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Belépés' })).toBeVisible();
  await expect(page.locator('#language-button')).toHaveText('Magyar');
});

test('deletes the account only after its sentence is typed, and then it is gone', async ({
  page,
}) => {
  await greetedToday(page.context());
  await page.goto('/login');
  // The account has Hungarian; English is chosen here.
  await chooseLanguage(page, 'English');
  await signIn(page);
  await expect(page).toHaveURL(/\/worlds$/);
  await openProfile(page);

  await page.locator('#account-delete').click();
  const dialog = page.getByRole('dialog', { name: 'Delete the account permanently' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('This cannot be undone.');
  const confirm = dialog.getByRole('button', { name: 'Delete account' });
  await expect(confirm).toBeDisabled();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expectAccessible(page, '.account-dialog');

  const field = dialog.getByRole('textbox');
  await field.fill('I want to delete');
  await field.blur();
  await expect(dialog.getByText('The sentence does not match yet.')).toBeVisible();
  await expect(confirm).toBeDisabled();
  // Escape closes the dialog and changes nothing.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#account-delete')).toBeFocused();

  await page.locator('#account-delete').click();
  await expect(field).toHaveValue('');
  await field.fill('I want to permanently delete my account');
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page).toHaveURL(/\/login$/);

  // The account no longer exists: its email and password are refused like any unknown ones.
  await signIn(page);
  await expect(page.locator('.auth-form-error')).toHaveText('Wrong email address or password.');
});
