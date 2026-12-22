import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import type { RadioAction, RadioState } from '../../../../core/domain/practice/games/radio';
import {
  fill,
  type PracticeLangs,
  type PracticeLexicon,
  type RadioRound,
} from '../../../../core/domain/practice/types';
import { PracticeArtComponent } from '../art/practice-art.component';
import { PracticePodiComponent, type PodiMood } from '../podi/practice-podi.component';
import { PRACTICE_VOICE } from '../practice-content';
import type { PracticeCopy } from '../practice.i18n';

/**
 * Radio Podi: the pictures are pressed in the order of a word list in the language being learnt.
 *
 * The list is meant to be heard. POD speaks only with approved human recordings (D-012, no synthetic speech), and
 * there are none for these words yet: the game says so and offers the list as text instead. Once PRACTICE_VOICE has
 * a recording of every word of a round, the same round is played by ear.
 *
 * Podi hosts from a studio desk. The studio is honest about its sound: the lamp is lit and a listen button shown
 * only when there is a recording to play; without one the lamp is dark, a crossed-out loudspeaker says so in words,
 * and nothing on the page moves as if sound were playing. Reading the list is a separate, clearly named control.
 */
@Component({
  selector: 'pod-radio-game',
  imports: [PracticeArtComponent, PracticePodiComponent],
  template: `
    <div class="studio pg-board">
      <pod-practice-podi
        class="host"
        [stage]="podiStage()"
        [mood]="mood()"
        [beat]="beat()"
        [size]="66"
      />
      <svg class="set" viewBox="0 0 150 92" aria-hidden="true" focusable="false">
        <path stroke="#1E2A3B" stroke-width="3" stroke-linecap="round" d="M34 30 58 8" />
        <circle cx="59" cy="7" r="3.500" fill="#F27E62" />
        <rect x="6" y="28" width="86" height="48" rx="10" fill="#127370" />
        <path fill="#0F6B63" d="M6 64h86v2a10 10 0 0 1-10 10H16A10 10 0 0 1 6 66Z" />
        <circle cx="31" cy="50" r="15" fill="#FFF8EA" />
        <circle cx="31" cy="50" r="10" fill="#E7D9B8" />
        <circle cx="31" cy="50" r="4" fill="#1E2A3B" />
        <rect x="54" y="37" width="30" height="10" rx="3" fill="#FFE7A6" />
        <path stroke="#D9573F" stroke-width="2.500" stroke-linecap="round" d="M65 37v10" />
        <circle cx="59" cy="59" r="4.500" fill="#FFC83D" />
        <circle cx="72" cy="59" r="4.500" fill="#FFC83D" />
        <circle cx="84" cy="59" r="3.500" [attr.fill]="heard() ? '#F27E62' : '#7FA9A4'" />
        <path fill="none" stroke="#1E2A3B" stroke-width="4" stroke-linecap="round" d="M124 78V54" />
        <path fill="#1E2A3B" d="M110 76h28v5h-28Z" />
        <rect x="114" y="22" width="20" height="34" rx="10" fill="#FFC83D" />
        <path fill="#F2A92A" d="M114 42h20v4a10 10 0 0 1-20 0Z" />
        <path
          stroke="#1E2A3B"
          stroke-width="2"
          stroke-linecap="round"
          opacity=".5"
          d="M119 30h10M119 35h10"
        />
        <path fill="#C98B4A" d="M0 80h150v12H0Z" />
        <path fill="#B37A3C" d="M0 80h150v4H0Z" />
      </svg>
    </div>
    <div class="channels">
      @if (heard()) {
        <button type="button" class="btn" data-action="practice-listen" (click)="listen()">
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M4 9h4l6-5v16l-6-5H4Z" />
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="2.500"
              stroke-linecap="round"
              d="M17.500 8.500a5 5 0 0 1 0 7"
            />
          </svg>
          {{ copy().listen }}
        </button>
      } @else {
        <p class="silent" data-practice-no-recording>
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M4 9h4l6-5v16l-6-5H4Z" />
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="2.500"
              stroke-linecap="round"
              d="M17 9.500l5 5M22 9.500l-5 5"
            /></svg
          ><span>{{ copy().noRecording }}</span>
        </p>
      }
      <button
        type="button"
        class="btn"
        data-action="practice-transcript"
        [attr.aria-expanded]="state().shown"
        (click)="act.emit({ type: 'transcript', shown: !state().shown })"
      >
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            fill="none"
            stroke="currentColor"
            stroke-width="2.500"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M6 3h9l4 4v14H6ZM9.500 12h6M9.500 16h6"
          />
        </svg>
        {{ state().shown ? copy().hideText : copy().showText }}
      </button>
    </div>
    @if (state().shown) {
      <ol class="pg-row words" data-practice-prompt [attr.lang]="langs().target">
        @for (word of words(); track $index) {
          <li [class.is-done]="$index < state().at" [attr.data-practice-word]="word.id">
            {{ word.text }}
          </li>
        }
      </ol>
    }
    <div class="progress">
      <p class="pg-sub at" data-practice-position>{{ position() }}</p>
      <span class="pips" aria-hidden="true">
        @for (word of words(); track $index) {
          <i [class.is-done]="$index < state().at" [class.is-now]="$index === state().at"></i>
        }
      </span>
    </div>
    <div class="pg-grid">
      @for (picture of pictures(); track picture.id) {
        <button
          type="button"
          class="opt pg-pic"
          [class.is-wrong]="picture.id === state().wrong"
          [attr.aria-label]="picture.name"
          [attr.data-practice-value]="picture.id"
          [disabled]="state().done"
          (click)="act.emit({ type: 'pick', product: picture.id })"
        >
          <pod-practice-art [name]="picture.id" />
          @if (picture.id === state().wrong) {
            <svg class="pg-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="12" fill="#DD6449" />
              <path stroke="#fff" stroke-width="3" stroke-linecap="round" d="M8 8l8 8M16 8l-8 8" />
            </svg>
          }
        </button>
      }
    </div>
  `,
  styles: `
    .studio {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 6px;
      padding: 10px 12px 0;
      overflow: hidden;
    }
    .host {
      margin-bottom: 2px;
    }
    .set {
      flex: 0 1 150px;
      min-width: 0;
      height: auto;
    }
    .channels {
      display: grid;
      gap: 10px;
      margin-bottom: 14px;
    }
    .btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
    }
    .ic {
      flex: none;
      width: 24px;
      height: 24px;
    }
    /* No recording: a plain notice, not a control, and plainly not playing. */
    .silent {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin: 0;
      padding: 10px 14px;
      border: 2px dashed #b9a27a;
      border-radius: 16px;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.35;
      color: #5a4326;
    }
    .silent .ic {
      margin-top: 1px;
      color: #8a7350;
    }
    /* A short, narrow window: a smaller studio and notice, so the pictures to tap come into sight sooner. */
    @media (max-height: 720px) and (max-width: 619.98px) {
      .studio {
        padding-top: 6px;
      }
      .set {
        flex-basis: 108px;
      }
      .channels {
        gap: 8px;
        margin-bottom: 10px;
      }
      .silent {
        padding: 8px 12px;
        font-size: 13.5px;
      }
    }
    /* The host's script: the list, read instead of heard. */
    .words {
      margin-bottom: 12px;
      padding: 12px;
      border-radius: 6px 6px 16px 6px;
      background: #fff8ea;
      box-shadow:
        inset 0 -4px 0 #f1e3c6,
        0 3px 0 #e2cb9c;
      counter-reset: word;
      animation: unfold 0.24s var(--ease);
    }
    .words li {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px 6px 6px;
      border-radius: 999px;
      background: #fff;
      box-shadow: inset 0 0 0 2px #f1e3c6;
      font-size: 18px;
      font-weight: 800;
      color: var(--g-navy);
      counter-increment: word;
    }
    .words li::before {
      content: counter(word);
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #e9dcc0;
      font-size: 14px;
      color: #5a4326;
    }
    .words .is-done {
      background: #e8f7da;
      box-shadow: inset 0 0 0 2px #cdebb3;
      color: #2f6b24;
    }
    .words .is-done::before {
      background: var(--g-leaf);
      color: #fff;
    }
    @keyframes unfold {
      from {
        opacity: 0;
        transform: translateY(-6px);
      }
    }
    .progress {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px 12px;
      margin-bottom: 10px;
    }
    .at {
      margin: 0;
    }
    .pips {
      display: flex;
      gap: 6px;
    }
    .pips i {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #e9dcc0;
    }
    .pips .is-done {
      background: var(--g-leaf);
    }
    .pips .is-now {
      background: var(--g-gold);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--g-gold) 32%, transparent);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGameComponent {
  readonly round = input.required<RadioRound>();
  readonly state = input.required<RadioState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  readonly copy = input.required<PracticeCopy>();
  readonly podiStage = input(0);
  /** How Podi, the host, takes the last step: the layer's one set of moods. */
  readonly mood = input<PodiMood>('idle');
  readonly beat = input(0);
  readonly act = output<RadioAction>();

  readonly #voice = inject(PRACTICE_VOICE);

  protected readonly words = computed(() =>
    this.round().items.map((id) => ({
      id,
      text: this.lexicon().products[id][this.langs().target],
    })),
  );
  /** Whether the whole list can be played from recordings. */
  protected readonly heard = computed(() =>
    this.words().every((word) => this.#voice.has(word.text)),
  );
  protected readonly position = computed(() => {
    const total = this.round().items.length;
    return fill(this.copy().listAt, Math.min(this.state().at + 1, total), total);
  });
  protected readonly pictures = computed(() =>
    this.state().pictures.map((id) => ({
      id,
      name: this.lexicon().products[id][this.langs().familiar],
    })),
  );

  protected listen(): void {
    this.#voice.play(this.words().map((word) => word.text));
  }
}
