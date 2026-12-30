import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import type { VoiceProblem } from '../course-voice';
import {
  artOf,
  CourseArtComponent,
  CourseListenComponent,
  CourseMarkComponent,
  type ExerciseContext,
  type StepArt,
} from './course-parts';

/**
 * Choose the situation (mechanisms 2 and 3): for what is heard (`listen`: no written word before the answer) or for
 * what is read (`read`: nothing plays). The pictures carry no word, each is the one the step chose for its term, and
 * the answer is judged by the term's id, never by where its card stands.
 *
 * One answer, no second try: after it the right picture is marked. A miss brings the term back later, in another
 * kind of exercise.
 */
@Component({
  selector: 'pod-course-pick-image',
  imports: [CourseArtComponent, CourseListenComponent, CourseMarkComponent],
  template: `
    <div
      class="cl-ex cl-pick"
      [attr.data-course-exercise]="mode() + '-image'"
      [attr.data-term]="term().id"
    >
      @if (mode() === 'listen') {
        <div class="cl-ear" [class.is-playing]="playing()">
          <pod-course-listen
            [copy]="ctx().copy"
            [big]="true"
            [again]="true"
            [playing]="playing()"
            [problem]="problem()"
            (listen)="listen.emit()"
          />
          <span class="cl-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          @if (wordShown() && !judged()) {
            <p class="cl-ear-word">
              <span class="cl-word" [attr.lang]="ctx().target" data-course-word>{{
                term().text[ctx().target]
              }}</span>
              <span class="cl-note">{{ ctx().copy.wordShown }}</span>
            </p>
          }
        </div>
      } @else {
        <p class="cl-sign">
          <span class="cl-word" [attr.lang]="ctx().target" data-course-word>{{
            term().text[ctx().target]
          }}</span>
        </p>
      }
      <div class="cl-scenes" [class.is-three]="options().length > 2">
        @for (option of options(); track option.id) {
          <button
            type="button"
            class="cl-scene-btn"
            [class.is-correct]="judged() && option.id === term().id"
            [class.is-wrong]="judged() && option.id === picked() && option.id !== term().id"
            [class.is-rest]="judged() && option.id !== term().id && option.id !== picked()"
            [attr.data-option]="option.id"
            [attr.data-art]="pic(option)"
            [attr.aria-label]="ctx().artName(pic(option))"
            [disabled]="judged()"
            (click)="pick(option.id)"
          >
            <pod-course-art [art]="pic(option)" [podi]="ctx().podi" />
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
export class PickImageComponent {
  readonly mode = input.required<'listen' | 'read'>();
  readonly term = input.required<Term>();
  /** The terms offered, in the order the step keeps. */
  readonly options = input.required<readonly Term[]>();
  readonly art = input<StepArt>({});
  readonly ctx = input.required<ExerciseContext>();
  /** The answer already recorded for this step (a lesson taken up again), else undefined. */
  readonly mark = input<boolean | undefined>(undefined);
  readonly playing = input(false);
  readonly problem = input<VoiceProblem | null>(null);
  /** The recording cannot be heard and the learner asked for the written word instead. */
  readonly wordShown = input(false);
  readonly listen = output();
  /** The option chosen, by its term's id. */
  readonly answer = output<string>();

  protected readonly picked = signal<string | null>(null);
  protected readonly judged = computed(() => this.picked() !== null || this.mark() !== undefined);

  protected pic(option: Term): string {
    return artOf(this.art(), option);
  }

  protected pick(id: string): void {
    if (this.judged()) return;
    this.picked.set(id);
    this.answer.emit(id);
  }
}
