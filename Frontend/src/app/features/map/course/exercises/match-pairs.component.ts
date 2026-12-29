import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { Term } from '../../../../core/domain/course/types';
import {
  artOf,
  CourseArtComponent,
  CourseMarkComponent,
  type ExerciseContext,
  hasLongWord,
  type StepArt,
} from './course-parts';

type Side = 'word' | 'picture';
type Card = Readonly<{ side: Side; id: string }>;
/** A pairing the learner made: the term it is charged to, and whether the two cards belong together. */
export type PairResult = Readonly<{ term: string; correct: boolean; last: boolean }>;
/** A pair that was made, as the board draws its thread: the rows of its word and of its picture, and its number. */
type Link = Readonly<{ id: string; n: number; from: number; to: number }>;

/** How far a pressed card must move before it is being dragged, in px. */
const DRAG_START = 8;

/**
 * Match the pairs (mechanism 4, "Leagă perechile"), as a board (Phase 10.1): the words in one column, the situations
 * in the other, every row the same height, so the cards line up whatever they hold. A pair is made by tapping its
 * two cards one after the other (in either order, with a finger, a mouse or the keyboard), or by dragging one card
 * onto the other.
 *
 * A right pair is tied together and stays tied: a thread runs from the word to its picture, and both carry the
 * pair's number, so the connection is told by a line, a number and words, never by colour alone. A wrong pairing
 * lets both cards go and undoes nothing that was made.
 *
 * Each pair is an answer of its own: a wrong pairing is charged to the card chosen first, the one the learner was
 * looking for a partner for. The two columns keep the orders the step gave them.
 */
@Component({
  selector: 'pod-course-match',
  imports: [CourseArtComponent, CourseMarkComponent],
  template: `
    <div class="cl-ex cl-match" data-course-exercise="match" [class.is-dragging]="!!drag()">
      <p class="cl-note" id="cl-match-hint">{{ ctx().copy.matchHint }}</p>
      <div class="cl-board" [style.--rows]="words().length">
        <div
          class="cl-board-col"
          [class.is-long]="long()"
          role="group"
          [attr.aria-label]="ctx().copy.words"
        >
          @for (term of words(); track term.id) {
            <button
              type="button"
              class="cl-card cl-card-word"
              [class.is-picked]="isPicked('word', term.id)"
              [class.is-tied]="matched().has(term.id)"
              [class.is-wrong]="isWrong('word', term.id)"
              [class.is-lifted]="isDragged('word', term.id)"
              [style.transform]="lift('word', term.id)"
              data-card="word"
              [attr.data-option]="term.id"
              [attr.aria-pressed]="isPicked('word', term.id)"
              aria-describedby="cl-match-hint"
              [disabled]="matched().has(term.id)"
              (click)="tap('word', term.id)"
              (pointerdown)="press($event, 'word', term.id)"
              (pointermove)="move($event)"
              (pointerup)="release($event)"
              (pointercancel)="cancel()"
            >
              <span class="cl-card-txt" [attr.lang]="ctx().target">{{
                term.text[ctx().target]
              }}</span>
              @if (numberOf(term.id); as n) {
                <span class="cl-pairno" aria-hidden="true">{{ n }}</span>
                <span class="sr-only">{{ pairName(n) }}</span>
              }
              <i class="cl-knob" aria-hidden="true"></i>
            </button>
          }
        </div>
        <svg
          class="cl-threads"
          [attr.viewBox]="'0 0 100 ' + words().length * 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          @for (link of links(); track link.id) {
            <path class="cl-thread-under" [attr.d]="path(link)" />
            <path class="cl-thread" [attr.d]="path(link)" />
          }
        </svg>
        <div class="cl-board-col" role="group" [attr.aria-label]="ctx().copy.pictures">
          @for (term of pictures(); track term.id) {
            <button
              type="button"
              class="cl-card cl-card-pic"
              [class.is-picked]="isPicked('picture', term.id)"
              [class.is-tied]="matched().has(term.id)"
              [class.is-wrong]="isWrong('picture', term.id)"
              [class.is-lifted]="isDragged('picture', term.id)"
              [style.transform]="lift('picture', term.id)"
              data-card="picture"
              [attr.data-option]="term.id"
              [attr.data-art]="pic(term)"
              [attr.aria-label]="label(term)"
              [attr.aria-pressed]="isPicked('picture', term.id)"
              [disabled]="matched().has(term.id)"
              (click)="tap('picture', term.id)"
              (pointerdown)="press($event, 'picture', term.id)"
              (pointermove)="move($event)"
              (pointerup)="release($event)"
              (pointercancel)="cancel()"
            >
              <pod-course-art [art]="pic(term)" [podi]="ctx().podi" />
              @if (numberOf(term.id); as n) {
                <span class="cl-pairno" aria-hidden="true">{{ n }}</span>
                <pod-course-mark [ok]="true" />
              }
              <i class="cl-knob" aria-hidden="true"></i>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchPairsComponent {
  /** The terms as words and as illustrations, each in its own order. */
  readonly words = input.required<readonly Term[]>();
  readonly pictures = input.required<readonly Term[]>();
  /** The situation each term is shown in. */
  readonly art = input<StepArt>({});
  readonly ctx = input.required<ExerciseContext>();
  protected readonly long = computed(() => hasLongWord(this.words(), this.ctx().target));
  readonly pair = output<PairResult>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The pairs made, in the order they were made: a pair's number is its place here. */
  readonly #made = signal<readonly string[]>([]);
  protected readonly matched = computed((): ReadonlySet<string> => new Set(this.#made()));
  protected readonly links = computed((): Link[] => {
    const words = this.words(),
      pictures = this.pictures();
    return this.#made().map((id, i) => ({
      id,
      n: i + 1,
      from: words.findIndex((t) => t.id === id),
      to: pictures.findIndex((t) => t.id === id),
    }));
  });
  /** The card chosen first, waiting for its partner. */
  protected readonly picked = signal<Card | null>(null);
  /** The two cards of the last wrong pairing, shown as such until the next choice. */
  protected readonly wrong = signal<readonly [Card, Card] | null>(null);
  /** The card being dragged and how far it has moved. */
  protected readonly drag = signal<Readonly<{ card: Card; dx: number; dy: number }> | null>(null);
  #press: Readonly<{ card: Card; x: number; y: number; pointer: number }> | null = null;
  /** A drag just ended on this card: the click that follows the release is not a tap. */
  #dragged = false;

  protected pic(term: Term): string {
    return artOf(this.art(), term);
  }
  /** The number of the pair the term belongs to, or 0 while it is not paired. */
  protected numberOf(id: string): number {
    return this.#made().indexOf(id) + 1;
  }
  protected pairName(n: number): string {
    return `${this.ctx().copy.paired}, ${this.ctx().copy.matchPair.replace('{0}', String(n))}`;
  }
  /** The thread of a pair: from the middle of the word's row to the middle of the picture's, in a soft curve. */
  protected path(link: Link): string {
    const a = String(link.from * 100 + 50),
      b = String(link.to * 100 + 50);
    return `M0 ${a}C50 ${a} 50 ${b} 100 ${b}`;
  }
  protected isPicked(side: Side, id: string): boolean {
    const p = this.picked();
    return p?.side === side && p.id === id;
  }
  protected isWrong(side: Side, id: string): boolean {
    return !!this.wrong()?.some((c) => c.side === side && c.id === id);
  }
  protected isDragged(side: Side, id: string): boolean {
    const d = this.drag();
    return d?.card.side === side && d.card.id === id;
  }
  protected lift(side: Side, id: string): string | null {
    const d = this.drag();
    return d?.card.side === side && d.card.id === id
      ? `translate(${String(d.dx)}px, ${String(d.dy)}px)`
      : null;
  }
  protected label(term: Term): string {
    const name = this.ctx().artName(this.pic(term)),
      n = this.numberOf(term.id);
    return n ? `${name} (${this.pairName(n)})` : name;
  }

  /** A card was tapped (or chosen with Enter or Space): the first of a pair, or the partner of the one waiting. */
  protected tap(side: Side, id: string): void {
    if (this.#dragged) {
      this.#dragged = false;
      return;
    }
    if (this.matched().has(id)) return;
    const first = this.picked();
    this.wrong.set(null);
    if (!first || first.side === side) {
      // the same card again lets it go; another card of the same side takes its place
      this.picked.set(first?.side === side && first.id === id ? null : { side, id });
      return;
    }
    this.#join(first, { side, id });
  }

  protected press(event: PointerEvent, side: Side, id: string): void {
    if (this.matched().has(id) || (event.pointerType === 'mouse' && event.button !== 0)) return;
    this.#dragged = false;
    this.#press = {
      card: { side, id },
      x: event.clientX,
      y: event.clientY,
      pointer: event.pointerId,
    };
  }

  protected move(event: PointerEvent): void {
    const p = this.#press;
    if (event.pointerId !== p?.pointer) return;
    const dx = event.clientX - p.x,
      dy = event.clientY - p.y;
    if (!this.drag()) {
      if (Math.hypot(dx, dy) < DRAG_START) return;
      // From here on the card follows the pointer, also outside its own box.
      (event.currentTarget as Element).setPointerCapture(p.pointer);
      this.wrong.set(null);
      this.picked.set(null);
    }
    this.drag.set({ card: p.card, dx, dy });
  }

  protected release(event: PointerEvent): void {
    const p = this.#press,
      d = this.drag();
    this.#press = null;
    if (!p || !d) return;
    this.drag.set(null);
    this.#dragged = true;
    // The card dropped on: the one of the other side under the pointer (the dragged card lets the pointer through).
    const target = this.#host.ownerDocument
      .elementsFromPoint(event.clientX, event.clientY)
      .map((el) => el.closest<HTMLElement>('[data-card]'))
      .find((el) => !!el && this.#host.contains(el) && el.dataset['card'] !== p.card.side);
    const id = target?.dataset['option'];
    if (target && id && !this.matched().has(id))
      this.#join(p.card, { side: p.card.side === 'word' ? 'picture' : 'word', id });
  }

  protected cancel(): void {
    this.#press = null;
    this.drag.set(null);
  }

  /** Two cards of different sides were put together: `first` is the one the learner started from. */
  #join(first: Card, second: Card): void {
    this.picked.set(null);
    if (first.id === second.id) {
      const made = [...this.#made(), first.id];
      this.#made.set(made);
      this.pair.emit({ term: first.id, correct: true, last: made.length === this.words().length });
      return;
    }
    this.wrong.set([first, second]);
    this.pair.emit({ term: first.id, correct: false, last: false });
  }
}
