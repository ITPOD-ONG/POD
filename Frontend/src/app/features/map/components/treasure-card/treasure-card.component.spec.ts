import { TestBed } from '@angular/core/testing';
import { TreasureCardComponent } from './treasure-card.component';

describe('TreasureCardComponent', () => {
  it('counts the treasures found and names them, the rest by region', async () => {
    const fixture = TestBed.createComponent(TreasureCardComponent);
    fixture.componentRef.setInput('lang', 'hu');
    fixture.componentRef.setInput('found', new Set(['bakery', 'crow']));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.w-h2')?.textContent).toBe('2/8 megtalálva');
    const rows = [...el.querySelectorAll('.w-found li')];
    expect(rows).toHaveLength(8);
    expect(rows[0]?.className).toBe('is-found');
    expect(rows[0]?.textContent).toBe('A pékségben');
    expect(rows[0]?.querySelector('svg.gi-words')).not.toBeNull();
    expect(rows[1]?.getAttribute('class')).toBe('');
    expect(rows[1]?.textContent).toBe('Falu');
    expect(rows[1]?.querySelector('svg.gi-lockMuted')).not.toBeNull();
  });
});
