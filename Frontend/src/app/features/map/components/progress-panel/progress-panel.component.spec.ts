import { TestBed } from '@angular/core/testing';
import {
  goalState,
  type GoalState,
  type Suggestion,
  type SuggestionTarget,
} from '../../../../core/domain/map/learning-goal';
import { MAP_LESSONS } from '../../../../core/domain/map/testing/map-lessons';
import { ProgressPanelComponent } from './progress-panel.component';

const STEP: Suggestion = {
  target: { kind: 'step', id: 'l4.3', key: 'l4', n: 3 },
  why: 'bridge',
  minutes: null,
};
const REPEAT: Suggestion = {
  target: { kind: 'step', id: 'l3.5', key: 'l3', n: 5 },
  why: 'repeat',
  minutes: 3,
};

async function render(
  inputs: Partial<{
    lang: 'en' | 'hu' | 'ro';
    xp: number;
    streak: number;
    done: number;
    lessonCount: number;
    study: GoalState;
    suggestions: readonly Suggestion[];
  }> = {},
) {
  const fixture = TestBed.createComponent(ProgressPanelComponent);
  const opened: SuggestionTarget[] = [];
  fixture.componentInstance.open.subscribe((t) => opened.push(t));
  const set = async (values: Partial<typeof inputs>) => {
    for (const [k, v] of Object.entries(values)) fixture.componentRef.setInput(k, v);
    await fixture.whenStable();
  };
  fixture.componentRef.setInput('lessons', MAP_LESSONS);
  await set({
    lang: 'ro',
    xp: 340,
    streak: 4,
    done: 3,
    lessonCount: 8,
    study: goalState(0),
    suggestions: [STEP, REPEAT],
    ...inputs,
  });
  const element = fixture.nativeElement as HTMLElement;
  const text = (sel: string) => element.querySelector(sel)?.textContent;
  const all = (sel: string) => [...element.querySelectorAll(sel)].map((el) => el.textContent);
  return { element, opened, set, text, all };
}

describe('ProgressPanelComponent', () => {
  it('is a named section with the three figures', async () => {
    const { element, text, all } = await render();
    const panel = element.querySelector('section.w-progress');
    expect(panel?.getAttribute('aria-labelledby')).toBe('progress-title');
    expect(text('h2#progress-title')).toBe('Progres');
    expect(all('.stat-grid dt')).toEqual(['XP', 'Construim podul', 'Lecții']);
    expect(all('.stat-grid dd')).toEqual(['340', '4', '3/8']);
  });

  it("words the day's learning time: nothing yet, minutes left, goal reached", async () => {
    const { element, set, text } = await render();
    expect(text('.w-goal-label')).toBe('Timpul de învățare de azi');
    expect(text('.w-goal-value')).toBe('0 / 10 min');
    expect(text('.w-goal-lead')).toBe('Azi încă nu ai învățat. 10 minute sunt de ajuns.');
    expect(element.querySelector('.w-goal-ring svg')?.getAttribute('aria-label')).toBe(
      'Timpul de învățare de azi: 0 / 10 min',
    );
    await set({ study: goalState(4 * 60 + 20) });
    expect(text('.w-goal-value')).toBe('4 / 10 min');
    expect(text('.w-goal-lead')).toBe('Mai ai 6 min până la obiectivul de azi.');
    // More than the goal still reads as the goal reached, not as 14 of 10.
    await set({ study: goalState(14 * 60) });
    expect(text('.w-goal-value')).toBe('10 / 10 min');
    expect(text('.w-goal-lead')).toBe('Obiectivul de azi este atins. Bravo!');
  });

  it('names each suggestion after its lesson, says why and how long, and leads to it', async () => {
    const { element, opened, all, text } = await render();
    expect(text('h3#suggest-title')).toBe('Ce să înveți acum');
    expect(element.querySelector('.w-suggest')?.getAttribute('aria-labelledby')).toBe(
      'suggest-title',
    );
    expect(all('.w-suggest-why')).toEqual([
      'O lecție azi mai pune o scândură la podul tău.',
      'Repetă o lecție terminată, ca să rămână cuvintele.',
    ]);
    expect(all('.w-suggest-name')).toEqual(['Culorile', 'Familia']);
    expect(all('.w-suggest-meta')).toEqual(['Lecția 3 din 5', 'Lecția 5 din 5 · cam 3 min']);
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('[data-action="suggest"]')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Mergi la lecție', 'Repetă lecția']);
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Mergi la lecție: Culorile',
      'Repetă lecția: Familia',
    ]);
    expect(buttons.map((b) => b.getAttribute('data-id'))).toEqual(['l4.3', 'l3.5']);
    // The first one is the main action.
    expect(buttons.map((b) => b.classList.contains('btn-primary'))).toEqual([true, false]);
    buttons[1]?.click();
    buttons[0]?.click();
    expect(opened).toEqual([REPEAT.target, STEP.target]);
  });

  it("words a chapter's page, the level test and a checkpoint's lesson", async () => {
    const { all, set } = await render({
      suggestions: [
        { target: { kind: 'chapter', key: 'l6' }, why: 'chapter', minutes: null },
        { target: { kind: 'lesson', key: 'p1', test: true }, why: 'test', minutes: 6 },
        { target: { kind: 'lesson', key: 'l4', test: false }, why: 'extra', minutes: 3 },
      ],
    });
    expect(all('.w-suggest-name')).toEqual(['Mâncarea', 'Testul de nivel', 'Culorile']);
    expect(all('[data-action="suggest"]')).toEqual([
      'Deschide capitolul',
      'Mergi la test',
      'Mergi la lecție',
    ]);
    expect(all('.w-suggest-why')).toEqual([
      'Un capitol nou: citește întâi pagina de predare.',
      'Te așteaptă testul de nivel.',
      'Obiectivul e atins. Dacă mai ai chef, continuă.',
    ]);
    // The chapter has no length to show; the others do.
    expect(all('.w-suggest-meta')).toEqual(['cam 6 min', 'cam 3 min']);
    await set({ suggestions: [] });
    expect(all('.w-suggest li')).toEqual(['Ai terminat tot ce este pe hartă.']);
  });

  it('names the lessons in the interface language, English included (D-052)', async () => {
    const { element, all, set, text } = await render({ lang: 'hu' });
    expect(text('#progress-title')).toBe('Haladás');
    expect(all('.w-suggest-name')).toEqual(['Színek', 'Család']);
    expect(element.querySelector('.w-suggest-name')?.hasAttribute('lang')).toBe(false);
    expect(all('[data-action="suggest"]')).toEqual(['Ugrás a leckéhez', 'Lecke ismétlése']);
    expect(text('.w-goal-value')).toBe('0 / 10 perc');
    await set({ lang: 'en' });
    expect(text('#progress-title')).toBe('Progress');
    expect(all('.w-suggest-meta')).toEqual(['Lesson 3 of 5', 'Lesson 5 of 5 · about 3 min']);
    expect(all('.w-suggest-name')).toEqual(['Colors', 'Family']);
    expect(element.querySelector('.w-suggest-name')?.hasAttribute('lang')).toBe(false);
    expect(all('[data-action="suggest"]')).toEqual(['Go to the lesson', 'Repeat the lesson']);
    expect(element.querySelector('[data-action="suggest"]')?.getAttribute('aria-label')).toBe(
      'Go to the lesson: Colors',
    );
  });
});
