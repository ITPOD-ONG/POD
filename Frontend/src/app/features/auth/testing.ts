import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { AccountLocale } from '../../core/domain/locale';
import type { User } from '../../core/domain/user';
import { AuthService, type Credentials, type Registration } from '../../core/services/auth.service';
import { INTERFACE_LOCALE_KEY } from '../../core/services/interface-locale.service';

/** Spec-only: a sign-in or registration page with an AuthService whose answers the test decides. */

export const learner: User = {
  id: 'user-1',
  firstName: 'Ágnes',
  lastName: 'Kovács',
  email: 'agnes@pod.test',
  phone: null,
  locale: 'hu',
};

type Pending = { resolve: (user: User) => void; reject: (error: unknown) => void };

export async function renderAuthPage<T>(
  component: Type<T>,
  /** `locale`: the language chosen on an earlier visit; none by default, so the page opens in English. */
  options: { locale?: AccountLocale; returnUrl?: string } = {},
) {
  localStorage.clear();
  if (options.locale) localStorage.setItem(INTERFACE_LOCALE_KEY, options.locale);
  const logins: Credentials[] = [];
  const registrations: Registration[] = [];
  /** The request under way: the test answers it. */
  const pending: Pending[] = [];
  const wait = () =>
    new Promise<User>((resolve, reject) => {
      pending.push({ resolve, reject });
    });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          login: (credentials: Credentials) => {
            logins.push(credentials);
            return wait();
          },
          register: (registration: Registration) => {
            registrations.push(registration);
            return wait();
          },
        },
      },
    ],
  });
  /** The addresses the page went to; nothing is really opened. */
  const navigated: string[] = [];
  TestBed.inject(Router).navigateByUrl = (url) => {
    navigated.push(typeof url === 'string' ? url : url.toString());
    return Promise.resolve(true);
  };
  const fixture = TestBed.createComponent(component);
  if (options.returnUrl) fixture.componentRef.setInput('returnUrl', options.returnUrl);
  const element = fixture.nativeElement as HTMLElement;
  const stable = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  await stable();

  const field = (id: string) => {
    const input = element.querySelector<HTMLInputElement>(`#${id}`);
    if (!input) throw new Error(`no field #${id}`);
    return input;
  };
  return {
    element,
    stable,
    logins,
    registrations,
    navigated,
    field,
    /** The message under a field, or '' when it shows none. */
    errorOf: (id: string) => element.querySelector(`#${id}-error`)?.textContent.trim() ?? '',
    formError: () => element.querySelector('.auth-form-error')?.textContent.trim() ?? '',
    button: () => {
      const button = element.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (!button) throw new Error('no submit button');
      return button;
    },
    async type(id: string, value: string) {
      const input = field(id);
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await stable();
    },
    async leave(id: string) {
      field(id).dispatchEvent(new Event('blur'));
      await stable();
    },
    async submit() {
      element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await stable();
    },
    async answer(user: User) {
      pending.shift()?.resolve(user);
      await stable();
    },
    async fail(error: unknown) {
      pending.shift()?.reject(error);
      await stable();
    },
    async press(selector: string) {
      element.querySelector<HTMLElement>(selector)?.click();
      await stable();
    },
    /** Opens the language menu and chooses a language from it. */
    async chooseLanguage(locale: AccountLocale) {
      element.querySelector<HTMLElement>('#language-button')?.click();
      await stable();
      element.querySelector<HTMLElement>(`[data-locale="${locale}"]`)?.click();
      await stable();
    },
  };
}
