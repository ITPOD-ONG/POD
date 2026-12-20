import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { isAccountLocale, type AccountLocale } from '../../../core/domain/locale';

/** The language of the sign-in pages until one is chosen (owner decision, D-039). */
export const DEFAULT_AUTH_LOCALE: AccountLocale = 'en';
/** The interface language chosen on the sign-in pages, kept for the next visit. Not personal data. */
export const AUTH_LOCALE_KEY = 'pod.locale.v1';

/**
 * The language of the sign-in and registration pages (English, Romanian or Hungarian): ?lang= in the address, else
 * the last choice on this device, else English. The choice is saved; storage may be unavailable (private mode).
 */
@Injectable({ providedIn: 'root' })
export class AuthLocaleService {
  readonly #window = inject(DOCUMENT).defaultView;
  readonly #locale = signal<AccountLocale>(this.#initial());

  readonly locale = this.#locale.asReadonly();

  set(locale: AccountLocale): void {
    this.#locale.set(locale);
    try {
      this.#window?.localStorage.setItem(AUTH_LOCALE_KEY, locale);
    } catch {
      /* private mode */
    }
  }

  #initial(): AccountLocale {
    const asked = new URLSearchParams(this.#window?.location.search ?? '').get('lang');
    if (isAccountLocale(asked)) return asked;
    try {
      const saved = this.#window?.localStorage.getItem(AUTH_LOCALE_KEY);
      return isAccountLocale(saved) ? saved : DEFAULT_AUTH_LOCALE;
    } catch {
      return DEFAULT_AUTH_LOCALE;
    }
  }
}
