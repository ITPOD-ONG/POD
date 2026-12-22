import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PEOPLE, person } from '../../art/core-art';
import { render as renderDragon } from '../../art/dragon';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';

/** The Opportunities tab: the 2027 camp, the meetings (shared/core.js tabBody()) and a teaser of what comes (D-046). */
@Component({
  selector: 'pod-opps-tab',
  imports: [ArtDirective],
  templateUrl: './opps-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OppsTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly podiStage = input.required<number>();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly people = [person(PEOPLE.ilona), person(PEOPLE.ana, { pose: 'wave' })].join('');
  protected readonly bence = person(PEOPLE.bence);
  protected readonly more = [gameIcon('sparkle'), gameIcon('chest'), gameIcon('sparkle')].join('');
  protected readonly podi = computed(() =>
    renderDragon({ stage: this.podiStage(), anim: 'wave', size: 104 }),
  );
}
