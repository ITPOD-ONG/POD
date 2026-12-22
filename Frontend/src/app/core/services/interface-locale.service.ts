import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { isAccountLocale, type AccountLocale } from '../domain/locale';

/** The interface's language until one is chosen (owner decision). */
export const DEFAULT_INTERFACE_LOCALE: AccountLocale = 'en';
/** The interface language chosen on this device, kept for the next visit. Not personal data. */
export const INTERFACE_LOCALE_KEY = 'pod.locale.v1';
/** The language chosen on the sign-in pages, until the account signed in with has taken it. */
export const INTERFACE_LOCALE_CHOICE_KEY = 'pod.locale.choice.v1';

/**
 * The interface's language (English, Romanian or Hungarian), one for the whole app: what is chosen on the sign-in
 * pages is the map's language, and what is chosen in the map's settings is the sign-in pages' the next time.
 *
 * ?lang= in the address, else the last choice on this device, else English. The choice is saved; storage may be
 * unavailable (private mode).
 */
@Injectable({ providedIn: 'root' })
export class InterfaceLocaleService {
  readonly #window = inject(DOCUMENT).defaultView;
  readonly #locale = signal<AccountLocale>(this.#initial());

  readonly locale = this.#locale.asReadonly();

  /** A language is chosen on the sign-in pages: used and kept, and the next account to sign in takes it. */
  set(locale: AccountLocale): void {
    this.#store(locale, true);
  }

  /** The account's language (chosen in the settings, here or on another device): used, and kept for the next sign-in. */
  keep(locale: AccountLocale): void {
    this.#store(locale, false);
  }

  /**
   * The language chosen on the sign-in pages that no account has taken yet, or null. It is newer than what the
   * account has; taking it hands it over, so a later change on another device is not undone by it.
   */
  takeChoice(): AccountLocale | null {
    try {
      const storage = this.#window?.localStorage;
      const chosen = storage?.getItem(INTERFACE_LOCALE_CHOICE_KEY);
      storage?.removeItem(INTERFACE_LOCALE_CHOICE_KEY);
      return isAccountLocale(chosen) ? chosen : null;
    } catch {
      return null;
    }
  }

  /** A language asked for by the address (?lang=): used for this visit, not kept as the learner's choice. */
  useForVisit(asked: string | null): void {
    if (isAccountLocale(asked)) this.#locale.set(asked);
  }

  #store(locale: AccountLocale, forAccount: boolean): void {
    this.#locale.set(locale);
    try {
      const storage = this.#window?.localStorage;
      storage?.setItem(INTERFACE_LOCALE_KEY, locale);
      if (forAccount) storage?.setItem(INTERFACE_LOCALE_CHOICE_KEY, locale);
      else storage?.removeItem(INTERFACE_LOCALE_CHOICE_KEY);
    } catch {
      /* private mode */
    }
  }

  #initial(): AccountLocale {
    const asked = new URLSearchParams(this.#window?.location.search ?? '').get('lang');
    if (isAccountLocale(asked)) return asked;
    try {
      const saved = this.#window?.localStorage.getItem(INTERFACE_LOCALE_KEY);
      return isAccountLocale(saved) ? saved : DEFAULT_INTERFACE_LOCALE;
    } catch {
      return DEFAULT_INTERFACE_LOCALE;
    }
  }
}
