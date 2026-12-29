import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { gapped, tilesOf } from '../../../../core/domain/course/answers';
import {
  FIXTURE_PACK,
  FIXTURE_RECORDINGS,
  fixed,
  HOUSE,
  MOTHER,
  SCHOOL,
} from '../../../../core/domain/course/testing/fixtures';
import type { CoursePack } from '../../../../core/domain/course/types';
import { validateCourse } from '../../../../core/domain/course/validate';
import { COURSE_CONTENT, COURSE_RANDOM } from '../course-content';
import { COURSE_RECORDER, type CourseRecorder } from '../course-recorder';
import { CourseSessionService } from '../course-session.service';
import { COURSE_PLAYER, type CoursePlayer } from '../course-voice';
import { CourseLayerComponent, type CourseResult } from './course-layer.component';

// The lesson layer, played through its own markup. With the app's own pack (Greetings, lesson 1) it is the check of
// Phase 10.1: which recordings start and how often, the counter that stays on twenty, the speaking stage that has to
// be done. With the test pack (core/domain/course/testing/fixtures.ts) it is what Greetings does not show: the
// sentence exercises, a word with a letter twice, a refused pack.

type Sound = ReturnType<CoursePlayer['state']>;
/** What a played address is called in `played`: the file's name, or TAKE for the learner's own recording. */
const named = (src: string): string =>
  src.startsWith('blob:') ? 'TAKE' : src.replace(/^.*\//u, '');

describe('CourseLayerComponent', () => {
  let fixture: ComponentFixture<CourseLayerComponent>;
  let element: HTMLElement;
  let finished: CourseResult[];
  let closed: number;
  /** Every recording the layer started, in order, and how often it stopped one. */
  let played: string[];
  let stops: number;
  /** The recording that sounds now: called to let it end. */
  let live: ((played: boolean) => void) | null;
  const sound = signal<Sound>('off');
  /** The microphone: none (the browser cannot record), refused, or one that records. */
  let mic: 'none' | 'refused' | 'works';
  let micOpened: number, micReleased: number;

  const recorder: CourseRecorder = {
    supported: () => mic !== 'none',
    start: () => {
      if (mic !== 'works') return Promise.reject(new Error('no microphone'));
      micOpened++;
      const release = (): void => {
        micReleased++;
      };
      return Promise.resolve({
        stop: () => {
          release();
          return Promise.resolve(new Blob(['voice'], { type: 'audio/webm' }));
        },
        cancel: release,
      });
    },
  };

  /** Opens a lesson of the test pack; with `pack` null, of the app's own packs (Greetings and its recordings). */
  async function open(lesson: string, pack: CoursePack | null = FIXTURE_PACK, lang = 'en') {
    finished = [];
    closed = 0;
    played = [];
    stops = 0;
    live = null;
    const player: CoursePlayer = {
      state: () => sound(),
      play: (src, ended) => {
        if (sound() !== 'on') return 'off';
        played.push(named(src));
        live = ended;
        return 'playing';
      },
      stop: () => {
        stops++;
        live = null;
      },
      enable: (then) => {
        sound.set('on');
        then();
      },
    };
    TestBed.configureTestingModule({
      providers: [
        CourseSessionService,
        ...(pack
          ? [
              {
                provide: COURSE_CONTENT,
                useValue: {
                  packs: [pack],
                  notes: (p: CoursePack) => validateCourse(p, FIXTURE_RECORDINGS),
                },
              },
            ]
          : []),
        { provide: COURSE_RANDOM, useValue: fixed() },
        { provide: COURSE_PLAYER, useValue: player },
        { provide: COURSE_RECORDER, useValue: recorder },
      ],
    });
    fixture = TestBed.createComponent(CourseLayerComponent);
    fixture.componentRef.setInput('lesson', lesson);
    fixture.componentRef.setInput('lang', lang);
    fixture.componentInstance.finished.subscribe((r) => finished.push(r));
    fixture.componentInstance.closed.subscribe(() => closed++);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  const q = (sel: string) => element.querySelector<HTMLElement>(sel);
  const all = (sel: string) => [...element.querySelectorAll<HTMLElement>(sel)];
  const disabled = (sel: string) => element.querySelector<HTMLButtonElement>(sel)?.disabled;
  const text = (sel: string) => (q(sel)?.textContent ?? '').replace(/\s+/gu, ' ').trim();
  const kind = () => q('.cl-layer')?.getAttribute('data-course-kind') ?? null;
  const count = () => text('[data-course-count]');
  const course = () => TestBed.inject(CourseSessionService);
  async function press(sel: string) {
    const el = q(sel);
    expect(el, sel).not.toBeNull();
    el?.click();
    await fixture.whenStable();
  }
  const goOn = () => press('[data-action="course-next"]');
  /** The recording that sounds plays to its end. */
  async function end() {
    live?.(true);
    live = null;
    await fixture.whenStable();
  }

  /** The word of the term asked about, in the language taught. */
  const word = (id: string): string => course().term(id)?.text.ro ?? '';
  const asked = (): string => q('[data-course-exercise]')?.getAttribute('data-term') ?? '';
  const otherThan = (sel: string, id: string): string =>
    all(sel)
      .map((o) => o.getAttribute('data-option') ?? '')
      .find((option) => option !== id) ?? '';

  /**
   * Answers the step shown as a learner would, through its buttons: right, or with `wrong` a mistake first where the
   * exercise lets the learner go on trying (and a wrong answer where it takes one answer only).
   */
  async function solve(wrong = false) {
    const term = asked();
    switch (kind()) {
      case 'listen-image':
      case 'read-image':
        await press(
          `.cl-scene-btn[data-option="${wrong ? otherThan('.cl-scene-btn', term) : term}"]`,
        );
        break;
      case 'image-word':
      case 'dialogue':
      case 'missing-word':
      case 'substitute':
        await press(`.cl-wordopt[data-option="${wrong ? otherThan('.cl-wordopt', term) : term}"]`);
        break;
      case 'fits': {
        const fits = q('[data-course-exercise]')?.getAttribute('data-fits') ?? '';
        await press(`[data-option="${wrong ? (fits === 'yes' ? 'no' : 'yes') : fits}"]`);
        break;
      }
      case 'match': {
        const ids = all('[data-card="word"]').map((c) => c.getAttribute('data-option') ?? '');
        if (wrong) {
          await press(`[data-card="word"][data-option="${ids[0] ?? ''}"]`);
          await press(`[data-card="picture"][data-option="${ids[1] ?? ''}"]`);
        }
        for (const id of ids) {
          await press(`[data-card="word"][data-option="${id}"]`);
          await press(`[data-card="picture"][data-option="${id}"]`);
        }
        break;
      }
      case 'story':
        for (let i = 0; q('.cl-panel.is-now') && i < 9; i++) {
          const now = q('.cl-panel.is-now')?.getAttribute('data-term') ?? '';
          await press(
            `.cl-story .cl-wordopt[data-option="${wrong && i === 0 ? otherThan('.cl-story .cl-wordopt', now) : now}"]`,
          );
        }
        break;
      case 'missing-letter': {
        const spec = course().step()?.spec,
          answer = spec?.kind === 'missing-letter' ? gapped(word(term), spec.at)?.answer : '';
        if (wrong) {
          const key = all('[data-key]').find((k) => k.getAttribute('data-key') !== answer);
          await press(`[data-key="${key?.getAttribute('data-key') ?? ''}"]`);
          await press('[data-action="course-check"]');
        }
        await press(`[data-key="${answer ?? ''}"]`);
        await press('[data-action="course-check"]');
        break;
      }
      case 'build-word': {
        // a word is built from its letters, an expression from its words
        const letters = tilesOf(word(term));
        if (wrong) {
          for (const letter of [...letters].reverse())
            await press(`.cl-rack [data-letter="${letter}"]:not([disabled])`);
          await press('[data-action="course-check"]');
          while (q('.cl-tile.is-placed')) await press('.cl-tile.is-placed');
        }
        for (const letter of letters)
          await press(`.cl-rack [data-letter="${letter}"]:not([disabled])`);
        await press('[data-action="course-check"]');
        break;
      }
      case 'write-word': {
        const type = async (value: string) => {
          const field = q('#cl-write') as HTMLInputElement;
          field.value = value;
          field.dispatchEvent(new Event('input'));
          await fixture.whenStable();
          await press('[data-action="course-check"]');
        };
        if (wrong) await type('xx');
        await type(word(term));
        break;
      }
      case 'pronounce':
        // without a microphone the stage is done by saying the word aloud and confirming it
        if (!q('[data-action="course-said"]')) await press('[data-action="course-no-mic"]');
        await press('[data-action="course-said"]');
        break;
      default:
        break;
    }
  }
  /** Plays on until a step of `wanted` is shown (not answered yet). */
  async function until(wanted: string) {
    for (let guard = 0; guard < 80 && kind() !== wanted; guard++) {
      await solve();
      await goOn();
    }
    expect(kind()).toBe(wanted);
  }

  beforeEach(() => {
    sound.set('off');
    mic = 'none';
    micOpened = 0;
    micReleased = 0;
    // jsdom has no object addresses: the take's address is all the layer needs
    URL.createObjectURL = () => 'blob:test-take';
    URL.revokeObjectURL = () => undefined;
  });

  afterEach(() => {
    fixture.destroy();
  });

  describe('recordings (Phase 10.1): who may start one, and how often', () => {
    /** Plays lesson 1 to its summary and tells, step by step, which recordings started while it was shown. */
    async function playThrough(wrongKinds: readonly string[] = []) {
      const left = new Set(wrongKinds),
        steps: { kind: string; origin: string; plays: string[]; count: string }[] = [];
      for (let guard = 0; guard < 80 && kind() !== 'summary'; guard++) {
        const k = kind() ?? '',
          from = played.length - (k === 'intro' || k === 'listen-image' ? 1 : 0),
          origin = q('.cl-stage')?.getAttribute('data-origin') ?? '',
          shown = count();
        await solve(left.delete(k));
        // what a redraw, a new interface language and a covered lesson do to an answered step: nothing
        fixture.detectChanges();
        await fixture.whenStable();
        steps.push({ kind: k, origin, plays: played.slice(Math.max(from, 0)), count: shown });
        await end();
        await goOn();
      }
      expect(kind()).toBe('summary');
      return steps;
    }

    it('starts a recording by itself only for a card and a listening exercise: once each, and nothing after any answer', async () => {
      sound.set('on');
      await open('P01L01', null);
      const steps = await playThrough();
      expect(steps).toHaveLength(22);
      for (const step of steps)
        expect(step.plays, step.kind).toHaveLength(
          step.kind === 'intro' || step.kind === 'listen-image' ? 1 : 0,
        );
      // twenty-two steps, four recordings: the two cards and the two listening exercises
      expect([...played].sort()).toEqual([
        '01_salut.mp3',
        '01_salut.mp3',
        '02_pa.mp3',
        '02_pa.mp3',
      ]);
    });

    it('starts none after a wrong answer either, in any kind of exercise; a review that is listened to has its one', async () => {
      sound.set('on');
      await open('P01L01', null);
      const steps = await playThrough([
        'read-image',
        'image-word',
        'fits',
        'match',
        'missing-letter',
        'build-word',
        'write-word',
        'dialogue',
        'story',
      ]);
      expect(steps.length).toBeGreaterThan(22);
      for (const step of steps)
        expect(step.plays, `${step.kind} (${step.origin})`).toHaveLength(
          step.kind === 'intro' || step.kind === 'listen-image' ? 1 : 0,
        );
      const auto = steps.filter((s) => s.kind === 'intro' || s.kind === 'listen-image');
      expect(played).toHaveLength(auto.length);
    });

    it('does not play again when the same exercise is drawn again, whatever causes the redraw', async () => {
      sound.set('on');
      await open('P01L01', null);
      await until('listen-image');
      const before = played.length;
      expect(played.at(-1)).toMatch(/\.mp3$/u);
      for (let i = 0; i < 10; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
      // signals the exercise reads change: the interface language, Podi, the lesson covered and uncovered
      for (const lang of ['hu', 'ro', 'en']) {
        fixture.componentRef.setInput('lang', lang);
        await fixture.whenStable();
      }
      fixture.componentRef.setInput('podiStage', 3);
      fixture.componentRef.setInput('suspended', true);
      await fixture.whenStable();
      fixture.componentRef.setInput('suspended', false);
      await fixture.whenStable();
      // the recording ends, and the picture is chosen: still nothing more
      await end();
      await solve();
      expect(played).toHaveLength(before);
      expect(q('.cl-tray.is-ok')).not.toBeNull();
    });

    it('takes rapid taps on a listen button as one playback, and plays again only once that one has ended', async () => {
      sound.set('on');
      await open('P01L01', null);
      expect(kind()).toBe('intro');
      expect(played).toEqual(['01_salut.mp3']);
      // the card's own recording still sounds: taps change nothing
      for (let i = 0; i < 8; i++) await press('[data-action="course-listen"]');
      expect(played).toEqual(['01_salut.mp3']);
      expect(stops).toBe(0);
      await end();
      for (let i = 0; i < 8; i++) await press('[data-action="course-listen"]');
      expect(played).toEqual(['01_salut.mp3', '01_salut.mp3']);
      expect(stops).toBe(0);
    });

    it('offers the recording after an answer as a button, and plays it only when that is pressed', async () => {
      sound.set('on');
      await open('P01L01', null);
      await until('read-image');
      const before = played.length;
      await solve(true);
      expect(q('.cl-tray.is-retry')).not.toBeNull();
      expect(text('[data-course-answer]')).toContain(word(asked()));
      expect(played).toHaveLength(before);
      await press('.cl-tray [data-action="course-listen"]');
      expect(played).toHaveLength(before + 1);
    });

    it('stops what sounds when the learner goes on, and each step starts clean', async () => {
      sound.set('on');
      await open('P01L01', null);
      expect(q('[data-action="course-listen"]')?.getAttribute('data-state')).toBe('playing');
      await goOn(); // the second card, while the first one's recording still sounds
      expect(stops).toBe(1);
      expect(played).toEqual(['01_salut.mp3', '02_pa.mp3']);
    });

    it('stops what sounds when an answer is given, so that nothing is heard over it', async () => {
      sound.set('on');
      await open('P01L01', null);
      await until('listen-image');
      const before = stops;
      await solve();
      expect(stops).toBe(before + 1);
      expect(q('.cl-ear [data-action="course-listen"]')?.getAttribute('data-state')).toBe('idle');
    });

    it('stops what sounds when the lesson is closed, and when it is taken off the page', async () => {
      sound.set('on');
      await open('P01L01', null);
      await press('[data-action="course-close"]');
      expect(stops).toBe(1);
      expect(closed).toBe(1);
      // another visit: the lesson is removed (a route change) while a recording plays
      fixture.destroy();
      TestBed.resetTestingModule();
      await open('P01L01', null);
      expect(played).toEqual(['01_salut.mp3']);
      fixture.destroy();
      expect(stops).toBe(1);
    });

    it('stops what sounds as soon as the sound is switched off', async () => {
      sound.set('on');
      await open('P01L01', null);
      expect(q('[data-action="course-listen"]')?.getAttribute('data-state')).toBe('playing');
      sound.set('muted');
      await fixture.whenStable();
      expect(stops).toBe(1);
      expect(q('[data-action="course-listen"]')?.getAttribute('data-state')).toBe('off');
    });

    it('says once that the sound is off where a step begins with its recording, and plays nothing', async () => {
      await open('P01L01', null);
      expect(kind()).toBe('intro');
      expect(q('[data-course-sound-note]')).not.toBeNull();
      expect(q('[data-action="course-listen"]')?.getAttribute('data-state')).toBe('off');
      // hear → picture: the written word is offered in place of the recording that cannot be heard (D-012)
      await until('listen-image');
      expect(q('[data-action="course-show-word"]')).not.toBeNull();
      expect(q('[data-course-word]')).toBeNull();
      await press('[data-action="course-show-word"]');
      expect(text('[data-course-word]')).toBe(word(asked()));
      // an exercise that is read does not begin with a recording: no notice, and no attempt after the answer
      await until('read-image');
      expect(q('[data-course-sound-note]')).toBeNull();
      await solve();
      expect(q('[data-course-sound-note]')).toBeNull();
      expect(played).toEqual([]);
    });

    it('plays the card’s recording when the learner turns the sound on, then each card’s and each listening exercise’s by itself', async () => {
      await open('P01L01', null);
      await press('[data-action="course-sound-on"]');
      expect(played).toEqual(['01_salut.mp3']);
      expect(q('[data-course-sound-note]')).toBeNull();
      expect(q('[data-action="course-listen"]')?.getAttribute('data-state')).toBe('playing');
      await goOn();
      expect(played).toEqual(['01_salut.mp3', '02_pa.mp3']);
      await until('listen-image');
      // the listening exercise plays its recording by itself, and does not show the word
      expect(played).toHaveLength(3);
      expect(q('[data-course-word]')).toBeNull();
    });

    it('says honestly that a word has no recording, and never plays another in its place', async () => {
      sound.set('on');
      // the test pack's words have no recording among the app's
      await open('P90L02');
      expect(played).toEqual([]);
      expect(q('[data-action="course-listen"]')?.getAttribute('data-state')).toBe('missing');
      expect(text('[data-course-sound-note]')).toBe('There is no recording for this word yet.');
      expect(q('[data-action="course-sound-on"]')).toBeNull();
    });
  });

  describe('the counter (Phase 10.1): answers given out of twenty', () => {
    it('counts the twenty baseline answers and nothing else, whatever the lesson adds', async () => {
      await open('P01L01', null);
      const bar = q('[role="progressbar"]');
      expect(count()).toBe('0/20');
      expect(bar?.getAttribute('aria-valuemax')).toBe('20');
      const seen: { kind: string; origin: string; before: string; after: string }[] = [];
      const wrong = new Set(['image-word', 'fits', 'build-word', 'story']);
      for (let guard = 0; guard < 80 && kind() !== 'summary'; guard++) {
        const k = kind() ?? '',
          origin = q('.cl-stage')?.getAttribute('data-origin') ?? '',
          before = count();
        await solve(wrong.delete(k));
        seen.push({ kind: k, origin, before, after: count() });
        await goOn();
      }
      // mistakes added steps, and the second number never moved
      expect(seen.length).toBeGreaterThan(22);
      for (const step of seen) {
        expect(step.before, step.kind).toMatch(/^\d+\/20$/u);
        expect(step.after, step.kind).toMatch(/^\d+\/20$/u);
        const [from, to] = [step.before, step.after].map((c) => Number(c.split('/')[0]));
        // cards, speaking practice and reviews leave it where it was; an exercise adds its own answers
        const adds =
          step.origin !== 'plan' || step.kind === 'intro' || step.kind === 'pronounce'
            ? 0
            : step.kind === 'match' || step.kind === 'story'
              ? 2
              : 1;
        expect((to ?? 0) - (from ?? 0), `${step.kind} (${step.origin})`).toBe(adds);
      }
      expect(seen.some((s) => s.origin === 'review')).toBe(true);
      expect(count()).toBe('20/20');
      expect(bar?.getAttribute('aria-valuenow')).toBe('20');
      // wrong first answers are not made right by what came after
      expect(text('[data-course-first]')).toBe('16 of 20 answers right at the first try');
    });

    it('names what is not an answer with a label on the step, in place of a number', async () => {
      await open('P01L01', null);
      expect(text('[data-course-badge]')).toBe('New word');
      await until('read-image');
      expect(q('[data-course-badge]')).toBeNull();
      await solve(true);
      await goOn();
      for (let guard = 0; guard < 40 && !text('[data-course-badge]'); guard++) {
        await solve();
        await goOn();
      }
      expect(text('[data-course-badge]')).toBe('Practising again');
      await until('pronounce');
      expect(text('[data-course-badge]')).toBe('Speaking practice');
    });
  });

  describe('the speaking stage (Phase 10.1): required, never scored', () => {
    it('keeps the way on closed until the word was said aloud, when the browser cannot record', async () => {
      await open('P01L01', null);
      await until('pronounce');
      const before = count();
      expect(q('[data-course-exercise]')?.getAttribute('data-say')).toBe('aloud');
      expect(text('[data-say-note]')).toBe('This browser cannot record sound.');
      expect(q('[data-action="course-use-mic"]')).toBeNull();
      expect(disabled('[data-action="course-next"]')).toBe(true);
      expect(text('.cl-wait')).not.toBe('');
      await press('[data-action="course-said"]');
      expect(q('[data-say-thanks]')).not.toBeNull();
      expect(disabled('[data-action="course-next"]')).toBe(false);
      expect(q('.cl-wait')).toBeNull();
      // it is not an answer: nothing is counted and nothing is judged
      expect(count()).toBe(before);
      expect(q('.cl-tray.is-on')).toBeNull();
    });

    it('never leaves a learner stuck whose microphone is refused', async () => {
      mic = 'refused';
      await open('P01L01', null);
      await until('pronounce');
      expect(q('[data-course-exercise]')?.getAttribute('data-say')).toBe('idle');
      expect(disabled('[data-action="course-next"]')).toBe(true);
      await press('[data-action="course-rec-start"]');
      await fixture.whenStable();
      expect(q('[data-course-exercise]')?.getAttribute('data-say')).toBe('aloud');
      expect(text('[data-say-note]')).toBe('The microphone is not available just now.');
      await press('[data-action="course-said"]');
      expect(disabled('[data-action="course-next"]')).toBe(false);
    });

    it('records only when asked, plays the take through the lesson’s one voice, and deletes it with the step', async () => {
      mic = 'works';
      sound.set('on');
      const revoked: string[] = [];
      URL.revokeObjectURL = (url) => void revoked.push(url);
      await open('P01L01', null);
      await until('pronounce');
      await end();
      const before = played.length;
      // nothing plays and the microphone is not opened until the learner asks
      expect(micOpened).toBe(0);
      expect(text('#cl-mic-ask')).toContain('your browser asks');
      // the model, then the microphone: the model stops before the take begins
      await press('.cl-model [data-action="course-listen"]');
      expect(played).toHaveLength(before + 1);
      const stopsBefore = stops;
      await press('[data-action="course-rec-start"]');
      await fixture.whenStable();
      expect(stops).toBe(stopsBefore + 1);
      expect(micOpened).toBe(1);
      expect(q('[data-course-exercise]')?.getAttribute('data-say')).toBe('recording');
      expect(disabled('[data-action="course-next"]')).toBe(true);
      await press('[data-action="course-rec-stop"]');
      await fixture.whenStable();
      expect(micReleased).toBe(1);
      expect(q('[data-course-exercise]')?.getAttribute('data-say')).toBe('recorded');
      expect(disabled('[data-action="course-next"]')).toBe(false);
      // the take is the learner's to play, and it is one voice with the model: never both
      expect(played).toHaveLength(before + 1);
      await press('[data-action="course-take-play"]');
      expect(played.at(-1)).toBe('TAKE');
      expect(q('[data-action="course-take-play"]')?.getAttribute('aria-pressed')).toBe('true');
      const stopsNow = stops;
      await press('.cl-model [data-action="course-listen"]');
      expect(stops).toBe(stopsNow + 1);
      expect(q('[data-action="course-take-play"]')?.getAttribute('aria-pressed')).toBe('false');
      // going on stops the voice and deletes the take
      await goOn();
      expect(revoked).toEqual(['blob:test-take']);
      expect(kind()).not.toBe('pronounce');
    });

    it('releases the microphone when the learner leaves in the middle of a take', async () => {
      mic = 'works';
      await open('P01L01', null);
      await until('pronounce');
      await press('[data-action="course-rec-start"]');
      await fixture.whenStable();
      expect(micOpened).toBe(1);
      await press('[data-action="course-close"]');
      fixture.destroy();
      expect(micReleased).toBe(1);
    });
  });

  describe('the new kinds of exercise (test material)', () => {
    it('ties the pairs of a match and keeps them tied when a later pairing is wrong', async () => {
      await open('P90L03');
      await until('match');
      const ids = all('[data-card="word"]').map((c) => c.getAttribute('data-option') ?? '');
      const [first = '', second = ''] = ids;
      // both columns have the same number of cards, one row each
      expect(all('[data-card="picture"]')).toHaveLength(ids.length);
      await press(`[data-card="word"][data-option="${first}"]`);
      expect(q(`[data-card="word"][data-option="${first}"]`)?.getAttribute('aria-pressed')).toBe(
        'true',
      );
      await press(`[data-card="picture"][data-option="${first}"]`);
      expect(all('.cl-thread')).toHaveLength(1);
      expect(all('.cl-card.is-tied')).toHaveLength(2);
      expect(text(`[data-card="word"][data-option="${first}"] .cl-pairno`)).toBe('1');
      // a wrong pairing with the pair that is made: nothing is undone, and the made pair cannot be taken apart
      await press(`[data-card="word"][data-option="${second}"]`);
      await press(`[data-card="picture"][data-option="${first}"]`);
      expect(all('.cl-thread')).toHaveLength(1);
      expect(all('.cl-card.is-tied')).toHaveLength(2);
      expect(disabled(`[data-card="picture"][data-option="${first}"]`)).toBe(true);
      expect(disabled('[data-action="course-next"]')).toBe(true);
      await press(`[data-card="picture"][data-option="${second}"]`);
      expect(all('.cl-thread')).toHaveLength(2);
      expect(q('.cl-tray.is-ok')).not.toBeNull();
      expect(disabled('[data-action="course-next"]')).toBe(false);
    });

    it('builds a word with a letter twice: each tile is its own, and the order can be changed before the check', async () => {
      await open('P90L03');
      for (let guard = 0; guard < 60 && !(kind() === 'build-word' && asked() === MOTHER); guard++) {
        await solve();
        await goOn();
      }
      expect(asked()).toBe(MOTHER); // "Mama": the same letter at two places
      const rack = () =>
        all('.cl-rack [data-tile]').map(
          (t) =>
            `${t.getAttribute('data-letter') ?? ''}${(t as HTMLButtonElement).disabled ? '-' : ''}`,
        );
      expect(
        rack()
          .map((t) => t.toLowerCase())
          .sort(),
      ).toEqual(['a', 'a', 'm', 'm']);
      expect(disabled('[data-action="course-check"]')).toBe(true);
      // one "a" is placed: the other is still there to place
      await press('.cl-rack [data-letter="a"]:not([disabled])');
      expect(rack().filter((t) => t === 'a')).toHaveLength(1);
      expect(rack().filter((t) => t === 'a-')).toHaveLength(1);
      // it is taken back, and the word is built in order
      await press('.cl-tile.is-placed');
      expect(rack().filter((t) => t.endsWith('-'))).toHaveLength(0);
      for (const letter of ['M', 'a', 'm', 'a'])
        await press(`.cl-rack [data-letter="${letter}"]:not([disabled])`);
      expect(disabled('[data-action="course-check"]')).toBe(false);
      await press('[data-action="course-check"]');
      expect(q('.cl-tray.is-ok')).not.toBeNull();
      expect(text('[data-course-answer]')).toContain('Mama');
      expect(q('[data-action="course-check"]')).toBeNull();
      expect(disabled('[data-action="course-next"]')).toBe(false);
    });

    it('asks whether an expression fits a situation, and shows what is said there either way', async () => {
      await open('P90L03');
      await until('fits');
      const fits = q('[data-course-exercise]')?.getAttribute('data-fits') === 'yes';
      // the expression is in the picture's speech bubble, for a screen reader too
      expect(q('.cl-scene')?.getAttribute('aria-label')).toContain(word(asked()));
      await press(`[data-option="${fits ? 'no' : 'yes'}"]`);
      expect(q('.cl-tray.is-retry')).not.toBeNull();
      expect(q('[data-course-answer]')).not.toBeNull();
      expect(disabled('[data-option="yes"]')).toBe(true);
      expect(disabled('[data-action="course-next"]')).toBe(false);
    });

    it('tells a story in two pictures, one answer for each, in their order', async () => {
      await open('P90L03');
      await until('story');
      const before = Number(count().split('/')[0]);
      expect(all('.cl-panel')).toHaveLength(2);
      expect(all('.cl-panel.is-now')).toHaveLength(1);
      expect(q('.cl-panel')?.classList.contains('is-now')).toBe(true);
      await solve();
      expect(Number(count().split('/')[0])).toBe(before + 2);
      expect(all('.cl-panel.is-now')).toHaveLength(0);
      expect(disabled('[data-action="course-next"]')).toBe(false);
    });
  });

  describe('the sentence exercises (test material)', () => {
    it('asks for the word missing from a sentence, and fills it in once it is chosen', async () => {
      await open('P90L02');
      await goOn();
      await goOn();
      expect(kind()).toBe('missing-word');
      expect(text('.q-ask')).toBe('Which word is missing from the sentence?');
      // the sentence is in the language taught, with a gap that a screen reader hears as one
      expect(q('[data-course-sentence]')?.getAttribute('lang')).toBe('ro');
      expect(text('[data-course-sentence]')).toContain('Aici este o');
      expect(q('.cl-slot.is-gap')).not.toBeNull();
      expect(q('.cl-slot.is-gap .sr-only')?.textContent).not.toBe('');
      expect(disabled('[data-action="course-next"]')).toBe(true);
      // both words of the lesson are offered, as words
      expect(
        all('.cl-wordopt')
          .map((o) => o.getAttribute('data-option'))
          .sort(),
      ).toEqual([HOUSE, SCHOOL].sort());
      await press(`.cl-wordopt[data-option="${HOUSE}"]`);
      expect(q('.cl-slot.is-gap')).toBeNull();
      expect(text('.cl-slot')).toBe('Casă');
      expect(q('.cl-tray')?.classList.contains('is-ok')).toBe(true);
      expect(disabled('[data-action="course-next"]')).toBe(false);
    });

    it('asks to replace a word by the picture’s: the old word is shown, then the new one', async () => {
      await open('P90L02');
      await goOn();
      await goOn();
      await press(`.cl-wordopt[data-option="${HOUSE}"]`);
      await goOn();
      expect(kind()).toBe('substitute');
      // the sentence starts with the word to replace, marked as the one that goes
      expect(text('.cl-slot.is-old')).toBe('Casă');
      expect(q('.cl-prompt .cl-scene')).not.toBeNull();
      // a wrong choice is told, the right word is shown, and only the first answer counts
      await press(`.cl-wordopt[data-option="${HOUSE}"]`);
      expect(q('.cl-tray')?.classList.contains('is-retry')).toBe(true);
      expect(text('.cl-slot')).toBe('Școală');
      expect(q('.cl-slot.is-old')).toBeNull();
      expect(q(`.cl-wordopt[data-option="${SCHOOL}"]`)?.classList.contains('is-correct')).toBe(
        true,
      );
      expect(disabled(`.cl-wordopt[data-option="${SCHOOL}"]`)).toBe(true);
    });
  });

  describe('lessons 2 and 3 of Greetings (D-064): earlier words come back, expressions are laid out in words', () => {
    const BUNA = 'P01L02T01',
      LA_REVEDERE = 'P01L02T02',
      NOAPTE_BUNA = 'P01L03T02';
    /** Plays on until the step of `wanted` about `term` is shown. */
    async function untilAbout(wanted: string, term: string) {
      for (let guard = 0; guard < 80 && !(kind() === wanted && asked() === term); guard++) {
        await solve();
        await goOn();
      }
      expect([kind(), asked()]).toEqual([wanted, term]);
    }

    it('asks what was learnt before first, under its own label and outside the counter, then greets on the first card', async () => {
      await open('P01L03', null);
      const seen: string[] = [];
      for (let i = 0; i < 4; i++) {
        expect(kind()).not.toBe('intro');
        expect(text('[data-course-badge]')).toBe('Do you remember?');
        expect(q('[data-course-badge]')?.getAttribute('data-chip')).toBe('recall');
        expect(q('[data-course-podi-line]')).toBeNull();
        seen.push(asked());
        await solve();
        expect(count()).toBe('0/20');
        await goOn();
      }
      expect(seen.sort()).toEqual(['P01L01T01', 'P01L01T02', BUNA, LA_REVEDERE]);
      // the lesson's welcome stands on its first card, which is no longer its first step
      expect(kind()).toBe('intro');
      expect(text('[data-course-badge]')).toBe('New word');
      expect(text('[data-course-podi-line]')).toContain('today we learn 2 new expressions');
      await goOn();
      expect(kind()).toBe('intro');
      expect(q('[data-course-podi-line]')).toBeNull();
      // the lesson's own questions carry no label, and they move the counter
      await goOn();
      expect(q('[data-course-badge]')).toBeNull();
      await solve();
      expect(count()).toBe('1/20');
    });

    it('does not count a missed earlier word against the score, and practises it again', async () => {
      await open('P01L02', null);
      await solve(true);
      await goOn();
      let again = 0;
      for (let guard = 0; guard < 80 && kind() !== 'summary'; guard++) {
        if (text('[data-course-badge]') === 'Practising again') again++;
        await solve();
        await goOn();
      }
      expect(again).toBeGreaterThan(0);
      expect(count()).toBe('20/20');
      expect(text('[data-course-first]')).toContain('20');
      expect(text('[data-course-score]')).toBe('100%');
    });

    it('builds an expression from its words, with words left over, and tells a wrong order', async () => {
      await open('P01L02', null);
      await untilAbout('build-word', LA_REVEDERE);
      expect(text('h1.q-ask')).toBe('Put the words in order!');
      const rack = () =>
        all('.cl-rack [data-tile]').map((t) => t.getAttribute('data-letter') ?? '');
      expect(rack().sort()).toEqual(['Bună', 'La', 'Pa', 'revedere']);
      expect(q('.cl-keys.is-words')).not.toBeNull();
      for (const tile of ['revedere', 'La'])
        await press(`.cl-rack [data-letter="${tile}"]:not([disabled])`);
      await press('[data-action="course-check"]');
      expect(q('.cl-tray.is-retry')).not.toBeNull();
      while (q('.cl-tile.is-placed')) await press('.cl-tile.is-placed');
      for (const tile of ['La', 'revedere'])
        await press(`.cl-rack [data-letter="${tile}"]:not([disabled])`);
      await press('[data-action="course-check"]');
      expect(q('.cl-tray.is-ok')).not.toBeNull();
      expect(text('[data-course-answer]')).toContain('La revedere');
    });

    it('still builds a single word of the same lesson from its letters', async () => {
      await open('P01L02', null);
      const rack = () =>
        all('.cl-rack [data-tile]').map((t) => t.getAttribute('data-letter') ?? '');
      await untilAbout('build-word', BUNA);
      expect(text('h1.q-ask')).toBe('Put the letters in order!');
      expect(q('.cl-keys.is-words')).toBeNull();
      expect(rack().sort()).toEqual(['B', 'a', 'n', 'u', 'ă'].sort());
    });

    it('lays the letters of an expression out word by word, with one place empty', async () => {
      await open('P01L03', null);
      await untilAbout('missing-letter', NOAPTE_BUNA);
      const words = all('.cl-tiles-word').map((w) =>
        [...w.querySelectorAll('.cl-tile')]
          .map((t) => (t.classList.contains('is-gap') ? '_' : t.textContent.trim()))
          .join(''),
      );
      expect(words).toEqual(['N_apte', 'bună']);
      expect(all('.cl-tile.is-gap')).toHaveLength(1);
      await solve();
      expect(q('.cl-tray.is-ok')).not.toBeNull();
    });
  });

  describe('the end of a lesson', () => {
    /** Plays the sentence lesson to its summary: the first sentence right, the second as told. */
    async function play(second: string) {
      await open('P90L02');
      await goOn();
      await goOn();
      await press(`.cl-wordopt[data-option="${HOUSE}"]`);
      await goOn();
      await press(`.cl-wordopt[data-option="${second}"]`);
      await goOn();
      // a missed word comes back before the lesson ends: answered right from then on
      for (let guard = 0; guard < 20 && kind() !== 'summary'; guard++) {
        await solve();
        await goOn();
      }
      expect(kind()).toBe('summary');
    }

    it('shows the score of first answers, and reports the lesson once however often the button is pressed', async () => {
      await play(SCHOOL);
      expect(text('[data-course-score]')).toBe('100%');
      expect(text('[data-course-first]')).toBe('2 of 2 answers right at the first try');
      expect(element.querySelectorAll('[data-course-summary] [data-term]')).toHaveLength(2);
      await press('[data-action="course-finish"]');
      await press('[data-action="course-finish"]');
      expect(finished).toEqual([{ first: 2, total: 2 }]);
      expect(closed).toBe(0);
    });

    it('counts a missed answer against the score, whatever the review brings back', async () => {
      await play(HOUSE);
      expect(text('[data-course-score]')).toBe('50%');
      expect(text('[data-course-first]')).toBe('1 of 2 answers right at the first try');
      await press('[data-action="course-finish"]');
      expect(finished).toEqual([{ first: 1, total: 2 }]);
    });

    it('starts the lesson over from its summary, without reporting it', async () => {
      await play(SCHOOL);
      await press('[data-action="course-again"]');
      expect(kind()).toBe('intro');
      expect(finished).toEqual([]);
      expect(count()).toBe('0/2');
    });

    it('gives each exercise its first hearing again when the lesson is started over', async () => {
      sound.set('on');
      await open('P01L01', null);
      expect(played).toEqual(['01_salut.mp3']);
      await goOn();
      await press('[data-action="course-close"]');
      // started over from its first card: the card is heard again, once
      fixture.destroy();
      TestBed.resetTestingModule();
      await open('P01L01', null);
      expect(played).toEqual(['01_salut.mp3']);
    });
  });

  describe('a lesson that cannot be played', () => {
    it('refuses a pack the validator has a note about, says so, and leads back to the map', async () => {
      const broken: CoursePack = {
        ...FIXTURE_PACK,
        terms: FIXTURE_PACK.terms.map((t) => ({ ...t, text: { ...t.text, hu: 'Ház' } })),
      };
      await open('P90L01', broken);
      expect(q('.cl-stage')).toBeNull();
      expect(text('[role="alert"] .panel-text')).toBe('This lesson cannot be opened just now.');
      await press('[data-action="course-back"]');
      expect(closed).toBe(1);
      expect(finished).toEqual([]);
    });

    it('says the same for a lesson that does not exist', async () => {
      await open('P90L09');
      expect(q('[role="alert"]')).not.toBeNull();
    });
  });

  describe('the interface language', () => {
    it('changes the instructions and never the words taught or their meanings', async () => {
      await open('P90L02', FIXTURE_PACK, 'hu');
      expect(text('.q-ask')).toContain('Így mondják románul.');
      expect(text('[data-course-word]')).toBe('Casă');
      expect(q('[data-course-word]')?.getAttribute('lang')).toBe('ro');
      expect(text('.cl-meaning [lang="hu"]')).toBe('Ház');
      fixture.componentRef.setInput('lang', 'ro');
      await fixture.whenStable();
      expect(text('.q-ask')).toContain('Așa se spune');
      expect(text('[data-course-word]')).toBe('Casă');
      expect(text('.cl-meaning [lang="hu"]')).toBe('Ház');
      // the dialog is named in the interface's language, with the words marked as Romanian
      expect(text('#cl-name')).toBe('Lecție: Casă · Școală');
      expect(q('#cl-name [lang]')?.getAttribute('lang')).toBe('ro');
    });
  });
});
