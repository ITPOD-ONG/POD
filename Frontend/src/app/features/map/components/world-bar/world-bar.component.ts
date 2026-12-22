import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';

/** The current world at the top of the Profile tab only (book.js worldBar(), D-045); it leads to the world selection. */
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
  protected readonly globe = icon('globe');
  protected readonly chev = icon('chev', 'w-chev');
}
