import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

/**
 * A labelled text field with its hint and its error. The error is text under the field with an icon, in the error
 * colour, and is announced; the field is marked invalid and described by it. A password field can be shown.
 */
@Component({
  selector: 'pod-form-field',
  templateUrl: './form-field.component.html',
  host: { class: 'auth-field' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldComponent {
  /** Unique on the page: the input's id and the prefix of its hint and error ids. */
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly type = input<'text' | 'email' | 'password' | 'tel'>('text');
  readonly autocomplete = input.required<string>();
  readonly inputmode = input<'text' | 'email' | 'tel'>('text');
  /** 'words' for a name; off for everything else, which is typed exactly. */
  readonly autocapitalize = input<'off' | 'words'>('off');
  /** An example of what to type, shown in the empty field. Never the only label: the label stays above. */
  readonly placeholder = input<string | null>(null);
  /** Shown after the label of a field that may stay empty. */
  readonly optional = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  /** While the form is being sent: the value cannot change, and the field keeps the focus. */
  readonly locked = input(false);
  readonly maxLength = input<number | null>(null);
  /** For a password: the labels of the show and hide button. Without them there is no button. */
  readonly reveal = input<Readonly<{ show: string; hide: string }> | null>(null);

  readonly valueChange = output<string>();
  readonly blurred = output();

  protected readonly revealed = signal(false);
  protected readonly inputType = computed(() =>
    this.type() === 'password' && this.revealed() ? 'text' : this.type(),
  );
  protected readonly hintId = computed(() => `${this.fieldId()}-hint`);
  protected readonly errorId = computed(() => `${this.fieldId()}-error`);
  protected readonly describedBy = computed(
    () =>
      [this.error() ? this.errorId() : null, this.hint() ? this.hintId() : null]
        .filter(Boolean)
        .join(' ') || null,
  );
  protected readonly invalid = computed(() => (this.error() ? 'true' : null));
  protected readonly revealLabel = computed(() => {
    const reveal = this.reveal();
    return reveal ? (this.revealed() ? reveal.hide : reveal.show) : '';
  });

  protected typed(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }

  protected toggleReveal(): void {
    this.revealed.update((revealed) => !revealed);
  }
}
