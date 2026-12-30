import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import { CourseMarkComponent, CourseSceneComponent, type ExerciseContext } from './course-parts';

/**
 * Does it fit? (Phase 10.1): a situation with an expression in its speaker's speech bubble, and two answers: yes,
 * that is what is said here, or no. The content decides which pairings are asked, and asks only those whose answer
 * is beyond doubt (content/p01-saluturile.ts says which, and why).
 *
 * One answer, no second try. The two answers are told apart by their words and their signs, never by colour alone.
 */
@Component({
  selector: 'pod-course-fits',
  imports: [CourseMarkComponent, CourseSceneComponent],
  template: `
    <div
      class="cl-ex cl-fits"
      data-course-exercise="fits"
      [attr.data-term]="term().id"
      [attr.data-fits]="fits() ? 'yes' : 'no'"
    >
      <pod-course-scene
        class="cl-main"
        [art]="art()"
        [ctx]="ctx()"
        [live]="true"
        bubble="word"
        [word]="term().text[ctx().target]"
        [state]="judged() ? fits() : null"
      />
      <div class="cl-yesno">
        @for (choice of choices; track choice.yes) {
          <button
            type="button"
            class="cl-wordopt cl-verdict"
            [class.is-correct]="judged() && choice.yes === fits()"
            [class.is-wrong]="judged() && choice.yes === said() && choice.yes !== fits()"
            [attr.data-option]="choice.yes ? 'yes' : 'no'"
            [disabled]="judged()"
            (click)="pick(choice.yes)"
          >
            <svg class="cl-verdict-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                fill="none"
                stroke="currentColor"
                stroke-width="3.200"
                stroke-linecap="round"
                stroke-linejoin="round"
                [attr.d]="
                  choice.yes
                    ? 'M5 12.500l4.500 4.500L19 7.500'
                    : 'M6.500 6.500l11 11M17.500 6.500l-11 11'
                "
              />
            </svg>
            <span class="cl-wordopt-txt">{{
              choice.yes ? ctx().copy.fitsYes : ctx().copy.fitsNo
            }}</span>
            @if (judged() && choice.yes === fits()) {
              <pod-course-mark [ok]="true" />
            } @else if (judged() && choice.yes === said()) {
              <pod-course-mark [ok]="false" />
            }
          </button>
        }
      </div>
    </div>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitsComponent {
  /** The term whose word is in the bubble. */
  readonly term = input.required<Term>();
  /** The situation shown. */
  readonly art = input.required<string>();
  /** Whether the word belongs in this situation. */
  readonly fits = input.required<boolean>();
  readonly ctx = input.required<ExerciseContext>();
  readonly mark = input<boolean | undefined>(undefined);
  /** The learner's answer: true for "yes, it fits". */
  readonly answer = output<boolean>();

  protected readonly choices = [{ yes: true }, { yes: false }] as const;
  readonly #said = signal<boolean | null>(null);
  protected readonly judged = computed(() => this.#said() !== null || this.mark() !== undefined);
  /** What the learner said; for an answer recorded earlier, worked out from whether it was right. */
  protected readonly said = computed(() => {
    const said = this.#said();
    if (said !== null) return said;
    const mark = this.mark();
    return mark === undefined ? null : mark ? this.fits() : !this.fits();
  });

  protected pick(yes: boolean): void {
    if (this.judged()) return;
    this.#said.set(yes);
    this.answer.emit(yes);
  }
}
