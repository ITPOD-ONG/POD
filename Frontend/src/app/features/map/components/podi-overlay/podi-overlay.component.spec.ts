import { TestBed } from '@angular/core/testing';
import type { Outfit, OverlayState } from '../../services/map-store.service';
import { PodiOverlayComponent, type PodiAction } from './podi-overlay.component';

const podi = (draw: number, enter = false): OverlayState => ({
  overlay: { type: 'podi' },
  enter,
  cheer: false,
  draw,
});

async function render(
  inputs: Partial<{
    lang: 'en' | 'hu' | 'ro';
    state: OverlayState | null;
    podiStage: number;
    outfit: Outfit;
  }> = {},
) {
  const fixture = TestBed.createComponent(PodiOverlayComponent);
  const acts: PodiAction[] = [];
  fixture.componentInstance.act.subscribe((a) => acts.push(a));
  const set = async (values: Partial<typeof inputs>) => {
    for (const [k, v] of Object.entries(values)) fixture.componentRef.setInput(k, v);
    await fixture.whenStable();
  };
  await set({ lang: 'ro', state: podi(1, true), podiStage: 3, outfit: 'none', ...inputs });
  const element = fixture.nativeElement as HTMLElement;
  const text = (sel: string) => element.querySelector(sel)?.textContent;
  return { element, acts, set, text };
}

describe('PodiOverlayComponent', () => {
  it("draws only for Podi's accessories, as a named dialog, entering the first time", async () => {
    const { element, set, text } = await render();
    const sheet = element.querySelector('section.w-podisheet');
    expect(sheet?.getAttribute('role')).toBe('dialog');
    expect(sheet?.getAttribute('aria-modal')).toBe('true');
    expect(sheet?.getAttribute('aria-labelledby')).toBe('podi-title');
    expect(sheet?.classList.contains('is-enter')).toBe(true);
    expect(text('#podi-title')).toBe('Accesoriile lui Podi');
    expect(element.querySelector('#podi-title')?.getAttribute('tabindex')).toBe('-1');
    await set({ state: { ...podi(2), overlay: { type: 'studio' } } });
    expect(element.querySelector('.w-podisheet')).toBeNull();
    await set({ state: null });
    expect(element.querySelector('.w-podisheet')).toBeNull();
  });

  it('shows Podi in the form the learner has seen, named, with every accessory and the chosen one pressed', async () => {
    const { element, set, text } = await render({ podiStage: 5, outfit: 'camp' });
    expect(text('.sheet-kicker')).toBe('Dragon înaripat');
    expect(element.querySelector('.wardrobe-stage svg')?.getAttribute('aria-label')).toBe(
      'Podi, mascota POD',
    );
    const choices = [...element.querySelectorAll('[data-action="outfit"]')];
    expect(choices.map((b) => b.getAttribute('data-v'))).toEqual([
      'none',
      'explorer',
      'student',
      'police',
      'doctor',
      'waiter',
      'builder',
      'electrician',
      'camp',
    ]);
    expect(choices.map((b) => b.getAttribute('aria-pressed')).filter((p) => p === 'true')).toEqual([
      'true',
    ]);
    expect(element.querySelector('[data-v="camp"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(text('[data-v="camp"]')).toBe('Ținută de tabără');
    expect(text('.art-note')).toBe('Grafica finală: în așteptarea aprobării de brand');
    // A choice shows without a new drawing of the sheet.
    await set({ outfit: 'doctor' });
    expect(element.querySelector('[data-v="doctor"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('[data-v="camp"]')?.getAttribute('aria-pressed')).toBe('false');
    await set({ lang: 'en', podiStage: 0 });
    expect(text('#podi-title')).toBe('Podi’s accessories');
    expect(text('.sheet-kicker')).toBe('Egg');
  });

  it('reports a choice, and Done, the close button and the backdrop as closing', async () => {
    const { element, acts } = await render();
    element.querySelector<HTMLElement>('[data-action="outfit"][data-v="student"]')?.click();
    element.querySelector<HTMLElement>('#podi-done')?.click();
    element.querySelector<HTMLElement>('.icon-btn')?.click();
    element.querySelector<HTMLElement>('.pod-backdrop')?.click();
    // a press inside the sheet is not a press on the backdrop
    element.querySelector<HTMLElement>('.sheet-text')?.click();
    expect(acts).toEqual([
      { action: 'outfit', v: 'student' },
      { action: 'close' },
      { action: 'close' },
      { action: 'close' },
    ]);
  });
});
