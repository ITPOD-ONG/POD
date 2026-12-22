import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, type Signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import type { AccountLocale } from '../../core/domain/locale';
import { authCopy, type AuthCopy } from './auth.i18n';
import { InterfaceLocaleService } from '../../core/services/interface-locale.service';

export type AuthPage = Readonly<{
  locale: Signal<AccountLocale>;
  copy: Signal<AuthCopy>;
  chooseLocale: (locale: AccountLocale) => void;
}>;

/**
 * What the sign-in and registration pages share: the language, its text, and the document's title and language,
 * which follow the choice while the page is shown (the document's language is put back when it closes). Call it in
 * the page's constructor.
 */
export function authPage(title: 'loginTitle' | 'registerTitle'): AuthPage {
  const locales = inject(InterfaceLocaleService);
  const titles = inject(Title);
  const html = inject(DOCUMENT).documentElement;
  const before = html.lang;
  const copy = computed(() => authCopy[locales.locale()]);
  effect(() => {
    titles.setTitle(`${copy()[title]} · POD`);
    html.lang = locales.locale();
  });
  inject(DestroyRef).onDestroy(() => {
    html.lang = before;
  });
  return {
    locale: locales.locale,
    copy,
    chooseLocale: (locale) => {
      locales.set(locale);
    },
  };
}
