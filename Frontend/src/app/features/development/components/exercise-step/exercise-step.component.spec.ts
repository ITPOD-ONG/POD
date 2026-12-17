import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { ExerciseSubmission } from '../../../../core/domain/evaluation';
import { developmentLesson } from '../../../../core/domain/testing/former-content';
import { isPlayable, type PlayableExercise } from '../../models/development-content';
import { ExerciseStepComponent } from './exercise-step.component';

const [choice, typed] = developmentLesson.exercises.filter(isPlayable) as [
  PlayableExercise,
  PlayableExercise,
];

describe('ExerciseStepComponent', () => {
  let fixture: ComponentFixture<ExerciseStepComponent>;
  let submitted: (ExerciseSubmission | null)[];
  let changes: number;

  const render = async (inputs: Record<string, unknown> = {}) => {
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };
  const button = (element: HTMLElement) => element.querySelector<HTMLButtonElement>('button');

  beforeEach(() => {
    fixture = TestBed.createComponent(ExerciseStepComponent);
    submitted = [];
    changes = 0;
    fixture.componentInstance.submitted.subscribe((value) => submitted.push(value));
    fixture.componentInstance.answerChange.subscribe(() => changes++);
    for (const [name, value] of Object.entries({
      exercise: choice,
      locale: 'hu',
      position: 1,
      total: 2,
      busy: false,
      feedback: null,
      buttonLabel: 'Válasz ellenőrzése',
    })) {
      fixture.componentRef.setInput(name, value);
    }
  });

  it('renders the choices and enables checking only once one is picked', async () => {
    const element = await render();
    expect(element.querySelector('[data-testid="exercise-1"] .step-count')?.textContent).toBe(
      '1 / 2',
    );
    const radios = element.querySelectorAll<HTMLInputElement>('input[type="radio"][name="answer"]');
    expect([...radios].map((radio) => radio.closest('label')?.textContent.trim())).toEqual([
      'Jó napot',
      'Viszontlátásra',
    ]);
    expect(button(element)?.disabled).toBe(true);
    radios[1]?.click();
    await render();
    expect(changes).toBe(1);
    button(element)?.click();
    expect(submitted).toEqual([{ type: 'single_choice', selectedChoiceIds: ['option_b'] }]);
  });

  it('submits the typed answer as written, but not a blank one', async () => {
    const element = await render({ exercise: typed, position: 2 });
    const input = element.querySelector<HTMLInputElement>('.typed-field input');
    expect(input?.getAttribute('autocomplete')).toBe('off');
    if (!input) throw new Error('no input');
    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    await render();
    expect(button(element)?.disabled).toBe(true);
    input.value = ' Bună ziua! ';
    input.dispatchEvent(new Event('input'));
    await render();
    button(element)?.click();
    expect(submitted).toEqual([{ type: 'typed_answer', answer: ' Bună ziua! ' }]);
  });

  it('disables every control while busy and clears the answer when the exercise changes', async () => {
    let element = await render();
    element.querySelector<HTMLInputElement>('input[type="radio"]')?.click();
    element = await render({ busy: true });
    expect(
      [...element.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')].every(
        (control) => control.disabled,
      ),
    ).toBe(true);
    element = await render({ busy: false, exercise: typed });
    expect(element.querySelector<HTMLInputElement>('.typed-field input')?.value).toBe('');
    expect(button(element)?.disabled).toBe(true);
  });

  it('shows the feedback line with the former classes', async () => {
    const element = await render({ feedback: { correct: true, message: 'Helyes.' } });
    const line = element.querySelector('[role="status"]');
    expect(line?.className).toBe('feedback success');
    expect(line?.textContent).toBe('Helyes.');
    await render({ feedback: { correct: false, message: 'Nem.' } });
    expect(element.querySelector('[role="status"]')?.className).toBe('feedback error');
  });
});
