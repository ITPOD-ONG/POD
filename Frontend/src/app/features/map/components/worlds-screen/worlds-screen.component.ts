import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { coreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { worldArt, type WorldId } from '../../art/world-art';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';
import { LangToggleComponent } from '../lang-toggle/lang-toggle.component';

/** The learning worlds (config/world-map.js WORLDS); only Română de la 0 is open. */
const WORLDS = [
  { id: 'ro0', name: 'Română de la 0', live: true, icon: 'words' },
  { id: 'school', name: 'Școală', live: false, icon: 'book' },
  { id: 'job', name: 'Job', live: false, icon: 'case' },
] as const satisfies readonly { id: WorldId; name: string; live: boolean; icon: string }[];

type WorldCard = Readonly<{
  id: WorldId;
  name: string;
  live: boolean;
  classes: string;
  art: string;
  podi: string;
  avatar: string;
  icon: string;
  pill: string;
  desc: string;
  enterId: string;
  enterLabel: string;
}>;

/** The world-selection screen (ui/world-select.js worldsScreen()). */
@Component({
  selector: 'pod-worlds-screen',
  imports: [ArtDirective, BrandLogoComponent, LangToggleComponent],
  templateUrl: './worlds-screen.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldsScreenComponent {
  readonly lang = input.required<Locale>();
  readonly done = input.required<number>();
  readonly lessonCount = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  readonly podiStage = input.required<number>();
  readonly chooseLang = output<Locale>();
  readonly enter = output<WorldId>();

  protected readonly text = computed(() => {
    const lang = this.lang();
    return {
      title: translate(lang, 'worldsTitle'),
      sub: translate(lang, 'worldsSub'),
      note: `${translate(lang, 'sharedNote')} · ${translate(lang, 'synthetic')}`,
      soon: translate(lang, 'soon'),
    };
  });
  protected readonly arrow = coreIcon('arrow');
  protected readonly lock = icon('lock');
  protected readonly cards = computed((): readonly WorldCard[] => {
    const lang = this.lang(),
      done = this.done();
    return WORLDS.map((w) => ({
      id: w.id,
      name: w.name,
      live: w.live,
      classes: `w-wcard w-wcard-${w.id}${w.live ? '' : ' is-soon'}`,
      art: worldArt(w.id),
      podi: renderDragon({
        stage: this.podiStage(),
        anim: w.live ? 'wave' : 'still',
        size: 72,
      }),
      avatar: w.live ? renderAvatar(this.avatar(), { size: 40 }) : '',
      icon: icon(w.icon),
      pill: translate(lang, 'lessonsOf', done, this.lessonCount()),
      desc: translate(lang, `w_${w.id}`),
      enterId: `enter-${w.id}`,
      enterLabel: translate(lang, done ? 'continueW' : 'enter'),
    }));
  });
}
