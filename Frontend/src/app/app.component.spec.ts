import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';
import { AuthService } from './core/services/auth.service';
import { StartScreenService } from './core/services/start-screen.service';

/** The loading screen leaves by fading: the element goes once its animation has ended. */
async function leaving(element: HTMLElement): Promise<void> {
  const screen = element.querySelector('pod-start-screen');
  screen?.dispatchEvent(new Event('animationend'));
  await Promise.resolve();
}

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the router outlet that hosts every page', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('router-outlet')).not.toBeNull();
  });

  it('shows the loading screen while the application starts, and removes it once the first page is there', async () => {
    const checking = signal(true);
    TestBed.overrideProvider(AuthService, { useValue: { checking } });
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const screen = element.querySelector('pod-start-screen');
    expect(screen?.querySelector('[role="status"]')?.textContent).toBe('Loading…');
    expect(screen?.querySelector('svg.dragon')).not.toBeNull();
    // The page is built under it meanwhile.
    expect(element.querySelector('router-outlet')).not.toBeNull();

    // The session is known, but no page has been reached yet: it stays.
    checking.set(false);
    await fixture.whenStable();
    expect(element.querySelector('pod-start-screen')).not.toBeNull();

    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    await leaving(element);
    expect(element.querySelector('pod-start-screen')).toBeNull();
    expect(element.querySelector('router-outlet')).not.toBeNull();
  });

  it('keeps the loading screen for as long as a page says that it is not ready', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const element = fixture.nativeElement as HTMLElement;
    const ready = TestBed.inject(StartScreenService).hold();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    expect(element.querySelector('pod-start-screen')).not.toBeNull();
    ready();
    await fixture.whenStable();
    await leaving(element);
    expect(element.querySelector('pod-start-screen')).toBeNull();
  });

  it('has the session confirmed when the network returns after a start without it, and shows the sign-in page if it ended', async () => {
    const offline = signal(true);
    const confirmed = { value: true, asked: 0 };
    TestBed.overrideProvider(AuthService, {
      useValue: {
        checking: signal(false),
        offline,
        confirm: () => {
          confirmed.asked++;
          return Promise.resolve(confirmed.value);
        },
      },
    });
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const navigated = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    window.dispatchEvent(new Event('online'));
    await Promise.resolve();
    expect(confirmed.asked).toBe(1);
    expect(navigated).not.toHaveBeenCalled();

    confirmed.value = false;
    window.dispatchEvent(new Event('online'));
    await Promise.resolve();
    expect(navigated).toHaveBeenCalledOnce();
    expect(String(navigated.mock.calls[0]?.[0])).toContain('/login');

    // Started with the network: there is nothing to confirm.
    offline.set(false);
    window.dispatchEvent(new Event('online'));
    expect(confirmed.asked).toBe(2);
    // And nothing listens once the app is gone.
    fixture.destroy();
    offline.set(true);
    window.dispatchEvent(new Event('online'));
    expect(confirmed.asked).toBe(2);
  });
});
