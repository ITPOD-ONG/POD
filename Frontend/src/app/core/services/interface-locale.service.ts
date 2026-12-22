import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { isAccountLocale, type AccountLocale } from '../domain/locale';

/** The interface's language until one is chosen (owner decision). */
export const DEFAULT_INTERFACE_LOCALE: AccountLocale = 'en';
/** The interface language chosen on this device, kept for the next visit. Not personal data. */
export const INTERFACE_LOCALE_KEY = 'pod.locale.v1';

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

  /** The learner chose a language: it is used everywhere from now on and kept on the device. */
  set(locale: AccountLocale): void {
    this.#locale.set(locale);
    try {
      this.#window?.localStorage.setItem(INTERFACE_LOCALE_KEY, locale);
    } catch {
      /* private mode */
    }
  }

  /** A language asked for by the address (?lang=): used for this visit, not kept as the learner's choice. */
  useForVisit(asked: string | null): void {
    if (isAccountLocale(asked)) this.#locale.set(asked);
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
