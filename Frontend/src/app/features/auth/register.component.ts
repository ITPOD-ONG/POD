import { NgTemplateOutlet } from '@angular/common';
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
import { cleanEmail, cleanName, normalizePhone } from '../../core/domain/user';
import { HOME_PATH, safeReturnUrl } from '../../core/guards/auth.guard';
import { AuthService } from '../../core/services/auth.service';
import { authPage } from './auth-page';
import type { AuthErrorKey } from './auth.i18n';
import { AuthShellComponent } from './components/auth-shell/auth-shell.component';
import { FormFieldComponent } from './components/form-field/form-field.component';
import { SubmitButtonComponent } from './components/submit-button/submit-button.component';
import {
  confirmError,
  emailError,
  fieldErrors,
  nameError,
  newPasswordError,
  phoneError,
  serverErrors,
  type AuthField,
  type FieldErrors,
} from './models/auth-form';

type RegisterField = 'firstName' | 'lastName' | 'email' | 'password' | 'confirm' | 'phone';
const FIELDS: readonly RegisterField[] = [
  'firstName',
  'lastName',
  'email',
  'password',
  'confirm',
  'phone',
];

/**
 * The registration page: first name, last name, email, password (typed twice) and an optional phone number. The
 * new account is signed in at once and goes on to the page it came for, else to the learning map.
 */
@Component({
  selector: 'pod-register',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    AuthShellComponent,
    FormFieldComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './register.component.html',
  styleUrl: './auth.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  /** From the address (?returnUrl=): the page that was asked for before signing in. */
  readonly returnUrl = input<string>();

  readonly #auth = inject(AuthService);
  readonly #router = inject(Router);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);

  protected readonly page = authPage('registerTitle');
  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly phone = signal('');
  protected readonly busy = signal(false);
  readonly #touched = signal<ReadonlySet<AuthField>>(new Set());
  readonly #submitted = signal(false);
  readonly #serverFields = signal<FieldErrors>({});
  readonly #formError = signal<AuthErrorKey | null>(null);

  /**
   * The family name comes first in Hungarian and on Romanian forms ("Nume, prenume"), the given name first in
   * English.
   */
  protected readonly givenNameFirst = computed(() => this.page.locale() === 'en');

  readonly #errors = computed(() =>
    fieldErrors({
      firstName: nameError(this.firstName(), 'firstName'),
      lastName: nameError(this.lastName(), 'lastName'),
      email: emailError(this.email()),
      password: newPasswordError(this.password()),
      confirm: confirmError(this.password(), this.confirm()),
      phone: phoneError(this.phone()),
    }),
  );
  /** The message under each field: its own rule once it was left or the form was sent, else the server's. */
  protected readonly shown = computed(() => {
    const copy = this.page.copy(),
      errors = this.#errors(),
      server = this.#serverFields(),
      touched = this.#touched(),
      all = this.#submitted();
    const text = (field: RegisterField): string | null => {
      const key = (all || touched.has(field) ? errors[field] : undefined) ?? server[field];
      return key ? copy[key] : null;
    };
    return Object.fromEntries(FIELDS.map((field) => [field, text(field)])) as Record<
      RegisterField,
      string | null
    >;
  });
  protected readonly formError = computed(() => {
    const key = this.#formError();
    return key ? this.page.copy()[key] : null;
  });
  protected readonly reveal = computed(() => ({
    show: this.page.copy().showPassword,
    hide: this.page.copy().hidePassword,
  }));
  /** The sign-in link keeps the page to return to. */
  protected readonly linkParams = computed(() => {
    const returnUrl = safeReturnUrl(this.returnUrl());
    return returnUrl ? { returnUrl } : {};
  });

  protected type(field: RegisterField, value: string): void {
    this[field].set(value);
    this.#serverFields.update(({ [field]: _cleared, ...rest }) => rest);
    this.#formError.set(null);
  }

  protected touch(field: AuthField): void {
    this.#touched.update((touched) => new Set(touched).add(field));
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
    const phone = normalizePhone(this.phone());
    try {
      // The confirmation is this page's own check: the password is sent once.
      await this.#auth.register({
        firstName: cleanName(this.firstName()),
        lastName: cleanName(this.lastName()),
        email: cleanEmail(this.email()),
        password: this.password(),
        phone: phone === '' ? null : phone,
        locale: this.page.locale(),
      });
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
