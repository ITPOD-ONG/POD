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
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ACCOUNT_LOCALES, LANGUAGE_NAMES, type AccountLocale } from '../../../core/domain/locale';

type Option = Readonly<{ code: AccountLocale; name: string }>;

/**
 * The language menu, the same on the sign-in pages and in the map's settings: a button that shows the current
 * language with its flag and opens a list of the three languages, each with its flag and its own name.
 *
 * A menu button with radio items (WAI-ARIA): Enter, Space or an arrow key opens it on the current language; the
 * arrow keys, Home and End move; Enter or Space chooses; Escape closes it and returns to the button, wherever the
 * focus is; a press outside or Tab closes it too. The flags are small vector drawings, as every other icon of the
 * app: flag emoji do not render on Windows.
 */
@Component({
  selector: 'pod-language-menu',
  imports: [NgTemplateOutlet],
  templateUrl: './language-menu.component.html',
  styleUrl: './language-menu.component.css',
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'lang-menu',
    '(document:pointerdown)': 'pressedOutside($event)',
    '(document:keydown.escape)': 'escape()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageMenuComponent {
  readonly locale = input.required<AccountLocale>();
  /** "Language", in the page's language: the name of the button and of the list. */
  readonly label = input.required<string>();
  readonly choose = output<AccountLocale>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);

  protected readonly open = signal(false);
  protected readonly options: readonly Option[] = ACCOUNT_LOCALES.map((code) => ({
    code,
    name: LANGUAGE_NAMES[code],
  }));
  protected readonly current = computed(() => LANGUAGE_NAMES[this.locale()]);
  protected readonly buttonLabel = computed(() => `${this.label()}: ${this.current()}`);

  protected toggle(): void {
    if (this.open()) this.#close(false);
    else this.#show();
  }

  /** On the button: an arrow key opens the list, as Enter and Space do through the click. */
  protected buttonKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!this.open()) this.#show();
  }

  /** In the list: the arrow keys, Home and End move between the languages; Escape and Tab close it. */
  protected menuKey(event: KeyboardEvent): void {
    const items = this.#items();
    const at = items.indexOf(event.target as HTMLElement);
    const move = (to: number) => {
      event.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (event.key === 'ArrowDown') move(at + 1);
    else if (event.key === 'ArrowUp') move(at - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      this.#close(true);
    } else if (event.key === 'Tab') this.#close(false);
  }

  /** Choosing the language already shown is a choice too: it then counts over the account's own (D-043). */
  protected pick(code: AccountLocale): void {
    this.#close(true);
    this.choose.emit(code);
  }

  /**
   * Escape closes the list wherever the focus is: Safari does not focus a button it clicks, and the list takes the
   * focus only once it is drawn, so the key may arrive while the focus is still elsewhere.
   */
  protected escape(): void {
    if (this.open()) this.#close(true);
  }

  protected pressedOutside(event: Event): void {
    if (this.open() && !this.#host.nativeElement.contains(event.target as Node)) this.#close(false);
  }

  /** Opens the list with the focus on the current language. */
  #show(): void {
    this.open.set(true);
    afterNextRender(
      () => {
        const items = this.#items();
        (items.find((item) => item.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
      },
      { injector: this.#injector },
    );
  }

  #close(refocus: boolean): void {
    this.open.set(false);
    if (refocus) this.#host.nativeElement.querySelector<HTMLElement>('.lang-menu-button')?.focus();
  }

  #items(): HTMLElement[] {
    return [...this.#host.nativeElement.querySelectorAll<HTMLElement>('.lang-menu-option')];
  }
}
