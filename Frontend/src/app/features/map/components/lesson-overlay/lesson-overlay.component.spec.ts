import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { startLesson, type LessonSession } from '../../../../core/domain/map/lesson-session';
import { initialProgress } from '../../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../../core/domain/map/testing/map-lessons';
import type { OverlayState } from '../../services/map-store.service';
import { LessonOverlayComponent, type OverlayAction } from './lesson-overlay.component';

const progress = initialProgress(MAP_LESSONS);
const sheet = (id: string): OverlayState => ({
  overlay: { type: 'sheet', id },
  enter: true,
  cheer: false,
  draw: 1,
});
const lessonState: OverlayState = {
  overlay: { type: 'lesson' },
  enter: false,
  cheer: false,
  draw: 2,
};

describe('LessonOverlayComponent', () => {
  let fixture: ComponentFixture<LessonOverlayComponent>;
  let element: HTMLElement;
  let actions: OverlayAction[];

  async function show(state: OverlayState | null, session: LessonSession | null = null) {
    fixture.componentRef.setInput('state', state);
    fixture.componentRef.setInput('session', session);
    await fixture.whenStable();
  }
  const key = (k: string, target: EventTarget = document.body) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    target.dispatchEvent(e);
    return e;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(LessonOverlayComponent);
    const ref = fixture.componentRef;
    ref.setInput('lang', 'hu');
    ref.setInput('lessons', MAP_LESSONS);
    ref.setInput('progress', progress);
    ref.setInput('podiStage', 3);
    ref.setInput('podiLine', 'Podi');
    ref.setInput('still', true);
    element = fixture.nativeElement as HTMLElement;
    document.body.appendChild(element);
    actions = [];
    ref.instance.act.subscribe((a) => actions.push(a));
  });
  afterEach(() => {
    element.remove();
  });

  it('shows a lesson sheet: its words, minutes, reward and start, entering once', async () => {
    await show(sheet('l4'));
    expect(element.querySelector('#sheet-title')?.textContent).toBe('Színek');
    expect(element.querySelector('.sheet-kicker')?.textContent).toBe('4. lecke · Következő');
    expect(element.querySelector('.sheet-other')?.getAttribute('lang')).toBe('ro');
    expect([...element.querySelectorAll('.word-list .w-ro')].map((w) => w.textContent)).toEqual([
      'roșu',
      'verde',
      'albastru',
      'galben',
    ]);
    expect(element.querySelector('.sheet-meta')?.textContent).toContain('+30 XP');
    expect(element.querySelector('.pod-sheet')?.classList.contains('is-enter')).toBe(true);
    element.querySelector<HTMLElement>('[data-action="start"]')?.click();
    expect(actions).toEqual([{ action: 'start', id: 'l4' }]);
  });

  it('offers no start for a locked lesson, and says why', async () => {
    await show(sheet('l6'));
    const start = element.querySelector<HTMLButtonElement>('.sheet-foot .btn');
    expect(start?.disabled).toBe(true);
    expect(start?.dataset['action']).toBeUndefined();
    expect(element.querySelector('.sheet-lock')?.textContent).toBe(
      'Az előző lecke befejezése után nyílik meg.',
    );
  });

  it('closes on Escape and on the backdrop', async () => {
    await show(sheet('l4'));
    expect(key('Escape').defaultPrevented).toBe(true);
    element.querySelector<HTMLElement>('.pod-backdrop')?.click();
    expect(actions).toEqual([{ action: 'close' }, { action: 'close' }]);
  });

  it('picks an option with its number key, and checks a typed answer with Enter', async () => {
    const s = startLesson(MAP_LESSONS, progress, 'l4');
    if (!s) throw new Error('not started');
    await show(lessonState, s);
    key('2');
    expect(actions).toEqual([{ action: 'pick', v: 'galben', byKey: true }]);
    expect(element.querySelector('.lesson-foot .btn')?.hasAttribute('disabled')).toBe(true);
    await show(lessonState, { ...s, i: 2 });
    const field = element.querySelector<HTMLInputElement>('#type-in');
    if (!field) throw new Error('no field');
    key('Enter', field);
    // Enter is passed on as it is: the page checks or goes on, by the lesson's state when the key was pressed.
    expect(actions.at(-1)).toEqual({ action: 'enter' });
    // The diacritic keys insert at the cursor.
    const typed: string[] = [];
    fixture.componentRef.instance.typed.subscribe((v) => typed.push(v));
    field.value = 'ro';
    field.setSelectionRange(2, 2);
    element.querySelector<HTMLElement>('[data-c="ș"]')?.click();
    expect(field.value).toBe('roș');
    expect(typed).toEqual(['roș']);
  });

  it('shows the reward, Podi and the bridge after the last answer', async () => {
    const s = startLesson(MAP_LESSONS, progress, 'l4');
    if (!s) throw new Error('not started');
    await show(
      { overlay: { type: 'lesson' }, enter: true, cheer: false, draw: 3 },
      { ...s, i: 3, first: 3, done: true, result: { gain: 30, plank: true, tier: null } },
    );
    expect(element.querySelector('#done-title')?.textContent).toBe('Lecke kész');
    expect(element.querySelector('.count-up')?.textContent).toBe('+30');
    expect(element.querySelectorAll('.done-stats dt.g-has-ic svg.g-stat-ic')).toHaveLength(3);
    expect(element.querySelector('.done-bridge svg.bridge')).not.toBeNull();
    element.querySelector<HTMLElement>('[data-action="tomap"]')?.click();
    expect(actions).toEqual([{ action: 'close' }]);
  });
  it('shows a cosmetic treasure: the item tried on, the story, and "wear it" until it is worn', async () => {
    await show({ overlay: { type: 'spot', id: 'crow' }, enter: true, cheer: false, draw: 4 });
    expect(element.querySelector('.pod-sheet')?.className).toContain('w-k-cosmetic');
    expect(element.querySelector('#spot-title')?.textContent).toBe('Szalmakalap');
    expect(element.querySelector('.sheet-kicker')?.textContent).toBe('Új kiegészítő · Mezők');
    expect(element.querySelector('.w-reward svg.avatar')).not.toBeNull();
    element.querySelector<HTMLElement>('[data-action="wear"]')?.click();
    expect(actions).toEqual([{ action: 'wear', id: 'crow' }]);
  });

  it('shows a treasure dialogue line by line', async () => {
    await show({ overlay: { type: 'spot', id: 'boat' }, enter: true, cheer: false, draw: 5 });
    const lines = [...element.querySelectorAll('.w-dialog li')];
    expect(lines.map((l) => l.className)).toEqual(['is-you', 'is-them', 'is-you']);
    expect(lines[1]?.querySelector('[lang="ro"]')?.textContent).toBe(
      'Pescuiesc. E liniște la râu.',
    );
    element.querySelector<HTMLElement>('.sheet-foot [data-action="close"]')?.click();
    expect(actions).toEqual([{ action: 'close' }]);
  });
  it("shows Podi's evolution: the two forms, the growth track and the next step", async () => {
    fixture.componentRef.setInput('evolution', { from: 2, to: 3 });
    fixture.componentRef.setInput('cleared', 3);
    await show({ overlay: { type: 'evo' }, enter: true, cheer: false, draw: 6 });
    const sheet = element.querySelector('.w-evo');
    expect([...(sheet?.classList ?? [])].sort()).toEqual([
      'evo-k3',
      'is-enter',
      'is-static',
      'pod-sheet',
      'w-evo',
    ]);
    expect(element.querySelector('#evo-title')?.textContent).toBe('Podi kikelt!');
    expect(element.querySelector('.evo-halves svg')).not.toBeNull();
    const track = [...element.querySelectorAll('.evo-track li')];
    expect(track.map((li) => li.getAttribute('class'))).toEqual([
      'is-past',
      'is-past',
      'is-past',
      'is-now',
      '',
      '',
    ]);
    expect(track[3]?.getAttribute('aria-current')).toBe('step');
    expect(element.querySelector('.evo-next')?.textContent).toBe(
      'Következő növekedés: 2 lecke múlva',
    );
    element.querySelector<HTMLElement>('.w-evo .sheet-foot .btn')?.click();
    expect(actions).toEqual([{ action: 'close' }]);
  });
});
