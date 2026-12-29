import { provideLocationMocks } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { fill, seededRandom, type CatPlace } from '../../../core/domain/practice/types';
import { validatePack } from '../../../core/domain/practice/validate';
import { MapPageComponent } from '../map-page.component';
import { MapAudioService } from '../services/map-audio.service';
import { MAP_STYLESHEET_HREF } from '../services/map-document.service';
import { MapStore, SAVE_DELAY_MS } from '../services/map-store.service';
import { mapVisit } from '../services/testing';
import { DRAFT_LEXICON, DRAFT_PACK } from './content/draft-pack';
import { PRACTICE_CONTENT, PRACTICE_RANDOM } from './practice-content';

// Practice awards nothing (D-049). This is the proof on the real page: a whole set of ten rounds is played over the
// map, and the map's progress, its header and what it saves are exactly what they were. A control at the end shows
// that the same harness does see a save when the map's own state changes.

describe('practice and the map', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  async function visit() {
    const { lessons, saves } = mapVisit({ world: 'ro0' });
    const checked = validatePack(DRAFT_PACK, DRAFT_LEXICON);
    if (!checked) throw new Error('the draft pack must be well formed');
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        { provide: MAP_STYLESHEET_HREF, useValue: null },
        { provide: PRACTICE_CONTENT, useValue: { load: () => of(checked) } },
        { provide: PRACTICE_RANDOM, useValue: seededRandom(11) },
      ],
    });
    // As in the running app: the router follows the browser's history (a game is left by a step back).
    TestBed.inject(Router).initialNavigation();
    const fixture = TestBed.createComponent(MapPageComponent);
    const element = fixture.nativeElement as HTMLElement;
    const store = fixture.debugElement.injector.get(MapStore);
    const audio = fixture.debugElement.injector.get(MapAudioService);
    const sounds = vi.spyOn(audio, 'sfx');
    lessons.next(MAP_LESSONS);
    /** Lets the page draw, then lets the save delay pass (in real time: the page does not settle on a stopped clock). */
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done, SAVE_DELAY_MS + 60));
      await store.saved();
      await fixture.whenStable();
    };
    const click = async (selector: string) => {
      const target = element.querySelector<HTMLElement>(selector);
      if (!target) throw new Error(`nothing matches ${selector}`);
      target.click();
      await fixture.whenStable();
    };
    /** Leaving a game goes back in the browser's history: the page follows a moment later. */
    const leave = async (selector: string) => {
      await click(selector);
      await vi.waitFor(() => {
        expect(element.querySelector('.pg-layer')).toBeNull();
      });
      await fixture.whenStable();
    };
    await settle();
    return { element, store, saves, sounds, settle, click, leave };
  }

  const placeOf = (sentence: string): CatPlace => {
    const found = (Object.keys(DRAFT_LEXICON.places) as CatPlace[]).find(
      (place) =>
        fill(DRAFT_LEXICON.catSentence.ro, DRAFT_LEXICON.places[place].ro) === sentence.trim(),
    );
    if (!found) throw new Error(`no place for "${sentence}"`);
    return found;
  };

  it('plays ten rounds over the map and leaves its progress, its header and its saves untouched', async () => {
    const { element, store, saves, sounds, settle, click, leave } = await visit();
    await click('.a-bottom [data-action="tab"][data-v="practice"]');
    const text = (selector: string) => element.querySelector(selector)?.textContent.trim() ?? '';
    const before = {
      progress: JSON.stringify(store.progress()),
      xp: text('.a-top .chip-xp b'),
      planks: text('.a-top .chip-bridge .g-meter-txt'),
      podi: store.podiStage(),
      found: [...store.found()],
      saves: saves.length,
    };
    expect(before.planks).toBe('7/12');
    expect(before.xp).toBe('340');

    await click('[data-practice-card="pisica"]');
    expect(element.querySelector('.pg-layer')).not.toBeNull();
    expect(element.querySelector('.a-app')?.getAttribute('inert')).toBe('');
    // One wrong answer first, so the set holds a mistake too.
    const wanted = placeOf(text('[data-practice-prompt]'));
    await click(`[data-practice-value="${wanted === 'on' ? 'under' : 'on'}"]`);
    expect(element.querySelector('.q-feedback')?.classList.contains('pg-retry')).toBe(true);
    for (let round = 1; round <= 10; round++) {
      expect(text('.pg-layer .lesson-count')).toBe(`${String(round)} / 10`);
      for (
        let guard = 0;
        guard < 12 && !element.querySelector('[data-action="practice-next"]');
        guard++
      ) {
        await click(`[data-practice-value="${placeOf(text('[data-practice-prompt]'))}"]`);
      }
      await click('[data-action="practice-next"]');
    }
    const summary = text('[data-practice-summary]');
    expect(summary).toContain('Megoldott körök: 10');
    expect(summary).toContain('Elsőre sikerült: 9');
    expect(summary).toContain('A gyakorlás nem ad XP-t, és nem változtat a térképen.');

    // Nothing of the map's has moved…
    await settle();
    expect(JSON.stringify(store.progress())).toBe(before.progress);
    expect(text('.a-top .chip-xp b')).toBe(before.xp);
    expect(text('.a-top .chip-bridge .g-meter-txt')).toBe(before.planks);
    expect(store.podiStage()).toBe(before.podi);
    expect([...store.found()]).toEqual(before.found);
    expect(store.session()).toBeNull();
    expect(store.overlay()).toBeNull();
    expect(store.evolution()).toBeNull();
    expect(saves).toHaveLength(before.saves);
    // …and the only sounds asked for were the answer sounds: never those of XP or of an achievement.
    const played = sounds.mock.calls.map(([id]) => id);
    expect(played).toContain('sfx.answer.correct');
    expect(played).toContain('sfx.answer.retry');
    expect(played.filter((id) => id !== 'sfx.answer.correct' && id !== 'sfx.answer.retry')).toEqual(
      [],
    );

    // Back on the hub the session is forgotten: the same game starts again at round one, level one.
    await leave('[data-action="practice-back"]');
    expect(element.querySelector('.a-app')?.hasAttribute('inert')).toBe(false);
    await click('[data-practice-card="pisica"]');
    expect(text('.pg-layer .lesson-count')).toBe('1 / 10');
    expect(text('[data-practice-level]')).toBe('1. szint');
    await settle();
    expect(saves).toHaveLength(before.saves);

    // Control: the same page, watched the same way, does save when something of the map's changes. (The game is left
    // open: the test's stand-in for the browser's history cannot step back twice over the same address.)
    await click('.a-bottom [data-action="tab"][data-v="profile"]');
    // The character's look is chosen in the studio the Profile tab's card opens.
    await click('#studio-open-2');
    await click('#pod-overlay [data-action="av"][data-k="hair"][data-v="braids"]');
    await settle();
    expect(saves).toHaveLength(before.saves + 1);
    expect(JSON.stringify(store.progress())).toBe(before.progress);
  }, 20_000);
});
