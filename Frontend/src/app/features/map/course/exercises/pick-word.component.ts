import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import {
  CourseMarkComponent,
  CourseSceneComponent,
  type ExerciseContext,
  hasLongWord,
} from './course-parts';

/**
 * Choose the written word: for a situation (mechanism 5), for the speech bubble of a situation (the dialogue), or
 * for a sentence (the sentence exercises, whose prompt the lesson layer puts inside). Prompt and answers come from
 * the same step, so they change together. Judged by the term's id.
 *
 * One answer, no second try: after it the right word is marked, and in a dialogue the bubble says it.
 */
@Component({
  selector: 'pod-course-pick-word',
  imports: [CourseMarkComponent, CourseSceneComponent],
  template: `
    <div class="cl-ex cl-choose" [attr.data-course-exercise]="kind()" [attr.data-term]="term().id">
      @if (art(); as scene) {
        <pod-course-scene
          class="cl-main"
          [art]="scene"
          [ctx]="ctx()"
          [live]="true"
          [bubble]="bubble() ? (judged() ? 'word' : 'empty') : 'none'"
          [word]="term().text[ctx().target]"
          [state]="judged() && right() ? true : null"
        />
      } @else {
        <div class="cl-prompt"><ng-content /></div>
      }
      <div class="cl-words" [class.is-long]="long()">
        @for (option of options(); track option.id) {
          <button
            type="button"
            class="cl-wordopt"
            [class.is-correct]="judged() && option.id === term().id"
            [class.is-wrong]="judged() && option.id === picked() && option.id !== term().id"
            [attr.data-option]="option.id"
            [attr.lang]="ctx().target"
            [disabled]="judged()"
            (click)="pick(option.id)"
          >
            <span class="cl-wordopt-txt">{{ option.text[ctx().target] }}</span>
            @if (judged() && option.id === term().id) {
              <pod-course-mark [ok]="true" />
            } @else if (judged() && option.id === picked()) {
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
export class PickWordComponent {
  /** The exercise's kind, for the page's markup only: image-word, dialogue, missing-word or substitute. */
  readonly kind = input.required<string>();
  readonly term = input.required<Term>();
  readonly options = input.required<readonly Term[]>();
  /** The situation shown as the prompt; none when the prompt is put inside (a sentence). */
  readonly art = input<string | null>(null);
  /** The situation has a speech bubble to fill. */
  readonly bubble = input(false);
  readonly ctx = input.required<ExerciseContext>();
  protected readonly long = computed(() => hasLongWord(this.options(), this.ctx().target));
  readonly mark = input<boolean | undefined>(undefined);
  readonly answer = output<string>();

  protected readonly picked = signal<string | null>(null);
  protected readonly judged = computed(() => this.picked() !== null || this.mark() !== undefined);
  /** Whether the answer given was the right one. */
  protected readonly right = computed(() => {
    const picked = this.picked();
    return picked === null ? this.mark() === true : picked === this.term().id;
  });

  protected pick(id: string): void {
    if (this.judged()) return;
    this.picked.set(id);
    this.answer.emit(id);
  }
}

/**
 * A sentence with one place for a word (the sentence exercises' prompt): the place is a gap, or holds the word that
 * is to be replaced. Once the answer is given, the place holds the right word.
 */
@Component({
  selector: 'pod-course-sentence',
  template: `
    <p class="cl-sentence" [attr.lang]="lang()" data-course-sentence>
      {{ parts().before }}
      @if (word()) {
        <span class="cl-slot" [class.is-old]="old()">{{ word() }}</span>
      } @else {
        <span class="cl-slot is-gap"
          ><span aria-hidden="true">_____</span><span class="sr-only">{{ gapLabel() }}</span></span
        >
      }
      {{ parts().after }}
    </p>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseSentenceComponent {
  /** The sentence with `{0}` where the word goes. */
  readonly frame = input.required<string>();
  readonly lang = input.required<string>();
  /** The word in the place now; empty for a gap. */
  readonly word = input('');
  /** The word in the place is the one to replace. */
  readonly old = input(false);
  readonly gapLabel = input('');

  protected readonly parts = computed(() => {
    const [before = '', after = ''] = this.frame().split('{0}');
    return { before, after };
  });
}
