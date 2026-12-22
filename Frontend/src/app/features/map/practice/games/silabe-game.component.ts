import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { SilabeAction, SilabeState } from '../../../../core/domain/practice/games/silabe';
import {
  fill,
  type PracticeLangs,
  type PracticeLexicon,
  type SilabeRound,
} from '../../../../core/domain/practice/types';
import { PracticeArtComponent } from '../art/practice-art.component';
import type { PracticeCopy } from '../practice.i18n';

/**
 * Trenul silabelor: the pictured word, named in the language the learner knows, is built from syllable tiles in the
 * language being learnt. A tile goes to the first free wagon; a wagon is emptied by pressing it; neighbours can be
 * swapped. Nothing is dragged.
 *
 * The word waits on a station sign, the tiles on the platform, and the wagons stand behind an engine on their rails.
 * When the word is right the train pulls out a little way and puffs: it shows the order was right, it never hints at
 * it beforehand.
 */
@Component({
  selector: 'pod-silabe-game',
  imports: [PracticeArtComponent],
  template: `
    <div class="word">
      <span class="plate"><pod-practice-art [name]="round().picture" /></span>
      <p class="pg-say" data-practice-prompt [attr.lang]="langs().familiar">{{ meaning() }}</p>
    </div>
    <div class="yard pg-board" [class.is-done]="state().done">
      <span class="engine">
        <svg viewBox="0 0 64 60" aria-hidden="true" focusable="false">
          <g class="puffs" fill="#FFF8EA">
            <circle cx="22" cy="12" r="5" />
            <circle cx="14" cy="6" r="4" />
            <circle cx="28" cy="4" r="3" />
          </g>
          <path fill="#1E2A3B" d="M17 16h10v12H17Z" />
          <path fill="#127370" d="M6 28h30V16h18a6 6 0 0 1 6 6v26H6Z" />
          <path fill="#0F6B63" d="M6 40h54v8H6Z" />
          <rect x="41" y="21" width="13" height="12" rx="2" fill="#FFF8EA" />
          <path fill="#FFC83D" d="M2 44h6v6H2ZM36 12h24v5H36Z" />
          <circle cx="18" cy="50" r="8" fill="#1E2A3B" />
          <circle cx="46" cy="50" r="8" fill="#1E2A3B" />
          <circle cx="18" cy="50" r="3" fill="#FFC83D" />
          <circle cx="46" cy="50" r="3" fill="#FFC83D" />
        </svg>
      </span>
      <ol class="rail" [attr.lang]="langs().target">
        @for (wagon of wagons(); track wagon.index) {
          <li>
            <button
              type="button"
              class="opt pg-chip wagon"
              [class.is-empty]="!wagon.text"
              [attr.aria-label]="wagon.label"
              [attr.aria-disabled]="!wagon.text || state().done"
              [attr.data-practice-wagon]="wagon.index"
              (click)="act.emit({ type: 'remove', wagon: wagon.index })"
            >
              {{ wagon.text }}
            </button>
            @if (!wagon.last) {
              <button
                type="button"
                class="swap"
                [attr.aria-label]="wagon.swap"
                [attr.data-practice-swap]="wagon.index"
                [disabled]="state().done"
                (click)="act.emit({ type: 'swap', from: wagon.index, to: wagon.index + 1 })"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.500"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M4 9h15l-4-4M20 15H5l4 4"
                  />
                </svg>
              </button>
            }
          </li>
        }
      </ol>
    </div>
    <div class="pg-row tiles" [attr.lang]="langs().target">
      @for (tile of tiles(); track tile.id) {
        <button
          type="button"
          class="opt pg-chip tile"
          [attr.aria-disabled]="tile.used || state().done"
          [attr.data-practice-tile]="tile.id"
          [attr.data-practice-text]="tile.text"
          (click)="act.emit({ type: 'place', tile: tile.id })"
        >
          {{ tile.text }}
        </button>
      }
    </div>
    <button
      type="button"
      class="btn btn-primary btn-block"
      data-action="practice-check"
      [disabled]="state().done"
      (click)="act.emit({ type: 'check' })"
    >
      {{ copy().go }}
    </button>
  `,
  styles: `
    .word {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }
    /* The station's round sign. */
    .plate {
      flex: none;
      display: grid;
      place-items: center;
      width: 76px;
      height: 76px;
      border-radius: 50%;
      background: #fff;
      box-shadow:
        inset 0 0 0 4px var(--pg-a),
        0 4px 0 color-mix(in srgb, var(--pg-a) 40%, #e2cb9c);
    }
    .plate pod-practice-art {
      width: 50px;
      height: 50px;
    }
    .word .pg-say {
      flex: 1;
      min-width: 0;
      margin: 0;
    }
    .yard {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      row-gap: 12px;
      padding: 16px 12px 14px;
    }
    /* Each car stands on its own length of track, so a train that turns onto a second row keeps its rails. */
    .engine,
    .rail li {
      box-sizing: content-box;
      padding-bottom: 5px;
      border-bottom: 4px solid #8a5a2b;
      background: repeating-linear-gradient(90deg, #6f5230 0 5px, transparent 5px 16px) 0 100% /
        100% 5px no-repeat;
    }
    .engine {
      flex: none;
      width: 58px;
      height: 54px;
      padding-right: 2px;
      line-height: 0;
    }
    .engine svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .puffs {
      opacity: 0;
    }
    .rail {
      display: contents;
      list-style: none;
    }
    .rail li {
      display: flex;
      align-items: flex-end;
    }
    .wagon {
      position: relative;
      min-width: 58px;
      min-height: 50px;
      margin-bottom: 8px;
      padding: 6px 10px 10px;
      border-radius: 12px;
      background: #ffe9a6;
      box-shadow:
        inset 0 -5px 0 #f2c95e,
        inset 0 0 0 2px #e8b93f;
      font-size: 20px;
      animation: couple 0.26s var(--g-press);
    }
    /* Two wheels under every wagon. */
    .wagon::before,
    .wagon::after {
      content: '';
      position: absolute;
      bottom: -9px;
      left: 8px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #1e2a3b;
      box-shadow:
        inset 0 0 0 4px #1e2a3b,
        inset 0 0 0 7px #ffc83d;
    }
    .wagon::after {
      left: auto;
      right: 8px;
    }
    /* A filled wagon stays in full colour when the round is over: it is the word that was built. */
    .wagon:not(.is-empty)[aria-disabled='true'] {
      opacity: 1;
    }
    .wagon.is-empty {
      background: #fff;
      box-shadow: inset 0 0 0 2px #b9cfe8;
      opacity: 1;
      animation: none;
    }
    .swap {
      position: relative;
      display: grid;
      place-items: center;
      width: 36px;
      height: 44px;
      margin-bottom: 10px;
      padding: 0;
      border: 0;
      border-radius: 12px;
      background: none;
      color: var(--pg-a-deep);
      cursor: pointer;
    }
    /* A 44 px wide touch area for a 36 px wide sign between two wagons. */
    .swap::after {
      content: '';
      position: absolute;
      inset: 0 -4px;
    }
    .swap:focus-visible {
      outline: 3px solid var(--g-navy);
    }
    .swap:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .swap svg {
      width: 24px;
      height: 24px;
    }
    .tiles {
      margin-bottom: 16px;
    }
    .tile {
      font-size: 20px;
    }
    @keyframes couple {
      0% {
        transform: translateY(-8px) scale(0.92);
      }
    }
    /* The word is right: the train pulls out a little way and the engine puffs. */
    .is-done .engine,
    .is-done .rail li {
      animation: chug 0.9s var(--ease) 0.1s;
    }
    .is-done .puffs {
      animation: puff 0.9s ease-out 0.1s 2;
    }
    @keyframes chug {
      30% {
        translate: -6px 0;
      }
      60% {
        translate: 3px 0;
      }
    }
    @keyframes puff {
      0% {
        opacity: 0;
        translate: 0 6px;
      }
      30% {
        opacity: 1;
      }
      100% {
        opacity: 0;
        translate: -8px -10px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SilabeGameComponent {
  readonly round = input.required<SilabeRound>();
  readonly state = input.required<SilabeState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  readonly copy = input.required<PracticeCopy>();
  readonly act = output<SilabeAction>();

  /** The word in the language the learner knows: what the picture shows. */
  protected readonly meaning = computed(() =>
    this.round().word[this.langs().familiar].syllables.join(''),
  );
  protected readonly wagons = computed(() => {
    const state = this.state();
    const copy = this.copy();
    return state.rail.map((id, index) => {
      const text = state.tiles.find((tile) => tile.id === id)?.text ?? '';
      const name = fill(copy.wagon, index + 1);
      return {
        index,
        text,
        last: index === state.rail.length - 1,
        label: `${name}: ${text || copy.wagonEmpty}`,
        swap: `${name}: ${copy.swap}`,
      };
    });
  });
  protected readonly tiles = computed(() => {
    const rail = this.state().rail;
    return this.state().tiles.map((tile) => ({ ...tile, used: rail.includes(tile.id) }));
  });
}
