import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import type {
  GoalState,
  Suggestion,
  SuggestionTarget,
} from '../../../../core/domain/map/learning-goal';
import type { MapLesson } from '../../../../core/domain/map/map-progress';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy, translate } from '../../map.i18n';
import { profileCopy } from '../../profile.i18n';
import type { LearnerAge, LearnerJob } from '../../services/map-store.service';
import {
  AccountPanelComponent,
  type AccountAction,
} from '../account-panel/account-panel.component';
import { ProgressPanelComponent } from '../progress-panel/progress-panel.component';

/**
 * The Profile tab (D-047, D-048): the card "Your character", with the learner's character and Podi side by side, who
 * the learner is (name, level, age group, job) and two buttons ("Edit your character" opens the avatar studio, "Edit
 * Podi" opens Podi's accessories); the progress panel (the figures, the daily learning-time goal and what to learn
 * now); and the account section (D-039): signing out and deleting the account. The settings are in the settings
 * sheet (the gear), not here.
 */
@Component({
  selector: 'pod-profile-tab',
  imports: [AccountPanelComponent, ArtDirective, ProgressPanelComponent],
  templateUrl: './profile-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly podiStage = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  readonly name = input.required<string>();
  readonly age = input.required<LearnerAge>();
  readonly job = input.required<LearnerJob>();
  readonly xp = input.required<number>();
  readonly streak = input.required<number>();
  readonly done = input.required<number>();
  readonly lessonCount = input.required<number>();
  /** Today's learning time against the daily goal, and what to learn now (D-048). */
  readonly study = input.required<GoalState>();
  readonly suggestions = input.required<readonly Suggestion[]>();
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly openStudio = output();
  readonly openPodi = output();
  /** A suggestion's button: the page leads to that lesson. */
  readonly openSuggestion = output<SuggestionTarget>();
  /** The account action the page is carrying out, and whether deleting the account failed. */
  readonly accountBusy = input<AccountAction | null>(null);
  readonly deleteFailed = input(false);
  readonly logout = output();
  readonly deleteAccount = output();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly own = computed(() => profileCopy[this.lang()]);
  protected readonly ageName = computed(() => translate(this.lang(), `age_${this.age()}`));
  protected readonly jobName = computed(() => translate(this.lang(), `job_${this.job()}`));

  protected readonly shirt = icon('shirt');
  protected readonly sparkle = icon('sparkle');
  /** The learner's character, named, and Podi waving beside it. */
  protected readonly characterArt = computed(
    () =>
      renderAvatar(this.avatar(), { size: 104, label: this.name() }) +
      renderDragon({
        stage: this.podiStage(),
        size: 108,
        anim: 'wave',
        label: this.copy().podiName,
      }),
  );
}
