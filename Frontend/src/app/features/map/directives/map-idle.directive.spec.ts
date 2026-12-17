import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MapIdleDirective } from './map-idle.directive';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
const observers: { callback: Callback; targets: Element[]; disconnected: boolean }[] = [];

class FakeObserver {
  readonly record: (typeof observers)[number];
  constructor(callback: Callback) {
    this.record = { callback, targets: [], disconnected: false };
    observers.push(this.record);
  }
  observe(target: Element): void {
    this.record.targets.push(target);
  }
  disconnect(): void {
    this.record.disconnected = true;
  }
}

@Component({
  imports: [MapIdleDirective],
  template: `<section [podMapIdle]="art()">
    <div class="w-vig"></div>
    <div class="w-vig"></div>
  </section>`,
})
class HostComponent {
  readonly art = signal('a');
}

describe('MapIdleDirective', () => {
  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pauses the card and the vignettes that are out of view, and observes again after a redraw', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector('section');
    const vig = card?.querySelector('.w-vig');
    if (!card || !vig) throw new Error('host not rendered');
    const [first] = observers;
    expect(first?.targets).toHaveLength(3);
    first?.callback([
      { target: card, isIntersecting: false },
      { target: vig, isIntersecting: false },
    ]);
    expect(card.classList.contains('is-offscreen')).toBe(true);
    expect(vig.classList.contains('is-idle')).toBe(true);
    first?.callback([{ target: vig, isIntersecting: true }]);
    expect(vig.classList.contains('is-idle')).toBe(false);

    fixture.componentInstance.art.set('b');
    await fixture.whenStable();
    expect(first?.disconnected).toBe(true);
    expect(observers).toHaveLength(2);
  });
});
