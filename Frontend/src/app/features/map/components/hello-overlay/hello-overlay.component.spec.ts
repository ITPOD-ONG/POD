import { ComponentRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { clean, DEFAULT } from '../../art/avatar';
import type { OverlayState } from '../../services/map-store.service';
import { HelloOverlayComponent, type HelloAction } from './hello-overlay.component';

const OPEN: OverlayState = { overlay: { type: 'hello' }, enter: true, cheer: false, draw: 1 };

describe('HelloOverlayComponent', () => {
  let fixture: ComponentFixture<HelloOverlayComponent>;
  let ref: ComponentRef<HelloOverlayComponent>;
  let element: HTMLElement;
  let acts: HelloAction[];

  beforeEach(async () => {
    fixture = TestBed.createComponent(HelloOverlayComponent);
    ref = fixture.componentRef;
    ref.setInput('lang', 'hu');
    ref.setInput('state', OPEN);
    ref.setInput('time', 'night');
    ref.setInput('podi', 'yawn');
    ref.setInput('podiStage', 3);
    ref.setInput('cleared', 3);
    ref.setInput('pokes', 0);
    ref.setInput('avatar', clean(DEFAULT));
    ref.setInput('gear', 'rain');
    ref.setInput('name', 'Bence');
    ref.setInput('line', 'Következő: Család');
    ref.setInput('canStart', true);
    acts = [];
    ref.instance.act.subscribe((a) => acts.push(a));
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it("is a dialog named by its greeting, with Podi's line", () => {
    const dialog = element.querySelector('.w-hellopop');
    expect(dialog?.getAttribute('role')).toBe('dialog');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-labelledby')).toBe('hello-title');
    const title = element.querySelector('#hello-title');
    expect(title?.tagName).toBe('H2');
    expect(title?.getAttribute('tabindex')).toBe('-1');
    expect(title?.textContent).toBe('Szia, Bence!');
    expect(title?.querySelector('svg')).not.toBeNull();
    expect(element.querySelector('.w-hellopop-line')?.textContent).toBe('Következő: Család');
    expect(dialog?.classList.contains('is-enter')).toBe(true);
    expect(element.querySelector('.pod-backdrop')?.classList.contains('is-enter')).toBe(true);
  });

  it('draws nothing while another overlay, or none, is open', async () => {
    ref.setInput('state', { ...OPEN, overlay: { type: 'studio' } });
    await fixture.whenStable();
    expect(element.querySelector('.w-hellopop, .pod-backdrop')).toBeNull();
    ref.setInput('state', null);
    await fixture.whenStable();
    expect(element.querySelector('.w-hellopop, .pod-backdrop')).toBeNull();
  });

  it('has no "Character" button and no line about what Podi is doing; the sign beside Podi stays', () => {
    expect(element.querySelector('[data-action="studio"], #studio-open')).toBeNull();
    expect(element.querySelector('.w-podictx')).toBeNull();
    expect(element.textContent).not.toContain('Podi ásít');
    expect([...(element.querySelector('.w-pctx')?.classList ?? [])].sort()).toEqual([
      'pc-yawn',
      'w-pctx',
    ]);
    expect(element.querySelector('.w-pctx .w-pcue.is-yawn svg')).not.toBeNull();
  });

  it("shows Podi's growth: one pip per form and the lessons to the next", () => {
    const pips = [...element.querySelectorAll('.w-grow-pips i')].map((i) =>
      i.getAttribute('class'),
    );
    expect(pips).toEqual(['is-past', 'is-past', 'is-past', 'is-now', '', '']);
    expect(element.querySelector('.w-grow > span:last-child')?.textContent).toBe(
      'Podi: Sárkányfióka · még 2 lecke a következő növekedésig',
    );
  });

  it('dresses the character for the weather and draws Podi still until pressed', () => {
    expect(element.querySelector('.w-hello-av svg')?.getAttribute('class')).toContain(
      'avatar-anim-idle',
    );
    expect(element.querySelector('.w-hello-av')?.innerHTML).toContain('umbrella');
    expect(element.querySelector('.w-poke svg.dragon')?.getAttribute('class')).toContain(
      'podi-anim-wave',
    );
  });

  it('answers each press on Podi with the next animation, happily, keeping the same button', async () => {
    const button = element.querySelector<HTMLButtonElement>('.w-poke');
    button?.click();
    expect(acts).toEqual([{ action: 'poke' }]);
    ref.setInput('pokes', 1);
    await fixture.whenStable();
    expect(element.querySelector('.w-poke')).toBe(button);
    expect(element.querySelector('.w-poke svg.dragon')?.getAttribute('class')).toContain(
      'podi-anim-nod',
    );
    expect(element.querySelector('.w-hello-av svg')?.getAttribute('class')).toContain(
      'avatar-anim-wave',
    );
    expect(button?.getAttribute('aria-label')).toBe('Integess Podinak');
  });

  it('starts the lesson from its button, in each language', async () => {
    const start = () => element.querySelector<HTMLButtonElement>('#hello-start');
    expect(start()?.textContent).toBe('Lecke indítása');
    start()?.click();
    expect(acts).toEqual([{ action: 'start' }]);
    ref.setInput('lang', 'ro');
    await fixture.whenStable();
    expect(start()?.textContent).toBe('Începe lecția');
    expect(element.querySelector('#hello-title')?.textContent).toBe('Salut, Bence!');
    ref.setInput('lang', 'en');
    await fixture.whenStable();
    expect(start()?.textContent).toBe('Start the lesson');
    expect(element.querySelector('#hello-title')?.textContent).toBe('Hi, Bence!');
  });

  it('closes from its close button and from a press outside it, not from one inside', () => {
    const close = element.querySelector<HTMLButtonElement>('.w-hellopop-x');
    expect(close?.getAttribute('aria-label')).toBe('Bezárás');
    expect(close?.querySelector('svg')).not.toBeNull();
    close?.click();
    expect(acts).toEqual([{ action: 'close' }]);
    element.querySelector<HTMLElement>('.pod-backdrop')?.click();
    expect(acts).toEqual([{ action: 'close' }, { action: 'close' }]);
    element.querySelector<HTMLElement>('.w-hellopop-line')?.click();
    element.querySelector<HTMLElement>('.w-hellopop')?.click();
    expect(acts).toHaveLength(2);
  });

  it('leaves the start button out once every lesson is done, and says when Podi is grown', async () => {
    ref.setInput('canStart', false);
    ref.setInput('podi', 'idle');
    ref.setInput('podiStage', 5);
    ref.setInput('cleared', 9);
    await fixture.whenStable();
    expect(element.querySelector('#hello-start')).toBeNull();
    expect(element.querySelector('.w-hellopop-x')).not.toBeNull();
    expect(element.querySelector('.w-pcue')).toBeNull();
    expect(element.querySelector('.w-grow > span:last-child')?.textContent).toBe(
      'Podi: Szárnyas sárkány · teljesen kifejlődött',
    );
  });
});
