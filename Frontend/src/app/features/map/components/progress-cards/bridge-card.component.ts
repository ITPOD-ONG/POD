import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PLANKS, type BridgeCount } from '../../../../core/domain/map/map-progress';
import { icon } from '../../art/icons';
import { bridgeArt } from '../../art/progress-cards';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';

/**
 * The bridge card (ui/progress-cards.js bridgeCard()): the planks built of the twelve, the streak, the illustrated
 * bridge with the planks laid this visit animating in, and where the planks come from. Below the map on mobile and
 * in the desktop rail.
 */
@Component({
  selector: 'pod-bridge-card',
  imports: [ArtDirective],
  templateUrl: './bridge-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BridgeCardComponent {
  readonly lang = input.required<AccountLocale>();
  readonly bridge = input.required<BridgeCount>();
  readonly streak = input.required<number>();
  /** Planks laid since the drawing before, in the order they were laid. */
  readonly fresh = input.required<readonly number[]>();

  protected readonly sparkle = icon('sparkle');
  protected readonly view = computed(() => {
    const lang = this.lang(),
      b = this.bridge(),
      planks = translate(lang, 'planks', b.built, PLANKS);
    return {
      title: translate(lang, 'bridgeTitle'),
      planks,
      streak: translate(lang, 'streakDays', this.streak()),
      art: bridgeArt(b.built, this.fresh()),
      how:
        b.built >= PLANKS
          ? translate(lang, 'bridgeDone')
          : translate(lang, 'bridgeHow', b.daily, b.lessons),
    };
  });
}
