import type { PracticeCopy } from '../practice.i18n';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { PisicaAction, PisicaState } from '../../../../core/domain/practice/games/pisica';
import {
  fill,
  type CatPlace,
  type PisicaRound,
  type PracticeLangs,
  type PracticeLexicon,
} from '../../../../core/domain/practice/types';

/** Where the cat sits for each place (the table stands in the middle of a 160 × 116 room). */
const CAT_AT: Readonly<Record<CatPlace, string>> = {
  on: 'translate(65 23)',
  under: 'translate(65 68)',
  left: 'translate(11 68)',
  right: 'translate(119 68)',
};

/**
 * Unde e pisica? The sentence is in the language being learnt; the four rooms are told apart by where the cat sits
 * and, for a screen reader, by a description in the language the learner already knows.
 *
 * The four rooms are one drawing and their cats move alike, so nothing but the cat's place tells them apart. A room
 * that was judged carries a tick or a cross as well as its colour.
 */
@Component({
  selector: 'pod-pisica-game',
  template: `
    <p class="pg-say" data-practice-prompt [attr.lang]="langs().target">{{ sentence() }}</p>
    <div class="pg-grid">
      @for (scene of scenes(); track scene.place) {
        <button
          type="button"
          class="opt pg-pic room"
          [class.is-wrong]="scene.wrong"
          [class.is-correct]="scene.right"
          [attr.data-practice-value]="scene.place"
          [attr.aria-label]="scene.label"
          [disabled]="state().done"
          (click)="act.emit({ type: 'pick', place: scene.place })"
        >
          <svg viewBox="0 0 160 116" aria-hidden="true" focusable="false">
            <path fill="#FDEBD0" d="M0 0h160v116H0Z" />
            <path fill="#EBC9A2" d="M0 84h160v32H0Z" />
            <path fill="#DDB486" d="M0 84h160v4H0Z" />
            <rect x="12" y="10" width="36" height="32" rx="4" fill="#C98B4A" />
            <path fill="#BFE6F2" d="M16 14h12v24H16ZM32 14h12v24H32Z" />
            <path fill="#FFF8EA" d="M18 30c3-5 7-5 9 0ZM33 26c3-6 8-6 10 0Z" />
            <rect x="118" y="12" width="30" height="24" rx="3" fill="#C98B4A" />
            <path fill="#FFF8EA" d="M121 15h24v18h-24Z" />
            <path fill="#9FD07C" d="M121 33l8-10 6 6 4-4 6 8Z" />
            <circle cx="139" cy="20" r="2.500" fill="#FFC83D" />
            <ellipse cx="80" cy="102" rx="58" ry="9" fill="#F27E62" opacity=".42" />
            <ellipse cx="80" cy="99" rx="30" ry="4" fill="#1E2A3B" opacity=".12" />
            <path fill="#8A5A2B" d="M55 60h6v39h-6ZM99 60h6v39h-6Z" />
            <rect x="48" y="53" width="64" height="9" rx="4" fill="#C98B4A" />
            <path fill="#B37A3C" d="M50 59h60v3a2 2 0 0 1-2 2H52a2 2 0 0 1-2-2Z" />
            <g [attr.transform]="scene.at">
              <g class="cat">
                <path
                  class="tail"
                  fill="none"
                  stroke="#D98A2B"
                  stroke-width="3.500"
                  stroke-linecap="round"
                  d="M24 26c6 0 7-9 2-12"
                />
                <ellipse cx="15" cy="23" rx="11" ry="7" fill="#F2A541" />
                <ellipse cx="15" cy="25.500" rx="6" ry="3.500" fill="#FBD08B" />
                <path fill="#F2A541" d="M6 10l1-9 6 5h4l6-5 1 9a9 9 0 1 1-18 0Z" />
                <path
                  fill="#F27E62"
                  d="M8.500 6.500 9 3.500l2.500 2ZM21.500 6.500 21 3.500l-2.500 2Z"
                />
                <path
                  fill="none"
                  stroke="#D98A2B"
                  stroke-width="1.400"
                  stroke-linecap="round"
                  d="M15 4.500v3M12 5v2M18 5v2"
                />
                <g class="eyes" fill="#1E2A3B">
                  <circle cx="11.500" cy="11" r="1.500" />
                  <circle cx="18.500" cy="11" r="1.500" />
                </g>
                <path fill="#F27E62" d="M14 14h2l-1 1.500Z" />
                <path
                  fill="none"
                  stroke="#FFF8EA"
                  stroke-width="1"
                  stroke-linecap="round"
                  d="M5.500 13.500l-4-1M5.500 15.500l-4 1M24.500 13.500l4-1M24.500 15.500l4 1"
                />
              </g>
            </g>
          </svg>
          @if (scene.right || scene.wrong) {
            <svg class="pg-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="12" [attr.fill]="scene.right ? '#5CAA3E' : '#DD6449'" />
              <path
                fill="none"
                stroke="#fff"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                [attr.d]="scene.right ? 'M7 12.500l3.500 3.500L17 9' : 'M8 8l8 8M16 8l-8 8'"
              />
            </svg>
          }
        </button>
      }
    </div>
  `,
  styles: `
    .room {
      min-height: 0;
      padding: 0 0 6px;
      overflow: hidden;
    }
    .room > svg:first-child {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 20px 20px 14px 14px;
    }
    .room.is-correct {
      outline: 4px solid var(--g-leaf);
      outline-offset: -4px;
    }
    .room.is-wrong {
      outline: 4px solid var(--g-coral);
      outline-offset: -4px;
    }
    .tail {
      transform-box: fill-box;
      transform-origin: 0% 100%;
      animation: tail 2.6s ease-in-out infinite alternate;
    }
    .eyes {
      transform-box: fill-box;
      transform-origin: 50% 50%;
      animation: blink 4.8s ease-in-out infinite;
    }
    .is-correct .cat {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: hop 0.5s var(--ease) 2;
    }
    @keyframes tail {
      from {
        transform: rotate(-9deg);
      }
      to {
        transform: rotate(10deg);
      }
    }
    @keyframes blink {
      0%,
      92%,
      100% {
        transform: scaleY(1);
      }
      96% {
        transform: scaleY(0.1);
      }
    }
    @keyframes hop {
      40% {
        transform: translateY(-5px) scale(0.97, 1.04);
      }
      75% {
        transform: translateY(0) scale(1.04, 0.96);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PisicaGameComponent {
  readonly round = input.required<PisicaRound>();
  readonly state = input.required<PisicaState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  /** The drawings' names, in the interface's language. */
  readonly pictures = input.required<PracticeCopy['pictures']>();
  readonly act = output<PisicaAction>();

  /** The step in play; after the last one, the last sentence stays. */
  readonly #at = computed(() => Math.min(this.state().at, this.round().places.length - 1));
  protected readonly sentence = computed(() => {
    const place = this.round().places[this.#at()];
    return place ? this.#describe(place, this.langs().target) : '';
  });
  protected readonly scenes = computed(() => {
    const state = this.state();
    const asked = this.round().places[this.#at()];
    return (state.orders[this.#at()] ?? []).map((place) => ({
      place,
      at: CAT_AT[place],
      label: this.pictures().cat[place],
      wrong: place === state.wrong,
      // Shown only once the round is over: until then no room is marked as the right one.
      right: state.done && place === asked,
    }));
  });

  #describe(place: CatPlace, lang: 'ro' | 'hu'): string {
    const lexicon = this.lexicon();
    return fill(lexicon.catSentence[lang], lexicon.places[place][lang]);
  }
}
