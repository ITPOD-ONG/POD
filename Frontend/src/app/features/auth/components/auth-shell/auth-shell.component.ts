import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { LanguageMenuComponent } from '../../../../shared/components/language-menu/language-menu.component';

/**
 * The frame of the sign-in and registration pages: the POD logo, the language menu, the page's heading and lead,
 * then the form (projected) on one bounded card.
 */
@Component({
  selector: 'pod-auth-shell',
  imports: [LanguageMenuComponent],
  template: `
    <main class="auth-page">
      <div class="auth-card">
        <header class="auth-head">
          <img
            class="auth-logo"
            src="assets/brand/pod_logo_icon.svg"
            alt="POD"
            width="56"
            height="56"
          />
          <pod-language-menu
            [locale]="locale()"
            [label]="languageLabel()"
            (choose)="chooseLocale.emit($event)"
          />
        </header>
        <h1 class="auth-title">{{ heading() }}</h1>
        <p class="auth-lead">{{ lead() }}</p>
        <ng-content />
      </div>
    </main>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShellComponent {
  readonly locale = input.required<AccountLocale>();
  readonly languageLabel = input.required<string>();
  readonly heading = input.required<string>();
  readonly lead = input.required<string>();
  readonly chooseLocale = output<AccountLocale>();
}
