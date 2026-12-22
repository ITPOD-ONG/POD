import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { formerContent } from '../../core/domain/testing/former-content';
import { PROGRESS_LOCKS, PROGRESS_STORAGE } from '../../core/services/progress-store.service';
import { MemoryStorage } from '../../core/services/testing/memory-storage';
import { DevelopmentComponent } from './development.component';
import { DevelopmentContentSchema, type DevelopmentContent } from './models/development-content';
import { DevelopmentLessonApiService } from './services/development-lesson-api.service';

const content = DevelopmentContentSchema.parse(formerContent);

async function render(locale: 'hu' | 'ro' | 'en') {
  const responses = new Subject<DevelopmentContent>();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: PROGRESS_STORAGE, useValue: new MemoryStorage() },
      { provide: PROGRESS_LOCKS, useValue: null },
      { provide: DevelopmentLessonApiService, useValue: { getContent: () => responses } },
    ],
  });
  const fixture = TestBed.createComponent(DevelopmentComponent);
  fixture.componentRef.setInput('locale', locale);
  const element = fixture.nativeElement as HTMLElement;
  const stable = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return element;
  };
  await stable();
  return { element, responses, stable };
}

const text = (element: HTMLElement, selector: string) =>
  element.querySelector(selector)?.textContent.trim();

describe('DevelopmentComponent', () => {
  it('shows the former loading state, then the lesson in the page language', async () => {
    const { element, responses, stable } = await render('ro');
    expect(element.querySelector('.lesson-card')?.getAttribute('aria-busy')).toBe('true');
    expect(text(element, '.lesson-card [role="status"]')).toBe('…');
    expect(text(element, 'h1')).toBe('Fundația aplicației POD');
    expect(text(element, '[data-testid="xp-value"]')).toBe('0');
    expect(element.querySelector('a[href="/ro"]')?.getAttribute('aria-current')).toBe('page');
    expect(element.querySelector('a[href="/hu"]')?.hasAttribute('aria-current')).toBe(false);

    responses.next(content);
    await stable();
    expect(element.querySelector('.lesson-card')?.getAttribute('aria-busy')).toBe('false');
    expect(text(element, '.world-label')).toBe('Română de la 0 · 1.0.0');
    expect(text(element, '.lesson-card h2')).toBe('Saluturi de bază');
    expect(text(element, '.lesson-card .primary-button')).toBe('Pornește lecția demonstrativă');
  });

  it('is in English at /en, with the lesson as the API serves it (D-042)', async () => {
    const { element, responses, stable } = await render('en');
    expect(text(element, 'h1')).toBe('POD application base');
    expect([...element.querySelectorAll('.locale-switcher a')].map((a) => a.textContent)).toEqual([
      'HU',
      'RO',
      'EN',
    ]);
    expect(element.querySelector('a[href="/en"]')?.getAttribute('aria-current')).toBe('page');
    responses.next(content);
    await stable();
    // the interface is English; the lesson has no English and stays in its familiar language
    expect(text(element, '.lesson-card .primary-button')).toBe('Start the sample lesson');
    expect(text(element, '.lesson-card h2')).toBe(content.lesson.title.hu);
  });

  it('says when the lesson cannot be loaded and offers to try again', async () => {
    const { element, responses, stable } = await render('hu');
    responses.error(new Error('offline'));
    await stable();
    expect(text(element, '[role="alert"]')).toBe('A lecke nem tölthető be.');
    expect(text(element, '.lesson-card .primary-button')).toBe('Próbáld újra');
    expect(element.querySelector('.lesson-card h2')).toBeNull();
  });

  it('words the feedback with the diacritics hint after it, as before', async () => {
    const { element, responses, stable } = await render('hu');
    responses.next(content);
    await stable();
    element.querySelector<HTMLButtonElement>('.lesson-card .primary-button')?.click();
    await stable();
    element.querySelectorAll<HTMLInputElement>('input[type="radio"]')[0]?.click();
    await stable();
    element.querySelector<HTMLButtonElement>('.exercise .primary-button')?.click();
    await stable();
    expect(text(element, '.exercise .primary-button')).toBe('Következő feladat');
    element.querySelector<HTMLButtonElement>('.exercise .primary-button')?.click();
    await stable();
    const input = element.querySelector<HTMLInputElement>('.typed-field input');
    if (!input) throw new Error('no typed exercise');
    input.value = 'Bună ziuă';
    input.dispatchEvent(new Event('input'));
    await stable();
    element.querySelector<HTMLButtonElement>('.exercise .primary-button')?.click();
    await stable();
    expect(text(element, '.feedback.error')).toBe(
      'Ellenőrizd az ékezeteket és próbáld újra. Ellenőrizd az ékezeteket.',
    );
  });
});
