import { AUDIO_OPTIN_KEY, AUDIO_SETTINGS_KEY, soundscape } from '../../../core/domain/map/audio';
import { createAudioEngine, type AudioEngine } from './audio-engine';
import { installFakeAudio, removeFakeAudio } from './testing';

describe('the audio engine', () => {
  let engine: AudioEngine | null = null;
  const make = () => (engine = createAudioEngine(window));

  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    engine?.dispose();
    engine = null;
    removeFakeAudio(window);
    vi.useRealTimers();
  });

  it('stays silent without Web Audio', async () => {
    const A = make();
    expect(await A.activate()).toBe(false);
    expect(A.active).toBe(false);
    expect(A.play('effects', 'sfx.ui.tap')).toBe(false);
    expect(A.stats().context).toBe('none');
  });

  it('starts only when turned on, remembers that, and plays its sounds', async () => {
    const counts = installFakeAudio(window);
    const A = make(),
      heard = vi.fn();
    A.subscribe(heard);
    expect(A.optedIn).toBe(false);
    expect(A.play('effects', 'sfx.ui.tap')).toBe(false);
    expect(counts.contexts).toBe(0);
    expect(await A.activate()).toBe(true);
    expect([A.active, A.optedIn, heard.mock.calls.length]).toEqual([true, true, 1]);
    expect(localStorage.getItem(AUDIO_OPTIN_KEY)).toBe('1');
    const before = counts.oscillators;
    expect(A.play('effects', 'sfx.ui.tap')).toBe(true);
    expect(counts.oscillators).toBe(before + 1);
    // no machine-gun repeats; unknown sounds and scene cues outside their scene do not play
    expect(A.play('effects', 'sfx.ui.tap')).toBe(false);
    expect(A.play('effects', 'sfx.nope')).toBe(false);
    expect(A.play('effects', 'sfx.rp.pad', { scene: true })).toBe(false);
    A.deactivate();
    expect([A.active, A.optedIn]).toEqual([false, false]);
    expect(A.play('effects', 'sfx.discovery')).toBe(false);
  });

  it('saves mute and valid volumes, and a muted engine plays nothing', async () => {
    installFakeAudio(window);
    const A = make();
    await A.activate();
    A.setVolume('music', 0.2);
    A.setVolume('music', 2);
    A.setVolume('nope', 0.5);
    A.setMuted(true);
    expect(A.getSettings()).toEqual({
      muted: true,
      volumes: { music: 0.2, ambience: 0.55, effects: 0.65, voice: 1 },
    });
    expect(JSON.parse(localStorage.getItem(AUDIO_SETTINGS_KEY) ?? '')).toEqual({
      version: 1,
      ...A.getSettings(),
    });
    expect(A.play('effects', 'sfx.xp')).toBe(false);
    expect(A.voiceTest()).toBe(false);
    // a new engine reads them back
    A.dispose();
    expect(createAudioEngine(window).getSettings().volumes.music).toBe(0.2);
  });

  it('is silent while the page is hidden', async () => {
    installFakeAudio(window);
    const A = make();
    A.setVisible(false);
    expect(await A.activate()).toBe(false);
    A.setVisible(true);
    expect(await A.activate()).toBe(true);
    A.setVisible(false);
    expect(A.play('effects', 'sfx.xp')).toBe(false);
  });

  it('plays the soundscape, the cinematic group and an interior scene', async () => {
    vi.useFakeTimers();
    const counts = installFakeAudio(window);
    const A = make();
    A.setScape(soundscape({ phase: 'night', season: 'winter', condition: 'snow' }));
    await A.activate();
    expect(A.stats().profile).toBe('snow');
    expect(A.stats().beds).toEqual(['cold', 'water']);
    expect(A.scape?.profile).toBe('snow');
    expect(A.cineStart()).toBe(true);
    expect(A.play('effects', 'sfx.plank', { cine: true, at: 0.35 })).toBe(true);
    A.cineStop('skipped');
    expect([A.stats().cine, A.lastCine]).toEqual([false, 'skipped']);
    expect(A.enterScene('rp', 'restaurant')).toBe(true);
    expect(A.enterScene('rp2', 'cave')).toBe(false);
    expect(A.env).toBe('rp');
    expect(A.play('effects', 'sfx.xp')).toBe(false);
    const before = counts.noises;
    expect(A.play('effects', 'sfx.rp.door.open', { scene: true })).toBe(true);
    expect(counts.noises).toBeGreaterThan(before);
    // the map's soundscape is only remembered inside
    A.setScape(soundscape({ phase: 'day' }));
    expect(A.stats().profile).toBe('restaurant');
    expect(A.exitScene('other')).toBe(false);
    expect(A.exitScene('rp')).toBe(true);
    expect([A.env, A.stats().profile]).toEqual(['world', 'day_summer']);
    expect(A.voiceTest()).toBe(true);
    expect(A.voiceActive).toBe(true);
    vi.advanceTimersByTime(2700);
    expect(A.voiceActive).toBe(false);
    expect(await A.playVoice('https://example.org/x.mp3')).toBe(false);
    A.dispose();
    expect(A.active).toBe(false);
  });
});
