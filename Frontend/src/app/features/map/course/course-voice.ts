import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
import type { CourseLang, Term } from '../../../core/domain/course/types';
import { recordingOf, recordingPath } from './content/audio-manifest';

/**
 * What plays the course's recordings. The map page provides the map's own sound engine (its voice channel, its
 * settings); a test provides a fake. Nothing here can speak by itself: there is no synthetic voice (D-012).
 */
export type CoursePlayer = Readonly<{
  /** Whether a recording can be heard now. */
  state: () => 'on' | 'off' | 'muted' | 'silent';
  /**
   * Plays the recording at `src`, alone. `ended` runs once with whether it played to its end, and not at all when
   * another recording or stop() cut it short. 'off': nothing plays.
   */
  play: (src: string, ended: (played: boolean) => void) => 'playing' | 'off';
  stop: () => void;
  /** The learner asked for sound, in a click: sound, mute and the voice's volume are put right, then `then` runs. */
  enable: (then: () => void) => void;
}>;

export const COURSE_PLAYER = new InjectionToken<CoursePlayer>('COURSE_PLAYER', {
  providedIn: 'root',
  factory: () => ({
    state: () => 'off',
    play: () => 'off',
    stop: () => undefined,
    enable: () => undefined,
  }),
});

/**
 * Why a recording is not heard:
 *   off      sound is off, muted or the voice is turned down (the learner can turn it on here)
 *   failed   the recording did not start: a browser that waits for a tap, or a file that did not load. A tap on the
 *            replay button tries again.
 *   missing  there is no recording for this term in this language
 */
export type VoiceProblem = 'off' | 'failed' | 'missing';

/** What `playing` holds while the learner's own take sounds, in place of a term's id. */
export const OWN_TAKE = 'take';

/**
 * The lesson's voice (Phase 10, D-061): one recording at a time, by the term's stable id. It reports honestly what
 * happened: `playing` only while a recording really sounds, and a `problem` when it does not. A recording is only
 * ever played as the language it was recorded in.
 *
 * Who may start a recording (Phase 10.1). There are two ways, and no third:
 *   auto()   the exercise itself, when it appears: a card and a listening exercise only, and once per exercise. The
 *            exercise is named by its step's number; a second call for the same number does nothing, whatever made
 *            it (a redraw, a signal, an answer, feedback).
 *   play()   the learner, with a tap on a listen button. A tap while that same recording sounds does nothing, so
 *            quick taps are one playback and never a stutter or a queue.
 * Nothing else starts sound: not an answer, right or wrong, and not the end of another recording. The learner's own
 * take (playTake) goes through the same single channel, so the model and the take can never sound together.
 */
@Injectable()
export class CourseVoiceService {
  readonly #player = inject(COURSE_PLAYER);
  readonly #base = inject(DOCUMENT).baseURI;
  readonly #playing = signal<string | null>(null);
  readonly #problem = signal<VoiceProblem | null>(null);
  /** Counts the requests: an answer for an older one is ignored. */
  #request = 0;
  /** The exercises that have had their automatic playback, by step number. */
  readonly #auto = new Set<number>();

  /** The term whose recording sounds now (OWN_TAKE while the learner's own take does). */
  readonly playing = this.#playing.asReadonly();
  readonly problem = this.#problem.asReadonly();
  /** Sound is off for the lesson: its recordings cannot be heard until the learner turns it on. */
  readonly off = computed(() => this.#player.state() !== 'on');

  /** Whether this term has a recording in this language. */
  has(term: Term, lang: CourseLang): boolean {
    return recordingOf(term.audio[lang])?.lang === lang;
  }

  /**
   * The exercise `owner` (its step's number) starts with the term's recording. Once: true when this call started
   * it, false when this exercise has had its turn already. Sound that is off counts as the turn too.
   */
  auto(owner: number, term: Term, lang: CourseLang): boolean {
    if (this.#auto.has(owner)) return false;
    this.#auto.add(owner);
    this.#say(term, lang);
    return true;
  }

  /** The learner asked for the term's recording in `lang`. While it already sounds, nothing more happens. */
  play(term: Term, lang: CourseLang): void {
    if (this.#playing() === term.id) return;
    this.#say(term, lang);
  }

  /** The learner's own take, at `src`: started, or stopped when it is the one sounding. */
  playTake(src: string): void {
    if (this.#playing() === OWN_TAKE) {
      this.stop();
      return;
    }
    this.stop();
    this.#start(OWN_TAKE, src);
  }

  /** A new lesson, or the same one from its first card: every exercise has its turn again. */
  reset(): void {
    this.#auto.clear();
    this.clear();
  }

  #say(term: Term, lang: CourseLang): void {
    this.stop();
    const found = recordingOf(term.audio[lang]),
      path = recordingPath(term.audio[lang]);
    // A recording of another language is never passed off as this one.
    if (found?.lang !== lang || path === null) {
      this.#problem.set('missing');
      return;
    }
    this.#start(term.id, new URL(path, this.#base).href);
  }

  /** Whatever was playing has been stopped: `src` plays alone, as `key`. */
  #start(key: string, src: string): void {
    const request = this.#request,
      started = this.#player.play(src, (played) => {
        if (request !== this.#request) return;
        this.#playing.set(null);
        if (!played) this.#problem.set('failed');
      });
    if (started === 'off') {
      this.#problem.set('off');
      return;
    }
    this.#problem.set(null);
    this.#playing.set(key);
  }

  /** Stops the recording: another one starts, the exercise changes, the lesson closes. */
  stop(): void {
    this.#request++;
    if (this.#playing() !== null) this.#player.stop();
    this.#playing.set(null);
  }

  /** A new exercise: what went wrong with the last recording is not carried over. */
  clear(): void {
    this.stop();
    this.#problem.set(null);
  }

  /** "Turn the sound on": then the recording asked for plays. */
  enable(then: () => void): void {
    const request = ++this.#request;
    this.#player.enable(() => {
      if (request === this.#request) then();
    });
  }
}
