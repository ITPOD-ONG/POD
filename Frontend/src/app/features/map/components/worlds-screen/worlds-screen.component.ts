import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { coreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { worldArt, type WorldId } from '../../art/world-art';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';
import { WORLD_NAMES, WORLDS_COPY } from '../../world-names';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';

/**
 * The learning worlds (config/world-map.js WORLDS, and Hungarian from zero, D-076); only Română de la 0 is open.
 * In the order of the cards: the two languages from zero on the first row, school and job on the second.
 */
const WORLDS = [
  { id: 'ro0', live: true, icon: 'words' },
  { id: 'hu0', live: false, icon: 'words' },
  { id: 'school', live: false, icon: 'book' },
  { id: 'job', live: false, icon: 'case' },
] as const satisfies readonly { id: WorldId; live: boolean; icon: string }[];

type WorldCard = Readonly<{
  id: WorldId;
  name: string;
  live: boolean;
  classes: string;
  art: string;
  podi: string;
  avatar: string;
  icon: string;
  /** The lessons done, on the open world's card. */
  pill: string;
  desc: string;
  enterId: string;
  enterLabel: string;
}>;

/**
 * The world-selection screen (ui/world-select.js worldsScreen()). Since D-076 its four cards are small and stand
 * two by two, so that they fit one screen: the picture with the world's icon on it, the name, and the button; what
 * the world is stands under the name where the screen is tall enough (styles/worlds.css).
 */
@Component({
  selector: 'pod-worlds-screen',
  imports: [ArtDirective, BrandLogoComponent],
  templateUrl: './worlds-screen.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldsScreenComponent {
  readonly lang = input.required<AccountLocale>();
  readonly done = input.required<number>();
  readonly lessonCount = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  readonly podiStage = input.required<number>();
  readonly enter = output<WorldId>();

  protected readonly text = computed(() => {
    const lang = this.lang();
    return {
      title: translate(lang, 'worldsTitle'),
      sub: WORLDS_COPY[lang].sub,
      note: translate(lang, 'synthetic'),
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
      name: WORLD_NAMES[lang][w.id],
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
      desc: w.id === 'hu0' ? WORLDS_COPY[lang].hu0 : translate(lang, `w_${w.id}`),
      enterId: `enter-${w.id}`,
      enterLabel: done ? translate(lang, 'continueW') : WORLDS_COPY[lang].enter,
    }));
  });
}
