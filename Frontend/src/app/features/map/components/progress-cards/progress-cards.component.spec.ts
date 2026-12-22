import { TestBed } from '@angular/core/testing';
import { BridgeCardComponent } from './bridge-card.component';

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
