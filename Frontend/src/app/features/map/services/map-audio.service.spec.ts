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
    // The one switch again (D-063): the sound is turned off, and the sheet is drawn again.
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
    // A mute saved before the one switch existed (D-063): the switch, shown as off, ends it and the sound is heard.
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
});
