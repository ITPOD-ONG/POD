import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { accountCopy, matchesPhrase } from './account.i18n';

export type AccountAction = 'logout' | 'delete';

/**
 * The Profile tab's account section: Log out and Delete account, each behind a dialog that asks whether the learner
 * is sure. Deleting also asks for a sentence to be typed before its button works. The page does the signing out
 * and the deleting; this component only asks and reports the answer.
 */
@Component({
  selector: 'pod-account-panel',
  templateUrl: './account-panel.component.html',
  styleUrl: './account-panel.component.css',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPanelComponent {
  readonly lang = input.required<AccountLocale>();
  /** The action the page is carrying out: its dialog stays open, with its button working. */
  readonly busy = input<AccountAction | null>(null);
  /** The account could not be deleted. */
  readonly deleteFailed = input(false);
  readonly logout = output();
  readonly deleteAccount = output();

  protected readonly copy = computed(() => accountCopy[this.lang()]);
  protected readonly dialog = signal<AccountAction | null>(null);
  protected readonly typed = signal('');
  readonly #left = signal(false);
  protected readonly matches = computed(() =>
    matchesPhrase(this.typed(), this.copy().deletePhrase),
  );
  /** Told once the field was left without the sentence; never while it is still being typed. */
  protected readonly mismatch = computed(
    () => this.#left() && this.typed().trim() !== '' && !this.matches(),
  );
  protected readonly working = computed(() => this.busy() !== null);
  protected readonly invalid = computed(() => (this.mismatch() ? 'true' : null));
  private readonly box = viewChild<ElementRef<HTMLDialogElement>>('box');

  constructor() {
    // The dialog element exists only while it is asked for; it opens as a modal as soon as it is drawn.
    effect(() => {
      const box = this.box()?.nativeElement;
      if (!box || box.open) return;
      if (typeof box.showModal === 'function') box.showModal();
      else box.setAttribute('open', '');
    });
  }

  /** The button that opened the dialog: it gets the focus back (Safari does not focus a button it clicks). */
  #opener: HTMLElement | null = null;

  protected ask(action: AccountAction, event: Event): void {
    this.#opener = event.currentTarget as HTMLElement;
    this.typed.set('');
    this.#left.set(false);
    this.dialog.set(action);
  }

  /** Cancel or Escape; not while the page is carrying the action out. */
  protected dismiss(event?: Event): void {
    if (this.working()) {
      event?.preventDefault();
      return;
    }
    const box = this.box()?.nativeElement;
    if (box?.open && typeof box.close === 'function') box.close();
    this.dialog.set(null);
    this.#opener?.focus();
  }

  protected type(event: Event): void {
    this.typed.set((event.target as HTMLInputElement).value);
  }

  protected leave(): void {
    this.#left.set(true);
  }

  protected confirm(event: Event): void {
    event.preventDefault();
    if (this.working()) return;
    if (this.dialog() === 'logout') this.logout.emit();
    else if (this.matches()) this.deleteAccount.emit();
  }
}
