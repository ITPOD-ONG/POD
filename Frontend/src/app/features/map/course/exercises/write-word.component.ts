import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { checkWritten, DIACRITIC_KEYS } from '../../../../core/domain/course/answers';
import type { Term } from '../../../../core/domain/course/types';
import { CourseSceneComponent, CourseWordComponent, type ExerciseContext } from './course-parts';

/** What a check of the typed word found; `last`: the exercise is over (right, or shown after the second miss). */
export type WriteResult = Readonly<{ correct: boolean; marks: boolean; last: boolean }>;

/** Attempts before the word is shown. */
const ATTEMPTS = 2;

/**
 * Write the whole word (mechanism 6's second form, "Scrie cuvântul întreg"): the illustration and the meaning are the
 * prompt, the learner types the word in the language being learnt. Capitals are accepted; diacritics are required
 * (the teaching specification and D-028), and a row of keys offers the letters a keyboard may lack. Two attempts,
 * then the word is shown. Only the first check counts as the answer. The Check button is the lesson's own, in its
 * footer (see `canCheck`, `over`, `check`).
 *
 * Enter checks while there is something to check and goes on once the exercise is over. It decides by the state at
 * the moment of the key press, so a second Enter pressed before the first was drawn is not lost.
 */
@Component({
  selector: 'pod-course-write',
  imports: [CourseSceneComponent, CourseWordComponent],
  template: `
    <div class="cl-ex cl-spell" data-course-exercise="write-word" [attr.data-term]="term().id">
      <pod-course-scene class="cl-main is-cue" [art]="art()" [ctx]="ctx()" />
      <div class="cl-work">
        @if (over()) {
          <div class="cl-written"><pod-course-word [term]="term()" [ctx]="ctx()" /></div>
        } @else {
          <p class="cl-cue" [attr.lang]="ctx().familiar">{{ term().text[ctx().familiar] }}</p>
          <label class="sr-only" for="cl-write">{{ ctx().copy.answerLabel }}</label>
          <input
            #field
            id="cl-write"
            class="type-in cl-write"
            [class.is-missed]="missed()"
            type="text"
            inputmode="text"
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck="false"
            enterkeyhint="done"
            [attr.lang]="ctx().target"
            [attr.aria-invalid]="missed() ? 'true' : null"
            [value]="value()"
            (input)="typed($event)"
            (keydown.enter)="enter($event)"
          />
          <div class="cl-keys is-diacritics" role="group" [attr.aria-label]="ctx().copy.diacritics">
            @for (key of diacritics(); track key) {
              <button
                type="button"
                class="cl-key"
                [attr.data-key]="key"
                [attr.lang]="ctx().target"
                [attr.aria-label]="insertLabel(key)"
                (click)="insert(key)"
              >
                {{ key }}
              </button>
            }
          </div>
        }
      </div>
    </div>
  `,
  host: { style: 'display: contents', '(document:keydown.enter)': 'enterAnywhere($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WriteWordComponent {
  readonly term = input.required<Term>();
  /** The situation shown beside the field. */
  readonly art = input.required<string>();
  readonly ctx = input.required<ExerciseContext>();
  readonly checked = output<WriteResult>();
  /** Enter was pressed after the exercise was over: on to the next step. */
  readonly next = output();

  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly value = signal('');
  readonly #attempt = signal(1);
  /** right: typed correctly; shown: the word was shown after the last miss. */
  readonly #end = signal<'right' | 'shown' | null>(null);
  protected readonly missed = signal(false);
  /** The exercise is over: typed right, or shown after the last miss. */
  readonly over = computed(() => this.#end() !== null);
  /** Something is typed, waiting to be checked. */
  readonly canCheck = computed(() => !this.over() && !!this.value().trim());
  protected readonly diacritics = computed(() => DIACRITIC_KEYS[this.ctx().target]);

  constructor() {
    afterNextRender(() => {
      this.field()?.nativeElement.focus({ preventScroll: true });
    });
  }

  protected insertLabel(key: string): string {
    return this.ctx().copy.insert.replace('{0}', key);
  }

  protected typed(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
    this.missed.set(false);
  }

  /** A diacritic key: its letter goes where the caret is, and typing goes on in the field. */
  protected insert(key: string): void {
    const el = this.field()?.nativeElement;
    if (!el) return;
    const from = el.selectionStart ?? el.value.length,
      to = el.selectionEnd ?? from,
      // a capital where the word starts, as the keyboard would give one
      letter =
        from === 0 && /^\p{Lu}/u.test(this.term().text[this.ctx().target])
          ? key.toUpperCase()
          : key,
      next = el.value.slice(0, from) + letter + el.value.slice(to);
    el.value = next;
    this.value.set(next);
    this.missed.set(false);
    el.focus({ preventScroll: true });
    el.setSelectionRange(from + letter.length, from + letter.length);
  }

  protected enter(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if ((event as KeyboardEvent).isComposing) return;
    this.check();
  }

  /** Enter once the field is gone: the way on, whatever has focus (a button's own Enter is its own). */
  protected enterAnywhere(event: Event): void {
    if (!this.over() || event.defaultPrevented) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.closest('button, a, input, textarea, select, audio')
    )
      return;
    event.preventDefault();
    this.next.emit();
  }

  check(): void {
    if (this.over()) {
      this.next.emit();
      return;
    }
    const lang = this.ctx().target,
      result = checkWritten(this.term().text[lang], this.value(), lang);
    if (result === 'empty') return;
    if (result === 'ok') {
      this.#end.set('right');
      this.checked.emit({ correct: true, marks: false, last: true });
      return;
    }
    const last = this.#attempt() >= ATTEMPTS;
    if (last) this.#end.set('shown');
    else {
      this.#attempt.update((n) => n + 1);
      this.missed.set(true);
    }
    this.checked.emit({ correct: false, marks: result === 'marks', last });
  }
}
