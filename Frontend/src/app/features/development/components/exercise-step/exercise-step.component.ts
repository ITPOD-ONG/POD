import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { ContentLocale } from '../../../../core/domain/locale';
import type { ExerciseSubmission } from '../../../../core/domain/evaluation';
import type { PlayableExercise } from '../../models/development-content';

const EMPTY = { choice: '', typed: '' };

/**
 * One exercise: a single choice or a typed answer, its feedback line and the check / next button. It owns only
 * the answer being edited (cleared whenever the exercise changes). Styled by the page stylesheet.
 */
@Component({
  selector: 'pod-exercise-step',
  imports: [ReactiveFormsModule],
  templateUrl: './exercise-step.component.html',
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExerciseStepComponent {
  readonly exercise = input.required<PlayableExercise>();
  readonly locale = input.required<ContentLocale>();
  /** 1-based position within the lesson, and the lesson's exercise count. */
  readonly position = input.required<number>();
  readonly total = input.required<number>();
  readonly busy = input.required<boolean>();
  readonly feedback = input.required<Readonly<{ correct: boolean; message: string }> | null>();
  readonly buttonLabel = input.required<string>();

  /** The learner changed the answer. */
  readonly answerChange = output();
  /** The button was pressed with the current answer (null when there is none). */
  readonly submitted = output<ExerciseSubmission | null>();

  protected readonly answers = new FormGroup({
    choice: new FormControl('', { nonNullable: true }),
    typed: new FormControl('', { nonNullable: true }),
  });
  readonly #values = signal(EMPTY);

  protected readonly choiceExercise = computed(() => {
    const exercise = this.exercise();
    return exercise.type === 'single_choice' ? exercise : null;
  });
  protected readonly testId = computed(() => `exercise-${String(this.position())}`);
  protected readonly feedbackClass = computed(() =>
    this.feedback()?.correct ? 'feedback success' : 'feedback error',
  );
  protected readonly blocked = computed(() => {
    const { choice, typed } = this.#values();
    return this.busy() || (this.choiceExercise() ? !choice : !typed.trim());
  });

  constructor() {
    this.answers.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.#values.set(this.answers.getRawValue());
      this.answerChange.emit();
    });
    effect(() => {
      this.exercise();
      untracked(() => {
        this.answers.reset(EMPTY, { emitEvent: false });
        this.#values.set(EMPTY);
      });
    });
    effect(() => {
      const busy = this.busy();
      untracked(() => {
        if (busy) this.answers.disable({ emitEvent: false });
        else this.answers.enable({ emitEvent: false });
      });
    });
  }

  protected submit(): void {
    const { choice, typed } = this.#values();
    const type = this.exercise().type;
    if (type === 'single_choice') {
      this.submitted.emit(choice ? { type, selectedChoiceIds: [choice] } : null);
    } else {
      this.submitted.emit(typed.trim() ? { type, answer: typed } : null);
    }
  }
}
