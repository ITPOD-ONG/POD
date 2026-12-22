import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { LanguageMenuComponent } from '../../../../shared/components/language-menu/language-menu.component';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy, translate } from '../../map.i18n';
import {
  OUTFITS,
  type LearnerAge,
  type LearnerJob,
  type Outfit,
} from '../../services/map-store.service';
import {
  AccountPanelComponent,
  type AccountAction,
} from '../account-panel/account-panel.component';

type OutfitChoice = Readonly<{ key: Outfit; pressed: string; thumb: string; label: string }>;

/**
 * The Profile tab: the learner's character (book.js), the learner, the stats, the settings and Podi's wardrobe
 * (shared/core.js tabBody() and wardrobeHTML()). The settings hold the interface's language, in the same menu as the
 * sign-in pages, and calm mode. The dragon wears no outfit, so the wardrobe changes only which
 * choice is pressed, as before. Below them, the account section (D-039): signing out and deleting the account.
 */
@Component({
  selector: 'pod-profile-tab',
  imports: [AccountPanelComponent, ArtDirective, LanguageMenuComponent],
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
  /** The Calm switch shows whether the map is still (calm mode or the device's request). */
  readonly still = input.required<boolean>();
  readonly outfit = input.required<Outfit>();
  readonly openStudio = output();
  readonly chooseLang = output<AccountLocale>();
  readonly toggleCalm = output();
  readonly chooseOutfit = output<Outfit>();
  /** The account action the page is carrying out, and whether deleting the account failed. */
  readonly accountBusy = input<AccountAction | null>(null);
  readonly deleteFailed = input(false);
  readonly logout = output();
  readonly deleteAccount = output();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly who = computed(() => {
    const lang = this.lang();
    return `${this.name()} · ${translate(lang, `age_${this.age()}`)} · ${translate(lang, `job_${this.job()}`)}`;
  });
  protected readonly lessons = computed(
    () => `${String(this.done())}/${String(this.lessonCount())}`,
  );
  protected readonly calmChecked = computed(() => String(this.still()));
  protected readonly shirt = icon('shirt');
  protected readonly characterArt = computed(
    () =>
      renderAvatar(this.avatar(), { size: 64 }) +
      renderDragon({ stage: this.podiStage(), size: 70, anim: 'wave' }),
  );
  protected readonly profileAvatar = computed(() =>
    renderAvatar(this.avatar(), { bust: true, size: 72, anim: 'still' }),
  );
  protected readonly wardrobePodi = computed(() =>
    renderDragon({
      stage: this.podiStage(),
      anim: 'wave',
      size: 148,
      label: mapCopy[this.lang()].podiName,
    }),
  );
  protected readonly outfits = computed((): readonly OutfitChoice[] => {
    const copy = mapCopy[this.lang()],
      stage = this.podiStage(),
      chosen = this.outfit();
    return OUTFITS.map((key) => ({
      key,
      pressed: String(chosen === key),
      thumb: renderDragon({ stage, anim: 'still', size: 52 }),
      label: copy[`acc_${key}`],
    }));
  });
}
