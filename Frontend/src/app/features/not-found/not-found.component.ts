import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { AccountLocale } from '../../core/domain/locale';
import { InterfaceLocaleService } from '../../core/services/interface-locale.service';

/** The message, in the interface languages (D-051). The English one is the former app's, word for word. */
export const NOT_FOUND_MESSAGE: Readonly<Record<AccountLocale, string>> = {
  hu: 'Ez az oldal nem található.',
  ro: 'Această pagină nu a fost găsită.',
  en: 'This page could not be found.',
};

/** The button that leads back into the app: the start, which is the world selection, or signing in. */
export const NOT_FOUND_HOME: Readonly<Record<AccountLocale, string>> = {
  hu: 'Vissza a kezdőlapra',
  ro: 'Înapoi la început',
  en: 'Back to the start',
};

/**
 * The 404 page, shown for every unknown path. Since D-074 it has the look of the rest of the app and a button that
 * leads back into it (it was a copy of the former app's built-in page, with no way on). Its text is in the language
 * the visitor chose on this device; without a choice it is the English one, as before.
 */
@Component({
  selector: 'pod-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly locale: AccountLocale = inject(InterfaceLocaleService).locale();
  protected readonly message = NOT_FOUND_MESSAGE[this.locale];
  protected readonly home = NOT_FOUND_HOME[this.locale];

  constructor() {
    // The whole page is in that language: screen readers read <html lang> (D-052).
    inject(DOCUMENT).documentElement.lang = this.locale;
  }
}
