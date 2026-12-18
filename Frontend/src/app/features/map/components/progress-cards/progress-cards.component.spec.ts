import { TestBed } from '@angular/core/testing';
import type { RegionInfo } from '../../../../core/domain/map/map-progress';
import type { RegionId } from '../../../../core/domain/map/world-map';
import { BridgeCardComponent } from './bridge-card.component';
import { JourneyCardComponent } from './journey-card.component';

describe('BridgeCardComponent', () => {
  async function card(built: number, fresh: number[] = [], lang = 'hu') {
    const fixture = TestBed.createComponent(BridgeCardComponent);
    fixture.componentRef.setInput('lang', lang);
    fixture.componentRef.setInput('bridge', { built, daily: 4, lessons: built - 4, test: 0 });
    fixture.componentRef.setInput('streak', 4);
    fixture.componentRef.setInput('fresh', fresh);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('counts the planks in words and on the picture', async () => {
    const el = await card(7);
    expect(el.querySelector('.w-h2')?.textContent).toBe('7/12 palló');
    expect(el.querySelector('svg.w-bridgesvg')?.getAttribute('aria-label')).toBe('7/12 palló');
    expect(el.querySelector('svg.w-bridgesvg')?.getAttribute('role')).toBe('img');
    expect(el.querySelectorAll('.w-bplank').length).toBe(7);
    expect(el.querySelector('.w-pill')?.textContent).toBe('4 napos híd');
    expect(el.querySelector('.a-sub')?.textContent).toBe(
      '4 palló a napi sorozatodból, 3 a leckékből. Az utolsót a szintfelmérő teszi le.',
    );
  });

  it('lets the planks laid this visit animate in, in order', async () => {
    const el = await card(9, [7, 8]);
    const fresh = [...el.querySelectorAll('.w-bplank.is-new')];
    expect(fresh.length).toBe(2);
    expect(fresh.map((p) => p.getAttribute('style'))).toEqual(['--d:0s', '--d:0.14s']);
  });

  it('says when the bridge is complete', async () => {
    const el = await card(12, [], 'ro');
    expect(el.querySelector('.a-sub')?.textContent).toBe('Podul e gata – poți trece în oraș.');
    expect(el.querySelector('.w-pennant')).not.toBeNull();
  });
});

describe('JourneyCardComponent', () => {
  it('shows each region with its medal, state, content and growth', async () => {
    const regions: Record<RegionId, RegionInfo> = {
      village: { st: 'done', done: 3, total: 3, stage: 3 },
      fields: { st: 'now', done: 1, total: 3, stage: 2 },
      river: { st: 'locked', done: 0, total: 1, stage: 0 },
      town: { st: 'locked', done: 0, total: 2, stage: 0 },
      camp: { st: 'future', done: 0, total: 0, stage: 0 },
    };
    const fixture = TestBed.createComponent(JourneyCardComponent);
    fixture.componentRef.setInput('lang', 'hu');
    fixture.componentRef.setInput('regions', regions);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const rows = [...el.querySelectorAll('.w-region')];
    expect(rows.map((r) => [...r.classList].sort().join(' '))).toEqual([
      'is-done w-region',
      'is-now w-region',
      'is-locked w-region',
      'is-locked w-region',
      'is-future w-region',
    ]);
    expect(rows[1]?.querySelector('.w-region-state')?.textContent).toBe('Itt jársz · 1/3');
    expect(rows[2]?.querySelector('small:not(.w-region-state)')?.textContent).toBe(
      'A 6. lecke után nyílik',
    );
    expect(rows[0]?.querySelector('svg.w-medal')).not.toBeNull();
    expect(
      [...(rows[1]?.querySelectorAll('.w-stagebar i') ?? [])].map((i) => i.getAttribute('class')),
    ).toEqual(['on', 'on', '']);
  });
});
