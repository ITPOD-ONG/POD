import { TestBed } from '@angular/core/testing';
import { AUDIO_OPTIN_KEY } from '../../../core/domain/map/audio';
import { question } from '../../../core/domain/map/lesson-session';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { installFakeAudio, removeFakeAudio } from '../audio/testing';
import { MapAudioService } from './map-audio.service';
import { MapStore } from './map-store.service';
import { mapVisit } from './testing';

/** The service of a map visit, with a fake Web Audio on the window. */
function make() {
  const counts = installFakeAudio(window);
  const visit = mapVisit({ world: 'ro0' });
  TestBed.configureTestingModule({ providers: [MapStore, MapAudioService] });
  return { audio: TestBed.inject(MapAudioService), counts, lessons: visit.lessons };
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
});
