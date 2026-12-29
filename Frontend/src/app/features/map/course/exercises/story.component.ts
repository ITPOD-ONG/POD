import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import {
  artOf,
  CourseMarkComponent,
  CourseSceneComponent,
  type ExerciseContext,
  hasLongWord,
  type StepArt,
} from './course-parts';

/** One situation of the story was answered: which term it was about, and the word chosen for it. */
export type StoryAnswer = Readonly<{ term: string; picked: string; last: boolean }>;

/**
 * The closing story (Phase 10.1): situations that follow one another in the village (first this, later that), each
 * with an empty speech bubble. The learner fills them in order, one answer per situation, with what was learned in
 * the lesson: it is the lesson put to use, not one more card.
 *
 * Each situation is judged by itself, once. The one being asked is marked as such in words (for a screen reader:
 * "picture 1 of 2") and by its frame; the ones waiting are dimmed, never hidden.
 */
@Component({
  selector: 'pod-course-story',
  imports: [CourseMarkComponent, CourseSceneComponent],
  template: `
    <div class="cl-ex cl-story" data-course-exercise="story" [attr.data-at]="at()">
      <ol class="cl-story-row">
        @for (term of terms(); track term.id; let i = $index) {
          <li
            class="cl-panel"
            [class.is-now]="i === at()"
            [class.is-wait]="i > at()"
            [attr.data-term]="term.id"
            [attr.aria-current]="i === at() ? 'step' : null"
          >
            <p class="cl-panel-tag">
              <span aria-hidden="true">{{
                i === 0 ? ctx().copy.storyFirst : ctx().copy.storyLater
              }}</span>
              <span class="sr-only">{{ part(i) }}</span>
            </p>
            <pod-course-scene
              [art]="pic(term)"
              [ctx]="ctx()"
              [live]="i === at()"
              [bubble]="i < at() ? 'word' : 'empty'"
              [word]="term.text[ctx().target]"
              [state]="i < at() && rightAt(i) ? true : null"
            />
          </li>
        }
      </ol>
      <div class="cl-words" [class.is-long]="long()" role="group" [attr.aria-label]="part(at())">
        @for (option of options(); track option.id) {
          <button
            type="button"
            class="cl-wordopt"
            [class.is-correct]="over() && option.id === lastTerm()"
            [class.is-wrong]="over() && option.id === lastPicked() && option.id !== lastTerm()"
            [attr.data-option]="option.id"
            [attr.lang]="ctx().target"
            [disabled]="over()"
            (click)="pick(option.id)"
          >
            <span class="cl-wordopt-txt">{{ option.text[ctx().target] }}</span>
            @if (over() && option.id === lastTerm()) {
              <pod-course-mark [ok]="true" />
            } @else if (over() && option.id === lastPicked()) {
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
export class StoryComponent {
  /** The situations, in the order they happen: the term that is said in each. */
  readonly terms = input.required<readonly Term[]>();
  /** The words offered, in the order the step keeps. */
  readonly options = input.required<readonly Term[]>();
  readonly art = input<StepArt>({});
  readonly ctx = input.required<ExerciseContext>();
  protected readonly long = computed(() => hasLongWord(this.options(), this.ctx().target));
  readonly answer = output<StoryAnswer>();

  /** The word chosen for each situation answered so far, by its place. */
  readonly #picked = signal<readonly string[]>([]);
  /** The situation being asked; past the last one the story is over. */
  protected readonly at = computed(() => this.#picked().length);
  protected readonly over = computed(() => this.at() >= this.terms().length);
  protected readonly lastTerm = computed(() => this.terms().at(-1)?.id ?? null);
  protected readonly lastPicked = computed(() => (this.over() ? this.#picked().at(-1) : null));

  protected pic(term: Term): string {
    return artOf(this.art(), term);
  }
  protected part(i: number): string {
    const n = this.terms().length;
    return this.ctx()
      .copy.storyPart.replace('{0}', String(Math.min(i, n - 1) + 1))
      .replace('{1}', String(n));
  }
  protected rightAt(i: number): boolean {
    return this.#picked()[i] === this.terms()[i]?.id;
  }

  protected pick(id: string): void {
    const term = this.terms()[this.at()];
    if (!term) return;
    this.#picked.update((list) => [...list, id]);
    this.answer.emit({ term: term.id, picked: id, last: this.over() });
  }
}
