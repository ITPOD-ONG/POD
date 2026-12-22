import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { gameCoreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';

/** The review words shown on the Practice tab (shared/core.js tabBody()). */
const REVIEW_WORDS = [
  ['mamă', 'anya'],
  ['trei', 'három'],
  ['mulțumesc', 'köszönöm'],
  ['frate', 'testvér'],
] as const;

/** The Practice tab: the review set, the talk card and the endless mode to come (shared/core.js tabBody()). */
@Component({
  selector: 'pod-practice-tab',
  imports: [ArtDirective],
  templateUrl: './practice-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticeTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly podiStage = input.required<number>();
  readonly review = output();
  readonly talk = output();

  protected readonly words = REVIEW_WORDS;
  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly podi = computed(() =>
    renderDragon({ stage: this.podiStage(), anim: 'talk', mood: 'talk', size: 88 }),
  );
  protected readonly talkIcon = gameCoreIcon('talk');
}
