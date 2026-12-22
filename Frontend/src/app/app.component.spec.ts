import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';
import { AuthService } from './core/services/auth.service';

describe('AppComponent', () => {
  beforeEach(async () => {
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

  it('shows a skeleton while the session is checked, and removes it once the answer is in', async () => {
    const checking = signal(true);
    TestBed.overrideProvider(AuthService, { useValue: { checking } });
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const skeleton = element.querySelector('.app-skeleton');
    expect(skeleton?.getAttribute('role')).toBe('status');
    expect(skeleton?.getAttribute('aria-busy')).toBe('true');
    // Announced in all three languages: the learner's language is not known yet.
    expect(skeleton?.textContent).toContain('Loading');
    expect(skeleton?.textContent).toContain('Betöltés');
    expect(skeleton?.textContent).toContain('Se încarcă');
    expect(element.querySelectorAll('.app-skeleton-block').length).toBeGreaterThan(3);
    expect(element.querySelector('.app-skeleton-card')?.getAttribute('aria-hidden')).toBe('true');

    checking.set(false);
    await fixture.whenStable();
    expect(element.querySelector('.app-skeleton')).toBeNull();
    expect(element.querySelector('router-outlet')).not.toBeNull();
  });

  it('shows no skeleton when nothing is being checked', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.app-skeleton')).toBeNull();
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
