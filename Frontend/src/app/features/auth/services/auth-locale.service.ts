import { computed, inject, Injectable } from '@angular/core';
import type { AccountLocale } from '../../../core/domain/locale';
import {
  INTERFACE_LOCALE_KEY,
  InterfaceLocaleService,
} from '../../../core/services/interface-locale.service';

/** The language of the sign-in pages until one is chosen (owner decision, D-039). */
export const DEFAULT_AUTH_LOCALE: AccountLocale = 'en';
/** The interface language chosen on the sign-in pages, kept for the next visit. Not personal data. */
export const AUTH_LOCALE_KEY = INTERFACE_LOCALE_KEY;

/**
 * The language of the sign-in and registration pages (English, Romanian or Hungarian): ?lang= in the address, else
 * the last choice on this device, else English. The choice is the whole application's (D-042): the learning map
 * opens in it too.
 */
@Injectable({ providedIn: 'root' })
export class AuthLocaleService {
  readonly #choice = inject(InterfaceLocaleService);

  readonly locale = computed<AccountLocale>(() => this.#choice.choice() ?? DEFAULT_AUTH_LOCALE);

  set(locale: AccountLocale): void {
    this.#choice.set(locale);
  }
}
