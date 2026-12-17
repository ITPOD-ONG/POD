import { ComponentRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  current,
  initialWeather,
  setCondition,
  setLiveOptIn,
} from '../../../../core/domain/map/weather';
import type { LifeReadout } from '../../scene/map-scene';
import { LabCardComponent, type LabAction } from './lab-card.component';

const NOW = new Date(2026, 3, 15, 10, 30);
const LIFE: LifeReadout = {
  out: 5,
  shelter: 2,
  in: 3,
  weather: 'rain',
  night: false,
  rows: [
    { label: 'role_baker', place: 'out', act: 'bake' },
    { label: 'role_seller', place: 'shelter', act: 'sell' },
  ],
};

describe('LabCardComponent', () => {
  let fixture: ComponentFixture<LabCardComponent>;
  let ref: ComponentRef<LabCardComponent>;
  let element: HTMLElement;
  let acts: LabAction[];

  beforeEach(async () => {
    fixture = TestBed.createComponent(LabCardComponent);
    ref = fixture.componentRef;
    const weather = setCondition(initialWeather(NOW), 'rain', NOW);
    ref.setInput('lang', 'hu');
    ref.setInput('suffix', '-m');
    ref.setInput('time', 'auto');
    ref.setInput('timeNow', 'day');
    ref.setInput('weather', weather);
    ref.setInput('weatherNow', current(weather, NOW));
    ref.setInput('festive', 'auto');
    ref.setInput('detail', 'rich');
    ref.setInput('stage', 'today');
    ref.setInput('podiStage', 3);
    ref.setInput('sound', 'off');
    ref.setInput('life', LIFE);
    acts = [];
    ref.instance.act.subscribe((a) => acts.push(a));
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  const pressed = (action: string) =>
    [...element.querySelectorAll(`[data-action="${action}"][aria-pressed="true"]`)].map((b) =>
      b.getAttribute('data-v'),
    );

  it('shows the current choices pressed', () => {
    expect(pressed('time')).toEqual(['auto']);
    expect(pressed('wxmode')).toEqual(['manual']);
    expect(pressed('wxcond')).toEqual(['rain']);
    expect(pressed('season')).toEqual(['auto']);
    expect(pressed('festive')).toEqual(['auto']);
    expect(pressed('detail')).toEqual(['rich']);
    expect(pressed('stage')).toEqual(['today']);
    expect(pressed('dstage')).toEqual(['3']);
    expect(
      element.querySelector('[data-action="time"]')?.parentElement?.getAttribute('aria-label'),
    ).toBe('Napszak');
  });

  it('marks no condition while the weather is automatic', async () => {
    ref.setInput('weather', initialWeather(NOW));
    await fixture.whenStable();
    expect(pressed('wxmode')).toEqual(['auto']);
    expect(pressed('wxcond')).toEqual([]);
  });

  it('reports each choice with its action and value', () => {
    const click = (sel: string) => {
      element.querySelector<HTMLElement>(sel)?.click();
    };
    click('[data-action="time"][data-v="night"]');
    click('[data-action="wxcond"][data-v="snow"]');
    click('[data-action="stage"][data-v="town"]');
    click('#wx-live-m');
    expect(acts).toEqual([
      { action: 'time', value: 'night' },
      { action: 'wxcond', value: 'snow' },
      { action: 'stage', value: 'town' },
      { action: 'wxlive', value: '' },
    ]);
  });

  it('lists the cities and reports a change', () => {
    const select = element.querySelector<HTMLSelectElement>('#w-city-m');
    expect(element.querySelector('label[for="w-city-m"]')?.textContent).toBe(
      'Város – kézi választás, GPS nélkül',
    );
    expect(select?.querySelector('[selected]')?.getAttribute('value')).toBe('cluj');
    if (!select) throw new Error('no city select');
    select.value = 'oradea';
    select.dispatchEvent(new Event('change'));
    expect(acts).toEqual([{ action: 'city', value: 'oradea' }]);
  });

  it('describes the weather, its source and the sun times', () => {
    const status = element.querySelector('.w-wxstatus');
    expect(status?.classList.contains('is-manual')).toBe(true);
    expect(status?.querySelector('b')?.textContent).toMatch(/^Eső · -?\d+ °C · Tavasz$/);
    expect(status?.querySelector('small')?.textContent).toMatch(
      /^Forrás: Kézi · Napkelte \d\d:\d\d · napnyugta \d\d:\d\d/,
    );
    expect(element.querySelector('#wx-live-m')?.getAttribute('aria-checked')).toBe('false');
  });

  it('shows live weather as switched on once chosen', async () => {
    ref.setInput('weather', setLiveOptIn(initialWeather(NOW), true, NOW));
    await fixture.whenStable();
    expect(element.querySelector('#wx-live-m')?.getAttribute('aria-checked')).toBe('true');
    expect(element.querySelector('.w-wxstatus')?.classList.contains('is-fallback')).toBe(true);
  });

  it('reads out where the villagers are and why', () => {
    expect(element.querySelector('.w-life-sum')?.getAttribute('role')).toBe('status');
    const rows = [...element.querySelectorAll('.w-life-list li')];
    expect(rows.map((r) => r.className)).toEqual(['is-out', 'is-shelter']);
    expect(rows.map((r) => r.querySelector('b')?.textContent)).toEqual(['Pék', 'Árus']);
    expect(element.querySelector('.w-life-sum b')?.textContent).toBe(
      'Kint 5 · fedél alatt 2 · bent 3',
    );
    expect(element.querySelector('.w-life-sum small')?.textContent).toBe(
      'Az időjárás felülírja a napirendet: Eső.',
    );
  });

  it('keeps the ids of the rail and mobile copies apart, and has no links to the former styles', () => {
    expect(element.querySelector('#audio-lab-m')).not.toBeNull();
    expect(element.querySelector('#cine-play-m')).not.toBeNull();
    expect(element.querySelector('#dmove-m')).not.toBeNull();
    expect(element.querySelectorAll('[data-action="evoplay"]')).toHaveLength(5);
    expect(element.querySelector('#evo-play-5-m')).not.toBeNull();
    expect(element.querySelector('.w-cmp-txt, a')).toBeNull();
  });
});
