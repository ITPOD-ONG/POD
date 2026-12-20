import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The form's submit button. While the request runs it shows a spinner and its "working" label and cannot be
 * pressed again; the label carries the state, so nothing depends on the spinner's motion.
 */
@Component({
  selector: 'pod-submit-button',
  template: `
    <button
      type="submit"
      class="auth-submit"
      [disabled]="busy()"
      [attr.aria-busy]="busy()"
      [attr.data-busy]="busy()"
    >
      @if (busy()) {
        <svg class="auth-spinner" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle class="auth-spinner-track" cx="12" cy="12" r="9" />
          <path class="auth-spinner-arc" d="M12 3a9 9 0 0 1 9 9" />
        </svg>
        <span>{{ busyLabel() }}</span>
      } @else {
        <span>{{ label() }}</span>
      }
    </button>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubmitButtonComponent {
  readonly label = input.required<string>();
  readonly busyLabel = input.required<string>();
  readonly busy = input.required<boolean>();
}
