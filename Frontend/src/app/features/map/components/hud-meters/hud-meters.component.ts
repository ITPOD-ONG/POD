import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import { PLANKS } from '../../../../core/domain/map/map-progress';
import { rd } from '../../art/draw-kit';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';

type Meter = Readonly<{
  classes: string;
  icon: string;
  fillStyle: string;
  num: number;
  of: number;
  label: string;
}>;

const pctStyle = (pct: number) => `width:${String(rd(Math.max(0, Math.min(100, pct))))}%`;

/**
 * The header's resource meters (ui/hud.js chipsHtml()): bridge planks built of the twelve, and the XP total with
 * today's progress toward the daily goal as its fill.
 */
@Component({
  selector: 'pod-hud-meters',
  imports: [ArtDirective],
  templateUrl: './hud-meters.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HudMetersComponent {
  readonly lang = input.required<Locale>();
  readonly planks = input.required<number>();
  readonly xp = input.required<number>();
  readonly today = input.required<number>();
  readonly goal = input.required<number>();

  protected readonly meters = computed((): readonly Meter[] => {
    const lang = this.lang(),
      built = this.planks(),
      goal = this.goal();
    const today = Math.min(this.today(), goal);
    return [
      {
        classes: 'chip chip-streak chip-bridge g-meter g-planks',
        icon: gameIcon('bridge', 'uic uic-bridge'),
        fillStyle: pctStyle((built / PLANKS) * 100),
        num: built,
        of: PLANKS,
        label: translate(lang, 'planks', built, PLANKS),
      },
      {
        classes: 'chip chip-xp g-meter g-honey',
        icon: gameIcon('star', 'uic uic-xp'),
        fillStyle: pctStyle(goal ? (today / goal) * 100 : 0),
        num: this.xp(),
        of: 0,
        label: `${translate(lang, 'xpTotal', this.xp())} · ${translate(lang, 'goal')}: ${translate(lang, 'goalVal', today, goal)}`,
      },
    ];
  });
}
