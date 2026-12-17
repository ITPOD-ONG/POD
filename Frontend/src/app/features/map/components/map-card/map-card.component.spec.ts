import { ComponentRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { MapSceneView } from '../../services/map-scene.service';
import { MapCardComponent } from './map-card.component';

const VIEW: MapSceneView = {
  time: 'night',
  condition: 'sunny',
  season: 'winter',
  detail: 'lite',
  source: 'fallback',
  tempC: -3,
  art: '<g class="w-vig" data-region="village"></g>',
  layers: '<div class="w-tint" aria-hidden="true"></div>',
};

describe('MapCardComponent', () => {
  let fixture: ComponentFixture<MapCardComponent>;
  let ref: ComponentRef<MapCardComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(MapCardComponent);
    ref = fixture.componentRef;
    ref.setInput('lang', 'hu');
    ref.setInput('scene', VIEW);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('describes the time, weather and settings on the card', () => {
    const card = element.querySelector('section.w-mapcard');
    expect(card?.getAttribute('aria-label')).toBe('Utad a táborig');
    expect(card?.getAttribute('data-time')).toBe('night');
    expect(card?.getAttribute('data-palette')).toBe('moonlight');
    expect(card?.getAttribute('data-wx')).toBe('sunny');
    expect(card?.getAttribute('data-season')).toBe('winter');
    expect(card?.getAttribute('data-detail')).toBe('lite');
    expect(card?.getAttribute('data-style')).toBe('book');
  });

  it('names the time of day on its button', () => {
    const button = element.querySelector('#time-btn');
    expect(button?.getAttribute('aria-label')).toBe('Napszak váltása · most: Éjjel');
    expect(button?.textContent).toBe('Éjjel');
    expect(button?.querySelector('.gi-moon')).not.toBeNull();
  });

  it('reads the weather out, with a moon for a clear night and the fallback named', () => {
    const pill = element.querySelector('.w-wxpill');
    expect([...(pill?.classList ?? [])].sort()).toEqual(['is-fallback', 'w-wxpill']);
    expect(pill?.getAttribute('aria-label')).toBe(
      'Időjárás: Napos, -3 °C. Forrás: Szimulált · élő nem elérhető',
    );
    expect(pill?.querySelector('span')?.textContent).toBe('-3°');
    expect(pill?.querySelector('.gi-moon')).not.toBeNull();
    expect(pill?.querySelector('em')?.textContent).toBe('Szimulált');
  });

  it('draws the picture and its layers inside the map', () => {
    const map = element.querySelector('.map');
    expect(map?.getAttribute('style')).toBe('aspect-ratio:400/1400');
    expect(map?.querySelector('svg.map-art')?.getAttribute('viewBox')).toBe('0 0 400 1400');
    expect(map?.querySelector('svg.map-art .w-vig')).not.toBeNull();
    expect(map?.querySelector(':scope > .w-tint')).not.toBeNull();
  });

  it('asks for the next time of day', () => {
    const cycle = vi.fn();
    ref.instance.cycleTime.subscribe(cycle);
    element.querySelector<HTMLButtonElement>('#time-btn')?.click();
    expect(cycle).toHaveBeenCalledTimes(1);
  });
});
