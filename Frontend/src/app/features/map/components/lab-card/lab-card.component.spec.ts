import { ComponentRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  current,
  initialWeather,
  liveFailed,
  setCity,
  setCondition,
  setDevice,
  withLive,
  type WeatherState,
} from '../../../../core/domain/map/weather';
import { LIVE_READING } from '../../services/testing';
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
      'Hely – a készülék helye vagy egy választott város',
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
    // live weather is on unless the learner turns it off
    expect(element.querySelector('#wx-live-m')?.getAttribute('aria-checked')).toBe('true');
  });

  const show = async (weather: WeatherState, at = NOW) => {
    ref.setInput('weather', weather);
    ref.setInput('weatherNow', current(weather, at));
    await fixture.whenStable();
    return element.querySelector('.w-wxstatus');
  };

  it('names the estimate while live weather is off, not yet read, or cannot be read', async () => {
    const off = await show(initialWeather(NOW, false));
    expect(off?.classList.contains('is-simulated')).toBe(true);
    expect(element.querySelector('#wx-live-m')?.getAttribute('aria-checked')).toBe('false');
    expect(off?.querySelector('small')?.textContent).toMatch(/^Forrás: Szimulált · .*\(becsült\)$/);

    const waiting = await show(initialWeather(NOW));
    expect(waiting?.classList.contains('is-simulated')).toBe(true);
    expect(element.querySelector('#wx-live-m')?.getAttribute('aria-checked')).toBe('true');

    const failed = await show(liveFailed(initialWeather(NOW), NOW));
    expect(failed?.classList.contains('is-fallback')).toBe(true);
    expect(failed?.querySelector('small')?.textContent).toMatch(
      /^Forrás: Szimulált · élő nem elérhető · /,
    );
  });

  it('shows the real weather: its condition and temperature, named live, with the day’s sun times', async () => {
    const noon = new Date((LIVE_READING.sunrise + LIVE_READING.sunset) * 500);
    const status = await show(withLive(initialWeather(noon), LIVE_READING, noon), noon);
    expect(status?.classList.contains('is-live')).toBe(true);
    expect(status?.querySelector('b')?.textContent).toBe('Felhős · 8 °C · Tél');
    // today's own times, not an estimate
    expect(status?.querySelector('small')?.textContent).toMatch(
      /^Forrás: Élő · Napkelte \d\d:\d\d · napnyugta \d\d:\d\d$/,
    );
  });

  it('says where the live weather comes from and how the position is used', () => {
    const text = element.querySelector('.w-liverow small')?.textContent ?? '';
    expect(text).toContain('Open-Meteo');
    expect(text).toContain('10 km');
  });

  it('offers the device’s place once the learner shared it, and a city in its place', async () => {
    const select = () => element.querySelector<HTMLSelectElement>('#w-city-m');
    const values = () => [...(select()?.options ?? [])].map((o) => o.value);
    // not before: nothing says the device has a place to offer
    expect(values()).not.toContain('device');

    const found = setDevice(initialWeather(NOW), { lat: 47.5, lon: 19 }, NOW);
    await show(found);
    expect(values()[0]).toBe('device');
    expect(select()?.options[0]?.textContent).toBe('A készülék helye');
    expect(select()?.querySelector('[selected]')?.getAttribute('value')).toBe('device');

    await show(setCity(found, 'oradea', NOW));
    expect(values()[0]).toBe('device');
    expect(select()?.querySelector('[selected]')?.getAttribute('value')).toBe('oradea');

    const field = select();
    if (!field) throw new Error('no city select');
    field.value = 'device';
    field.dispatchEvent(new Event('change'));
    expect(acts.at(-1)).toEqual({ action: 'city', value: 'device' });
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
