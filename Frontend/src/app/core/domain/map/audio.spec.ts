import {
  audibleSounds,
  DEFAULT_AUDIO_SETTINGS,
  parseAudioSettings,
  serializeAudioSettings,
  soundscape,
} from './audio';

describe('the soundscape', () => {
  it('is a sunny summer day in the village when nothing is said', () => {
    const sc = soundscape({});
    expect(sc.profile).toBe('day_summer');
    expect([sc.phase, sc.season, sc.condition, sc.region]).toEqual([
      'day',
      'summer',
      'sunny',
      'village',
    ]);
    expect(sc.layers).toEqual({ wind: 0, cold: 0, rain: 0, water: 0.6, murmur: 0.55, fire: 0 });
    expect(sc.events.birds).toBe(0.35);
    expect(sc.muffle).toBe(false);
    expect(sc.mood).toBe('day');
  });

  it('follows the time of day and the season', () => {
    const night = soundscape({ phase: 'night', season: 'summer' });
    expect(night.profile).toBe('night');
    expect(night.mood).toBe('night');
    expect(night.events.crickets).toBe(1.1);
    const winter = soundscape({ phase: 'dusk', season: 'winter' });
    expect(winter.profile).toBe('day_winter');
    expect(winter.layers.cold).toBe(0.45);
    expect(winter.layers.wind).toBe(0);
    expect(winter.events.crickets).toBe(0);
    expect(soundscape({ season: 'autumn' }).events.leaves).toBe(0.12);
  });

  it('follows the region: the river, the fields, the town and the camp above it', () => {
    expect(soundscape({ region: 'river' }).layers.water).toBeCloseTo(1, 10);
    expect(soundscape({ region: 'fields' }).events.taps).toBe(0);
    expect(soundscape({ region: 'town', phase: 'night' }).layers.fire).toBe(0.12);
    const camp = soundscape({ region: 'camp' });
    expect([camp.layers.fire, camp.events.crackle, camp.layers.murmur]).toEqual([0.7, 0.9, 0]);
  });

  it('lets the weather decide last: rain, a storm (under shelter), snow and fog muffle, wind', () => {
    const rain = soundscape({ condition: 'rain' });
    expect(rain.profile).toBe('rain');
    expect([rain.layers.rain, rain.events.drips, rain.events.taps]).toEqual([0.7, 0.8, 0]);
    const storm = soundscape({ condition: 'storm', region: 'camp' });
    expect(storm.profile).toBe('shelter');
    expect(storm.layers.fire).toBe(0);
    expect(storm.events.thunder).toBe(0.035);
    expect(storm.events.crackle).toBe(0.9);
    const snow = soundscape({ condition: 'snow' });
    expect([snow.profile, snow.muffle, snow.layers.cold]).toEqual(['snow', true, 0.35]);
    expect(snow.events.birds).toBeCloseTo(0.105, 10);
    expect(soundscape({ condition: 'fog' }).muffle).toBe(true);
    const wind = soundscape({ condition: 'wind', season: 'winter' });
    expect([wind.layers.wind, wind.layers.cold]).toEqual([0, 0.75]);
    expect(soundscape({ condition: 'wind' }).events.leaves).toBeCloseTo(0.125, 10);
  });

  it('gives the same answer for the same situation, and names what it plays', () => {
    const c = { phase: 'dawn', season: 'spring', condition: 'cloudy', region: 'fields' } as const;
    expect(soundscape(c)).toEqual(soundscape(c));
    expect(audibleSounds(soundscape(c))).toEqual(['water', 'murmur', 'birds', 'rooster']);
  });
});

describe('the saved sound settings', () => {
  it('fall back to the defaults when nothing or nothing readable is saved', () => {
    for (const raw of [null, '', 'x', '5', 'null', '[]', '{"version":2}'])
      expect(parseAudioSettings(raw)).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('keep each valid volume and mute only when it is true', () => {
    expect(
      parseAudioSettings(
        '{"version":1,"muted":"yes","volumes":{"music":-1,"ambience":0.3,"voice":1.5,"effects":0}}',
      ),
    ).toEqual({ muted: false, volumes: { music: 0.45, ambience: 0.3, effects: 0, voice: 1 } });
    const s = { muted: true, volumes: { music: 0, ambience: 1, effects: 0.5, voice: 0.25 } };
    expect(parseAudioSettings(serializeAudioSettings(s))).toEqual(s);
    expect(JSON.parse(serializeAudioSettings(s))).toEqual({ version: 1, ...s });
  });
});
