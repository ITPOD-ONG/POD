import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { checkBuilt, isPhrase, tilesOf } from '../../../../core/domain/course/answers';
import type { Term } from '../../../../core/domain/course/types';
import { CourseSceneComponent, type ExerciseContext } from './course-parts';

/** What a check of the built word found; `last`: the exercise is over (right, or shown after the second miss). */
export type BuildResult = Readonly<{ correct: boolean; last: boolean }>;

/** Attempts before the word is shown. */
const ATTEMPTS = 2;

/**
 * Build the word (Phase 10.1): the word's letters as tiles in a tray, out of order and sometimes with a letter that
 * belongs nowhere, and as many empty places as the word has letters. An expression of several words ("La revedere")
 * is built from its words in the same way: the order of the words is what is asked. A tap on a tile puts it in the first empty
 * place; a tap on a placed tile takes it back. So the order can be changed as often as the learner likes before the
 * check, with a finger, a mouse or the keyboard: nothing has to be dragged.
 *
 * Every tile is its own thing, known by its place in the tray: a word with the same letter twice has two tiles, and
 * either may stand in either place. Two attempts: after the first miss the letters that stand right stay, the others
 * go back to the tray; after the second the word is shown. Only the first check counts as the answer. The Check
 * button is the lesson's own, in its footer (see `canCheck`, `over`, `check`).
 */
@Component({
  selector: 'pod-course-build',
  imports: [CourseSceneComponent],
  template: `
    <div class="cl-ex cl-spell" data-course-exercise="build-word" [attr.data-term]="term().id">
      <pod-course-scene class="cl-main is-cue" [art]="art()" [ctx]="ctx()" />
      <div class="cl-work">
        <p class="cl-cue" [attr.lang]="ctx().familiar">{{ term().text[ctx().familiar] }}</p>
        <div
          class="cl-tiles"
          [class.is-words]="phrase()"
          [class.is-done]="over()"
          [class.is-missed]="missed()"
          role="group"
          [attr.aria-label]="phrase() ? ctx().copy.answerLabel : ctx().copy.buildSlots"
          data-course-slots
        >
          <span class="cl-tiles-row">
            @for (slot of slots(); track $index; let i = $index) {
              @if (over()) {
                <span class="cl-tile is-solved" [attr.lang]="ctx().target">{{ word()[i] }}</span>
              } @else if (slot === null) {
                <span class="cl-tile is-gap"
                  ><span class="sr-only">{{ ctx().copy.buildEmpty }}</span></span
                >
              } @else {
                <button
                  type="button"
                  class="cl-tile is-placed"
                  [attr.data-slot]="i"
                  [attr.data-tile]="slot"
                  [attr.lang]="ctx().target"
                  [attr.aria-label]="takeLabel(slot)"
                  (click)="take(i)"
                >
                  {{ tiles()[slot] }}
                </button>
              }
            }
          </span>
        </div>
        @if (over()) {
          <p class="sr-only" [attr.lang]="ctx().target" data-course-word>
            {{ term().text[ctx().target] }}
          </p>
        } @else {
          <p class="cl-note" id="cl-build-hint">
            {{ phrase() ? ctx().copy.buildHintWords : ctx().copy.buildHint }}
          </p>
          <div
            class="cl-keys cl-rack"
            [class.is-words]="phrase()"
            role="group"
            [attr.aria-label]="phrase() ? ctx().copy.buildTilesWords : ctx().copy.buildTiles"
          >
            @for (tile of tiles(); track $index; let i = $index) {
              <button
                type="button"
                class="cl-key"
                [class.is-used]="used().has(i)"
                [attr.data-tile]="i"
                [attr.data-letter]="tile"
                [attr.lang]="ctx().target"
                [attr.aria-label]="placeLabel(tile)"
                aria-describedby="cl-build-hint"
                [disabled]="used().has(i) || full()"
                (click)="place(i)"
              >
                {{ tile }}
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
export class BuildWordComponent {
  readonly term = input.required<Term>();
  /** The situation shown beside the word. */
  readonly art = input.required<string>();
  /** The tiles offered, in the order the step keeps: the word's letters, and any that belong nowhere. */
  readonly tiles = input.required<readonly string[]>();
  readonly ctx = input.required<ExerciseContext>();
  readonly checked = output<BuildResult>();

  protected readonly word = computed(() => tilesOf(this.term().text[this.ctx().target]));
  /** An expression of several words: its tiles are words. */
  protected readonly phrase = computed(() => isPhrase(this.term().text[this.ctx().target]));
  /** The tile standing in each place, by its index in the tray; null: the place is empty. */
  readonly #placed = signal<readonly (number | null)[]>([]);
  protected readonly slots = computed((): readonly (number | null)[] => {
    const placed = this.#placed();
    return this.word().map((_, i) => placed[i] ?? null);
  });
  protected readonly used = computed(
    (): ReadonlySet<number> => new Set(this.slots().filter((slot) => slot !== null)),
  );
  protected readonly full = computed(() => this.slots().every((slot) => slot !== null));
  readonly #attempt = signal(1);
  /** The last check missed: shown until the learner changes something. */
  protected readonly missed = signal(false);
  /** The exercise is over: built right, or shown after the last miss. */
  readonly over = signal(false);
  /** Every place holds a letter: the word can be checked. */
  readonly canCheck = computed(() => !this.over() && this.full());

  protected placeLabel(tile: string): string {
    const copy = this.ctx().copy;
    return (this.phrase() ? copy.buildPlaceWord : copy.buildPlace).replace('{0}', tile);
  }
  protected takeLabel(slot: number): string {
    const copy = this.ctx().copy;
    return (this.phrase() ? copy.buildTakeWord : copy.buildTake).replace(
      '{0}',
      this.tiles()[slot] ?? '',
    );
  }

  /** A tile of the tray goes to the first empty place. */
  protected place(tile: number): void {
    if (this.over() || this.used().has(tile)) return;
    const slots = this.slots().slice(),
      at = slots.indexOf(null);
    if (at < 0) return;
    slots[at] = tile;
    this.#placed.set(slots);
    this.missed.set(false);
  }

  /** A placed tile goes back to the tray; the others stay where they stand. */
  protected take(at: number): void {
    if (this.over()) return;
    const slots = this.slots().slice();
    slots[at] = null;
    this.#placed.set(slots);
    this.missed.set(false);
  }

  check(): void {
    if (!this.canCheck()) return;
    const tiles = this.tiles(),
      word = this.word(),
      slots = this.slots(),
      correct = checkBuilt(
        this.term().text[this.ctx().target],
        slots.map((slot) => (slot === null ? '' : (tiles[slot] ?? ''))),
      );
    if (correct) {
      this.over.set(true);
      this.checked.emit({ correct: true, last: true });
      return;
    }
    const last = this.#attempt() >= ATTEMPTS;
    if (last) this.over.set(true);
    else {
      this.#attempt.update((n) => n + 1);
      // The letters that stand right stay; the others go back to the tray.
      this.#placed.set(
        slots.map((slot, i) => (slot !== null && tiles[slot] === word[i] ? slot : null)),
      );
      this.missed.set(true);
    }
    this.checked.emit({ correct: false, last });
  }
}
