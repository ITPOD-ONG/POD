import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HOME_PATH, safeReturnUrl } from '../../core/guards/auth.guard';
import { AuthService } from '../../core/services/auth.service';
import { cleanEmail } from '../../core/domain/user';
import { authPage } from './auth-page';
import { AuthShellComponent } from './components/auth-shell/auth-shell.component';
import { FormFieldComponent } from './components/form-field/form-field.component';
import { SubmitButtonComponent } from './components/submit-button/submit-button.component';
import {
  emailError,
  fieldErrors,
  loginPasswordError,
  serverErrors,
  type AuthField,
  type FieldErrors,
} from './models/auth-form';
import type { AuthErrorKey } from './auth.i18n';

/**
 * The sign-in page: email and password, "Forgot password?" (announced as coming soon) and the way to registration.
 * A signed-in learner goes on to the page they came for, else to the learning map.
 */
@Component({
  selector: 'pod-login',
  imports: [RouterLink, AuthShellComponent, FormFieldComponent, SubmitButtonComponent],
  templateUrl: './login.component.html',
  styleUrl: './auth.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  /** From the address (?returnUrl=): the page that was asked for before signing in. */
  readonly returnUrl = input<string>();

  readonly #auth = inject(AuthService);
  readonly #router = inject(Router);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);

  protected readonly page = authPage('loginTitle');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  protected readonly forgotOpen = signal(false);
  readonly #touched = signal<ReadonlySet<AuthField>>(new Set());
  readonly #submitted = signal(false);
  readonly #serverFields = signal<FieldErrors>({});
  readonly #formError = signal<AuthErrorKey | null>(null);

  readonly #errors = computed(() =>
    fieldErrors({
      email: emailError(this.email()),
      password: loginPasswordError(this.password()),
    }),
  );
  /** The message under each field: its own rule once it was left or the form was sent, else the server's. */
  protected readonly shown = computed(() => {
    const copy = this.page.copy(),
      errors = this.#errors(),
      server = this.#serverFields(),
      touched = this.#touched(),
      all = this.#submitted();
    const text = (field: AuthField): string | null => {
      const key = (all || touched.has(field) ? errors[field] : undefined) ?? server[field];
      return key ? copy[key] : null;
    };
    return { email: text('email'), password: text('password') };
  });
  protected readonly formError = computed(() => {
    const key = this.#formError();
    return key ? this.page.copy()[key] : null;
  });
  protected readonly reveal = computed(() => ({
    show: this.page.copy().showPassword,
    hide: this.page.copy().hidePassword,
  }));
  /** The registration link keeps the page to return to. */
  protected readonly linkParams = computed(() => {
    const returnUrl = safeReturnUrl(this.returnUrl());
    return returnUrl ? { returnUrl } : {};
  });

  protected type(field: 'email' | 'password', value: string): void {
    this[field].set(value);
    this.#serverFields.set({});
    this.#formError.set(null);
  }

  protected touch(field: AuthField): void {
    this.#touched.update((touched) => new Set(touched).add(field));
  }

  protected toggleForgot(): void {
    this.forgotOpen.update((open) => !open);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.#submitted.set(true);
    if (Object.keys(this.#errors()).length) {
      this.#focusFirstInvalid();
      return;
    }
    this.busy.set(true);
    this.#formError.set(null);
    try {
      await this.#auth.login({ email: cleanEmail(this.email()), password: this.password() });
      await this.#router.navigateByUrl(safeReturnUrl(this.returnUrl()) ?? this.#home());
    } catch (error) {
      const { fields, form } = serverErrors(error);
      this.#serverFields.set(fields);
      this.#formError.set(form);
      this.#focusFirstInvalid();
    } finally {
      this.busy.set(false);
    }
  }

  /** The learning map, in Romanian when this page was used in Romanian (its other language is Hungarian). */
  #home(): string {
    return this.page.locale() === 'ro' ? `${HOME_PATH}?lang=ro` : HOME_PATH;
  }

  #focusFirstInvalid(): void {
    afterNextRender(
      () => {
        this.#host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      },
      { injector: this.#injector },
    );
  }
}
