import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ApiError } from '../../core/services/api.service';
import { authCopy } from './auth.i18n';
import { LoginComponent } from './login.component';
import { learner, renderAuthPage } from './testing';

const hu = authCopy.hu;
const ro = authCopy.ro;
const en = authCopy.en;

describe('LoginComponent', () => {
  it('shows the sign-in form in Hungarian, with no error before anything is typed', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    expect(page.element.querySelector('h1')?.textContent).toBe(hu.loginTitle);
    expect(page.element.querySelector('label[for="email"]')?.textContent.trim()).toBe(hu.email);
    expect(page.element.querySelector('label[for="password"]')?.textContent.trim()).toBe(
      hu.password,
    );
    expect(page.button().textContent.trim()).toBe(hu.loginSubmit);
    expect(page.field('email').type).toBe('email');
    expect(page.field('email').autocomplete).toBe('email');
    expect(page.field('password').type).toBe('password');
    expect(page.field('password').autocomplete).toBe('current-password');
    expect(page.errorOf('email')).toBe('');
    expect(page.errorOf('password')).toBe('');
    expect(page.formError()).toBe('');
    expect(page.element.querySelector('.auth-spinner')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe(`${hu.loginTitle} · POD`);
    expect(document.documentElement.lang).toBe('hu');
  });

  it('tells what is wrong under each field when the empty form is sent, and sends nothing', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    await page.submit();
    expect(page.errorOf('email')).toBe(hu.emailRequired);
    expect(page.errorOf('password')).toBe(hu.passwordRequired);
    expect(page.field('email').getAttribute('aria-invalid')).toBe('true');
    expect(page.field('email').getAttribute('aria-describedby')).toBe('email-error');
    expect(page.logins).toEqual([]);
    // The first field with an error has the focus.
    expect(document.activeElement).toBe(page.field('email'));
  });

  it('checks a field when it is left, and clears the message when it is corrected', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    await page.type('email', 'not-an-email');
    expect(page.errorOf('email')).toBe('');
    await page.leave('email');
    expect(page.errorOf('email')).toBe(hu.emailInvalid);
    await page.type('email', 'agnes@pod.test');
    expect(page.errorOf('email')).toBe('');
    expect(page.field('email').getAttribute('aria-invalid')).toBeNull();
  });

  it('shows a spinner on the button while signing in, and ignores a second press', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    await page.type('email', '  Agnes@POD.test ');
    await page.type('password', 'secret password');
    await page.submit();
    expect(page.button().disabled).toBe(true);
    expect(page.button().getAttribute('aria-busy')).toBe('true');
    expect(page.button().textContent.trim()).toBe(hu.loginBusy);
    expect(page.element.querySelector('.auth-spinner')).not.toBeNull();
    expect(page.field('email').readOnly).toBe(true);
    await page.submit();
    // One request, with the email trimmed and lowercased and the password as typed.
    expect(page.logins).toEqual([{ email: 'agnes@pod.test', password: 'secret password' }]);

    await page.answer(learner);
    expect(page.button().disabled).toBe(false);
    expect(page.element.querySelector('.auth-spinner')).toBeNull();
  });

  it('opens the learning map after signing in', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    await page.type('email', 'agnes@pod.test');
    await page.type('password', 'secret password');
    await page.submit();
    await page.answer(learner);
    expect(page.navigated).toEqual(['/worlds']);
  });

  it('returns to the page that was asked for, but never leaves the app', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu', returnUrl: '/ro' });
    await page.type('email', 'agnes@pod.test');
    await page.type('password', 'secret password');
    await page.submit();
    await page.answer(learner);
    expect(page.navigated).toEqual(['/ro']);

    TestBed.resetTestingModule();
    const unsafe = await renderAuthPage(LoginComponent, {
      locale: 'hu',
      returnUrl: '//evil.example',
    });
    await unsafe.type('email', 'agnes@pod.test');
    await unsafe.type('password', 'secret password');
    await unsafe.submit();
    await unsafe.answer(learner);
    expect(unsafe.navigated).toEqual(['/worlds']);
  });

  it.each([
    [401, hu.invalidCredentials],
    [429, hu.tooMany],
    [0, hu.unreachable],
    [500, hu.generic],
  ])('shows one message under the fields when the server answers %i', async (status, message) => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    await page.type('email', 'agnes@pod.test');
    await page.type('password', 'wrong password');
    await page.submit();
    await page.fail(new ApiError(status, 'server text, never shown'));
    expect(page.formError()).toBe(message);
    expect(page.element.querySelector('.auth-form-error')?.getAttribute('role')).toBe('alert');
    expect(page.button().disabled).toBe(false);
    expect(page.navigated).toEqual([]);
    // The password stays, so it can be corrected; typing clears the message.
    expect(page.field('password').value).toBe('wrong password');
    await page.type('password', 'secret password');
    expect(page.formError()).toBe('');
  });

  it('says that resetting the password is coming soon', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    const forgot = page.element.querySelector<HTMLButtonElement>(
      'button[aria-controls="forgot-note"]',
    );
    expect(forgot?.textContent.trim()).toBe(hu.forgot);
    expect(forgot?.getAttribute('aria-expanded')).toBe('false');
    expect(page.element.querySelector('#forgot-note')?.textContent.trim()).toBe('');
    await page.press('button[aria-controls="forgot-note"]');
    expect(forgot?.getAttribute('aria-expanded')).toBe('true');
    expect(page.element.querySelector('#forgot-note')?.textContent.trim()).toBe(hu.forgotSoon);
  });

  it('links to registration, keeping the page to return to', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu', returnUrl: '/ro' });
    const link = page.element.querySelector<HTMLAnchorElement>('.auth-switch a');
    expect(link?.textContent.trim()).toBe(hu.toRegister);
    expect(link?.getAttribute('href')).toBe('/register?returnUrl=%2Fro');
  });

  it('opens in English until a language is chosen', async () => {
    const page = await renderAuthPage(LoginComponent);
    expect(page.element.querySelector('h1')?.textContent).toBe(en.loginTitle);
    expect(page.button().textContent.trim()).toBe(en.loginSubmit);
    expect(page.element.querySelector('#language-button')?.textContent.trim()).toBe('English');
    expect(document.documentElement.lang).toBe('en');
    expect(TestBed.inject(Title).getTitle()).toBe(`${en.loginTitle} · POD`);
    await page.submit();
    expect(page.errorOf('email')).toBe(en.emailRequired);
    // English has no map of its own: the map opens in its default language.
    await page.type('email', 'agnes@pod.test');
    await page.type('password', 'secret password');
    await page.submit();
    await page.answer(learner);
    expect(page.navigated).toEqual(['/worlds']);
  });

  it('switches to Romanian, keeps what was typed, and remembers the choice', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    await page.type('email', 'agnes@pod.test');
    await page.submit();
    await page.chooseLanguage('ro');
    expect(page.element.querySelector('h1')?.textContent).toBe(ro.loginTitle);
    expect(page.errorOf('password')).toBe(ro.passwordRequired);
    expect(page.field('email').value).toBe('agnes@pod.test');
    expect(page.element.querySelector('#language-button')?.textContent.trim()).toBe('Română');
    expect(document.documentElement.lang).toBe('ro');
    expect(TestBed.inject(Title).getTitle()).toBe(`${ro.loginTitle} · POD`);
    expect(localStorage.getItem('pod.locale.v1')).toBe('ro');
  });

  it('opens the map in Romanian when the page was used in Romanian', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'ro' });
    expect(page.button().textContent.trim()).toBe(ro.loginSubmit);
    await page.type('email', 'agnes@pod.test');
    await page.type('password', 'secret password');
    await page.submit();
    await page.answer(learner);
    expect(page.navigated).toEqual(['/worlds?lang=ro']);
  });

  it('can show the password', async () => {
    const page = await renderAuthPage(LoginComponent, { locale: 'hu' });
    const toggle = page.element.querySelector<HTMLButtonElement>('.auth-reveal');
    expect(toggle?.getAttribute('aria-label')).toBe(hu.showPassword);
    await page.press('.auth-reveal');
    expect(page.field('password').type).toBe('text');
    expect(toggle?.getAttribute('aria-label')).toBe(hu.hidePassword);
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
  });
});
