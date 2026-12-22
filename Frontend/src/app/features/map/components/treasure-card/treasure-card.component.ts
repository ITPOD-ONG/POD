import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { contentLangAttr, contentLocale, type AccountLocale } from '../../../../core/domain/locale';
import { TREASURES, treasureRegion } from '../../../../core/domain/map/treasures';
import { icon } from '../../art/icons';
import { IC_KIND } from '../../art/treasure-art';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';

/**
 * The Surprises card (features/treasure.js cardHTML()): how many treasures were found, every one of them by title
 * with its kind's icon, the rest by the region to look in. Below the map on mobile and in the desktop rail.
 */
@Component({
  selector: 'pod-treasure-card',
  imports: [ArtDirective],
  templateUrl: './treasure-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreasureCardComponent {
  readonly lang = input.required<AccountLocale>();
  readonly found = input.required<ReadonlySet<string>>();

  protected readonly sparkle = icon('sparkle');
  protected readonly view = computed(() => {
    const lang = this.lang(),
      found = this.found();
    return {
      title: translate(lang, 'surprisesTitle'),
      count: translate(lang, 'found', found.size, TREASURES.length),
      hint: translate(lang, 'surpHint'),
      rows: TREASURES.map((t) => {
        const f = found.has(t.id);
        return {
          id: t.id,
          cls: f ? 'is-found' : '',
          icon: icon(f ? IC_KIND[t.kind] : 'lock'),
          lang: f ? contentLangAttr(lang) : null,
          text: f ? t.title[contentLocale(lang)] : translate(lang, `r_${treasureRegion(t)}`),
        };
      }),
    };
  });
}
