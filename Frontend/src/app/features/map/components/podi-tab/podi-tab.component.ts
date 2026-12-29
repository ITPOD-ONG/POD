import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { render as renderDragon } from '../../art/dragon';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';
import { podiTabCopy } from './podi-tab.i18n';

/**
 * Podi's tab (D-061): the section where Podi's story will be told, shown as "coming soon". A preview only: the
 * current story's title, the central "Start the story" button and "Podi's stories" under it are drawn as they will
 * be, both unavailable, and the page says that nothing opens yet. Podi stands on the stage at its current stage.
 */
@Component({
  selector: 'pod-podi-tab',
  imports: [ArtDirective],
  templateUrl: './podi-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PodiTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly podiStage = input.required<number>();
  /** Calm mode or reduced motion: Podi stands still. */
  readonly still = input(false);

  protected readonly copy = computed(() => podiTabCopy[this.lang()]);
  protected readonly soon = computed(() => mapCopy[this.lang()].soon);
  protected readonly podi = computed(() =>
    renderDragon({ stage: this.podiStage(), anim: this.still() ? 'still' : 'idle', size: 148 }),
  );
  protected readonly lock = gameIcon('lock');
  protected readonly sparkle = gameIcon('sparkle');
  protected readonly book = gameIcon('book');
}
