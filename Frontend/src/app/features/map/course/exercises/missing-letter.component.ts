import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { Gapped } from '../../../../core/domain/course/answers';
import type { Term } from '../../../../core/domain/course/types';
import { CourseSceneComponent, type ExerciseContext } from './course-parts';

/** What a check of the letter found. */
export type LetterResult = Readonly<{ correct: boolean }>;

/**
 * The missing letter (mechanism 6, "Litera lipsă"): the word laid out in letter tiles with one place empty, and
 * letters to choose from. An expression lies word by word. Before the check a new tap replaces the letter chosen. After it, a wrong letter is taken
 * out of the word and off the keys, and everything else stays as it was: the learner goes on from there until the
 * word is whole. Only the first check counts as the answer.
 *
 * The right letter is exactly the one left out, diacritic included: `a` does not fill the place of `ă`. The Check
 * button is the lesson's own, in its footer (see `canCheck`, `over`, `check`).
 */
@Component({
  selector: 'pod-course-letter',
  imports: [CourseSceneComponent],
  template: `
    <div class="cl-ex cl-spell" data-course-exercise="missing-letter" [attr.data-term]="term().id">
      <pod-course-scene class="cl-main is-cue" [art]="art()" [ctx]="ctx()" />
      <div class="cl-work">
        <p class="cl-cue" [attr.lang]="ctx().familiar">{{ term().text[ctx().familiar] }}</p>
        <p
          class="cl-tiles"
          [class.is-done]="over()"
          [attr.lang]="ctx().target"
          data-course-word
          [attr.aria-label]="spoken()"
        >
          <span class="cl-tiles-row" [class.is-long]="long()" aria-hidden="true">
            @for (word of words(); track $index) {
              <span class="cl-tiles-word">
                @for (letter of word; track $index) {
                  @if (letter === null) {
                    <span
                      class="cl-tile is-gap"
                      [class.is-filled]="!!shown()"
                      [class.is-solved]="over()"
                      >{{ shown() || '' }}</span
                    >
                  } @else {
                    <span class="cl-tile">{{ letter }}</span>
                  }
                }
              </span>
            }
          </span>
        </p>
        @if (!over()) {
          <div class="cl-keys cl-rack" role="group" [attr.aria-label]="ctx().copy.missingLetter">
            @for (key of keys(); track key) {
              <button
                type="button"
                class="cl-key"
                [class.is-picked]="chosen() === key"
                [attr.data-key]="key"
                [attr.lang]="ctx().target"
                [attr.aria-pressed]="chosen() === key"
                [attr.aria-label]="keyLabel(key)"
                [disabled]="removed().has(key)"
                (click)="choose(key)"
              >
                {{ key }}
              </button>
            }
          </div>
        }
      </div>
    </div>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MissingLetterComponent {
  readonly term = input.required<Term>();
  /** The situation shown beside the word. */
  readonly art = input.required<string>();
  /** The word around the letter left out, and that letter. */
  readonly gap = input.required<Gapped>();
  /** The letters offered, in the order the step keeps. */
  readonly keys = input.required<readonly string[]>();
  readonly ctx = input.required<ExerciseContext>();
  /** A check: the first one of a step is its answer. A right check ends the exercise. */
  readonly checked = output<LetterResult>();

  protected readonly chosen = signal<string | null>(null);
  protected readonly removed = signal<ReadonlySet<string>>(new Set());
  /** The word is whole: nothing is left to check. */
  readonly over = signal(false);
  /** A letter is in the place, waiting to be checked. */
  readonly canCheck = computed(() => !this.over() && this.chosen() !== null);
  protected readonly shown = computed(() => (this.over() ? this.gap().answer : this.chosen()));
  /**
   * The letters as they lie: word by word (an expression breaks between its words, never inside one), with `null`
   * at the place left empty.
   */
  protected readonly words = computed(() => {
    const gap = this.gap(),
      words: (string | null)[][] = [[]];
    for (const letter of [...Array.from(gap.before), null, ...Array.from(gap.after)])
      if (letter === ' ') words.push([]);
      else words.at(-1)?.push(letter);
    return words;
  });
  /** A word too long for one row of full tiles: its tiles are narrower. */
  protected readonly long = computed(() => this.words().some((word) => word.length > 6));
  /** The word as a screen reader says it: its letters, with the gap named until it is filled. */
  protected readonly spoken = computed(() => {
    const gap = this.gap(),
      shown = this.shown();
    return `${gap.before}${shown ?? ` ${this.ctx().copy.blank} `}${gap.after}`;
  });

  protected keyLabel(key: string): string {
    return this.ctx().copy.letterKey.replace('{0}', key);
  }

  /** Before the check, a tap puts its letter in the place, instead of the one that was there. */
  protected choose(key: string): void {
    if (this.over() || this.removed().has(key)) return;
    this.chosen.set(key);
  }

  check(): void {
    const key = this.chosen();
    if (key === null || this.over()) return;
    const correct = key.normalize('NFC') === this.gap().answer;
    if (correct) this.over.set(true);
    else {
      // The wrong letter goes; nothing else changes.
      this.removed.update((set) => new Set(set).add(key));
      this.chosen.set(null);
    }
    this.checked.emit({ correct });
  }
}
