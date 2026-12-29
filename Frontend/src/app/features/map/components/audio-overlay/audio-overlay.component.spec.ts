import { TestBed } from '@angular/core/testing';
import { soundscape, audibleSounds } from '../../../../core/domain/map/audio';
import type { AudioSheet } from '../../services/map-audio.service';
import type { OverlayState } from '../../services/map-store.service';
import {
  AudioOverlayComponent,
  type AudioAction,
  type MotionMode,
} from './audio-overlay.component';

const audio = (draw: number, enter = false): OverlayState => ({
  overlay: { type: 'audio' },
  enter,
  cheer: false,
  draw,
});
const OFF: AudioSheet = {
  on: false,
  settings: { muted: false, volumes: { music: 0.45, ambience: 0.55, effects: 0.65, voice: 1 } },
  channels: ['music', 'ambience', 'effects', 'voice'],
  scape: null,
  sounds: [],
};
const night = soundscape({ phase: 'night', season: 'summer', region: 'river' });
const ON: AudioSheet = { ...OFF, on: true, scape: night, sounds: audibleSounds(night) };

async function render(
  inputs: Partial<{
    lang: 'en' | 'hu' | 'ro';
    state: OverlayState | null;
    sheet: AudioSheet;
    motion: MotionMode;
    deviceReduce: boolean;
  }> = {},
) {
  let sheet = inputs.sheet ?? OFF;
  const fixture = TestBed.createComponent(AudioOverlayComponent);
  const acts: AudioAction[] = [];
  fixture.componentInstance.act.subscribe((a) => acts.push(a));
  const set = async (values: Partial<typeof inputs>) => {
    if (values.sheet) sheet = values.sheet;
    for (const [k, v] of Object.entries(values))
      if (k !== 'sheet') fixture.componentRef.setInput(k, v);
    await fixture.whenStable();
  };
  fixture.componentRef.setInput('sheet', () => sheet);
  await set({ lang: 'hu', state: audio(1, true), motion: 'auto', deviceReduce: false, ...inputs });
  const element = fixture.nativeElement as HTMLElement;
  const text = (sel: string) => element.querySelector(sel)?.textContent;
  return { element, acts, set, text, fixture };
}

describe('AudioOverlayComponent', () => {
  it('draws only for the sound settings, entering the first time', async () => {
    const { element, set } = await render();
    expect(element.querySelector('.pod-backdrop')?.classList.contains('is-enter')).toBe(true);
    expect(element.querySelector('section.w-audiosheet')?.getAttribute('aria-labelledby')).toBe(
      'audio-title',
    );
    await set({ state: { ...audio(2), overlay: { type: 'studio' } } });
    expect(element.querySelector('.w-audiosheet')).toBeNull();
    await set({ state: null });
    expect(element.querySelector('.w-audiosheet')).toBeNull();
  });

  it('groups the settings in three boxes: interface language, animations, sounds (D-063)', async () => {
    const { element } = await render({ lang: 'en' });
    const boxes = [...element.querySelectorAll('.sheet-body > *')];
    expect(boxes.map((box) => box.className)).toEqual([
      'w-setbox w-set-lang',
      'w-setbox w-motionset',
      'w-setbox w-set-sound',
    ]);
    expect(boxes.map((box) => box.querySelector('.w-sethead b')?.textContent)).toEqual([
      'Interface language',
      'Animations',
      'Sounds',
    ]);
    // Each box is named by its heading.
    for (const box of boxes)
      expect(box.getAttribute('aria-labelledby')).toBe(box.querySelector('.w-sethead b')?.id);
  });

  it('has one switch for the sounds, off while sound is off, with no volumes and no readout', async () => {
    const { element, text } = await render();
    expect(text('.sheet-kicker')).toBe('Hang: ki');
    expect(text('#audio-title')).toBe('Beállítások');
    const toggle = element.querySelector('#audio-toggle');
    expect(toggle?.getAttribute('role')).toBe('switch');
    expect(toggle?.getAttribute('aria-checked')).toBe('false');
    expect(toggle?.textContent).toBe('Hangok');
    expect(text('#sound-lbl')).toBe('Hangok');
    // The former controls are gone: the "Turn sound on" button, the mute switch, the "Turn sound off" button.
    expect(element.querySelector('#audio-on, #audio-mute, #audio-off, .sheet-foot')).toBeNull();
    expect(element.querySelectorAll('[role="switch"]')).toHaveLength(1);
    expect(element.querySelector('.w-vols')).toBeNull();
    expect(element.querySelector('.w-audio-now')).toBeNull();
    expect(text('.w-set-sound .sheet-text')).toContain('bekapcsolod');
  });

  it('shows the volumes and what plays once sound is on; a mute saved earlier shows the switch off', async () => {
    const { element, text, set } = await render({ sheet: ON, state: audio(2), lang: 'ro' });
    expect(text('.sheet-kicker')).toBe('Sunet: pornit');
    expect(text('#sound-lbl')).toBe('Sunete');
    expect(element.querySelector('#audio-toggle')?.getAttribute('aria-checked')).toBe('true');
    expect([...element.querySelectorAll('.w-vol input')].map((i) => i.id)).toEqual([
      'vol-music',
      'vol-ambience',
      'vol-effects',
      'vol-voice',
    ]);
    expect(element.querySelector('#vol-music')?.getAttribute('aria-valuetext')).toBe('45%');
    expect(element.querySelector('#vol-music')?.getAttribute('style')).toBe('--v:45%');
    expect(text('.w-audio-now span')).toBe('Acum se aude: noapte · vânt, râul, greieri, bufniță');
    expect(element.querySelector<HTMLButtonElement>('[data-action="voicetest"]')?.disabled).toBe(
      false,
    );
    expect(element.querySelector('.w-set-sound .sheet-text')).toBeNull();
    // a change of the settings shows at the next drawing
    await set({ sheet: { ...ON, settings: { ...ON.settings, muted: true } } });
    expect(element.querySelector('#audio-toggle')?.getAttribute('aria-checked')).toBe('true');
    await set({ state: audio(3) });
    expect(element.querySelector('#audio-toggle')?.getAttribute('aria-checked')).toBe('false');
    expect(text('.sheet-kicker')).toBe('Fără sunet');
    expect(element.querySelector('.w-vols')).toBeNull();
  });

  it('has the interface language first, in the menu of the sign-in pages, and reports the choice', async () => {
    const { element, text, fixture } = await render({ lang: 'ro' });
    const chosen: string[] = [];
    fixture.componentInstance.chooseLang.subscribe((lang) => chosen.push(lang));
    const row = element.querySelector('.sheet-body > :first-child');
    expect(row?.classList.contains('w-set-lang')).toBe(true);
    expect(text('.w-langrow b')).toBe('Limba interfeței');
    expect(row?.querySelector('#language-button')?.getAttribute('aria-label')).toBe(
      'Limba interfeței: Română',
    );
    row?.querySelector<HTMLElement>('#language-button')?.click();
    await fixture.whenStable();
    row?.querySelector<HTMLElement>('[data-locale="hu"]')?.click();
    expect(chosen).toEqual(['hu']);
  });

  it('shows the animation choice and what it does now', async () => {
    const { element, text, set } = await render();
    const pressed = () =>
      [...element.querySelectorAll('.w-motionseg button')].map(
        (b) => `${b.id}:${String(b.getAttribute('aria-pressed'))}`,
      );
    expect(pressed()).toEqual(['mo-auto:true', 'mo-rich:false', 'mo-calm:false']);
    expect(text('.w-motion-now')).toBe('Most: a térkép él és mozog.');
    await set({ deviceReduce: true });
    expect(text('.w-motion-now')).toBe('Most: a térkép áll, mert a készülék kevesebb mozgást kér.');
    await set({ motion: 'calm' });
    expect(pressed()).toEqual(['mo-auto:false', 'mo-rich:false', 'mo-calm:true']);
    expect(text('.w-motion-now')).toBe('Most: nyugodt mód, a térkép áll.');
  });

  it('reports the presses, the backdrop and the sliders; a slider updates its own readout', async () => {
    const { element, acts } = await render({ sheet: ON });
    element.querySelector<HTMLElement>('#mo-rich')?.click();
    element.querySelector<HTMLElement>('#audio-toggle')?.click();
    element.querySelector<HTMLElement>('.icon-btn')?.click();
    element.querySelector<HTMLElement>('.pod-backdrop')?.click();
    const range = element.querySelector<HTMLInputElement>('#vol-effects');
    if (!range) throw new Error('no slider');
    range.value = '20';
    range.dispatchEvent(new Event('input', { bubbles: true }));
    expect(acts).toEqual([
      { action: 'motionmode', v: 'rich' },
      { action: 'soundtoggle' },
      { action: 'close' },
      { action: 'close' },
      { action: 'vol', k: 'effects', v: 0.2 },
    ]);
    expect(range.getAttribute('aria-valuetext')).toBe('20%');
    expect(range.style.getPropertyValue('--v')).toBe('20%');
    expect(range.parentElement?.querySelector('output')?.textContent).toBe('20%');
  });
});
