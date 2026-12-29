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
import { roleplayText } from '../../roleplay/roleplay.i18n';

/**
 * The Practice tab: the hub of the nine mini games (Phase 9, D-049), each playable at once; below them the card that
 * opens the roleplay scenes, whose door was the dock's Podi button until Podi got a tab of its own (D-065); and the
 * talk card, kept as the prototype drew it (shared/core.js tabBody()). Each game's card shows the place it is played
 * in (D-051); Podi waits beside the title.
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
  /**
   * The scripted "Talk with Podi" card. Learners do not get it: the Practice tab holds the nine games only (owner,
   * 2026-12-22). The conversation itself is kept for later, and the card with it as an internal tool (?lab), which
   * is how its tests and reference scenarios still reach it.
   */
  readonly talkCard = input(false);
  readonly openGame = output<PracticeGameId>();
  readonly talk = output();
  /** The scenes' card was pressed: the roleplay hub opens over the tab. */
  readonly roleplay = output();

  protected readonly games = PRACTICE_GAME_IDS;
  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly text = computed(() => practiceCopy[this.lang()]);
  /** The scenes' card says what the hub it opens says of itself. */
  protected readonly scenes = computed(() => {
    const lang = this.lang();
    return {
      kicker: roleplayText(lang, 'hubKicker'),
      title: roleplayText(lang, 'hubTitle'),
      lede: roleplayText(lang, 'hubLede'),
    };
  });
  protected readonly podi = computed(() =>
    renderDragon({ stage: this.podiStage(), anim: 'talk', mood: 'talk', size: 88 }),
  );
  protected readonly talkIcon = gameCoreIcon('talk');
}
