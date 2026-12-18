import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { clean, DEFAULT } from '../../art/avatar';
import type { OverlayState, StudioTab } from '../../services/map-store.service';
import { StudioOverlayComponent, type StudioAction } from './studio-overlay.component';

const studio = (draw: number, enter = false): OverlayState => ({
  overlay: { type: 'studio' },
  enter,
  cheer: false,
  draw,
});

describe('StudioOverlayComponent', () => {
  let fixture: ComponentFixture<StudioOverlayComponent>;
  let element: HTMLElement;
  let actions: StudioAction[];
  let name: string;

  const set = async (inputs: Readonly<Record<string, unknown>>) => {
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    await fixture.whenStable();
  };
  const pressed = (sel: string) =>
    [...element.querySelectorAll(`${sel}[aria-pressed="true"]`)].map((b) =>
      b.getAttribute('data-v'),
    );

  beforeEach(async () => {
    fixture = TestBed.createComponent(StudioOverlayComponent);
    element = fixture.nativeElement as HTMLElement;
    name = 'Bence';
    actions = [];
    fixture.componentInstance.act.subscribe((a) => actions.push(a));
    await set({
      lang: 'hu',
      state: studio(1, true),
      avatar: clean(DEFAULT),
      name: () => name,
      tab: 'look' satisfies StudioTab,
      owned: new Set<string>(),
      age: 'teen',
      job: 'none',
      podiStage: 3,
      time: 'dusk',
    });
  });

  it('draws nothing for another overlay', async () => {
    await set({ state: { ...studio(2), overlay: { type: 'evo' } } });
    expect(element.querySelector('.w-studio')).toBeNull();
  });

  it('shows the character named, Podi, the name field and the look tab, entering once', async () => {
    const section = element.querySelector('section.w-studio');
    expect(section?.classList).toContain('is-enter');
    expect(section?.getAttribute('role')).toBe('dialog');
    expect(element.querySelector('#studio-title')?.textContent).toBe('Karaktered');
    expect(element.querySelector('.w-studio-stage')?.getAttribute('data-time')).toBe('dusk');
    expect(element.querySelector('.w-studio-av svg')?.getAttribute('aria-label')).toBe('Bence');
    expect(element.querySelector('.w-studio-podi svg')).not.toBeNull();
    expect(element.querySelector<HTMLInputElement>('#w-name')?.value).toBe('Bence');
    expect(pressed('[data-action="stab"]')).toEqual(['look']);
    expect([...element.querySelectorAll('legend')].map((l) => l.textContent)).toEqual([
      'Bőrtónus',
      'Frizura',
      'Hajszín',
    ]);
    expect(element.querySelectorAll('.w-sw[data-k="skin"]')).toHaveLength(6);
    expect(element.querySelector('.w-sw[data-k="skin"]')?.getAttribute('style')).toBe(
      '--c:#F3D2B5',
    );
    expect(pressed('[data-k="skin"]')).toEqual(['2']);
    expect(pressed('[data-k="hair"]')).toEqual(['short']);
    await set({ state: studio(2) });
    expect(element.querySelector('section.w-studio')?.classList).not.toContain('is-enter');
  });

  it('reads the name when it is drawn, never while typing', async () => {
    name = 'Ana';
    await set({ avatar: clean({ ...DEFAULT, hair: 'bun' }) });
    expect(element.querySelector<HTMLInputElement>('#w-name')?.value).toBe('Bence');
    await set({ state: studio(2) });
    expect(element.querySelector<HTMLInputElement>('#w-name')?.value).toBe('Ana');
    expect(element.querySelector('.w-studio-av svg')?.getAttribute('aria-label')).toBe('Ana');
  });

  it('locks the cosmetics still to be found, and lets owned ones be chosen', async () => {
    await set({ tab: 'extras' });
    const hat = (v: string) => element.querySelector(`[data-k="hat"][data-v="${v}"]`);
    expect(hat('strawhat')?.classList).toContain('is-locked');
    expect(hat('strawhat')?.getAttribute('aria-disabled')).toBe('true');
    expect(hat('strawhat')?.querySelector('.w-opt-lock')?.textContent).toBe('Keresd a térképen');
    expect(hat('cap')?.hasAttribute('aria-disabled')).toBe(false);
    expect(element.querySelector('[data-k="extra"][data-v="starpin"].is-locked')).not.toBeNull();
    await set({ owned: new Set(['strawhat']) });
    expect(hat('strawhat')?.classList).not.toContain('is-locked');
    expect(hat('bandana')?.classList).toContain('is-locked');
  });

  it('shows the clothes with their colours', async () => {
    await set({ tab: 'clothes' });
    expect([...element.querySelectorAll('legend')].map((l) => l.textContent)).toEqual([
      'Felső',
      'Felső színe',
      'Alsó',
      'Alsó színe',
    ]);
    expect(pressed('[data-k="top"]')).toEqual(['hoodie']);
    expect(element.querySelectorAll('.w-sw[data-k="topC"]')).toHaveLength(7);
  });

  it("shows the age groups, the jobs and Podi's outfit rules", async () => {
    await set({ tab: 'about', lang: 'ro' });
    expect(pressed('[data-action="age"]')).toEqual(['teen']);
    expect(pressed('[data-action="job"]')).toEqual(['none']);
    expect(element.querySelectorAll('[data-action="job"]')).toHaveLength(8);
    const rules = () => [...element.querySelectorAll('.w-rules b')].map((b) => b.textContent);
    expect(rules()[2]).toBe('Explorare');
    await set({ job: 'doctor' });
    expect(rules()[2]).toBe('Explorare (cu meserie)');
    expect(element.querySelectorAll('.w-rules small')[2]?.textContent).toBe('Halat medical');
    await set({ age: 'kid' });
    expect(rules()[2]).toBe('Explorare');
    expect(element.querySelectorAll('.w-rule-podi svg')).toHaveLength(4);
  });

  it('reports the choices, the shuffle, the name typed and closing', () => {
    const click = (sel: string) => {
      element.querySelector<HTMLElement>(sel)?.click();
    };
    click('[data-action="stab"][data-v="clothes"]');
    click('[data-k="hair"][data-v="bun"]');
    click('[data-k="hairC"][data-v="3"]');
    click('[data-action="rand"]');
    click('.w-studio-done');
    click('.icon-btn[data-action="close"]');
    const input = element.querySelector<HTMLInputElement>('#w-name');
    if (input) {
      input.value = 'Ana';
      input.dispatchEvent(new Event('input'));
    }
    expect(actions).toEqual([
      { action: 'stab', v: 'clothes' },
      { action: 'av', k: 'hair', v: 'bun' },
      { action: 'av', k: 'hairC', v: '3' },
      { action: 'rand' },
      { action: 'close' },
      { action: 'close' },
      { action: 'name', v: 'Ana' },
    ]);
  });
});
