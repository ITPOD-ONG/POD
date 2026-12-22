import { TestBed } from '@angular/core/testing';
import { of, throwError, type Observable } from 'rxjs';
import type { AccountLocale } from '../../../../core/domain/locale';
import { ROUNDS, TEST_LEXICON } from '../../../../core/domain/practice/testing/fixtures';
import {
  PRACTICE_GAME_IDS,
  seededRandom,
  type PracticeGameId,
} from '../../../../core/domain/practice/types';
import type { ValidatedPack } from '../../../../core/domain/practice/validate';
import { PRACTICE_CONTENT, PRACTICE_RANDOM } from '../practice-content';
import { practiceCopy } from '../practice.i18n';
import { PracticeLayerComponent } from './practice-layer.component';

const PACK: ValidatedPack = {
  pack: {
    id: 'test',
    title: 'Test pack',
    version: 1,
    status: 'draft',
    origin: 'written for the tests',
    lexicon: TEST_LEXICON,
    rounds: Object.values(ROUNDS),
  },
  issues: [],
};

async function open(
  game: PracticeGameId = 'pisica',
  lang: AccountLocale = 'hu',
  load: () => Observable<ValidatedPack> = () => of(PACK),
) {
  TestBed.configureTestingModule({
    providers: [
      { provide: PRACTICE_CONTENT, useValue: { load } },
      { provide: PRACTICE_RANDOM, useValue: seededRandom(3) },
    ],
  });
  const fixture = TestBed.createComponent(PracticeLayerComponent);
  fixture.componentRef.setInput('game', game);
  fixture.componentRef.setInput('lang', lang);
  fixture.componentRef.setInput('langs', { target: 'ro', familiar: 'hu' });
  const sounds: string[] = [];
  let closed = 0;
  fixture.componentInstance.sound.subscribe((sound) => sounds.push(sound));
  fixture.componentInstance.closed.subscribe(() => closed++);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const click = async (selector: string) => {
    const target = element.querySelector<HTMLElement>(selector);
    if (!target) throw new Error(`nothing matches ${selector}`);
    target.click();
    await fixture.whenStable();
  };
  const text = (selector: string) => element.querySelector(selector)?.textContent.trim() ?? '';
  return { fixture, element, click, text, sounds, closed: () => closed };
}

describe('PracticeLayerComponent', () => {
  it('opens a game as a named dialog on its first round, at level one', async () => {
    const { element, text } = await open();
    const dialog = element.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-label')).toBe('Hol a macska?');
    expect(text('.lesson-count')).toBe('1 / 10');
    expect(text('[data-practice-level]')).toBe('1. szint');
    expect(text('h1')).toBe(practiceCopy.hu.games.pisica.ask);
    expect(element.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('0');
    expect(element.ownerDocument.activeElement).toBe(element.querySelector('h1'));
    // It shows no XP, streak or reward anywhere.
    expect(element.textContent).not.toMatch(/XP|sorozat|jutalom/iu);
  });

  it('locks the page behind it while open and releases it when closed', async () => {
    const { fixture, element } = await open();
    const html = element.ownerDocument.documentElement;
    expect(html.style.overflow).toBe('hidden');
    fixture.destroy();
    expect(html.style.overflow).toBe('');
  });

  it('explains a mistake, asks for the retry sound, and keeps the round going', async () => {
    const { element, click, text, sounds } = await open();
    expect(text('[data-practice-prompt]')).toBe('Pisica este sub masă.');
    await click('[data-practice-value="on"]');
    const feedback = element.querySelector('.q-feedback');
    expect(feedback?.getAttribute('role')).toBe('status');
    expect(feedback?.textContent.trim()).toBe(practiceCopy.hu.feedback['pisica.mistake.place']);
    expect(feedback?.classList.contains('pg-retry')).toBe(true);
    expect(sounds).toEqual(['retry']);
    expect(element.querySelector('[data-action="practice-next"]')).toBeNull();
    expect(element.querySelector('[data-practice-value="on"]')?.classList).toContain('is-wrong');
  });

  it('solves a round, moves focus to the way on, and serves the next round', async () => {
    const { element, click, text, sounds } = await open();
    await click('[data-practice-value="under"]');
    expect(text('.q-feedback')).toBe(practiceCopy.hu.feedback['pisica.progress.place']);
    await click('[data-practice-value="left"]');
    await click('[data-practice-value="on"]');
    expect(text('.q-feedback')).toBe('Helyes!');
    expect(sounds).toEqual(['correct', 'correct', 'correct']);
    const next = element.querySelector<HTMLElement>('[data-action="practice-next"]');
    expect(element.ownerDocument.activeElement).toBe(next);
    expect(element.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('1');
    await click('[data-action="practice-next"]');
    expect(text('.lesson-count')).toBe('2 / 10');
    expect(text('.q-feedback')).toBe('');
    expect(element.ownerDocument.activeElement).toBe(element.querySelector('h1'));
  });

  it('closes on its button and on Escape, but not while something lies over it', async () => {
    const { fixture, element, click, closed } = await open();
    await click('[data-action="practice-close"]');
    expect(closed()).toBe(1);
    const escape = () =>
      element.ownerDocument.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
    escape();
    expect(closed()).toBe(2);
    fixture.componentRef.setInput('suspended', true);
    await fixture.whenStable();
    expect(element.querySelector('[role="dialog"]')?.getAttribute('inert')).toBe('');
    escape();
    expect(closed()).toBe(2);
  });

  it('says when the content cannot be loaded and tries again', async () => {
    let fail = true;
    const { element, click, text } = await open('fire', 'hu', () =>
      fail ? throwError(() => new Error('offline')) : of(PACK),
    );
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(practiceCopy.hu.failed);
    expect(element.querySelector('.pg-stage')).toBeNull();
    fail = false;
    await click('[data-action="practice-retry"]');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(text('.lesson-count')).toBe('1 / 10');
    expect(element.querySelector('pod-fire-game')).not.toBeNull();
  });

  it('speaks the interface language without changing what is practised', async () => {
    const { element, text } = await open('pisica', 'ro');
    expect(element.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
      'Unde e pisica?',
    );
    expect(text('h1')).toBe(practiceCopy.ro.games.pisica.ask);
    expect(text('[data-practice-level]')).toBe('Nivelul 1');
    // Still Romanian to learn; the drawings are named in the interface's language (D-047).
    expect(element.querySelector('[data-practice-prompt]')?.getAttribute('lang')).toBe('ro');
    expect(text('[data-practice-prompt]')).toBe('Pisica este sub masă.');
    expect(element.querySelector('[data-practice-value="under"]')?.getAttribute('aria-label')).toBe(
      'Pisica stă sub masă.',
    );
  });

  for (const game of PRACTICE_GAME_IDS) {
    it(`draws ${game} from typed content, with named controls and no markup built from text`, async () => {
      const { element } = await open(game);
      const stage = element.querySelector('.pg-stage');
      expect(stage?.getAttribute('data-practice-round')).toBe(`t_${game}`);
      expect(stage?.querySelector(`pod-${game}-game`)).not.toBeNull();
      const buttons = [...(stage?.querySelectorAll('button') ?? [])];
      expect(buttons.length).toBeGreaterThan(0);
      for (const button of buttons) {
        const name = button.getAttribute('aria-label') ?? button.textContent.trim();
        expect(name, `${game}: every control has a name`).not.toBe('');
        expect(button.getAttribute('type')).toMatch(/^(button|submit)$/u);
      }
      // Pictures are decoration; what they mean is in a name or in text.
      for (const picture of stage?.querySelectorAll('svg') ?? []) {
        expect(picture.getAttribute('aria-hidden')).toBe('true');
      }
      expect(element.querySelector('iframe')).toBeNull();
    });
  }
});
