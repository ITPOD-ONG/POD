import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { render as renderDragon } from '../../art/dragon';
import { ArtDirective } from '../../directives/art.directive';

/**
 * How Podi takes part in a game:
 *   idle   breathing and blinking (the rig's own life)
 *   think  a slow tilt of the head while the learner works
 *   cheer  a hop for a right step
 *   oops   a small kind nod after a slip: never a frown, never a shake of the head
 *   party  the end of a set
 */
export type PodiMood = 'idle' | 'think' | 'cheer' | 'oops' | 'party';

/** The rig animation each mood plays (art/dragon.ts, styles/dragon.css). */
const RIG: Readonly<Record<PodiMood, string>> = {
  idle: 'idle',
  think: 'idle',
  cheer: 'celebrate',
  oops: 'nod',
  party: 'celebrate',
};

/**
 * Podi in Practice (Phase 9, D-046): the map's own dragon, at the stage the learner has reached, with one of five
 * moods. One component for the hub, the game layer and the nine games, so no game draws or animates its own mascot.
 *
 * Decorative: whatever Podi reacts to is also said in text. A new `beat` replays the mood's animation (the same mood
 * twice in a row is two reactions). Calm mode and reduced motion still every loop (styles/dragon.css and the
 * layer's stylesheet).
 */
@Component({
  selector: 'pod-practice-podi',
  imports: [ArtDirective],
  template: `<span [class]="classes()" [podArt]="art()"></span>`,
  // Unencapsulated: the rig is inserted as markup, which a scoped style would not reach.
  styles: `
    pod-practice-podi {
      display: block;
      flex: none;
      line-height: 0;
    }
    .pg-podi {
      display: block;
    }
    .pg-podi .dragon {
      display: block;
    }
    .pg-podi.is-think .d-head {
      transform-box: fill-box;
      transform-origin: 50% 90%;
      animation: pg-podi-think 5.6s ease-in-out infinite;
    }
    .pg-podi.is-party .dragon {
      transform-origin: 50% 100%;
      animation: pg-podi-party 0.8s var(--ease) 0.2s 2;
    }
    @keyframes pg-podi-think {
      0%,
      52%,
      100% {
        transform: rotate(0);
      }
      62%,
      88% {
        transform: rotate(-8deg);
      }
    }
    @keyframes pg-podi-party {
      40% {
        transform: translateY(-9px) scale(0.98, 1.03);
      }
      70% {
        transform: translateY(0) scale(1.04, 0.96);
      }
    }
    .is-calm .pg-podi .dragon {
      animation: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      :root:not(.pod-motion) .pg-podi .dragon {
        animation: none !important;
      }
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticePodiComponent {
  /** Podi as the learner has seen it. */
  readonly stage = input(0);
  readonly mood = input<PodiMood>('idle');
  readonly size = input(72);
  /** Changes with every reaction, so that the same mood plays again. */
  readonly beat = input(0);

  protected readonly classes = computed(() => `pg-podi is-${this.mood()}`);
  protected readonly art = computed(() => {
    // Read for its change alone: a new drawing restarts the rig's animation.
    this.beat();
    const mood = this.mood();
    return renderDragon({
      stage: this.stage(),
      anim: RIG[mood],
      mood: mood === 'cheer' || mood === 'party' ? 'happy' : 'idle',
      size: this.size(),
    });
  });
}
