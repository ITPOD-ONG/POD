import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { isLocale, type Locale } from '../domain/locale';

/** The interface language chosen on this device, kept for the next visit. Not personal data. */
export const INTERFACE_LOCALE_KEY = 'pod.locale.v1';

/**
 * The interface language the visitor asked for (Hungarian, Romanian or English): ?lang= in the address, else the
 * last choice on this device, else none, and each page then has its own default. A choice is saved; storage may be
 * unavailable (private mode). An account's own language is set when it is registered and the API cannot change it
 * afterwards, so a later choice stays on the device (D-042).
 */
@Injectable({ providedIn: 'root' })
export class InterfaceLocaleService {
  readonly #window = inject(DOCUMENT).defaultView;
  readonly #choice = signal<Locale | null>(this.#initial());

  /** The language asked for or chosen; null when the visitor has done neither. */
  readonly choice = this.#choice.asReadonly();

  /** The language chosen earlier on this device, whatever the address says. */
  saved(): Locale | null {
    try {
      const saved = this.#window?.localStorage.getItem(INTERFACE_LOCALE_KEY);
      return isLocale(saved) ? saved : null;
    } catch {
      return null;
    }
  }

  set(locale: Locale): void {
    this.#choice.set(locale);
    try {
      this.#window?.localStorage.setItem(INTERFACE_LOCALE_KEY, locale);
    } catch {
      /* private mode */
    }
  }

  #initial(): Locale | null {
    const asked = new URLSearchParams(this.#window?.location.search ?? '').get('lang');
    return isLocale(asked) ? asked : this.saved();
  }
}
