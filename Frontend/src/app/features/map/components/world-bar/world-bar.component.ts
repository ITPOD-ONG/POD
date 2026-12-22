import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';
import { WORLD_NAMES } from '../../world-names';

/** The current world at the top of every tab (book.js worldBar()); it leads back to the world selection. */
@Component({
  selector: 'pod-world-bar',
  imports: [ArtDirective],
  templateUrl: './world-bar.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldBarComponent {
  readonly lang = input.required<AccountLocale>();
  readonly worlds = output();

  protected readonly kicker = computed(() => mapCopy[this.lang()].worldKicker);
  /** The open world's name, in the interface's language (D-047). */
  protected readonly name = computed(() => WORLD_NAMES[this.lang()].ro0);
  protected readonly globe = icon('globe');
  protected readonly chev = icon('chev', 'w-chev');
}
