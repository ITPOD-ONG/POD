import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { render as renderDragon } from '../../art/dragon';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { DOCK } from '../../dock-order';
import { mapCopy } from '../../map.i18n';
import { socialCopy } from '../social-tab/social.i18n';
import type { MapTab } from '../../../../core/domain/map/map-address';

const ICON = { learn: 'map', practice: 'book', opps: 'signpost' } as const;

type TabItem = Readonly<{
  key: MapTab;
  classes: string;
  current: 'page' | null;
  art: string;
  artClass: string | null;
  label: string;
}>;

/**
 * The navigation items of the bottom dock (shared/core.js nav() as ui/hud.js dresses it): illustrated icons, Podi's
 * portrait at its current stage for Podi's own tab (D-065: a tab like the others, no longer the door of the roleplay
 * hub), and the learner's own face for the Social tab, which opens on their profile (D-072). Each item shows its name under its icon (D-074, which ends the icons-only bar of D-066).
 */
@Component({
  selector: 'pod-dock',
  imports: [ArtDirective],
  templateUrl: './dock.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockComponent {
  readonly lang = input.required<AccountLocale>();
  readonly tab = input.required<MapTab>();
  readonly podiStage = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  /** The selected tab has just arrived: its icon pops (MapMotionService). */
  readonly arrive = input(false);
  /** Calm mode or reduced motion: Podi does not answer a press. */
  readonly still = input(false);
  readonly selectTab = output<MapTab>();

  protected readonly slimeStyle = computed(
    () => `--i:${String(Math.max(0, DOCK.indexOf(this.tab())))}`,
  );
  protected readonly items = computed((): readonly TabItem[] => {
    const copy = mapCopy[this.lang()],
      tab = this.tab(),
      st = this.podiStage(),
      arrive = this.arrive();
    return DOCK.map((key): TabItem => {
      const on = tab === key,
        classes = on ? `nav-item  is-on${arrive ? ' is-arrive' : ''}` : 'nav-item ',
        current = on ? 'page' : null;
      if (key === 'podi')
        return {
          key,
          classes,
          current,
          art: renderDragon({ stage: st, size: st <= 2 ? 24 : 34, tight: st <= 2, anim: 'still' }),
          artClass: `nav-podi ds-${String(st)}`,
          label: copy.talk,
        };
      if (key === 'social')
        return {
          key,
          classes,
          current,
          art: renderAvatar(this.avatar(), { size: 30, bust: true, anim: 'still' }),
          artClass: 'nav-face',
          label: socialCopy[this.lang()].tab,
        };
      return {
        key,
        classes,
        current,
        art: gameIcon(ICON[key], `uic uic-${key}`),
        artClass: null,
        label: copy[key],
      };
    });
  });

  /** Podi's item answers a press in character (book.js bindPoke()): the egg wiggles, the dragon tilts, the winged one flaps. */
  protected poke(event: PointerEvent): void {
    if (this.still() || !(event.currentTarget instanceof Element)) return;
    const podi = event.currentTarget.querySelector('.nav-podi');
    if (!podi) return;
    podi.classList.remove('is-poke');
    void podi.getBoundingClientRect();
    podi.classList.add('is-poke');
    setTimeout(() => {
      podi.classList.remove('is-poke');
    }, 900);
  }
}
