import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { applyDone, initialProgress } from '../../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../../core/domain/map/testing/map-lessons';
import { MapNodesComponent } from './map-nodes.component';

const sorted = (el: Element | null) => [...(el?.classList ?? [])].sort();

describe('MapNodesComponent', () => {
  let fixture: ComponentFixture<MapNodesComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(MapNodesComponent);
    fixture.componentRef.setInput('lang', 'hu');
    fixture.componentRef.setInput('lessons', MAP_LESSONS);
    fixture.componentRef.setInput('progress', initialProgress(MAP_LESSONS));
    fixture.componentRef.setInput('burst', null);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('lists every lesson as a checkpoint button, in order, under its accessible name', () => {
    const list = element.querySelector('ol.map-nodes');
    expect(list?.getAttribute('aria-label')).toBe('Leckék a térképen');
    const ids = [...element.querySelectorAll('.cp')].map((b) => b.id);
    expect(ids).toEqual(MAP_LESSONS.map((l) => `node-${l.key}`));
    for (const b of element.querySelectorAll('.cp')) {
      expect(b.getAttribute('type')).toBe('button');
      expect(b.getAttribute('data-action')).toBe('open');
    }
  });

  it('places each checkpoint on the map and marks the current one as the step', () => {
    expect(element.querySelector('.cp-li')?.getAttribute('style')).toBe('left:28%;top:92.1%');
    const current = element.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
    expect(current[0]?.id).toBe('node-l4');
    expect(sorted(current[0] ?? null)).toEqual(['cp', 'cp-current']);
    expect(sorted(element.querySelector('#node-l2'))).toEqual(['cp', 'cp-done', 'cp-flip']);
    expect(sorted(element.querySelector('#node-p1'))).toEqual(['cp', 'cp-locked', 'cp-podium']);
  });

  it('says the state in words and with an icon, never by colour alone', () => {
    const state = (key: string) => element.querySelector(`#node-${key} .cp-state`);
    expect(state('l1')?.textContent).toBe('Teljesítve');
    expect(state('l1')?.querySelector('svg.gi-check')).not.toBeNull();
    expect(state('l4')?.textContent).toBe('Következő');
    expect(state('l4')?.querySelector('svg')).toBeNull();
    expect(state('l5')?.textContent).toBe('Zárolva');
    expect(state('l5')?.querySelector('svg.gi-lockMuted')).not.toBeNull();
  });

  it('numbers the lessons without a leading zero and names the level test', () => {
    const num = (key: string) => element.querySelector(`#node-${key} .cp-num`)?.textContent;
    expect(num('l1')).toBe('1');
    expect(num('l8')).toBe('8');
    expect(num('p1')).toBe('Szint');
    expect(element.querySelector('#node-l1 .cp-name')?.textContent).toBe('Köszönések');
  });

  it('starts every plaque at its authored first guess', () => {
    const p1 = element.querySelector('#node-p1');
    expect(p1?.getAttribute('data-pl')).toBe('b');
    expect(p1?.getAttribute('style')).toBe('--pdx:32px;--pdy:-4px');
  });

  it('shows the level test medal, the burst and Romanian text', async () => {
    fixture.componentRef.setInput('lang', 'ro');
    fixture.componentRef.setInput(
      'progress',
      applyDone(MAP_LESSONS, initialProgress(MAP_LESSONS), 8),
    );
    fixture.componentRef.setInput('burst', 'l7');
    await fixture.whenStable();
    expect(sorted(element.querySelector('#node-p1'))).toEqual([
      'cp',
      'cp-done',
      'cp-podium',
      'tier-gold',
    ]);
    expect(element.querySelector('#node-l7')?.classList.contains('is-burst')).toBe(true);
    expect(element.querySelector('#node-p1 .cp-num')?.textContent).toBe('Nivel');
    expect(element.querySelector('#node-l8 .cp-state')?.textContent).toBe('Urmează');
  });
});
