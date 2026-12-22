import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { FireAction, FireSide, FireState } from '../../../../core/domain/practice/games/fire';
import type { FireRound, PracticeLangs } from '../../../../core/domain/practice/types';
import type { PracticeCopy } from '../practice.i18n';

/** The threads' colours, in the order pairs are found. A pair is also numbered: colour is never its only mark. */
const THREADS = ['#C2557E', '#23A091', '#E0961B', '#3B7FC4', '#9156C0', '#5CAA3E'] as const;

/**
 * Fire bilingve: two columns of words, one in each language; a word of each, in either order, makes an attempt.
 * A found pair stays where it is, tied by a thread of its own colour and numbered on both sides, and can still be
 * focused.
 *
 * The threads are drawn without measuring the page: both columns have rows of one height, so a thread runs from the
 * middle of one row to the middle of another in a box as tall as the rows are many.
 */
@Component({
  selector: 'pod-fire-game',
  template: `
    <div class="loom pg-board">
      @for (side of sides(); track side.key) {
        <p class="pg-sub" [class.is-far]="side.key === 'familiar'" aria-hidden="true">
          {{ side.title }}
        </p>
      }
      @for (side of sides(); track side.key) {
        <div
          class="col"
          role="group"
          [class.is-far]="side.key === 'familiar'"
          [attr.aria-label]="side.title"
        >
          @for (word of side.words; track word.id) {
            <div class="cell">
              <button
                type="button"
                class="opt"
                [class.is-correct]="word.solved"
                [class.is-wrong]="word.missed"
                [style.--thread]="word.color"
                [attr.lang]="side.lang"
                [attr.aria-pressed]="word.picked"
                [attr.aria-disabled]="word.solved || state().done"
                [attr.data-practice-side]="side.key"
                [attr.data-practice-value]="word.id"
                (click)="act.emit({ type: 'pick', side: side.key, id: word.id })"
              >
                <span class="opt-txt">{{ word.text }}</span>
                @if (word.solved) {
                  <span class="knot" aria-hidden="true">{{ word.order }}</span>
                  <span class="sr-only">{{ copy().found }}</span>
                }
              </button>
            </div>
          }
        </div>
      }
      <svg
        class="threads"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        [attr.viewBox]="box()"
      >
        @for (thread of threads(); track thread.id) {
          <path class="thread" [attr.stroke]="thread.color" [attr.d]="thread.d" />
        }
        @if (loose(); as end) {
          <path class="loose" [attr.d]="end" />
        }
      </svg>
    </div>
  `,
  styles: `
    .loom {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 34px minmax(0, 1fr);
      padding: 12px 12px 8px;
    }
    .pg-sub {
      grid-row: 1;
      grid-column: 1;
      margin: 0 0 4px;
      color: var(--pg-a-deep);
    }
    .pg-sub.is-far {
      grid-column: 3;
    }
    .col {
      grid-row: 2;
      grid-column: 1;
      display: grid;
      grid-auto-rows: 1fr;
    }
    .col.is-far {
      grid-column: 3;
    }
    .cell {
      display: grid;
      padding: 5px 0;
    }
    .threads {
      grid-row: 2;
      grid-column: 2;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .thread,
    .loose {
      fill: none;
      stroke-width: 5;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
    }
    .thread {
      stroke-dasharray: 1000;
      animation: draw 0.5s var(--ease) both;
    }
    .loose {
      stroke: #b9a27a;
      stroke-dasharray: 2 9;
    }
    @keyframes draw {
      from {
        stroke-dashoffset: 1000;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
    .opt {
      --thread: #c9b993;
      position: relative;
      min-height: 56px;
      padding: 8px 12px 12px;
      font-size: 17px;
      overflow-wrap: anywhere;
      hyphens: auto;
    }
    /* The peg a thread is tied to, on the side that faces the other column. */
    .opt::after {
      content: '';
      position: absolute;
      top: 50%;
      right: -8px;
      width: 14px;
      height: 14px;
      margin-top: -9px;
      border-radius: 50%;
      background: var(--thread);
      box-shadow: 0 0 0 3px #fff;
    }
    .is-far .opt::after {
      right: auto;
      left: -8px;
    }
    .opt[aria-pressed='true'] {
      --thread: var(--g-gold-sh);
      transform: translateY(-2px);
    }
    .opt.is-correct {
      padding-right: 34px;
      background: #fff;
      color: var(--g-navy);
      box-shadow:
        inset 0 0 0 3px var(--thread),
        0 4px 0 color-mix(in srgb, var(--thread) 55%, #fff);
    }
    .knot {
      position: absolute;
      top: 50%;
      right: 8px;
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      margin-top: -14px;
      border-radius: 50%;
      background: var(--thread);
      color: #fff;
      font-size: 14px;
      font-weight: 800;
      line-height: 1;
    }
    @media (max-width: 340px) {
      .loom {
        grid-template-columns: minmax(0, 1fr) 24px minmax(0, 1fr);
        padding-inline: 10px;
      }
      .opt {
        padding-inline: 10px;
        font-size: 16px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FireGameComponent {
  readonly round = input.required<FireRound>();
  readonly state = input.required<FireState>();
  readonly langs = input.required<PracticeLangs>();
  readonly copy = input.required<PracticeCopy>();
  readonly act = output<FireAction>();

  protected readonly sides = computed(() => {
    const state = this.state();
    const pairs = this.round().pairs;
    const langs = this.langs();
    return (['target', 'familiar'] as const).map((key: FireSide) => {
      const lang = langs[key];
      return {
        key,
        lang,
        title: this.copy().langName[lang],
        words: state[key].map((id) => {
          const found = state.solved.indexOf(id);
          return {
            id,
            text: pairs.find((pair) => pair.id === id)?.[lang] ?? '',
            solved: found >= 0,
            order: found + 1,
            color: found >= 0 ? THREADS[found % THREADS.length] : null,
            picked: state.picked[key] === id,
            missed: state.missed?.[key] === id,
          };
        }),
      };
    });
  });
  /** As tall as the rows are many, 100 to a row. */
  protected readonly box = computed(() => `0 0 100 ${String(this.#rows() * 100)}`);
  protected readonly threads = computed(() => {
    const state = this.state();
    return state.solved.map((id, order) => {
      const from = this.#middle(state.target.indexOf(id));
      const to = this.#middle(state.familiar.indexOf(id));
      return {
        id,
        color: THREADS[order % THREADS.length],
        d: `M0 ${String(from)}C55 ${String(from)} 45 ${String(to)} 100 ${String(to)}`,
      };
    });
  });
  /** The loose end of the word that waits for its pair. */
  protected readonly loose = computed(() => {
    const state = this.state();
    const target = state.picked.target;
    const familiar = state.picked.familiar;
    if (target !== null && familiar === null) {
      const y = this.#middle(state.target.indexOf(target));
      return `M0 ${String(y)}C22 ${String(y)} 30 ${String(y + 26)} 44 ${String(y + 18)}`;
    }
    if (familiar !== null && target === null) {
      const y = this.#middle(state.familiar.indexOf(familiar));
      return `M100 ${String(y)}C78 ${String(y)} 70 ${String(y + 26)} 56 ${String(y + 18)}`;
    }
    return null;
  });

  readonly #rows = computed(() => Math.max(1, this.state().target.length));

  #middle(row: number): number {
    return row * 100 + 50;
  }
}
