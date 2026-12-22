import { ComponentRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { initialProgress } from '../../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../../core/domain/map/testing/map-lessons';
import { REGION_IDS } from '../../../../core/domain/map/world-map';
import { clean, DEFAULT } from '../../art/avatar';
import { MapPlatesService } from '../../services/map-plates.service';
import type { MapSceneView } from '../../services/map-scene.service';
import { MapCardComponent } from './map-card.component';

const VIEW: MapSceneView = {
  time: 'night',
  condition: 'sunny',
  season: 'winter',
  detail: 'lite',
  source: 'fallback',
  tempC: -3,
  art: '<g class="w-vig" data-region="village"></g><g id="r-mill" class="w-react-t"></g>',
  layers: '<div class="w-tint" aria-hidden="true"></div>',
  reactions: [
    { id: 'mill', at: [338, 790] },
    { id: 'cat', at: [296, 1338] },
  ],
  podi: 'yawn',
  gear: 'sunny',
  life: { out: 0, shelter: 0, in: 0, weather: null, night: true, rows: [] },
  announce: { opened: [], bridge: false },
  regions: Object.fromEntries(
    REGION_IDS.map((id) => [id, { st: 'now', done: 0, total: 1, stage: 1 }]),
  ) as MapSceneView['regions'],
  bridge: { built: 7, daily: 4, lessons: 3, test: 0 },
  freshPlanks: [],
  burst: null,
  current: 3,
};

describe('MapCardComponent', () => {
  let fixture: ComponentFixture<MapCardComponent>;
  let ref: ComponentRef<MapCardComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [MapPlatesService] });
    fixture = TestBed.createComponent(MapCardComponent);
    ref = fixture.componentRef;
    ref.setInput('lang', 'hu');
    ref.setInput('scene', VIEW);
    ref.setInput('lessons', MAP_LESSONS);
    ref.setInput('progress', initialProgress(MAP_LESSONS));
    ref.setInput('podiStage', 3);
    ref.setInput('avatar', clean(DEFAULT));
    ref.setInput('still', false);
    // The time button and the weather pill are the Design Lab's (an internal tool), tested here with it on.
    ref.setInput('lab', true);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('shows no time or weather controls to learners', async () => {
    ref.setInput('lab', false);
    await fixture.whenStable();
    expect(element.querySelector('.w-timebtn')).toBeNull();
    expect(element.querySelector('.w-wxpill')).toBeNull();
    expect(element.querySelector('.w-mapcard')?.getAttribute('data-time')).toBe('night');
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

  it('names real weather as live, with its own temperature', async () => {
    ref.setInput('scene', { ...VIEW, source: 'live', condition: 'cloudy', time: 'day', tempC: 8 });
    await fixture.whenStable();
    const pill = element.querySelector('.w-wxpill');
    expect([...(pill?.classList ?? [])].sort()).toEqual(['is-live', 'w-wxpill']);
    expect(pill?.getAttribute('aria-label')).toBe('Időjárás: Felhős, 8 °C. Forrás: Élő');
    expect(pill?.querySelector('span')?.textContent).toBe('8°');
    expect(pill?.querySelector('em')?.textContent).toBe('Élő');
  });

  it('draws the picture and its layers inside the map', () => {
    const map = element.querySelector('.map');
    expect(map?.getAttribute('style')).toBe('aspect-ratio:400/1400');
    expect(map?.querySelector('svg.map-art')?.getAttribute('viewBox')).toBe('0 0 400 1400');
    expect(map?.querySelector('svg.map-art .w-vig')).not.toBeNull();
    expect(map?.querySelector(':scope > .w-tint')).not.toBeNull();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('places the tappable reactions on the map, named for screen readers', () => {
    const buttons = [...element.querySelectorAll('.map > .w-spots > .w-react')];
    expect(buttons.map((b) => b.getAttribute('data-id'))).toEqual(['mill', 'cat']);
    expect(buttons[0]?.getAttribute('style')).toBe('left:84.5%;top:56.4%');
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Szélmalom – koppints rá');
    expect(buttons[0]?.getAttribute('data-action')).toBe('react');
  });

  it('bounces a tapped reaction and shows its sign for a moment', () => {
    vi.useFakeTimers();
    element.querySelector<HTMLButtonElement>('[data-id="mill"]')?.click();
    fixture.detectChanges();
    const mill = element.querySelector('#r-mill');
    expect(mill?.classList.contains('is-poked')).toBe(true);
    const emote = element.querySelector('.map > .w-emote');
    expect([...(emote?.classList ?? [])].sort()).toEqual(['is-wind', 'w-emote']);
    expect(emote?.getAttribute('aria-hidden')).toBe('true');
    expect((emote as HTMLElement | null)?.style.left).toBe('84.5%');
    expect(emote?.querySelector('svg')).not.toBeNull();
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(element.querySelector('.w-emote')).toBeNull();
    expect(mill?.classList.contains('is-poked')).toBe(true);
    vi.advanceTimersByTime(100);
    expect(mill?.classList.contains('is-poked')).toBe(false);
  });

  it('shows no sign for a reaction whose drawing is not on the map', async () => {
    element.querySelector<HTMLButtonElement>('[data-id="cat"]')?.click();
    await fixture.whenStable();
    expect(element.querySelector('.w-emote')).toBeNull();
  });

  it('settles the map in when a region opened', () => {
    vi.useFakeTimers();
    const map = () => element.querySelector('.map');
    expect(map()?.classList.contains('is-regionin')).toBe(false);
    ref.setInput('arrivals', 1);
    fixture.detectChanges();
    expect(map()?.classList.contains('is-regionin')).toBe(true);
    vi.advanceTimersByTime(1700);
    fixture.detectChanges();
    expect(map()?.classList.contains('is-regionin')).toBe(false);
  });

  it('asks for the next time of day', () => {
    const cycle = vi.fn();
    ref.instance.cycleTime.subscribe(cycle);
    element.querySelector<HTMLButtonElement>('#time-btn')?.click();
    expect(cycle).toHaveBeenCalledTimes(1);
  });
});
