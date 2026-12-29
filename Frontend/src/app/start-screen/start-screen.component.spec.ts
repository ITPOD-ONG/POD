import { TestBed } from '@angular/core/testing';
import { INTERFACE_LOCALE_KEY } from '../core/services/interface-locale.service';
import { MOTION_KEY } from '../features/map/services/map-preferences';
import { StartScreenComponent } from './start-screen.component';

describe('StartScreenComponent', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function render(reduce = false): Promise<HTMLElement> {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: reduce && query.includes('reduce') }) as MediaQueryList,
    );
    const fixture = TestBed.createComponent(StartScreenComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows Podi the young dragon, as decoration, and says "Loading…" as a status', async () => {
    const screen = await render();
    expect(screen.classList.contains('pod-start')).toBe(true);
    const podi = screen.querySelector('.pod-start-art svg.dragon');
    expect(podi?.getAttribute('data-stage')).toBe('4');
    expect(screen.querySelector('.pod-start-podi')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.querySelector('.pod-start-dots')?.getAttribute('aria-hidden')).toBe('true');
    const status = screen.querySelector('[role="status"]');
    expect(status?.textContent).toBe('Loading…');
    expect(screen.querySelectorAll('.pod-start-dots i')).toHaveLength(3);
  });

  it.each([
    ['hu', 'Betöltés…'],
    ['ro', 'Se încarcă…'],
  ])('speaks the interface language of the device: %s', async (locale, text) => {
    localStorage.setItem(INTERFACE_LOCALE_KEY, locale);
    const screen = await render();
    expect(screen.querySelector('[role="status"]')?.textContent).toBe(text);
  });

  it('follows the language the address asks for before the saved one, without saving it', async () => {
    localStorage.setItem(INTERFACE_LOCALE_KEY, 'hu');
    history.replaceState(null, '', '?lang=ro');
    try {
      const screen = await render();
      expect(screen.querySelector('[role="status"]')?.textContent).toBe('Se încarcă…');
      expect(localStorage.getItem(INTERFACE_LOCALE_KEY)).toBe('hu');
    } finally {
      history.replaceState(null, '', location.pathname);
    }
  });

  it('moves unless the device asks for less motion', async () => {
    expect((await render()).classList.contains('is-still')).toBe(false);
    TestBed.resetTestingModule();
    expect((await render(true)).classList.contains('is-still')).toBe(true);
  });

  it("follows the learner's own choice for the map before the device's: calm stands still, lively moves", async () => {
    localStorage.setItem(MOTION_KEY, 'calm');
    expect((await render()).classList.contains('is-still')).toBe(true);
    TestBed.resetTestingModule();
    localStorage.setItem(MOTION_KEY, 'on');
    expect((await render(true)).classList.contains('is-still')).toBe(false);
  });
});
