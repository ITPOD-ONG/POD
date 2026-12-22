import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import type { RegionInfo } from '../../../../core/domain/map/map-progress';
import { REGIONS, type RegionId } from '../../../../core/domain/map/world-map';
import { regionMedal } from '../../art/progress-cards';
import { ArtDirective } from '../../directives/art.directive';
import { translate, translateAny } from '../../map.i18n';

/**
 * The journey card (ui/progress-cards.js journeyCard()): one row per region with its medal, its state in words, what
 * it holds (or when it opens) and its growth bar. Below the map on mobile and in the desktop rail.
 */
@Component({
  selector: 'pod-journey-card',
  imports: [ArtDirective],
  templateUrl: './journey-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JourneyCardComponent {
  readonly lang = input.required<AccountLocale>();
  readonly regions = input.required<Readonly<Record<RegionId, RegionInfo>>>();

  protected readonly view = computed(() => {
    const lang = this.lang(),
      R = this.regions();
    return {
      kicker: translate(lang, 'journeyKicker'),
      title: translate(lang, 'journeyTitle'),
      rows: REGIONS.map((r) => {
        const i = R[r.id];
        return {
          id: r.id,
          cls: `w-region is-${i.st}`,
          medal: regionMedal(i.st),
          name: translate(lang, `r_${r.id}`),
          state:
            i.st === 'done'
              ? translate(lang, 'rs_done')
              : i.st === 'now'
                ? translate(lang, 'rs_now', i.done, i.total)
                : i.st === 'future'
                  ? translate(lang, 'rs_future')
                  : translate(lang, 'rs_locked'),
          what:
            i.st === 'locked' || i.st === 'future'
              ? translateAny(lang, `ru_${r.id}`)
              : translateAny(lang, `rc_${r.id}`),
          bar: [1, 2, 3].map((k) => (i.stage >= k ? 'on' : '')),
        };
      }),
    };
  });
}
