import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  PIATA_CAPACITY,
  shoppingText,
  type PiataAction,
  type PiataState,
} from '../../../../core/domain/practice/games/piata';
import {
  fill,
  type PiataRound,
  type PracticeLangs,
  type PracticeLexicon,
  type ProductId,
} from '../../../../core/domain/practice/types';
import { PracticeArtComponent } from '../art/practice-art.component';
import type { PracticeCopy } from '../practice.i18n';

/**
 * Piața de sâmbătă: the shopping list is in the language being learnt; the learner fills the basket from the stall
 * and has it checked. The products are pictures, named for a screen reader in the language the learner knows.
 *
 * The stall is a row of crates under an awning, the list a note pinned beside it, the basket a wicker one. What is in
 * the basket is shown once per product with its number: a press on a crate adds one, a press on the basket takes one
 * out. Numbers are written as digits here and as words on the list: matching the two is the exercise.
 */
@Component({
  selector: 'pod-piata-game',
  imports: [PracticeArtComponent],
  template: `
    <div class="note">
      <span class="pin" aria-hidden="true"></span>
      <p class="pg-say" data-practice-prompt [attr.lang]="langs().target">{{ list() }}</p>
    </div>
    <div class="market pg-board">
      <span class="awning" aria-hidden="true"></span>
      <div class="stall">
        @for (product of stall(); track product.id) {
          <button
            type="button"
            class="opt pg-pic crate"
            [attr.aria-label]="product.name"
            [attr.data-practice-value]="product.id"
            [disabled]="state().done"
            (click)="act.emit({ type: 'add', product: product.id })"
          >
            <pod-practice-art [name]="product.id" />
            @if (product.count > 0) {
              <span class="count" aria-hidden="true">{{ product.count }}</span>
            }
          </button>
        }
      </div>
    </div>
    <div class="wicker">
      <svg class="handle" viewBox="0 0 120 30" aria-hidden="true" focusable="false">
        <path
          fill="none"
          stroke="#A8743A"
          stroke-width="7"
          stroke-linecap="round"
          d="M14 30C14 2 106 2 106 30"
        />
      </svg>
      <p class="pg-sub" data-practice-basket>
        {{ copy().basket }}: {{ state().basket.length }} / {{ capacity }}
        @if (state().basket.length === 0) {
          <span>· {{ copy().basketEmpty }}</span>
        }
      </p>
      <ul class="pg-row basket">
        @for (item of basket(); track item.id) {
          <li animate.enter="in" animate.leave="out">
            <button
              type="button"
              class="opt pg-chip"
              [class.bump-a]="item.count % 2 === 0"
              [class.bump-b]="item.count % 2 === 1"
              [attr.aria-label]="item.label"
              [attr.data-practice-basket-item]="item.id"
              [attr.data-practice-count]="item.count"
              [disabled]="state().done"
              (click)="act.emit({ type: 'remove', index: item.index })"
            >
              <pod-practice-art [name]="item.id" />
              <span class="times" aria-hidden="true">{{ item.count }}</span>
              <svg class="minus" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="12" fill="#F27E62" />
                <path stroke="#fff" stroke-width="3" stroke-linecap="round" d="M7 12h10" />
              </svg>
            </button>
          </li>
        }
      </ul>
    </div>
    <button
      type="button"
      class="btn btn-primary btn-block"
      data-action="practice-check"
      [disabled]="state().done"
      (click)="act.emit({ type: 'check' })"
    >
      {{ copy().check }}
    </button>
  `,
  styles: `
    .note {
      position: relative;
      margin: 4px 2px 16px;
      rotate: -1deg;
    }
    .note .pg-say {
      margin: 0;
      padding: 18px 16px 14px;
      border-radius: 6px 6px 16px 6px;
      background: #fff8ea;
      box-shadow:
        inset 0 -4px 0 #f1e3c6,
        0 3px 0 #e2cb9c;
    }
    .pin {
      position: absolute;
      z-index: 1;
      top: -7px;
      left: 50%;
      width: 16px;
      height: 16px;
      margin-left: -8px;
      border-radius: 50%;
      background: var(--pg-a);
      box-shadow: inset 0 -4px 0 var(--pg-a-deep);
    }
    .market {
      padding: 30px 12px 12px;
      overflow: hidden;
    }
    /* A striped awning with a scalloped edge. */
    .awning {
      position: absolute;
      inset: 0 0 auto;
      height: 18px;
      background: repeating-linear-gradient(90deg, var(--pg-a) 0 24px, #fff8ea 24px 48px);
    }
    .awning::after {
      content: '';
      position: absolute;
      inset: 100% 0 auto;
      height: 12px;
      background:
        radial-gradient(circle at 12px 0, var(--pg-a) 11.5px, transparent 12px) 0 0 / 48px 12px
          repeat-x,
        radial-gradient(circle at 12px 0, #fff8ea 11.5px, transparent 12px) 24px 0 / 48px 12px
          repeat-x;
    }
    .stall {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .crate {
      min-height: 86px;
      padding: 8px 6px 20px;
      background: #fff8ea;
      overflow: hidden;
    }
    /* The slats of the crate, in front of what lies in it. */
    .crate::after {
      content: '';
      position: absolute;
      inset: auto 0 0;
      height: 22px;
      background: repeating-linear-gradient(180deg, #c98b4a 0 9px, #b37a3c 9px 11px);
    }
    .crate pod-practice-art {
      width: 52px;
      height: 52px;
      transition: transform 0.18s var(--g-press);
    }
    .crate:active:not(:disabled) pod-practice-art {
      transform: translateY(-6px) scale(1.08);
    }
    .count {
      position: absolute;
      z-index: 1;
      top: 6px;
      right: 6px;
      display: grid;
      place-items: center;
      min-width: 24px;
      height: 24px;
      padding: 0 6px;
      border-radius: 12px;
      background: var(--g-navy);
      color: #fff;
      font-size: 14px;
      font-weight: 800;
      line-height: 1;
    }
    .wicker {
      position: relative;
      margin: 22px 0 16px;
      padding: 12px 12px 10px;
      border-radius: 14px 14px 30px 30px;
      background: repeating-linear-gradient(90deg, #e9c48f 0 14px, #e2b97f 14px 28px);
      box-shadow:
        inset 0 6px 0 #c98b4a,
        inset 0 -6px 0 #d3a568,
        0 4px 0 #b37a3c;
    }
    .handle {
      position: absolute;
      top: -22px;
      left: 50%;
      width: 120px;
      height: 30px;
      margin-left: -60px;
    }
    .wicker .pg-sub {
      position: relative;
      margin: 4px 0 8px;
      color: #5a3d14;
    }
    .basket {
      min-height: 56px;
    }
    .basket .pg-chip {
      gap: 6px;
      padding: 6px 8px 10px 8px;
    }
    .basket pod-practice-art {
      width: 36px;
      height: 36px;
    }
    .times {
      min-width: 1ch;
      font-size: 20px;
      font-weight: 800;
      color: var(--g-navy);
    }
    .minus {
      flex: none;
      width: 22px;
      height: 22px;
    }
    .basket li.in {
      animation: drop 0.3s var(--g-press);
    }
    .basket li.out {
      animation: lift 0.16s ease-in forwards;
    }
    .basket .bump-a .times {
      animation: bump-a 0.26s var(--g-press);
    }
    .basket .bump-b .times {
      animation: bump-b 0.26s var(--g-press);
    }
    @keyframes drop {
      from {
        opacity: 0;
        transform: translateY(-14px) scale(0.8);
      }
    }
    @keyframes lift {
      to {
        opacity: 0;
        transform: translateY(-10px) scale(0.8);
      }
    }
    @keyframes bump-a {
      40% {
        transform: scale(1.35);
      }
    }
    @keyframes bump-b {
      40% {
        transform: scale(1.35);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiataGameComponent {
  readonly round = input.required<PiataRound>();
  readonly state = input.required<PiataState>();
  readonly langs = input.required<PracticeLangs>();
  readonly lexicon = input.required<PracticeLexicon>();
  readonly copy = input.required<PracticeCopy>();
  readonly act = output<PiataAction>();

  protected readonly capacity = PIATA_CAPACITY;
  protected readonly list = computed(() =>
    shoppingText(this.round().items, this.langs().target, this.lexicon()),
  );
  protected readonly stall = computed(() => {
    const basket = this.state().basket;
    return this.state().stall.map((id) => ({
      id,
      name: this.#name(id),
      count: basket.filter((item) => item === id).length,
    }));
  });
  /** One entry per product, in the order each was first put in; a press takes out the one put in last. */
  protected readonly basket = computed(() => {
    const basket = this.state().basket;
    const seen: ProductId[] = [];
    for (const id of basket) if (!seen.includes(id)) seen.push(id);
    return seen.map((id) => ({
      id,
      index: basket.lastIndexOf(id),
      count: basket.filter((item) => item === id).length,
      label: fill(this.copy().remove, this.#name(id)),
    }));
  });

  /** A product's drawing, named in the interface's language. */
  #name(id: ProductId): string {
    return this.copy().pictures.products[id];
  }
}
