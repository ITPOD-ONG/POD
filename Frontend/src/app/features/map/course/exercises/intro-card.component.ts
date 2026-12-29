import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import { PracticePodiComponent } from '../../practice/podi/practice-podi.component';
import type { VoiceProblem } from '../course-voice';
import {
  CourseListenComponent,
  CourseSceneComponent,
  CourseWordComponent,
  type ExerciseContext,
} from './course-parts';

/**
 * A term's card (mechanism 1, "Prezentare"): one situation large, the word with its listen button and its meaning,
 * and further situations where the same word is said, so that the word is tied to what happens and not to one
 * picture. Nothing is asked and nothing is scored; the recording plays once when the card appears (the lesson layer
 * starts it).
 *
 * `line`: what Podi says on this card (the lesson's welcome on its first card, a calm word when the card comes back
 * after mistakes). Podi is drawn only where it speaks.
 */
@Component({
  selector: 'pod-course-intro',
  imports: [
    CourseListenComponent,
    CourseSceneComponent,
    CourseWordComponent,
    PracticePodiComponent,
  ],
  template: `
    <div class="cl-ex cl-intro" data-course-exercise="intro" [attr.data-term]="term().id">
      @if (line()) {
        <div class="cl-podi-says" data-course-podi-line>
          <pod-practice-podi mood="cheer" [stage]="ctx().podi" [size]="64" />
          <p>{{ line() }}</p>
        </div>
      }
      <pod-course-scene class="cl-main" [art]="art()" [ctx]="ctx()" [live]="true" />
      <div class="cl-intro-word">
        <pod-course-listen
          [copy]="ctx().copy"
          [big]="true"
          [again]="true"
          [playing]="playing()"
          [problem]="problem()"
          (listen)="listen.emit()"
        />
        <div class="cl-intro-txt"><pod-course-word [term]="term()" [ctx]="ctx()" /></div>
      </div>
      @if (also().length) {
        <div class="cl-also">
          <p class="cl-also-h">{{ ctx().copy.alsoHere }}</p>
          <div class="cl-also-row">
            @for (scene of also(); track scene) {
              <pod-course-scene [art]="scene" [ctx]="ctx()" />
            }
          </div>
        </div>
      }
    </div>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntroCardComponent {
  readonly term = input.required<Term>();
  /** The situation shown large, and the further ones beside it. */
  readonly art = input.required<string>();
  readonly also = input<readonly string[]>([]);
  readonly ctx = input.required<ExerciseContext>();
  readonly line = input('');
  readonly playing = input(false);
  readonly problem = input<VoiceProblem | null>(null);
  readonly listen = output();
}
