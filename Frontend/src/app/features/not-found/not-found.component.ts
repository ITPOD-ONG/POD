import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import type { AccountLocale } from '../../core/domain/locale';
import { InterfaceLocaleService } from '../../core/services/interface-locale.service';

/** The message, in the interface languages (D-046). The English one is the former app's, word for word. */
export const NOT_FOUND_MESSAGE: Readonly<Record<AccountLocale, string>> = {
  hu: 'Ez az oldal nem található.',
  ro: 'Această pagină nu a fost găsită.',
  en: 'This page could not be found.',
};

/**
 * The 404 page. It reproduces the Next.js 16.5 built-in "not found" page the former app showed for every unknown
 * path, including its body colours while it is on screen (hence no view encapsulation). Its message is in the
 * language the visitor chose on this device; without a choice it is the English one, as before.
 */
@Component({
  selector: 'pod-not-found',
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly locale: AccountLocale = inject(InterfaceLocaleService).locale();
  protected readonly message = NOT_FOUND_MESSAGE[this.locale];

  constructor() {
    // The whole page is in that language: screen readers read <html lang> (D-047).
    inject(DOCUMENT).documentElement.lang = this.locale;
  }
}
