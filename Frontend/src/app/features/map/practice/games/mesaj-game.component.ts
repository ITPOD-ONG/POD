import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { MesajAction, MesajState } from '../../../../core/domain/practice/games/mesaj';
import type {
  MesajRound,
  PracticeLangs,
  PracticeLexicon,
} from '../../../../core/domain/practice/types';
import type { PracticeCopy } from '../practice.i18n';

/**
 * Mesager în familie: two messages in the language being learnt, the second correcting the first; the learner chooses
 * what to pass on, in the language they know. A wrong choice is explained and cannot be chosen again.
 *
 * The two messages are a conversation: one sender, a portrait, two bubbles in the order they came, each with its
 * label. Both bubbles look alike: which one counts, and what it changes, is for the learner to read. The replies
 * stand apart below, on their own ground.
 */
@Component({
  selector: 'pod-mesaj-game',
  template: `
    <div class="chat pg-board" data-practice-prompt [attr.lang]="langs().target">
      <p class="from">
        <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
          <circle cx="20" cy="20" r="20" fill="#FFE7A6" />
          <path fill="#8A5A2B" d="M5 19C5 8 12 3 20 3s15 5 15 16c-7-8-23-8-30 0Z" />
          <circle cx="14" cy="22" r="2" fill="#1E2A3B" />
          <circle cx="26" cy="22" r="2" fill="#1E2A3B" />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="2"
            stroke-linecap="round"
            d="M15 29c3 2.500 7 2.500 10 0"
          />
          <circle cx="9" cy="26" r="2.500" fill="#F0877C" opacity=".6" />
          <circle cx="31" cy="26" r="2.500" fill="#F0877C" opacity=".6" />
        </svg>
        <b>{{ sender() }}</b>
      </p>
      <div class="msg">
        <span class="when" lang="">{{ copy().firstMessage }}</span>
        <p class="pg-say">{{ text().first }}</p>
      </div>
      <div class="msg is-later">
        <span class="when" lang="">{{ copy().laterMessage }}</span>
        <p class="pg-say">{{ text().correction }}</p>
      </div>
    </div>
    <div class="reply">
      @if (state().wrong.length > 0 && !state().done) {
        <p class="pg-sub" data-practice-hint [attr.lang]="langs().familiar">{{ text().hint }}</p>
      }
      <div class="q-opts" [attr.lang]="langs().familiar">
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
    </div>
  `,
  styles: `
    .chat {
      display: grid;
      gap: 10px;
      padding: 12px 14px 14px;
    }
    .from {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      font-size: 16px;
      color: var(--pg-a-deep);
    }
    .from svg {
      flex: none;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      box-shadow: 0 0 0 3px #fff;
    }
    /* The messages hang from one line down the left, in the order they came. */
    .msg {
      position: relative;
      margin-left: 19px;
      padding-left: 22px;
      border-left: 3px dotted color-mix(in srgb, var(--pg-a) 60%, #fff);
      animation: arrive 0.32s var(--ease) both;
    }
    .msg.is-later {
      animation-delay: 0.28s;
    }
    .msg::before {
      content: '';
      position: absolute;
      top: 4px;
      left: -8px;
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: var(--pg-a);
      box-shadow: 0 0 0 3px var(--pg-wash);
    }
    .when {
      display: block;
      margin-bottom: 4px;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--pg-a-deep);
    }
    .msg .pg-say {
      margin: 0;
      border-radius: 4px 18px 18px 18px;
      font-size: 19px;
    }
    @keyframes arrive {
      from {
        opacity: 0;
        transform: translateY(8px) scale(0.97);
      }
    }
    .reply {
      padding-top: 12px;
      border-top: 3px solid color-mix(in srgb, var(--pg-a) 26%, transparent);
    }
    .reply .pg-sub {
      padding: 8px 12px;
      border-radius: 12px;
      background: #f4e8cf;
      color: #5a4326;
    }
    .opt {
      font-size: 17px;
    }
    .mark {
      flex: none;
      width: 24px;
      height: 24px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MesajGameComponent {
  readonly round = input.required<MesajRound>();
  readonly state = input.required<MesajState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  readonly copy = input.required<PracticeCopy>();
  readonly act = output<MesajAction>();

  protected readonly sender = computed(() => this.lexicon().messages.sender[this.langs().target]);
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
