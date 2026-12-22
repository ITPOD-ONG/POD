import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PRACTICE_GAME_IDS, type PracticeGameId } from '../../../../core/domain/practice/types';
import { gameCoreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';
import { PracticeSceneComponent } from '../../practice/art/practice-scene.component';
import { PracticePodiComponent } from '../../practice/podi/practice-podi.component';
import { practiceCopy } from '../../practice/practice.i18n';

/**
 * The Practice tab: the hub of the nine mini games (Phase 9, D-044), each playable at once, and below them the talk
 * card, kept as the prototype drew it (shared/core.js tabBody()). Each card shows the place its game is played in
 * (D-046); Podi waits beside the title.
 */
@Component({
  selector: 'pod-practice-tab',
  imports: [ArtDirective, PracticePodiComponent, PracticeSceneComponent],
  templateUrl: './practice-tab.component.html',
  styleUrl: './practice-tab.component.css',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticeTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly podiStage = input.required<number>();
  readonly openGame = output<PracticeGameId>();
  readonly talk = output();

  protected readonly games = PRACTICE_GAME_IDS;
  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly text = computed(() => practiceCopy[this.lang()]);
  protected readonly podi = computed(() =>
    renderDragon({ stage: this.podiStage(), anim: 'talk', mood: 'talk', size: 88 }),
  );
  protected readonly talkIcon = gameCoreIcon('talk');
}
