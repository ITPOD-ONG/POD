import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import {
  AUDIO_OPTIN_KEY,
  audibleSounds,
  parseAudioSettings,
  soundscape,
  type AudioChannel,
  type AudioSettings,
  type Soundscape,
} from '../../../core/domain/map/audio';
import type { Condition, Phase, Season } from '../../../core/domain/map/weather';
import type { RegionId } from '../../../core/domain/map/world-map';
import { createAudioEngine, type AudioEngine, type PlayOptions } from '../audio/audio-engine';
import type { RoleplayAudio } from '../roleplay/engine';
import type { SavedSound } from './map-save';
import { MapStore } from './map-store.service';

/** Sound state of the header gear: 'off' until the learner turns sound on. */
export type SoundState = 'on' | 'muted' | 'off';

/** The map's situation the soundscape follows: time of day, season, weather and region. */
export type AudioSituation = Readonly<{
  phase: Phase;
  season: Season;
  condition: Condition;
  region: RegionId;
}>;

/** What the sound settings sheet shows, read when it is drawn. */
export type AudioSheet = Readonly<{
  on: boolean;
  settings: AudioSettings;
  channels: readonly AudioChannel[];
  /** The outdoor soundscape playing, or null before there is one. */
  scape: Soundscape | null;
  /** The sounds it plays, by key (beds, then events). */
  sounds: readonly string[];
}>;

/** How often a playing recording is checked for its end. */
const SAY_POLL_MS = 250;
/** The voice channel's volume where the learner never set one. */
const VOICE_DEFAULT = parseAudioSettings(null).volumes.voice;

/** Actions whose press makes no tap sound of its own (features/audio-settings.js NO_TAP). */
const NO_TAP = new Set([
  'spot',
  'react',
  'audioon',
  'audiooff',
  'audiomute',
  'voicetest',
  'cineplay',
]);

/*
 * The map's sound (features/audio-settings.js and book.js's audio adapter): the engine of the page, the state the
 * settings gear shows, the sound effects, and the soundscape, which follows the map (the region of today's lesson, or
 * the cinematic's, the weather, the season and the time of day). Sound starts only when the learner turns it on, inside
 * the click as browsers require; a learner who turned it on before hears it again from their first click or tap.
 * Button taps and the lesson's answer, reward and medal sounds come from reading the lesson state just before and after
 * each click or Enter in the answer field, as in the prototype. Provided by the map page; the engine stops with it.
 *
 * The sound settings (on or off, mute, the volumes) are the learner's and are saved with the account (D-041): the
 * engine keeps them under its own browser keys, as before, this service reports every change of them to the store,
 * and it takes over the account's when the map continues from the account.
 */
@Injectable()
export class MapAudioService {
  readonly #document = inject(DOCUMENT);
  readonly #store = inject(MapStore);
  readonly #engine: AudioEngine | null;
  /** Counts the engine's changes (settings, on and off), which it reports to its subscribers. */
  readonly #rev = signal(0);
  /** The cinematic's region while it plays (the scene crosses into the town), else null (W.cineRegion). */
  #cineRegion: RegionId | null = null;
  /** The map's situation as last reported, which updateScape() turns into sound. */
  #situation: AudioSituation | null = null;
  /** The click or key press that resumed a returning learner's sound. */
  #resumedBy: Event | null = null;
  /** The recording playing on a chapter's teaching page, by its button's key. */
  readonly #saying = signal<string | null>(null);
  readonly saying = this.#saying.asReadonly();
  #sayTok = 0;
  #sayTimer: ReturnType<typeof setTimeout> | undefined;

  /** On, muted, or off. */
  readonly state = computed((): SoundState => {
    this.#rev();
    const e = this.#engine;
    return !e?.active ? 'off' : e.getSettings().muted ? 'muted' : 'on';
  });

  constructor() {
    const win = this.#document.defaultView;
    this.#engine = win ? createAudioEngine(win) : null;
    const engine = this.#engine;
    if (!engine) return;
    const account = this.#store.accountSound();
    if (account) this.#takeSound(account);
    this.#reportSound();
    engine.subscribe(() => {
      this.#rev.update((n) => n + 1);
      this.#reportSound();
    });
    // The map continues from the account (at its start, or after another device saved): so does the sound.
    effect(() => {
      const sound = this.#store.accountSound();
      if (sound)
        untracked(() => {
          this.#takeSound(sound);
        });
    });
    const doc = this.#document;
    const onClick = (e: Event): void => {
      this.#observe(e);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Enter' && (e.target as Element | null)?.id === 'type-in') this.#observe(e);
    };
    doc.addEventListener('click', onClick, true);
    doc.addEventListener('keydown', onKey, true);
    inject(DestroyRef).onDestroy(() => {
      doc.removeEventListener('click', onClick, true);
      doc.removeEventListener('keydown', onKey, true);
      clearTimeout(this.#sayTimer);
      engine.dispose();
    });
  }

  /** The engine's settings as the account keeps them: sound turned on or not, mute, and the four volumes. */
  #reportSound(): void {
    const e = this.#engine;
    if (!e) return;
    const { muted, volumes } = e.getSettings();
    this.#store.reportSound({ on: e.optedIn, muted, volumes });
  }

  /**
   * The account's sound settings become the device's. Sound that the account has on is not started here (a browser
   * starts sound only inside a click): it is marked as turned on, so the learner's first click or tap resumes it,
   * as for any returning learner.
   */
  #takeSound(sound: SavedSound): void {
    const e = this.#engine;
    if (!e) return;
    e.setMuted(sound.muted);
    for (const channel of e.CHANNELS) e.setVolume(channel, sound.volumes[channel]);
    if (sound.on === e.optedIn) return;
    if (!sound.on) {
      e.deactivate();
      return;
    }
    try {
      this.#document.defaultView?.localStorage.setItem(AUDIO_OPTIN_KEY, '1');
    } catch {
      /* private mode: sound stays off until it is turned on again */
    }
    this.#rev.update((n) => n + 1);
    this.#reportSound();
  }

  /** Whether this click or key press resumed a returning learner's sound (it was turned on in an earlier visit). */
  resumedBy(e: Event): boolean {
    return this.#resumedBy === e;
  }

  /** The roleplay's sound (book.js PODRP.connect()): scene cues, its interior soundscape and recordings. */
  roleplayAudio(): RoleplayAudio | null {
    const e = this.#engine;
    if (!e) return null;
    return {
      active: () => e.active,
      sfx: (asset, o) => {
        if (e.active) e.play('effects', asset, o);
      },
      enterScene: (id, interior, o) => {
        e.enterScene(id, interior, o);
      },
      exitScene: (id) => {
        e.exitScene(id);
      },
      playVoice: (src) => {
        void e.playVoice(src, { scene: true });
      },
    };
  }

  /** Plays a sound effect when sound is on (book.js sfx()). */
  sfx(id: string, options?: PlayOptions): void {
    const e = this.#engine;
    if (e?.active) e.play('effects', id, options);
  }

  /** The cinematic's sounds (bridge-cinematic.js cineAudio()): one group, cut at once when it ends. */
  cinematic(end: boolean): boolean {
    const e = this.#engine;
    if (!e?.active) return false;
    e.cineStart();
    const C = { cine: true },
      at = (s: number): PlayOptions => ({ at: s, ...C });
    if (end) {
      // reduced motion: final frame, one chord
      e.play('effects', 'cine.reveal', C);
      return true;
    }
    e.play('music', 'cine.swell', C); // musical build-up under the bridgehead shot
    e.play('effects', 'sfx.plank', at(0.35));
    e.play('effects', 'sfx.plank', at(0.62)); // keystone drops, planks ripple
    for (let s = 2.3; s < 5.3; s += 0.46) e.play('effects', 'sfx.step', { wood: true, ...at(s) }); // the crossing
    e.play('effects', 'cine.air', at(5.0)); // fog flats part
    e.play('effects', 'cine.reveal', at(5.6));
    e.play('effects', 'sfx.achievement', at(8.7));
    return true;
  }

  /** The cinematic ended: its sound stops, recorded as finished or skipped, and the ambience returns to the map. */
  endCinematic(finished: boolean): void {
    this.#engine?.cineStop(finished ? 'finished' : 'skipped');
    this.#cineRegion = null;
    this.#applyScape();
  }

  /** The cinematic crossed into the town: so does the ambience. */
  cinematicRegion(region: RegionId): void {
    this.#cineRegion = region;
    this.#applyScape();
  }

  /**
   * The map's situation after a drawing of the world (book.js afterRender() updateScape()): its time of day, season,
   * weather and the region of today's lesson (the camp on the Opportunities tab).
   */
  updateScape(situation: AudioSituation): void {
    this.#situation = situation;
    this.#applyScape();
  }

  /** What the settings sheet shows now. */
  sheet(): AudioSheet {
    const e = this.#engine,
      sc = e?.scape ?? null;
    return {
      on: !!e?.active,
      settings: e
        ? e.getSettings()
        : { muted: false, volumes: { music: 0, ambience: 0, effects: 0, voice: 0 } },
      channels: e ? e.CHANNELS : [],
      scape: sc,
      sounds: sc ? audibleSounds(sc) : [],
    };
  }

  /**
   * "Turn sound on" (audioon): the engine starts inside this click; once it runs, `then` runs (the sheet is drawn
   * again). The soundscape is set at once and again then.
   */
  turnOn(then: () => void): void {
    const e = this.#engine;
    if (!e) return;
    void e.activate().then(() => {
      this.#applyScape();
      then();
    });
    this.#applyScape();
  }

  turnOff(): boolean {
    const e = this.#engine;
    if (!e) return false;
    e.deactivate();
    return true;
  }

  toggleMute(): boolean {
    const e = this.#engine;
    if (!e) return false;
    e.setMuted(!e.getSettings().muted);
    return true;
  }

  setVolume(channel: string, volume: number): void {
    this.#engine?.setVolume(channel, volume);
  }

  /**
   * A pronunciation button on a chapter's teaching page (chapter-page.js chsay): the human recording plays on the voice
   * channel, which ducks the rest. One recording at a time: the same button again stops it, another one replaces it.
   * 'off' when sound is off or muted (sound is opt-in: the page says so); `failed` runs if the recording cannot start.
   */
  chapterSay(key: string, src: string, failed: () => void): 'playing' | 'stopped' | 'off' {
    const e = this.#engine,
      again = this.#saying() === key;
    this.stopChapterVoice();
    if (again || !e) return 'stopped';
    const settings = e.getSettings();
    if (!e.active || settings.muted || settings.volumes.voice === 0) return 'off';
    const tok = this.#sayTok;
    this.#saying.set(key);
    void e.playVoice(src).then((ok) => {
      if (tok !== this.#sayTok) return;
      if (!ok) {
        failed();
        this.stopChapterVoice();
        return;
      }
      // playVoice resolves when playback starts: the button's ring clears when the voice channel is free again
      const poll = (): void => {
        if (tok !== this.#sayTok) return;
        if (e.voiceActive) this.#sayTimer = setTimeout(poll, SAY_POLL_MS);
        else this.stopChapterVoice();
      };
      this.#sayTimer = setTimeout(poll, SAY_POLL_MS);
    });
    return 'playing';
  }

  /** The teaching page's recording stops: another one starts, its video plays, the tab changes or the page closes. */
  stopChapterVoice(): void {
    this.#sayTok++;
    clearTimeout(this.#sayTimer);
    this.#saying.set(null);
    this.#engine?.stopVoice();
  }

  /**
   * A lesson's recording (D-061): a human recording on the voice channel, alone. Whatever recording was playing stops
   * first, so two never sound together. `ended` runs once, with whether the recording played to its end; it does
   * not run for a recording that another one, or stopLessonVoice(), cut short. 'off' when sound is off, muted or the
   * voice is turned down to nothing: nothing plays and `ended` never runs.
   */
  lessonSay(src: string, ended: (played: boolean) => void): 'playing' | 'off' {
    const e = this.#engine;
    this.stopChapterVoice();
    if (!e || this.voiceState() !== 'on') return 'off';
    const tok = this.#sayTok;
    void e.playVoice(src).then((ok) => {
      if (tok !== this.#sayTok) return;
      if (!ok) {
        this.#sayTok++;
        ended(false);
        return;
      }
      const poll = (): void => {
        if (tok !== this.#sayTok) return;
        if (e.voiceActive) this.#sayTimer = setTimeout(poll, SAY_POLL_MS);
        else {
          this.#sayTok++;
          ended(true);
        }
      };
      this.#sayTimer = setTimeout(poll, SAY_POLL_MS);
    });
    return 'playing';
  }

  /** The lesson's recording stops: the exercise changed, the lesson closed, or the learner pressed another button. */
  stopLessonVoice(): void {
    this.stopChapterVoice();
  }

  /** Whether a recording can be heard now: sound is on, not muted, and the voice is not turned down to nothing. */
  voiceState(): 'on' | 'off' | 'muted' | 'silent' {
    this.#rev();
    const e = this.#engine;
    if (!e?.active) return 'off';
    const settings = e.getSettings();
    return settings.muted ? 'muted' : settings.volumes.voice === 0 ? 'silent' : 'on';
  }

  /**
   * "Turn the sound on" inside a lesson: the learner asked to hear the recordings, in this click. Sound starts if it
   * was off, mute is lifted, and a voice turned down to nothing gets its default volume back. `then` runs once
   * the engine runs. The settings stay the learner's: the sound sheet shows and changes them as before.
   */
  enableVoice(then: () => void): void {
    const e = this.#engine;
    if (!e) return;
    const ready = (): void => {
      if (e.getSettings().muted) e.setMuted(false);
      if (e.getSettings().volumes.voice === 0) e.setVolume('voice', VOICE_DEFAULT);
      then();
    };
    if (e.active) ready();
    else this.turnOn(ready);
  }

  /** The Design Lab's ducking test on the voice channel (a non-speech tone). */
  voiceTest(): void {
    this.#engine?.voiceTest();
  }

  #applyScape(): void {
    const e = this.#engine,
      s = this.#situation;
    if (!e || !s) return;
    e.setScape(soundscape({ ...s, region: this.#cineRegion ?? s.region }));
  }

  /** The lesson as the sounds read it: feedback, attempt, question and whether it is done. */
  #lessonSnap(): Readonly<{ fb: string | null; att: number; i: number; done: boolean }> | null {
    const L = this.#store.session();
    return L ? { fb: L.fb, att: L.att, i: L.i, done: L.done } : null;
  }

  /**
   * Interaction sounds (capture phase, so the state is read before the page's own handler runs): a returning learner's
   * sound resumes on the first gesture; then the lesson's reward or answer sound, else a tap for a pressed control.
   */
  #observe(e: Event): void {
    const engine = this.#engine;
    if (!engine) return;
    if (engine.optedIn && !engine.active && !this.#document.hidden) {
      // a returning learner
      this.#resumedBy = e;
      void engine.activate();
    }
    if (!engine.active) return;
    const before = this.#lessonSnap(),
      el = e.target instanceof Element ? e.target.closest('button, a, [role="switch"]') : null,
      action = el?.getAttribute('data-action') ?? '';
    setTimeout(() => {
      const after = this.#lessonSnap(),
        L = this.#store.session();
      if (after?.done && !before?.done) {
        this.sfx('sfx.xp');
        if (L?.result?.tier) this.sfx('sfx.achievement', { at: 0.35 });
        return;
      }
      if (
        after?.fb &&
        (before?.fb !== after.fb || before.att !== after.att || before.i !== after.i)
      ) {
        this.sfx(
          after.fb === 'retry'
            ? 'sfx.answer.retry'
            : after.fb === 'reveal'
              ? 'sfx.answer.reveal'
              : 'sfx.answer.correct',
        );
        return;
      }
      if (el && !(el as HTMLButtonElement).disabled && !NO_TAP.has(action) && e.type === 'click')
        this.sfx('sfx.ui.tap');
    }, 0);
  }
}
