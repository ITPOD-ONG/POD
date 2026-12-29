import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import { COURSE_RECORDER, type CourseTake } from '../course-recorder';
import type { VoiceProblem } from '../course-voice';
import {
  CourseListenComponent,
  CourseSceneComponent,
  CourseWordComponent,
  type ExerciseContext,
  hasSpeaker,
} from './course-parts';

/** The longest take, in seconds: a greeting is short, and a forgotten microphone must not stay open. */
export const TAKE_SECONDS = 8;

type State = 'idle' | 'asking' | 'recording' | 'recorded' | 'denied' | 'unsupported';

/**
 * Say it yourself (mechanism "Pronunție"; a required stage since Phase 10.1): the learner listens to the model, says
 * the word and records themselves, listens back, and may record again. The lesson goes on once they have a take, or
 * once they have said that they spoke the word aloud (`done`): the way on is theirs to press, nothing moves by
 * itself.
 *
 * It is practice, not a test: nothing is scored, compared or judged, because there is no honest way to do that here
 * (D-012: no speech recognition, no pronunciation scoring).
 *
 * The microphone is asked for only when the learner presses the microphone button, and they are told beforehand that
 * the browser will ask. The take lives in this page's memory as long as this exercise is shown: it is never
 * uploaded or stored, and it is deleted with the exercise. A learner who declines, whose browser cannot record, or
 * who cannot use a microphone where they are, is never stuck: they say the word aloud and confirm it.
 *
 * The take is played by the lesson's one voice (`playTake`), like every recording: the model and the take can never
 * sound together.
 */
@Component({
  selector: 'pod-course-say',
  imports: [CourseListenComponent, CourseSceneComponent, CourseWordComponent],
  template: `
    <div
      class="cl-ex cl-speak"
      data-course-exercise="pronounce"
      [attr.data-term]="term().id"
      [attr.data-say]="aloud() ? (said() ? 'said' : 'aloud') : state()"
      [attr.data-ready]="ready() ? '' : null"
    >
      <pod-course-scene
        class="cl-main is-cue"
        [art]="art()"
        [ctx]="ctx()"
        [live]="true"
        [bubble]="speaker() ? 'word' : 'none'"
        [word]="term().text[ctx().target]"
      />
      <div class="cl-work">
        <div class="cl-model">
          <pod-course-listen
            [copy]="ctx().copy"
            [big]="true"
            [again]="true"
            [playing]="playing()"
            [problem]="problem()"
            (listen)="hearModel()"
          />
          <div class="cl-model-txt"><pod-course-word [term]="term()" [ctx]="ctx()" /></div>
        </div>
        <div class="cl-studio">
          <p class="cl-studio-h">{{ ctx().copy.sayTurn }}</p>
          @if (aloud()) {
            @if (state() === 'unsupported' || state() === 'denied') {
              <p class="cl-note" data-say-note>
                {{ state() === 'denied' ? ctx().copy.recDenied : ctx().copy.recUnsupported }}
              </p>
            }
            @if (said()) {
              <p class="cl-studio-ok" role="status" data-say-thanks>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <circle cx="12" cy="12" r="12" fill="currentColor" />
                  <path
                    d="M7 12.500l3.500 3.500L17 9"
                    fill="none"
                    stroke="#fff"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                {{ ctx().copy.saidThanks }}
              </p>
            } @else {
              <p class="cl-studio-line">{{ ctx().copy.sayAloud }}</p>
              <button
                type="button"
                class="btn btn-block"
                data-action="course-said"
                (click)="confirm()"
              >
                {{ ctx().copy.saidIt }}
              </button>
            }
            @if (state() !== 'unsupported') {
              <button type="button" class="cl-link" data-action="course-use-mic" (click)="useMic()">
                {{ ctx().copy.useMic }}
              </button>
            }
          } @else {
            @switch (state()) {
              @case ('recording') {
                <button
                  type="button"
                  class="cl-mic is-on"
                  data-action="course-rec-stop"
                  [attr.aria-label]="ctx().copy.recStop"
                  (click)="stop()"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <rect x="7" y="7" width="10" height="10" rx="2.500" fill="currentColor" />
                  </svg>
                </button>
                <p class="cl-studio-line" role="status">{{ busy() }}</p>
              }
              @case ('recorded') {
                <div class="cl-take">
                  <button
                    type="button"
                    class="btn cl-take-play"
                    [class.is-playing]="takePlaying()"
                    data-action="course-take-play"
                    [attr.aria-pressed]="takePlaying()"
                    (click)="hearTake()"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      @if (takePlaying()) {
                        <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
                      } @else {
                        <path d="M8.500 6v12l10-6z" fill="currentColor" />
                      }
                    </svg>
                    {{ takePlaying() ? ctx().copy.recStopPlay : ctx().copy.recPlay }}
                  </button>
                  <button
                    type="button"
                    class="btn cl-take-again"
                    data-action="course-rec-start"
                    (click)="record()"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path [attr.d]="mic" fill="currentColor" />
                    </svg>
                    {{ ctx().copy.recAgain }}
                  </button>
                </div>
                <p class="cl-studio-line" role="status" data-say-ready>{{ ctx().copy.sayReady }}</p>
              }
              @default {
                <button
                  type="button"
                  class="cl-mic"
                  data-action="course-rec-start"
                  [attr.aria-label]="ctx().copy.recStart"
                  aria-describedby="cl-mic-ask"
                  [disabled]="state() === 'asking'"
                  (click)="record()"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path [attr.d]="mic" fill="currentColor" />
                  </svg>
                </button>
                <p class="cl-studio-line" id="cl-mic-ask">{{ ctx().copy.micAsk }}</p>
              }
            }
            @if (state() !== 'recording') {
              <button type="button" class="cl-link" data-action="course-no-mic" (click)="noMic()">
                {{ ctx().copy.noMic }}
              </button>
            }
          }
          <p class="cl-note is-quiet">{{ ctx().copy.recNote }}</p>
        </div>
      </div>
    </div>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PronounceComponent {
  readonly term = input.required<Term>();
  /** The situation shown, with the word in its speaker's speech bubble. */
  readonly art = input.required<string>();
  readonly ctx = input.required<ExerciseContext>();
  /** The word stands in the speaker's speech bubble where the picture has a speaker; it is written beside it anyway. */
  protected readonly speaker = computed(() => hasSpeaker(this.art()));
  /** The model recording sounds now. */
  readonly playing = input(false);
  readonly problem = input<VoiceProblem | null>(null);
  /** The learner's own take sounds now. */
  readonly takePlaying = input(false);
  readonly listen = output();
  /** The microphone opened: whatever is playing must stop, so that the take holds the learner's voice only. */
  readonly recording = output();
  /** The learner asked to hear their take (again: to stop it), at this address in the page's memory. */
  readonly playTake = output<string>();
  /** The stage is done: there is a take, or the learner said the word aloud. Once. */
  readonly done = output();

  protected readonly mic =
    'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6.500 11.500a1 1 0 0 0-2 0 7.500 7.500 0 0 0 6.500 7.430V21H9a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2h-2v-2.070a7.500 7.500 0 0 0 6.500-7.430 1 1 0 0 0-2 0 5.500 5.500 0 0 1-11 0z';

  readonly #recorder = inject(COURSE_RECORDER);
  readonly #urls = inject(DOCUMENT).defaultView?.URL;
  protected readonly state = signal<State>(this.#recorder.supported() ? 'idle' : 'unsupported');
  /** The way without a microphone: chosen by the learner, or the only one there is. */
  readonly #aloud = signal(!this.#recorder.supported());
  protected readonly aloud = this.#aloud.asReadonly();
  /** The learner confirmed that they said the word aloud. */
  protected readonly said = signal(false);
  protected readonly ready = signal(false);
  readonly #url = signal('');
  readonly #left = signal(TAKE_SECONDS);
  protected readonly busy = computed(() =>
    this.ctx().copy.recBusy.replace('{0}', String(this.#left())),
  );
  #take: CourseTake | null = null;
  #timer: ReturnType<typeof setInterval> | undefined;
  /** Counts the takes asked for: a microphone that answers after the learner moved on is released, not used. */
  #asked = 0;
  #gone = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.#gone = true;
      this.#drop();
      this.#forget();
    });
  }

  protected hearModel(): void {
    if (this.state() === 'recording') return;
    this.listen.emit();
  }

  protected hearTake(): void {
    const url = this.#url();
    if (url) this.playTake.emit(url);
  }

  /** The microphone button: the learner asks for the microphone. A press while one is being asked for does nothing. */
  protected record(): void {
    if (this.state() === 'asking' || this.state() === 'recording') return;
    const asked = ++this.#asked;
    // Whatever sounds stops first (the take too), and only then is the old take deleted.
    this.recording.emit();
    this.#forget();
    this.state.set('asking');
    this.#recorder.start().then(
      (take) => {
        if (this.#gone || asked !== this.#asked) {
          take.cancel();
          return;
        }
        this.#take = take;
        this.#left.set(TAKE_SECONDS);
        this.state.set('recording');
        this.#timer = setInterval(() => {
          this.#left.update((n) => n - 1);
          if (this.#left() <= 0) this.stop();
        }, 1000);
      },
      () => {
        if (this.#gone || asked !== this.#asked) return;
        // No microphone: the learner is not left without a way on.
        this.state.set('denied');
        this.#aloud.set(true);
      },
    );
  }

  protected stop(): void {
    const take = this.#take;
    if (!take || this.state() !== 'recording') return;
    const asked = this.#asked;
    this.#take = null;
    clearInterval(this.#timer);
    void take.stop().then((sound) => {
      if (this.#gone || asked !== this.#asked) return;
      if (!sound.size || !this.#urls) {
        this.state.set('idle');
        return;
      }
      this.#url.set(this.#urls.createObjectURL(sound));
      this.state.set('recorded');
      this.#finish();
    });
  }

  /** "I cannot use the microphone now": a take being made is dropped and the microphone released. */
  protected noMic(): void {
    this.#drop();
    this.recording.emit();
    this.#forget();
    if (this.state() !== 'denied') this.state.set('idle');
    this.#aloud.set(true);
  }

  /** "I said it aloud". */
  protected confirm(): void {
    this.said.set(true);
    this.#finish();
  }

  /** Back to the microphone, which is asked for again only when its button is pressed. */
  protected useMic(): void {
    this.state.set('idle');
    this.#aloud.set(false);
  }

  #finish(): void {
    if (this.ready()) return;
    this.ready.set(true);
    this.done.emit();
  }

  /** Whatever the microphone was doing ends, and it is released. */
  #drop(): void {
    this.#asked++;
    clearInterval(this.#timer);
    this.#take?.cancel();
    this.#take = null;
  }

  /** The last take is deleted: its sound is released from the page's memory. */
  #forget(): void {
    const url = this.#url();
    if (url) this.#urls?.revokeObjectURL(url);
    this.#url.set('');
  }
}
