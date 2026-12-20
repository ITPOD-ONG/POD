import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
});
