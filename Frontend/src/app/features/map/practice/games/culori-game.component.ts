import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { CuloriAction, CuloriState } from '../../../../core/domain/practice/games/culori';
import {
  PAINT_IDS,
  type CuloriRound,
  type MixId,
  type PaintId,
  type PracticeLangs,
  type PracticeLexicon,
} from '../../../../core/domain/practice/types';
import type { PracticeCopy } from '../practice.i18n';
import { COLOUR_THING_ART } from './culori-things';

/** The team's simplified paint model. Every colour is always named in text beside its paint. */
const HEX: Readonly<Record<PaintId | MixId, string>> = {
  yellow: '#FFCA28',
  blue: '#3783E7',
  red: '#EA3E58',
  green: '#25A969',
  orange: '#FF8421',
  purple: '#9742C5',
};
/** The canvas before any paint reaches it. */
const BARE = '#FFF8EA';

/**
 * Atelierul de culori: first two paints are mixed into the colour asked for, then the sentence about the mixed
 * colour is completed with the word in its right form. Colours are never told apart by colour alone.
 *
 * The two tasks are two steps with their own names: painting on the easel, then the sentence. The easel shows what
 * the sentence is about (the round's `thing`: a dress for "Rochia este ___."), from the first step on, and it takes
 * the paints as they are poured: one side, the other, then the mix. A wrong mix is shown as what it made.
 */
@Component({
  selector: 'pod-culori-game',
  template: `
    <ol class="stages" aria-hidden="true">
      <li [class.is-now]="state().stage === 'mix'" [class.is-done]="state().stage === 'word'">
        <span>1</span>{{ copy().mixStep }}
      </li>
      <li [class.is-now]="state().stage === 'word'"><span>2</span>{{ copy().wordStep }}</li>
    </ol>
    <p class="pg-say" data-practice-prompt [attr.lang]="langs().target">{{ prompt() }}</p>
    <div class="studio pg-board">
      <svg class="easel" viewBox="0 0 120 132" aria-hidden="true" focusable="false">
        <path
          fill="none"
          stroke="#8A5A2B"
          stroke-width="6"
          stroke-linecap="round"
          d="M30 104 22 128M90 104l8 24M60 100v28"
        />
        <rect x="8" y="4" width="104" height="100" rx="6" fill="#C98B4A" />
        <rect x="14" y="10" width="92" height="88" rx="3" fill="#EAF6FB" />
        <path fill="#FFF" d="M20 80c4-7 13-7 16 0ZM82 30c4-8 14-8 18 0Z" opacity=".9" />
        <path fill="#BFE3A1" d="M14 88c20-8 40-6 58 0s24 2 34-2v12H14Z" />
        <clipPath id="culori-thing"><path [attr.d]="art().body" /></clipPath>
        <g
          class="thing"
          [class.is-full]="!!paint().whole"
          [attr.data-practice-thing]="round().thing"
        >
          <g clip-path="url(#culori-thing)">
            <rect x="14" y="10" width="46" height="88" [attr.fill]="paint().left" />
            <rect x="60" y="10" width="46" height="88" [attr.fill]="paint().right" />
          </g>
          @for (part of art().parts; track $index) {
            <path
              [attr.d]="part.d"
              [attr.fill]="part.fill ?? 'none'"
              [attr.stroke]="part.stroke ?? null"
              stroke-width="4"
              stroke-linecap="round"
            />
          }
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="1.500"
            stroke-linecap="round"
            opacity=".28"
            [attr.d]="art().lines"
          />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="2"
            stroke-linejoin="round"
            opacity=".5"
            [attr.d]="art().body"
          />
        </g>
      </svg>
      @if (state().stage === 'mix') {
        <div class="pots" [attr.lang]="langs().target">
          @for (pot of paints(); track pot.id) {
            <button
              type="button"
              class="opt pg-pic pot"
              [attr.aria-pressed]="pot.picked"
              [attr.data-practice-value]="pot.id"
              (click)="act.emit({ type: 'pour', paint: pot.id })"
            >
              <svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">
                <path fill="#C98B4A" d="M7 6h30v6H7Z" />
                <path fill="#FFF8EA" d="M9 12h26l-2 26a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3Z" />
                <path
                  [attr.fill]="pot.hex"
                  d="M10 20h24l-1.500 18a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3Z"
                />
                @if (pot.picked) {
                  <path
                    fill="none"
                    stroke="#fff"
                    stroke-width="3.500"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M16 30l4.500 4.500L28 26"
                  />
                }
              </svg>
              <span>{{ pot.name }}</span>
            </button>
          }
        </div>
      } @else {
        <p class="mixed" [attr.lang]="langs().target">
          <span class="swatch" [style.background]="goal().hex"></span>
          <span>{{ goal().name }}</span>
        </p>
      }
    </div>
    @if (state().stage === 'mix') {
      <button
        type="button"
        class="btn"
        data-action="practice-clear"
        [disabled]="state().picked.length === 0"
        (click)="act.emit({ type: 'clear' })"
      >
        {{ copy().clear }}
      </button>
    } @else {
      <p class="pg-say sentence" data-practice-sentence [attr.lang]="langs().target">
        {{ text().sentence }}
      </p>
      <div class="q-opts" [attr.lang]="langs().target">
        @for (choice of choices(); track choice.id) {
          <button
            type="button"
            class="opt"
            [class.is-wrong]="choice.wrong"
            [class.is-correct]="choice.right"
            [attr.aria-disabled]="choice.wrong || state().done"
            [attr.data-practice-value]="choice.id"
            (click)="act.emit({ type: 'choose', id: choice.id })"
          >
            <span class="opt-txt">{{ choice.text }}</span>
            @if (choice.right || choice.wrong) {
              <svg class="mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="12" [attr.fill]="choice.right ? '#5CAA3E' : '#DD6449'" />
                <path
                  fill="none"
                  stroke="#fff"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  [attr.d]="choice.right ? 'M7 12.500l3.500 3.500L17 9' : 'M8 8l8 8M16 8l-8 8'"
                />
              </svg>
            }
          </button>
        }
      </div>
    }
  `,
  styles: `
    .stages {
      display: flex;
      gap: 8px;
      margin: 0 0 10px;
      padding: 0;
      list-style: none;
    }
    .stages li {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px 4px 4px;
      border-radius: 999px;
      background: #fff;
      font-size: 14px;
      font-weight: 800;
      color: #6f5230;
      opacity: 0.7;
    }
    .stages span {
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #e9dcc0;
      color: #5a4326;
      line-height: 1;
    }
    .stages .is-now {
      color: var(--pg-a-deep);
      opacity: 1;
      box-shadow: 0 0 0 2px var(--pg-a);
    }
    .stages .is-now span {
      background: var(--pg-a);
      color: #fff;
    }
    .stages .is-done span {
      background: var(--g-leaf);
      color: #fff;
    }
    .studio {
      display: grid;
      grid-template-columns: minmax(104px, 40%) minmax(0, 1fr);
      gap: 12px;
      align-items: center;
    }
    .easel {
      display: block;
      width: 100%;
      height: auto;
    }
    .thing rect {
      transition: fill 0.35s var(--ease);
    }
    .thing.is-full {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: lift 0.6s var(--g-press);
    }
    @keyframes lift {
      40% {
        transform: translateY(-5px) scale(1.04);
      }
    }
    .pots {
      display: grid;
      gap: 8px;
    }
    .pot {
      flex-direction: row;
      justify-content: flex-start;
      gap: 10px;
      min-height: 56px;
      padding: 6px 12px 10px 8px;
      font-size: 17px;
      text-align: left;
      overflow-wrap: anywhere;
    }
    .pot svg {
      flex: none;
      width: 40px;
      height: 40px;
      transition: transform 0.2s var(--g-press);
    }
    .pot[aria-pressed='true'] svg {
      transform: rotate(-14deg) translateY(-2px);
    }
    .swatch {
      display: block;
      flex: none;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      box-shadow:
        inset 0 -5px 0 rgba(0, 0, 0, 0.18),
        0 0 0 3px #fff,
        0 0 0 5px #e2cb9c;
    }
    .mixed {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 0 4px;
      font-size: 20px;
      font-weight: 800;
      color: var(--g-navy);
      overflow-wrap: anywhere;
    }
    .sentence {
      background: #fff;
      border-left: 6px solid var(--pg-a);
    }
    .opt {
      position: relative;
    }
    .mark {
      flex: none;
      width: 24px;
      height: 24px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CuloriGameComponent {
  readonly round = input.required<CuloriRound>();
  readonly state = input.required<CuloriState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  readonly copy = input.required<PracticeCopy>();
  readonly act = output<CuloriAction>();

  protected readonly prompt = computed(
    () => this.lexicon().mixPrompt[this.round().goal][this.langs().target],
  );
  protected readonly paints = computed(() =>
    PAINT_IDS.map((id) => ({
      id,
      hex: HEX[id],
      name: this.lexicon().paints[id][this.langs().target],
      picked: this.state().picked.includes(id),
    })),
  );
  protected readonly goal = computed(() => {
    const goal = this.round().goal;
    return { hex: HEX[goal], name: this.lexicon().paints[goal][this.langs().target] };
  });
  /** The drawing of what the sentence is about: the round's own, so the picture and the noun cannot differ. */
  protected readonly art = computed(() => COLOUR_THING_ART[this.round().thing]);
  /** What is on the easel: the mixed colour once there is one, else each side as its paint was poured. */
  protected readonly paint = computed(() => {
    const state = this.state();
    const whole =
      state.stage === 'word' ? HEX[this.round().goal] : state.made ? HEX[state.made] : null;
    const [first, second] = state.picked;
    return {
      whole,
      left: whole ?? (first ? HEX[first] : BARE),
      right: whole ?? (second ? HEX[second] : BARE),
    };
  });
  protected readonly text = computed(() => this.round().text[this.langs().target]);
  protected readonly choices = computed(() => {
    const state = this.state();
    const text = this.text();
    return state.order.map((id) => ({
      id,
      text: text.choices.find((choice) => choice.id === id)?.text ?? '',
      wrong: state.wrong.includes(id),
      right: state.done && id === text.answerId,
    }));
  });
}
