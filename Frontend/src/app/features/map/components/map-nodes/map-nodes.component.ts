import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import { MH, MW, N } from '../../../../core/domain/map/world-map';
import { checkpoint } from '../../art/checkpoints';
import { gameCoreIcon } from '../../art/core-icons';
import { rd } from '../../art/draw-kit';
import { plateAt } from '../../art/nameplates';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';

const percent = (v: number, of: number): string => `${String(rd((v / of) * 100))}%`;

/**
 * The lessons on the map (core.js mapHTML() with book.js dressMap()): one checkpoint button per lesson, with its
 * platform art and its label (number, name, state in words and icon). A checkpoint on the east half is flipped, the
 * level test is a podium carrying its medal tier. The label's plaque and placement come from NameplatesDirective,
 * which starts from the authored first guess written here.
 */
@Component({
  selector: 'pod-map-nodes',
  imports: [ArtDirective],
  templateUrl: './map-nodes.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapNodesComponent {
  readonly lang = input.required<Locale>();
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly progress = input.required<MapProgress>();
  /** The lesson whose checkpoint bursts open because it was just finished (book.js W.fresh.burst). */
  readonly burst = input.required<string | null>();
  /** A checkpoint was pressed: its lesson's sheet opens. */
  readonly open = output<string>();

  protected readonly label = computed(() => translate(this.lang(), 'listLabel'));
  protected readonly nodes = computed(() => {
    const lang = this.lang(),
      { status, tier } = this.progress(),
      burst = this.burst();
    return this.lessons().map((l, i) => {
      const p = N[i] ?? [0, 0],
        st = status[l.key] ?? 'locked',
        pod = l.kind === 'podium',
        [side, dx, dy] = plateAt(l.key);
      const cls =
        `cp cp-${st}${pod ? ' cp-podium' : ''}${p[0] > MW * 0.5 ? ' cp-flip' : ''}` +
        `${pod && tier ? ` tier-${tier}` : ''}${burst === l.key ? ' is-burst' : ''}`;
      return {
        key: l.key,
        // A checkpoint whose state changes is drawn afresh, as the prototype redrew it: WebKit otherwise keeps the
        // label's old state styles (its padding) after the class change.
        track: `${l.key} ${cls}`,
        liStyle: `left:${percent(p[0], MW)};top:${percent(p[1], MH)}`,
        cls,
        id: `node-${l.key}`,
        current: st === 'current' ? 'step' : null,
        side,
        style: `--pdx:${String(dx)}px;--pdy:${String(dy)}px`,
        art: checkpoint(l, st, tier),
        num: pod
          ? translate(lang, 'podiumShort')
          : String(l.number)
              .padStart(2, '0')
              .replace(/^0(\d)$/, '$1'),
        name: l.title[lang],
        icon: st === 'locked' ? gameCoreIcon('lock') : st === 'done' ? gameCoreIcon('check') : '',
        state: translate(lang, st),
      };
    });
  });
}
