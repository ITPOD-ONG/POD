import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  routeCells,
  TRASEU_CELLS,
  TRASEU_SIDE,
  type TraseuAction,
  type TraseuState,
} from '../../../../core/domain/practice/games/traseu';
import {
  DIRECTIONS,
  fill,
  type Direction,
  type PracticeLangs,
  type PracticeLexicon,
  type TraseuRound,
} from '../../../../core/domain/practice/types';
import { PracticeArtComponent } from '../art/practice-art.component';
import { PracticePodiComponent, type PodiMood } from '../podi/practice-podi.component';
import type { PracticeCopy } from '../practice.i18n';

/** How far the arrow drawing (pointing up) is turned for each direction. */
const TURN: Readonly<Record<Direction, number>> = { up: 0, right: 90, down: 180, left: 270 };
/** Which way a refused step nudges Podi: a small lean toward what stands in the way. */
const LEAN: Readonly<Record<Direction, readonly [number, number]>> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

/**
 * Pe urmele lui Podi: the steps are dictated in the language being learnt; the learner presses the arrows. The map is
 * a picture described in words (where Podi stands, where the flag is); the arrows are named in the language the
 * learner already knows, as the drawn arrows speak to the eye. The dictated steps carry no arrows: reading them is
 * the exercise.
 *
 * Podi walks the meadow: one marker that slides from cell to cell and hops as it goes, and leans, without moving on,
 * toward a step that was refused.
 */
@Component({
  selector: 'pod-traseu-game',
  imports: [PracticeArtComponent, PracticePodiComponent],
  template: `
    <p class="pg-sub">{{ copy().steps }}</p>
    <ol class="pg-row steps" data-practice-prompt [attr.lang]="langs().target">
      @for (item of steps(); track $index) {
        <li
          [class.is-done]="item.done"
          [class.is-now]="item.now"
          [attr.aria-current]="item.now ? 'step' : null"
          [attr.data-practice-step]="item.direction"
        >
          {{ item.text }}
        </li>
      }
    </ol>
    <div class="map" role="img" [attr.aria-label]="where()">
      @for (cell of cells(); track cell.index) {
        <span class="cell" [class.is-trail]="cell.trail" [class.is-goal]="cell.kind === 'goal'">
          @switch (cell.kind) {
            @case ('tree') {
              <pod-practice-art name="tree" />
            }
            @case ('goal') {
              <pod-practice-art name="flag" />
            }
            @case ('tuft') {
              <svg class="tuft" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  fill="none"
                  stroke="#7DBB5C"
                  stroke-width="2.500"
                  stroke-linecap="round"
                  d="M8 18c0-4-1-6-3-8M12 18c0-5 0-8 1-11M16 18c0-4 1-6 3-7"
                />
              </svg>
            }
          }
        </span>
      }
      <span
        class="walker"
        [class.is-left]="facesLeft()"
        [class.hop-a]="motion() === 'hop-a'"
        [class.hop-b]="motion() === 'hop-b'"
        [class.lean-a]="motion() === 'lean-a'"
        [class.lean-b]="motion() === 'lean-b'"
        [style.transform]="walkerAt()"
        [style.--lx]="lean()[0]"
        [style.--ly]="lean()[1]"
      >
        <span class="walker-in">
          <pod-practice-podi [stage]="podiStage()" [mood]="mood()" [beat]="beat()" [size]="50" />
        </span>
      </span>
    </div>
    <div class="pad">
      <span class="hub" aria-hidden="true"></span>
      @for (arrow of arrows(); track arrow.direction) {
        <button
          type="button"
          class="opt pg-chip"
          [class.is-wrong]="arrow.direction === refused()"
          [style.grid-area]="arrow.direction"
          [attr.aria-label]="arrow.label"
          [attr.data-practice-value]="arrow.direction"
          [disabled]="state().done"
          (click)="press(arrow.direction)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 19V5M5.500 11.500 12 5l6.500 6.500"
              [attr.transform]="arrow.turn"
            />
          </svg>
        </button>
      }
    </div>
  `,
  styles: `
    .steps {
      margin-bottom: 12px;
    }
    .steps li {
      padding: 7px 14px 9px;
      border-radius: 12px;
      background: #fff;
      box-shadow: inset 0 -3px 0 #f1e3c6;
      font-size: 17px;
      font-weight: 800;
      color: var(--g-navy);
    }
    .steps .is-now {
      box-shadow:
        inset 0 -3px 0 #f1e3c6,
        0 0 0 3px var(--pg-a);
    }
    .steps .is-done {
      background: #e8f7da;
      box-shadow: inset 0 -3px 0 #cdebb3;
      color: #2f6b24;
      text-decoration: line-through;
    }
    .map {
      position: relative;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      width: min(100%, 316px);
      margin: 0 auto 14px;
      padding: 6px;
      border-radius: 26px;
      background: #b9dd9b;
      box-shadow:
        inset 0 -6px 0 #9fd07c,
        0 5px 0 #8fbf6e;
    }
    .cell {
      position: relative;
      display: grid;
      place-items: center;
      aspect-ratio: 1;
    }
    .cell::before {
      content: '';
      position: absolute;
      inset: 3px;
      border-radius: 14px;
      background: #dff1c9;
    }
    .cell.is-trail::before {
      background: #fbe8b4;
      box-shadow: inset 0 0 0 2px #edd08a;
    }
    .cell.is-goal::before {
      background: #fff3d2;
      box-shadow: inset 0 0 0 3px var(--g-gold);
    }
    .cell pod-practice-art,
    .tuft {
      position: relative;
      width: 72%;
      height: 72%;
    }
    .cell pod-practice-art {
      filter: drop-shadow(0 3px 0 rgba(47, 107, 36, 0.28));
    }
    .tuft {
      width: 46%;
      height: 46%;
      align-self: end;
      margin-bottom: 14%;
    }
    .walker {
      position: absolute;
      top: 6px;
      left: 6px;
      display: grid;
      place-items: center;
      width: calc((100% - 12px) / 4);
      height: calc((100% - 12px) / 4);
      pointer-events: none;
      transition: transform 0.34s var(--ease);
    }
    .walker-in {
      display: block;
      filter: drop-shadow(0 3px 0 rgba(30, 42, 59, 0.18));
    }
    .walker.is-left .walker-in {
      scale: -1 1;
    }
    .walker.hop-a .walker-in {
      animation: hop-a 0.34s ease-out;
    }
    .walker.hop-b .walker-in {
      animation: hop-b 0.34s ease-out;
    }
    .walker.lean-a .walker-in {
      animation: lean-a 0.4s ease-out;
    }
    .walker.lean-b .walker-in {
      animation: lean-b 0.4s ease-out;
    }
    @keyframes hop-a {
      50% {
        translate: 0 -7px;
      }
    }
    @keyframes hop-b {
      50% {
        translate: 0 -7px;
      }
    }
    @keyframes lean-a {
      35% {
        translate: calc(var(--lx) * 8px) calc(var(--ly) * 8px);
      }
      70% {
        translate: calc(var(--lx) * -2px) calc(var(--ly) * -2px);
      }
    }
    @keyframes lean-b {
      35% {
        translate: calc(var(--lx) * 8px) calc(var(--ly) * 8px);
      }
      70% {
        translate: calc(var(--lx) * -2px) calc(var(--ly) * -2px);
      }
    }
    .pad {
      display: grid;
      grid-template: 'x up y' 'left hub right' 'z down w' / 58px 58px 58px;
      gap: 6px;
      justify-content: center;
    }
    .pad .opt {
      min-height: 54px;
      border-radius: 18px;
    }
    .hub {
      grid-area: hub;
      align-self: center;
      justify-self: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--pg-a);
      box-shadow:
        inset 0 -4px 0 var(--pg-a-deep),
        0 0 0 5px #fff;
    }
    .pad svg {
      width: 28px;
      height: 28px;
    }
    /* A short, narrow window: a smaller map and the four arrows in one row, so both stay in sight together. */
    @media (max-height: 720px) and (max-width: 619.98px) {
      .map {
        width: max(176px, min(100%, 316px, 100vh - 400px));
      }
      .pad {
        /* (repeat() is not allowed after the areas of this shorthand) */
        grid-template: 'left up down right' / 58px 58px 58px 58px;
        gap: 10px;
      }
      .hub {
        display: none;
      }
    }
    /* A wide or a low window: the arrows stand beside the map, not below it. */
    @media (min-width: 620px), (max-height: 520px) and (min-width: 520px) {
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        column-gap: 24px;
        align-items: center;
      }
      .pg-sub,
      .steps {
        grid-column: 1 / -1;
      }
      .map {
        margin-bottom: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraseuGameComponent {
  readonly round = input.required<TraseuRound>();
  readonly state = input.required<TraseuState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  readonly copy = input.required<PracticeCopy>();
  readonly podiStage = input(0);
  /** How Podi takes the last step, from the layer: one mascot, one set of moods. */
  readonly mood = input<PodiMood>('idle');
  readonly beat = input(0);
  readonly act = output<TraseuAction>();

  /** The arrow of the last refused press, until the next press. */
  #pressed: Direction | null = null;

  protected readonly steps = computed(() => {
    const taken = this.state().taken;
    const done = this.state().done;
    return this.round().steps.map((direction, index) => ({
      direction,
      text: this.lexicon().directions[direction][this.langs().target],
      done: index < taken,
      now: index === taken && !done,
    }));
  });
  readonly #goal = computed(() => routeCells(this.round())?.at(-1) ?? null);
  protected readonly cells = computed(() => {
    const state = this.state();
    const trees = this.round().trees;
    const goal = this.#goal();
    return Array.from({ length: TRASEU_CELLS }, (_, index) => {
      const trail = state.trail.includes(index);
      return {
        index,
        trail,
        kind: trees.includes(index)
          ? 'tree'
          : index === goal
            ? 'goal'
            : // A few tufts of grass on the open meadow, always in the same cells.
              !trail && index !== state.at && index % 5 === 2
              ? 'tuft'
              : 'empty',
      };
    });
  });
  protected readonly where = computed(() => {
    const at = this.state().at;
    const goal = this.#goal();
    const row = (cell: number) => Math.floor(cell / TRASEU_SIDE) + 1;
    const column = (cell: number) => (cell % TRASEU_SIDE) + 1;
    const podi = fill(this.copy().podiAt, row(at), column(at));
    return goal === null ? podi : `${podi} ${fill(this.copy().goalAt, row(goal), column(goal))}`;
  });
  /** Podi's cell, as a move of the marker from the first cell. */
  protected readonly walkerAt = computed(() => {
    const at = this.state().at;
    const column = at % TRASEU_SIDE;
    const row = Math.floor(at / TRASEU_SIDE);
    return `translate(${String(column * 100)}%, ${String(row * 100)}%)`;
  });
  /** Podi looks the way it last walked sideways; to the right before that. */
  protected readonly facesLeft = computed(() => {
    const trail = this.state().trail;
    for (let index = trail.length - 1; index > 0; index--) {
      const moved = (trail[index] ?? 0) - (trail[index - 1] ?? 0);
      if (moved === -1) return true;
      if (moved === 1) return false;
    }
    return false;
  });
  /** A hop for a step taken, a lean for a step refused; the two names of each replay it on the next move. */
  protected readonly motion = computed(() => {
    const state = this.state();
    if (state.blocked) return this.beat() % 2 === 0 ? 'lean-a' : 'lean-b';
    if (state.taken === 0) return 'none';
    return state.taken % 2 === 0 ? 'hop-a' : 'hop-b';
  });
  protected readonly lean = computed(() => {
    const blocked = this.state().blocked;
    return blocked && this.#pressed ? LEAN[this.#pressed] : ([0, 0] as const);
  });
  protected readonly arrows = computed(() =>
    DIRECTIONS.map((direction) => ({
      direction,
      label: this.lexicon().directions[direction][this.langs().familiar],
      turn: `rotate(${String(TURN[direction])} 12 12)`,
    })),
  );
  protected readonly refused = computed(() => (this.state().blocked ? this.#pressed : null));

  protected press(direction: Direction): void {
    this.#pressed = direction;
    this.act.emit({ type: 'move', direction });
  }
}
