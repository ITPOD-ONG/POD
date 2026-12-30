import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { CourseLang, Term } from '../../../../core/domain/course/types';
import { ArtDirective } from '../../directives/art.directive';
import { artSays, courseArt } from '../art/course-art';
import type { CourseCopy } from '../course.i18n';
import type { VoiceProblem } from '../course-voice';

/*
 * The small parts the exercises share (Phase 10, D-061; redrawn in Phase 10.1): the illustration, the scene in its
 * frame with a speech bubble, the listen button and the word with its meaning. They hold no state of their own and
 * know no chapter.
 *
 * None of the exercise components has a stylesheet: their `cl-` classes are the lesson layer's
 * (course-layer/*.css), as the map's own lesson classes are the page's.
 */

/** What every exercise is told about the lesson: the languages, the interface text and how to name a picture. */
export type ExerciseContext = Readonly<{
  target: CourseLang;
  familiar: CourseLang;
  copy: CourseCopy;
  /** The accessible name of an illustration: what it shows, never the word it stands for. */
  artName: (art: string) => string;
  /** Podi's stage as the learner has seen it: the scenes Podi is in show that dragon. */
  podi: number;
}>;

/** The illustration each term is shown with in a step, by term id (the session chooses them). */
export type StepArt = Readonly<Record<string, string>>;
/** The picture of `term` in a step: the one the step chose, or the term's own. */
export const artOf = (art: StepArt, term: Term): string => art[term.id] ?? term.art;
/**
 * One of the words written on these buttons is too long for the usual size: all of them are written smaller, so that
 * no word breaks in the middle ("revedere", "dimineața").
 */
export const hasLongWord = (terms: readonly Term[], lang: CourseLang): boolean =>
  terms.some((term) => term.text[lang].split(' ').some((word) => Array.from(word).length > 7));

/** An illustration. Decorative by itself: whoever uses it names it. */
@Component({
  selector: 'pod-course-art',
  imports: [ArtDirective],
  template: `<span class="cl-pic" [podArt]="markup()"></span>`,
  host: { class: 'cl-pic-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseArtComponent {
  readonly art = input.required<string>();
  readonly podi = input(0);
  protected readonly markup = computed(() => courseArt(this.art(), this.podi()));
}

/** The mark on an option once it is judged: a tick or a cross, so that right and wrong are never colour alone. */
@Component({
  selector: 'pod-course-mark',
  template: `
    <svg
      class="cl-mark"
      [class.is-ok]="ok()"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="12" fill="currentColor" />
      <path
        fill="none"
        stroke="#fff"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        [attr.d]="ok() ? 'M7 12.500l3.500 3.500L17 9' : 'M8 8l8 8M16 8l-8 8'"
      />
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseMarkComponent {
  readonly ok = input.required<boolean>();
}

/** Where a speech bubble stands in a picture that names no speaker: at its top, in the middle. */
const NO_SPEAKER: readonly [number, number] = [0.5, 0.16];
/** The picture names the place of its speaker: a speech bubble can stand over them. */
export const hasSpeaker = (art: string): boolean => artSays(art) !== null;

/**
 * A scene in its frame, as the exercises show a situation: named for those who cannot see it, moving a little when
 * it is the one large picture of a step (`live`), and with a speech bubble over its speaker when the exercise puts
 * words into the picture. The bubble is empty (a question), or holds a word; `state` marks it right or not yet, with
 * a tick or a cross beside the colour.
 */
@Component({
  selector: 'pod-course-scene',
  imports: [CourseArtComponent, CourseMarkComponent],
  template: `
    <div
      class="cl-scene"
      [class.is-live]="live()"
      [class.is-ok]="state() === true"
      [class.is-retry]="state() === false"
      role="img"
      [attr.aria-label]="label()"
    >
      <pod-course-art [art]="art()" [podi]="ctx().podi" />
      @if (at(); as point) {
        <span
          class="cl-says"
          [class.is-empty]="bubble() === 'empty'"
          [class.is-left]="point.x < 30"
          [class.is-right]="point.x > 70"
          [style.left.%]="point.x"
          [style.top.%]="point.y"
          aria-hidden="true"
          data-course-bubble
        >
          @if (bubble() === 'word') {
            <span [attr.lang]="ctx().target">{{ word() }}</span>
            @if (state() !== null) {
              <pod-course-mark [ok]="state() === true" />
            }
          } @else {
            <span class="cl-says-q">…</span>
          }
        </span>
      }
    </div>
  `,
  host: { class: 'cl-scene-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseSceneComponent {
  readonly art = input.required<string>();
  readonly ctx = input.required<ExerciseContext>();
  readonly live = input(false);
  readonly bubble = input<'none' | 'empty' | 'word'>('none');
  /** The words in the bubble. */
  readonly word = input('');
  /** The bubble's words were judged: right, not yet, or not judged (null). */
  readonly state = input<boolean | null>(null);

  /**
   * Where the speech bubble stands: over the speaker, or (a picture that names no speaker) at the picture's top.
   * An exercise that asks about the bubble's word always has its bubble; none when no bubble was asked for.
   */
  protected readonly at = computed(() => {
    if (this.bubble() === 'none') return null;
    const point = artSays(this.art()) ?? NO_SPEAKER;
    return { x: point[0] * 100, y: point[1] * 100 };
  });
  protected readonly label = computed(() => {
    const copy = this.ctx().copy,
      name = this.ctx().artName(this.art());
    switch (this.bubble()) {
      case 'empty':
        return `${name}. ${copy.bubbleEmpty}`;
      case 'word':
        return `${name}. ${copy.bubbleSays}: ${this.word()}`;
      default:
        return name;
    }
  });
}

/**
 * The listen button: plays the term's recording again, shows while it sounds, and says plainly when it cannot.
 * It never pretends: the ring is on only while a recording really plays.
 */
@Component({
  selector: 'pod-course-listen',
  template: `
    <button
      type="button"
      class="cl-listen"
      [class.is-big]="big()"
      [class.is-playing]="playing()"
      [class.is-off]="!!problem()"
      data-action="course-listen"
      [attr.data-state]="playing() ? 'playing' : (problem() ?? 'idle')"
      [attr.aria-label]="label()"
      (click)="listen.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" fill="currentColor" />
        @if (problem()) {
          <path
            d="m16 9.500 5 5M21 9.500l-5 5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        } @else {
          <path
            class="cl-listen-waves"
            d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        }
      </svg>
      @if (text()) {
        <span>{{ text() }}</span>
      }
    </button>
    <span class="sr-only" role="status">{{ playing() ? copy().nowPlaying : '' }}</span>
  `,
  host: { class: 'cl-listen-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseListenComponent {
  readonly copy = input.required<CourseCopy>();
  readonly playing = input(false);
  readonly problem = input<VoiceProblem | null>(null);
  /** The large round button of a listening exercise, without a caption. */
  readonly big = input(false);
  /** After the first hearing the button offers to hear it again. */
  readonly again = input(false);
  readonly listen = output();

  protected readonly label = computed(() =>
    this.again() ? this.copy().listenAgain : this.copy().listen,
  );
  protected readonly text = computed(() => (this.big() ? '' : this.label()));
}

/** A term's word and its meaning, each marked with its own language. */
@Component({
  selector: 'pod-course-word',
  template: `
    <p class="cl-word" [attr.lang]="ctx().target" data-course-word>
      {{ term().text[ctx().target] }}
    </p>
    <p class="cl-meaning">
      <span class="sr-only">{{ ctx().copy.meaning }} </span><span [attr.lang]="ctx().familiar">{{
        term().text[ctx().familiar]
      }}</span>
    </p>
  `,
  host: { class: 'cl-word-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseWordComponent {
  readonly term = input.required<Term>();
  readonly ctx = input.required<ExerciseContext>();
}
