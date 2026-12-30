import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NOT_FOUND_HOME, NOT_FOUND_MESSAGE, NotFoundComponent } from './not-found.component';

function render(): HTMLElement {
  const fixture = TestBed.createComponent(NotFoundComponent);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('NotFoundComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('is in English, as it always was, until the visitor chooses a language', () => {
    const page = render();
    expect(page.querySelector('h2')?.textContent).toBe('This page could not be found.');
    expect(page.querySelector('.pod-not-found')?.getAttribute('lang')).toBe('en');
  });

  it.each(['hu', 'ro', 'en'] as const)('is in the language chosen on the device: %s', (locale) => {
    localStorage.setItem('pod.locale.v1', locale);
    const page = render();
    expect(page.querySelector('h1')?.textContent).toBe('404');
    expect(page.querySelector('h2')?.textContent).toBe(NOT_FOUND_MESSAGE[locale]);
    expect(page.querySelector('.pod-not-found')?.getAttribute('lang')).toBe(locale);
  });

  it.each(['hu', 'ro', 'en'] as const)(
    'leads back to the start, in that language: %s',
    (locale) => {
      localStorage.setItem('pod.locale.v1', locale);
      const link = render().querySelector('a');
      expect(link?.textContent).toBe(NOT_FOUND_HOME[locale]);
      expect(link?.getAttribute('href')).toBe('/');
    },
  );
});
