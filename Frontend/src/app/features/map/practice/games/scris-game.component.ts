import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  scrisPair,
  type ScrisAction,
  type ScrisState,
} from '../../../../core/domain/practice/games/scris';
import {
  fill,
  type PracticeLang,
  type PracticeLangs,
  type ScrisRound,
} from '../../../../core/domain/practice/types';
import type { PracticeCopy } from '../practice.i18n';

/** The letters a keyboard may lack, per language being written. */
const LETTERS: Readonly<Record<PracticeLang, readonly string[]>> = {
  ro: ['ă', 'â', 'î', 'ș', 'ț'],
  hu: ['á', 'é', 'í', 'ó', 'ö', 'ő', 'ú', 'ü', 'ű'],
};

/**
 * Codul secret: a word in the language the learner knows is written in the language being learnt. Answers are judged
 * by POD's own rule (D-028): diacritics count, and an answer without them gets a hint, not a pass. After a try the
 * written form can be shown; it still has to be typed.
 *
 * The word arrives as a sealed note; the answer is written on a page of an explorer's notebook. The page is only
 * dressed: the field is the lessons' own text field, so typing, the phone's keyboard, composition and focus behave
 * as they do everywhere else. When every word is written the page is stamped.
 */
@Component({
  selector: 'pod-scris-game',
  template: `
    <div class="clue">
      <svg viewBox="0 0 56 44" aria-hidden="true" focusable="false">
        <rect x="2" y="6" width="52" height="36" rx="5" fill="#FFF8EA" />
        <path fill="#EBD9AC" d="M2 11l26 19 26-19v5L28 35 2 16Z" />
        <circle cx="28" cy="29" r="8" fill="#D9573F" />
        <path
          fill="#FFF8EA"
          d="M28 24l1.500 3.200 3.500.400-2.600 2.400.700 3.500L28 31.700l-3.100 1.800.700-3.500-2.600-2.400 3.500-.400Z"
        />
      </svg>
      <div>
        <p class="pg-sub">{{ position() }}</p>
        <p class="pg-say" data-practice-prompt [attr.lang]="langs().familiar">{{ word() }}</p>
      </div>
    </div>
    <form class="page" [class.is-done]="state().done" (submit)="submit($event)">
      <span class="rings" aria-hidden="true"></span>
      <label class="type-field" [class.is-wrong]="state().last !== 'none'">
        <span class="sr-only">{{ copy().answerLabel }}</span>
        <input
          #field
          class="type-in"
          type="text"
          data-practice-input
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="done"
          [attr.lang]="langs().target"
          [attr.placeholder]="state().done ? null : copy().answerHint"
          [value]="typed()"
          [disabled]="state().done"
          (input)="typed.set(field.value)"
        />
      </label>
      <div class="dia" [attr.lang]="langs().target">
        @for (letter of letters(); track letter) {
          <button
            type="button"
            class="dia-key"
            [attr.data-practice-letter]="letter"
            [disabled]="state().done"
            (click)="insert(letter)"
          >
            {{ letter }}
          </button>
        }
      </div>
      @if (state().revealed) {
        <p class="pg-say shown" data-practice-revealed>
          {{ revealed().before }}<span [attr.lang]="langs().target">{{ revealed().word }}</span
          >{{ revealed().after }}
        </p>
      } @else if (state().attempts > 0 && !state().done) {
        <button
          type="button"
          class="btn"
          data-action="practice-reveal"
          (click)="act.emit({ type: 'reveal' })"
        >
          {{ copy().reveal }}
        </button>
      }
      @if (state().done) {
        <svg class="seal" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle cx="32" cy="32" r="29" fill="none" stroke="#5CAA3E" stroke-width="4" />
          <circle
            cx="32"
            cy="32"
            r="22"
            fill="none"
            stroke="#5CAA3E"
            stroke-width="2"
            stroke-dasharray="3 4"
          />
          <path
            fill="none"
            stroke="#5CAA3E"
            stroke-width="6"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M21 33l8 8 15-16"
          />
        </svg>
      }
      <button
        type="submit"
        class="btn btn-primary btn-block"
        data-action="practice-check"
        [disabled]="state().done"
      >
        {{ copy().check }}
      </button>
    </form>
  `,
  styles: `
    .clue {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }
    .clue svg {
      flex: none;
      width: 62px;
      height: auto;
      rotate: -6deg;
      filter: drop-shadow(0 3px 0 rgba(115, 81, 12, 0.22));
    }
    .clue div {
      flex: 1;
      min-width: 0;
    }
    .clue .pg-sub {
      margin: 0 0 4px;
      color: var(--pg-a-deep);
    }
    .clue .pg-say {
      margin: 0;
      font-size: 23px;
    }
    /* A page of a ruled notebook, its rings down the left. */
    .page {
      position: relative;
      padding: 16px 14px 16px 38px;
      border-radius: 10px 20px 20px 10px;
      background:
        linear-gradient(90deg, transparent 29px, #f3b5a6 29px 31px, transparent 31px),
        repeating-linear-gradient(180deg, #fffdf6 0 33px, #d5e6ef 33px 35px);
      box-shadow:
        inset 0 0 0 2px #eadbbf,
        0 5px 0 #d9c59c;
    }
    .rings {
      position: absolute;
      inset: 14px auto 14px 8px;
      width: 14px;
      background: radial-gradient(circle, #cdbb93 5px, transparent 5.5px) 0 0 / 14px 30px repeat-y;
    }
    /* The lessons' field, written on a line of the page instead of in a box. */
    .page .type-in {
      padding: 8px 4px 6px;
      border-radius: 0;
      border-bottom: 3px solid var(--pg-a-deep);
      background: rgba(255, 253, 246, 0.86);
      box-shadow: none;
      font-size: 24px;
    }
    .page .type-in:focus {
      border-bottom-color: var(--g-teal);
      box-shadow: 0 6px 0 -2px color-mix(in srgb, var(--g-teal) 30%, transparent);
    }
    .page .type-field.is-wrong .type-in {
      border-bottom-color: var(--g-coral-sh);
      background: #ffebe4;
      box-shadow: none;
    }
    .dia {
      margin-bottom: 14px;
    }
    .page .dia-key {
      border-radius: 50%;
    }
    .btn {
      margin-bottom: 12px;
    }
    .page .btn-block {
      margin-bottom: 0;
    }
    .shown {
      border-radius: 6px 6px 16px 6px;
      background: #fff6da;
      font-size: 18px;
      rotate: -0.6deg;
    }
    .seal {
      position: absolute;
      top: 6px;
      right: 10px;
      width: 64px;
      height: 64px;
      rotate: -14deg;
      opacity: 0.92;
      pointer-events: none;
      animation: stamp 0.42s var(--g-press) both;
    }
    @keyframes stamp {
      from {
        opacity: 0;
        scale: 1.9;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrisGameComponent {
  readonly round = input.required<ScrisRound>();
  readonly state = input.required<ScrisState>();
  readonly langs = input.required<PracticeLangs>();
  readonly copy = input.required<PracticeCopy>();
  readonly act = output<ScrisAction>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly typed = signal('');

  readonly #wordKey = computed(() => `${this.round().id}:${String(this.state().at)}`);
  readonly #pair = computed(() => scrisPair(this.round(), this.state()));
  protected readonly word = computed(() => this.#pair()?.[this.langs().familiar] ?? '');
  protected readonly letters = computed(() => LETTERS[this.langs().target]);
  protected readonly position = computed(() => {
    const total = this.state().order.length;
    return fill(this.copy().round, Math.min(this.state().at + 1, total), total);
  });
  /** The sentence that shows the written form, split so the word itself carries its own language. */
  protected readonly revealed = computed(() => {
    const [before = '', after = ''] = this.copy().revealed.split('{0}');
    return { before, word: this.#pair()?.[this.langs().target] ?? '', after };
  });

  constructor() {
    // A new word starts with an empty field.
    effect(() => {
      this.#wordKey();
      untracked(() => {
        this.typed.set('');
      });
    });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.act.emit({ type: 'submit', text: this.typed() });
  }

  /** Puts a letter where the caret is and leaves the caret after it. */
  protected insert(letter: string): void {
    const field = this.field().nativeElement;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    const text = `${field.value.slice(0, start)}${letter}${field.value.slice(end)}`;
    this.typed.set(text);
    field.value = text;
    field.focus();
    field.setSelectionRange(start + letter.length, start + letter.length);
  }
}
