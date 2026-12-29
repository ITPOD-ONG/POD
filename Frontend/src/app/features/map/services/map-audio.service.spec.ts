import { TestBed } from '@angular/core/testing';
import { AUDIO_OPTIN_KEY } from '../../../core/domain/map/audio';
import { question } from '../../../core/domain/map/lesson-session';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { installFakeAudio, removeFakeAudio } from '../audio/testing';
import { MapAudioService } from './map-audio.service';
import { MapStore } from './map-store.service';
import type { ProgressDocument } from '../../../core/domain/saved-progress';
import { DEMO_MAP_SAVE, mapVisit } from './testing';

/** The service of a map visit, with a fake Web Audio on the window. */
function make(saved?: ProgressDocument) {
  const counts = installFakeAudio(window);
  const visit = mapVisit({ world: 'ro0' }, saved ? { saved } : {});
  TestBed.configureTestingModule({ providers: [MapStore, MapAudioService] });
  return {
    audio: TestBed.inject(MapAudioService),
    store: TestBed.inject(MapStore),
    counts,
    lessons: visit.lessons,
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('MapAudioService', () => {
  let button: HTMLButtonElement;

  beforeEach(() => {
    localStorage.clear();
    button = document.createElement('button');
    document.body.append(button);
  });
  afterEach(() => {
    button.remove();
    TestBed.resetTestingModule();
    removeFakeAudio(window);
  });

  it('shows off, on and muted, and the sheet reads the settings and what plays', async () => {
    const { audio } = make();
    expect(audio.state()).toBe('off');
    expect(audio.sheet().on).toBe(false);
    audio.updateScape({ phase: 'night', season: 'summer', condition: 'sunny', region: 'river' });
    const drawn = vi.fn();
    audio.turnOn(drawn);
    expect(audio.state()).toBe('on');
    await flush();
    expect(drawn).toHaveBeenCalledOnce();
    const sheet = audio.sheet();
    expect(sheet.on).toBe(true);
    expect(sheet.channels).toEqual(['music', 'ambience', 'effects', 'voice']);
    expect(sheet.scape?.profile).toBe('night');
    expect(sheet.sounds).toEqual(['wind', 'water', 'crickets', 'owl']);
    expect(audio.toggleMute()).toBe(true);
    expect(audio.state()).toBe('muted');
    expect(audio.turnOff()).toBe(true);
    expect(audio.state()).toBe('off');
  });

  it('reports the sound settings to the store, which saves them with the account', async () => {
    const { audio, store } = make();
    const reported: unknown[] = [];
    const sound = () => reported.at(-1);
    const report = store.reportSound.bind(store);
    vi.spyOn(store, 'reportSound').mockImplementation((s) => {
      reported.push(s);
      report(s);
    });
    audio.turnOn(() => undefined);
    await flush();
    expect(sound()).toMatchObject({ on: true, muted: false });
    audio.toggleMute();
    audio.setVolume('music', 0.2);
    expect(sound()).toMatchObject({ on: true, muted: true, volumes: { music: 0.2 } });
    audio.turnOff();
    expect(sound()).toMatchObject({ on: false, muted: true });
  });

  it('takes over the account’s sound settings, and starts sound only at the learner’s first click', async () => {
    const account = {
      on: true,
      muted: true,
      volumes: { music: 0.1, ambience: 0.2, effects: 0.3, voice: 0.4 },
    };
    const { audio, lessons } = make({ ...DEMO_MAP_SAVE, settings: { sound: account } });
    lessons.next(MAP_LESSONS);
    TestBed.tick();
    // The account has sound on: it is marked as turned on, but nothing plays before a click.
    expect(localStorage.getItem(AUDIO_OPTIN_KEY)).toBe('1');
    expect(audio.state()).toBe('off');
    expect(audio.sheet().settings).toEqual({ muted: true, volumes: account.volumes });
    button.click();
    await flush();
    expect(audio.state()).toBe('muted');
  });

  it('turns sound off on a device where it was on, when the account has it off', () => {
    localStorage.setItem(AUDIO_OPTIN_KEY, '1');
    const account = {
      on: false,
      muted: false,
      volumes: { music: 0.45, ambience: 0.55, effects: 0.65, voice: 1 },
    };
    const { lessons } = make({ ...DEMO_MAP_SAVE, settings: { sound: account } });
    lessons.next(MAP_LESSONS);
    TestBed.tick();
    expect(localStorage.getItem(AUDIO_OPTIN_KEY)).toBeNull();
  });

  it('follows the cinematic into the town and back', () => {
    const { audio } = make();
    audio.updateScape({ phase: 'day', season: 'summer', condition: 'sunny', region: 'village' });
    audio.turnOn(() => undefined);
    expect(audio.cinematic(false)).toBe(true);
    audio.cinematicRegion('town');
    expect(audio.sheet().scape?.region).toBe('town');
    audio.endCinematic(false);
    expect(audio.sheet().scape?.region).toBe('village');
  });

  it('taps for a pressed button once sound is on, but not for a chest, nor when off', async () => {
    const { audio, counts } = make();
    button.click();
    await flush();
    expect(counts.contexts).toBe(0);
    audio.turnOn(() => undefined);
    const before = counts.oscillators;
    button.click();
    await flush();
    expect(counts.oscillators).toBe(before + 1);
    await new Promise((resolve) => setTimeout(resolve, 100));
    button.dataset['action'] = 'spot';
    button.click();
    await flush();
    expect(counts.oscillators).toBe(before + 1);
  });

  it("resumes a returning learner's sound on the first click, and says which click it was", () => {
    localStorage.setItem(AUDIO_OPTIN_KEY, '1');
    const { audio } = make();
    expect(audio.state()).toBe('off');
    const clicks: Event[] = [];
    button.addEventListener('click', (e) => clicks.push(e));
    button.click();
    expect(audio.state()).toBe('on');
    button.click();
    expect(clicks.map((e) => audio.resumedBy(e))).toEqual([true, false]);
  });

  it('plays the answer sound instead of a tap when a click checks an answer', async () => {
    const { audio, counts, lessons } = make();
    const store = TestBed.inject(MapStore);
    lessons.next(MAP_LESSONS);
    expect(store.startLesson('l4')).toBe(true);
    const s = store.session();
    if (!s) throw new Error('no lesson');
    const q = question(s);
    const wrong = q.type === 'choice' ? (q.options.find((o) => o !== q.answer) ?? '') : 'x';
    audio.turnOn(() => undefined);
    const answer = (v: string) => {
      button.addEventListener(
        'click',
        () => {
          if (q.type === 'choice') store.pickOption(v);
          else store.typeAnswer(v);
          store.checkAnswer();
        },
        { once: true },
      );
      button.click();
    };
    // a miss: the gentle two-note retry (two tones, no tap)
    let before = counts.oscillators;
    answer(wrong);
    await flush();
    expect(store.session()?.fb).toBe('retry');
    expect(counts.oscillators - before).toBe(2);
    // the same click again with nothing changed: only a tap
    await new Promise((resolve) => setTimeout(resolve, 100));
    before = counts.oscillators;
    button.click();
    await flush();
    expect(counts.oscillators - before).toBe(1);
    // right at the second attempt: the two-note correct sound
    before = counts.oscillators;
    answer(q.answer);
    await flush();
    expect(store.session()?.fb).toBe('ok');
    expect(counts.oscillators - before).toBe(2);
  });

  describe('a lesson’s recordings (D-061)', () => {
    /** A stand-in for the page's audio element: it records what it was asked, and the test ends or fails it. */
    class FakeClip extends EventTarget {
      static made: FakeClip[] = [];
      static fail = false;
      preload = '';
      src = '';
      paused = false;
      constructor() {
        super();
        FakeClip.made.push(this);
      }
      play(): Promise<void> {
        return FakeClip.fail ? Promise.reject(new Error('blocked')) : Promise.resolve();
      }
      pause(): void {
        this.paused = true;
      }
      removeAttribute(): void {
        this.src = '';
      }
      end(): void {
        this.dispatchEvent(new Event('ended'));
      }
    }
    const SALUT = 'assets/P01_Saluturile/Lectia_01/01_salut.mp3',
      PA = 'assets/P01_Saluturile/Lectia_01/02_pa.mp3';
    const win = window as unknown as { Audio?: unknown };
    let page: unknown;
    const soon = (ms = 320) => new Promise((resolve) => setTimeout(resolve, ms));
    const on = async () => {
      const made = make();
      made.audio.turnOn(() => undefined);
      await flush();
      return made.audio;
    };

    beforeEach(() => {
      page = win.Audio;
      win.Audio = FakeClip;
      FakeClip.made = [];
      FakeClip.fail = false;
    });
    afterEach(() => {
      win.Audio = page;
    });

    it('plays nothing while sound is off, and says so', () => {
      const { audio } = make();
      const ended = vi.fn();
      expect(audio.voiceState()).toBe('off');
      expect(audio.lessonSay(SALUT, ended)).toBe('off');
      expect(FakeClip.made).toEqual([]);
      expect(ended).not.toHaveBeenCalled();
    });

    it('plays the recording from the app’s own address, and reports once that it played to its end', async () => {
      const audio = await on();
      const ended = vi.fn();
      expect(audio.voiceState()).toBe('on');
      expect(audio.lessonSay(SALUT, ended)).toBe('playing');
      await flush();
      expect(FakeClip.made.map((c) => c.src)).toEqual([new URL(SALUT, location.href).href]);
      await soon();
      expect(ended).not.toHaveBeenCalled(); // still playing
      FakeClip.made[0]?.end();
      await soon();
      expect(ended.mock.calls).toEqual([[true]]);
    });

    it('stops the recording that plays before another starts: two never sound together', async () => {
      const audio = await on();
      const first = vi.fn(),
        second = vi.fn();
      audio.lessonSay(SALUT, first);
      await flush();
      audio.lessonSay(PA, second);
      await flush();
      expect(FakeClip.made.map((c) => c.paused)).toEqual([true, false]);
      FakeClip.made[1]?.end();
      await soon();
      expect(first).not.toHaveBeenCalled();
      expect(second.mock.calls).toEqual([[true]]);
    });

    it('stops with the exercise, and a stopped recording reports nothing', async () => {
      const audio = await on();
      const ended = vi.fn();
      audio.lessonSay(SALUT, ended);
      await flush();
      audio.stopLessonVoice();
      expect(FakeClip.made[0]?.paused).toBe(true);
      await soon();
      expect(ended).not.toHaveBeenCalled();
    });

    it('reports a recording the browser would not play as not played', async () => {
      const audio = await on();
      FakeClip.fail = true;
      const ended = vi.fn();
      expect(audio.lessonSay(SALUT, ended)).toBe('playing');
      await flush();
      expect(ended.mock.calls).toEqual([[false]]);
    });

    it('plays nothing while muted or with the voice turned down to nothing', async () => {
      const audio = await on();
      audio.toggleMute();
      expect(audio.voiceState()).toBe('muted');
      expect(audio.lessonSay(SALUT, vi.fn())).toBe('off');
      audio.toggleMute();
      audio.setVolume('voice', 0);
      expect(audio.voiceState()).toBe('silent');
      expect(audio.lessonSay(SALUT, vi.fn())).toBe('off');
      expect(FakeClip.made).toEqual([]);
    });

    it('turns the sound on at the learner’s request: starts it, lifts mute, gives the voice its volume back', async () => {
      const { audio } = make();
      const then = vi.fn();
      audio.enableVoice(then);
      await flush();
      expect(then).toHaveBeenCalledOnce();
      expect(audio.voiceState()).toBe('on');
      audio.toggleMute();
      audio.setVolume('voice', 0);
      audio.enableVoice(then);
      expect(then).toHaveBeenCalledTimes(2);
      expect(audio.voiceState()).toBe('on');
      expect(audio.sheet().settings.muted).toBe(false);
      // the other channels stay as the learner set them
      audio.setVolume('music', 0.2);
      audio.enableVoice(then);
      expect(audio.sheet().settings.volumes.music).toBe(0.2);
    });
  });
});
