import { TestBed } from '@angular/core/testing';
import { AUDIO_OPTIN_KEY } from '../../../core/domain/map/audio';
import { question } from '../../../core/domain/map/lesson-session';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { installFakeAudio, removeFakeAudio } from '../audio/testing';
import { CAPTION_MS, MapAudioService, uiSound } from './map-audio.service';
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

  it('shows off and on, and the sheet reads the settings and what plays', async () => {
    const { audio } = make();
    expect(audio.state()).toBe('off');
    expect(audio.sheet().on).toBe(false);
    audio.updateScape({ phase: 'night', season: 'summer', condition: 'sunny', region: 'river' });
    const drawn = vi.fn();
    audio.switchSound(drawn);
    expect(audio.state()).toBe('on');
    await flush();
    expect(drawn).toHaveBeenCalledOnce();
    const sheet = audio.sheet();
    expect(sheet.on).toBe(true);
    expect(sheet.channels).toEqual(['music', 'ambience', 'effects', 'voice']);
    expect(sheet.scape?.profile).toBe('night');
    expect(sheet.sounds).toEqual(['wind', 'water', 'crickets', 'owl']);
    // The one switch again (D-067): the sound is turned off, and the sheet is drawn again.
    audio.switchSound(drawn);
    expect(audio.state()).toBe('off');
    expect(drawn).toHaveBeenCalledTimes(2);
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
    audio.switchSound(() => undefined);
    await flush();
    expect(sound()).toMatchObject({ on: true, muted: false });
    audio.setVolume('music', 0.2);
    expect(sound()).toMatchObject({ on: true, muted: false, volumes: { music: 0.2 } });
    audio.switchSound(() => undefined);
    expect(sound()).toMatchObject({ on: false, muted: false });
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
    // A mute saved before the one switch existed (D-067): the switch, shown as off, ends it and the sound is heard.
    const drawn = vi.fn();
    audio.switchSound(drawn);
    expect(audio.state()).toBe('on');
    expect(audio.sheet().settings.muted).toBe(false);
    expect(drawn).toHaveBeenCalledOnce();
  });

  it('turns sound on unmuted when the device held a mute and the sound was off', async () => {
    const account = {
      on: false,
      muted: true,
      volumes: { music: 0.1, ambience: 0.2, effects: 0.3, voice: 0.4 },
    };
    const { audio, lessons } = make({ ...DEMO_MAP_SAVE, settings: { sound: account } });
    lessons.next(MAP_LESSONS);
    TestBed.tick();
    expect(audio.state()).toBe('off');
    audio.switchSound(() => undefined);
    await flush();
    expect(audio.state()).toBe('on');
    expect(audio.sheet().settings.muted).toBe(false);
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
    audio.switchSound(() => undefined);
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
    audio.switchSound(() => undefined);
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

  it('tells what a press did, in the sounds of the interface (D-074)', () => {
    const press = (html: string, state: Partial<Parameters<typeof uiSound>[0]> = {}) => {
      const host = document.createElement('div');
      host.innerHTML = html;
      const el = host.querySelector('button') as Element;
      return uiSound({ el, checked: null, wasOpen: false, isOpen: false, ...state });
    };
    // Any control ticks; the two bars, a sheet's tabs and a choice of one of several pop.
    expect(press('<button>Go</button>')).toBe('sfx.ui.tap');
    expect(press('<button class="nav-item">Learn</button>')).toBe('sfx.ui.tab');
    expect(press('<button class="w-social-item">Chat</button>')).toBe('sfx.ui.tab');
    expect(press('<div class="seg"><button aria-pressed="false">Off</button></div>')).toBe(
      'sfx.ui.tab',
    );
    // A sheet, a dialog or a lesson that opens rises, and one that closes falls, whichever control did it.
    expect(press('<button>Open</button>', { isOpen: true })).toBe('sfx.ui.open');
    expect(press('<button class="nav-item">Learn</button>', { wasOpen: true })).toBe(
      'sfx.ui.close',
    );
    expect(press('<button>Next</button>', { wasOpen: true, isOpen: true })).toBe('sfx.ui.tap');
    // A switch says which way it went: it was off, so it turns on.
    expect(press('<button role="switch"></button>', { checked: 'false' })).toBe('sfx.ui.on');
    expect(press('<button role="switch"></button>', { checked: 'true' })).toBe('sfx.ui.off');
    // What does not answer yet knocks, and opens nothing; a disabled control is silent.
    expect(press('<button aria-disabled="true">Join</button>')).toBe('sfx.ui.locked');
    expect(press('<button class="cp cp-locked"></button>', { isOpen: true })).toBe('sfx.ui.locked');
    expect(press('<button disabled>Go</button>')).toBeNull();
  });

  it('plays the sound of what the press did: a tab, a sheet that opens and closes', async () => {
    const { audio, store } = make();
    audio.switchSound(() => undefined);
    const sfx = vi.spyOn(audio, 'sfx');
    button.className = 'nav-item';
    button.click();
    await flush();
    button.className = '';
    button.addEventListener(
      'click',
      () => {
        store.openAudio('sound-btn');
      },
      { once: true },
    );
    button.click();
    await flush();
    button.addEventListener('click', () => store.closeOverlay(), { once: true });
    button.click();
    await flush();
    expect(sfx.mock.calls.map(([id]) => id)).toEqual(['sfx.ui.tab', 'sfx.ui.open', 'sfx.ui.close']);
  });

  describe('the sound-free mode (D-073)', () => {
    it('plays nothing and shows what a sound says as a caption, for a while', () => {
      vi.useFakeTimers();
      try {
        const { audio, store, counts } = make();
        store.setAccess('soundFree');
        audio.sfx('sfx.answer.correct');
        expect(audio.caption()?.key).toBe('correct');
        expect(counts.contexts).toBe(0);
        // A sound of a movement that is seen has no caption, and leaves the one on the screen.
        audio.sfx('sfx.ui.tap');
        expect(audio.caption()?.key).toBe('correct');
        // A later sound replaces it, at its moment.
        audio.sfx('sfx.achievement', { at: 1.15 });
        vi.advanceTimersByTime(1100);
        expect(audio.caption()?.key).toBe('correct');
        vi.advanceTimersByTime(100);
        expect(audio.caption()?.key).toBe('reward');
        vi.advanceTimersByTime(CAPTION_MS);
        expect(audio.caption()).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('shows no caption while the mode is off, and clears them when it is turned off', () => {
      const { audio, store } = make();
      audio.sfx('sfx.answer.correct');
      expect(audio.caption()).toBeNull();
      store.setAccess('soundFree');
      audio.sfx('sfx.plank');
      expect(audio.caption()?.key).toBe('plank');
      store.setAccess('soundFree');
      TestBed.tick();
      expect(audio.caption()).toBeNull();
    });

    it('turns off the sound that is on, and does not resume a returning learner’s sound', async () => {
      const { audio, store } = make();
      audio.switchSound(() => undefined);
      await flush();
      expect(audio.state()).toBe('on');
      store.setAccess('soundFree');
      TestBed.tick();
      expect(audio.state()).toBe('off');
      expect(localStorage.getItem(AUDIO_OPTIN_KEY)).toBeNull();
      // A mark left by another tab or the account does not bring the sound back at the next click.
      localStorage.setItem(AUDIO_OPTIN_KEY, '1');
      button.click();
      expect(audio.state()).toBe('off');
      expect(audio.resumedBy(new Event('click'))).toBe(false);
    });

    it('ends when the learner turns the sounds on', async () => {
      const { audio, store } = make();
      store.setAccess('soundFree');
      TestBed.tick();
      audio.switchSound(() => undefined);
      await flush();
      expect(store.access().soundFree).toBe(false);
      expect(audio.state()).toBe('on');
    });

    it('captions the lesson’s answer when a click checks it, and the scene’s sounds', async () => {
      const { audio, store, lessons } = make();
      store.setAccess('soundFree');
      lessons.next(MAP_LESSONS);
      expect(store.startLesson('l4')).toBe(true);
      const s = store.session();
      if (!s) throw new Error('no lesson');
      const q = question(s);
      const wrong = q.type === 'choice' ? (q.options.find((o) => o !== q.answer) ?? '') : 'x';
      button.addEventListener(
        'click',
        () => {
          if (q.type === 'choice') store.pickOption(wrong);
          else store.typeAnswer(wrong);
          store.checkAnswer();
        },
        { once: true },
      );
      button.click();
      await flush();
      expect(audio.caption()?.key).toBe('retry');
      // The roleplay's scene reports its sounds as if sound were on, and each is shown.
      const scene = audio.roleplayAudio();
      expect(scene?.active()).toBe(true);
      scene?.sfx('sfx.rp.door.open', {});
      expect(audio.caption()?.key).toBe('doorOpen');
      scene?.sfx('sfx.rp.pick', {});
      expect(audio.caption()?.key).toBe('doorOpen');
    });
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
    audio.switchSound(() => undefined);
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
      made.audio.switchSound(() => undefined);
      await flush();
      return made.audio;
    };
    /** Sound running but muted: a mute saved with the account before the one switch existed (D-067). */
    const muted = async () => {
      const made = make({
        ...DEMO_MAP_SAVE,
        settings: {
          sound: {
            on: true,
            muted: true,
            volumes: { music: 0.5, ambience: 0.5, effects: 0.5, voice: 0.5 },
          },
        },
      });
      made.lessons.next(MAP_LESSONS);
      TestBed.tick();
      button.click();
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
      const audio = await muted();
      expect(audio.voiceState()).toBe('muted');
      expect(audio.lessonSay(SALUT, vi.fn())).toBe('off');
      // The settings' switch ends the mute.
      audio.switchSound(() => undefined);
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

    it('lifts a mute saved with the account when the learner asks to hear the recordings', async () => {
      const audio = await muted();
      const then = vi.fn();
      audio.enableVoice(then);
      expect(then).toHaveBeenCalledOnce();
      expect(audio.voiceState()).toBe('on');
      expect(audio.sheet().settings.muted).toBe(false);
    });

    it('ends the sound-free mode when the learner asks to hear the recordings (D-073)', async () => {
      const { audio, store } = make();
      store.setAccess('soundFree');
      TestBed.tick();
      expect(audio.voiceState()).toBe('off');
      const then = vi.fn();
      audio.enableVoice(then);
      await flush();
      TestBed.tick();
      expect(then).toHaveBeenCalledOnce();
      expect(store.access().soundFree).toBe(false);
      expect(audio.voiceState()).toBe('on');
    });
  });
});
