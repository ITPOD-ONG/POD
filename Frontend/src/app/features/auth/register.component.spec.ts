import { ApiError } from '../../core/services/api.service';
import { authCopy } from './auth.i18n';
import { RegisterComponent } from './register.component';
import { learner, renderAuthPage } from './testing';

const hu = authCopy.hu;
const en = authCopy.en;
const ro = authCopy.ro;

type Page = Awaited<ReturnType<typeof renderAuthPage>>;
type Field = 'firstName' | 'lastName' | 'email' | 'password' | 'confirm' | 'phone';

const PASSWORD = 'Secret password!';

/** Fills the form with valid values, except where `values` says otherwise. */
async function fill(page: Page, values: Partial<Record<Field, string>> = {}) {
  const all: Record<Field, string> = {
    firstName: 'Ágnes',
    lastName: 'Kovács',
    email: 'agnes@pod.test',
    password: PASSWORD,
    confirm: values.password ?? PASSWORD,
    phone: '',
    ...values,
  };
  for (const [id, value] of Object.entries(all)) await page.type(id, value);
}

const ids = (page: Page) => [...page.element.querySelectorAll('input')].map((input) => input.id);

describe('RegisterComponent', () => {
  it('asks for both names, an email, a password twice and an optional phone number', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    expect(page.element.querySelector('h1')?.textContent).toBe(hu.registerTitle);
    // The family name first, as Hungarian writes names.
    expect(ids(page)).toEqual(['lastName', 'firstName', 'email', 'password', 'confirm', 'phone']);
    expect(page.element.querySelector('label[for="lastName"]')?.textContent.trim()).toBe(
      hu.lastName,
    );
    expect(page.element.querySelector('label[for="phone"]')?.textContent).toContain(hu.optional);
    expect(page.field('firstName').autocomplete).toBe('given-name');
    expect(page.field('lastName').autocomplete).toBe('family-name');
    expect(page.field('password').autocomplete).toBe('new-password');
    expect(page.field('confirm').type).toBe('password');
    expect(page.field('confirm').autocomplete).toBe('new-password');
    expect(page.field('phone').type).toBe('tel');
    expect(page.element.querySelector('#password-hint')?.textContent).toBe(hu.passwordHint);
    expect(page.field('password').getAttribute('aria-describedby')).toBe('password-hint');
    // No birthday and no sex (owner decision, D-039).
    expect(page.element.querySelector('[autocomplete="bday"], select')).toBeNull();
  });

  it('shows an example in every field, and still labels each field above it', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    const placeholders = Object.fromEntries(
      [...page.element.querySelectorAll('input')].map((input) => [input.id, input.placeholder]),
    );
    expect(placeholders).toEqual({
      lastName: hu.lastNamePlaceholder,
      firstName: hu.firstNamePlaceholder,
      email: hu.emailPlaceholder,
      password: hu.passwordPlaceholder,
      confirm: hu.confirmPlaceholder,
      phone: hu.phonePlaceholder,
    });
    for (const input of page.element.querySelectorAll('input'))
      expect(page.element.querySelector(`label[for="${input.id}"]`)).not.toBeNull();
  });

  it('opens in English, the given name first, and follows the language chosen', async () => {
    const page = await renderAuthPage(RegisterComponent);
    expect(page.element.querySelector('h1')?.textContent).toBe(en.registerTitle);
    expect(ids(page).slice(0, 2)).toEqual(['firstName', 'lastName']);
    expect(page.field('email').placeholder).toBe(en.emailPlaceholder);
    await page.type('firstName', 'Ana');

    await page.chooseLanguage('ro');
    expect(page.element.querySelector('h1')?.textContent).toBe(ro.registerTitle);
    // "Nume, prenume": the family name first, and what was typed stays in its field.
    expect(ids(page).slice(0, 2)).toEqual(['lastName', 'firstName']);
    expect(page.element.querySelector('label[for="lastName"]')?.textContent.trim()).toBe('Nume');
    expect(page.element.querySelector('label[for="firstName"]')?.textContent.trim()).toBe(
      'Prenume',
    );
    expect(page.field('firstName').value).toBe('Ana');
    expect(page.field('email').placeholder).toBe(ro.emailPlaceholder);
  });

  it('names every missing field when the empty form is sent, and sends nothing', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await page.submit();
    expect(page.errorOf('lastName')).toBe(hu.lastNameRequired);
    expect(page.errorOf('firstName')).toBe(hu.firstNameRequired);
    expect(page.errorOf('email')).toBe(hu.emailRequired);
    expect(page.errorOf('password')).toBe(hu.passwordRequired);
    expect(page.errorOf('confirm')).toBe(hu.confirmRequired);
    // The phone number may stay empty.
    expect(page.errorOf('phone')).toBe('');
    expect(page.registrations).toEqual([]);
    // The first field with an error has the focus: the family name, first on the Hungarian page.
    expect(document.activeElement).toBe(page.field('lastName'));
  });

  it.each([
    ['Ab!', hu.passwordTooShort],
    ['abcdefgh!', hu.passwordNoUppercase],
    ['Abcdefgh1', hu.passwordNoSpecial],
    [`A!${'x'.repeat(127)}`, hu.passwordTooLong],
  ])('refuses the password %s with its reason', async (password, message) => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page, { password });
    await page.submit();
    expect(page.errorOf('password')).toBe(message);
    expect(page.field('password').getAttribute('aria-describedby')).toBe(
      'password-error password-hint',
    );
    expect(page.registrations).toEqual([]);
  });

  it('accepts a password with 8 characters, an uppercase letter and a special character', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page, { password: 'Árvíz-12' });
    await page.submit();
    expect(page.errorOf('password')).toBe('');
    expect(page.registrations).toHaveLength(1);
  });

  it('wants the password typed twice the same', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page, { confirm: 'Secret password?' });
    await page.leave('confirm');
    expect(page.errorOf('confirm')).toBe(hu.confirmMismatch);
    await page.submit();
    expect(page.registrations).toEqual([]);
    expect(document.activeElement).toBe(page.field('confirm'));
    // Correcting either field clears it.
    await page.type('confirm', PASSWORD);
    expect(page.errorOf('confirm')).toBe('');
    await page.type('password', 'Another password!');
    expect(page.errorOf('confirm')).toBe(hu.confirmMismatch);
  });

  it('checks the email and the phone number', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page, { email: 'agnes@', phone: '12345' });
    await page.submit();
    expect(page.errorOf('email')).toBe(hu.emailInvalid);
    expect(page.errorOf('phone')).toBe(hu.phoneInvalid);
    expect(page.registrations).toEqual([]);
  });

  it('shows a spinner while the account is created and sends the cleaned values once', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page, {
      firstName: '  Ágnes   Mária ',
      lastName: ' Kovács',
      email: ' Agnes@POD.test',
      phone: '0740 123 456',
    });
    await page.submit();
    expect(page.button().disabled).toBe(true);
    expect(page.button().textContent.trim()).toBe(hu.registerBusy);
    expect(page.element.querySelector('.auth-spinner')).not.toBeNull();
    await page.submit();
    // The names separately; the password once (its confirmation is the page's own check).
    expect(page.registrations).toEqual([
      {
        firstName: 'Ágnes Mária',
        lastName: 'Kovács',
        email: 'agnes@pod.test',
        password: PASSWORD,
        phone: '+40740123456',
        locale: 'hu',
      },
    ]);
    await page.answer(learner);
    expect(page.navigated).toEqual(['/worlds']);
  });

  it('sends no phone number when the field is empty, and the language of the page', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'ro' });
    await fill(page);
    await page.submit();
    expect(page.registrations[0]).toMatchObject({ phone: null, locale: 'ro' });
    await page.answer(learner);
    expect(page.navigated).toEqual(['/worlds?lang=ro']);
  });

  it('registers an English account, which opens the map in its own default language', async () => {
    const page = await renderAuthPage(RegisterComponent);
    await fill(page);
    await page.submit();
    expect(page.registrations[0]).toMatchObject({ locale: 'en' });
    await page.answer(learner);
    expect(page.navigated).toEqual(['/worlds']);
  });

  it('says under the email that it already has an account', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page);
    await page.submit();
    await page.fail(new ApiError(409, 'An account with this email already exists'));
    expect(page.errorOf('email')).toBe(hu.emailTaken);
    expect(page.formError()).toBe('');
    expect(document.activeElement).toBe(page.field('email'));
    expect(page.navigated).toEqual([]);
    // Another address clears it.
    await page.type('email', 'agnes2@pod.test');
    expect(page.errorOf('email')).toBe('');
  });

  it('puts the errors the server found under their fields', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page);
    await page.submit();
    await page.fail(
      new ApiError(400, 'Validation failed', [
        { path: 'body.lastName', message: 'is required' },
        { path: 'body.phone', message: 'must be a phone number' },
      ]),
    );
    expect(page.errorOf('lastName')).toBe(hu.lastNameRequired);
    expect(page.errorOf('phone')).toBe(hu.phoneInvalid);
    expect(page.formError()).toBe('');
  });

  it.each([
    [429, hu.tooMany],
    [0, hu.unreachable],
    [503, hu.generic],
  ])('shows one message under the fields when the server answers %i', async (status, message) => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu' });
    await fill(page);
    await page.submit();
    await page.fail(new ApiError(status, 'server text, never shown'));
    expect(page.formError()).toBe(message);
    expect(page.button().disabled).toBe(false);
  });

  it('links back to signing in, keeping the page to return to', async () => {
    const page = await renderAuthPage(RegisterComponent, { locale: 'hu', returnUrl: '/hu' });
    const link = page.element.querySelector<HTMLAnchorElement>('.auth-switch a');
    expect(link?.textContent.trim()).toBe(hu.toLogin);
    expect(link?.getAttribute('href')).toBe('/login?returnUrl=%2Fhu');
  });
});
