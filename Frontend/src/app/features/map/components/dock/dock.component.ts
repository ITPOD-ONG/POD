import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { render as renderDragon } from '../../art/dragon';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { DOCK } from '../../dock-order';
import { mapCopy } from '../../map.i18n';
import { roleplayText } from '../../roleplay/roleplay.i18n';
import type { MapTab } from '../../../../core/domain/map/map-address';

const ICON = { learn: 'map', practice: 'book', opps: 'signpost' } as const;

type TabItem = Readonly<{
  kind: 'tab';
  key: MapTab;
  classes: string;
  current: 'page' | null;
  art: string;
  artClass: string | null;
  label: string;
}>;
type TalkItem = Readonly<{
  kind: 'talk';
  key: 'talk';
  art: string;
  artClass: string;
  label: string;
  hub: string;
}>;

/**
 * The navigation items of the bottom dock and the desktop side rail (shared/core.js nav() as ui/hud.js dresses it):
 * illustrated icons, Podi's portrait at its current stage for the talk item, which opens the roleplay hub, and the
 * learner's own face for the profile.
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
  readonly talk = output();

  protected readonly sockets = DOCK;
  protected readonly slimeStyle = computed(
    () => `--i:${String(Math.max(0, DOCK.indexOf(this.tab())))}`,
  );
  protected readonly items = computed((): readonly (TabItem | TalkItem)[] => {
    const copy = mapCopy[this.lang()],
      tab = this.tab(),
      st = this.podiStage(),
      arrive = this.arrive();
    return DOCK.map((key): TabItem | TalkItem => {
      if (key === 'talk')
        return {
          kind: 'talk',
          key,
          art: renderDragon({ stage: st, size: st <= 2 ? 24 : 34, tight: st <= 2, anim: 'still' }),
          artClass: `nav-podi ds-${String(st)}`,
          label: copy.talk,
          hub: roleplayText(this.lang(), 'hubTitle'),
        };
      const on = tab === key;
      return {
        kind: 'tab',
        key,
        classes: on ? `nav-item  is-on${arrive ? ' is-arrive' : ''}` : 'nav-item ',
        current: on ? 'page' : null,
        art:
          key === 'profile'
            ? renderAvatar(this.avatar(), { size: 30, bust: true, anim: 'still' })
            : gameIcon(ICON[key], `uic uic-${key}`),
        artClass: key === 'profile' ? 'nav-face' : null,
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
