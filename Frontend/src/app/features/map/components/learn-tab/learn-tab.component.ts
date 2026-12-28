import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import type { AvatarConfig } from '../../art/avatar';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import type { MapSceneView } from '../../services/map-scene.service';
import { JumpButtonComponent } from '../jump-button/jump-button.component';
import { MapCardComponent } from '../map-card/map-card.component';
import { BridgeCardComponent } from '../progress-cards/bridge-card.component';
import type { MapCamera, PathView } from '../../services/map-store.service';
import { mapCopy } from '../../map.i18n';

/**
 * The Learn tab around the map (book.js render()): the note shown while the device's reduced-motion request keeps
 * the map still, the map card, the jump button, and below it on mobile the bridge card, the one progress panel
 * learners see (and the Design Lab card, projected, when that internal tool is on). The level, today's goal, the
 * journey and the treasure count are not shown: the progress behind them is unchanged. Podi's greeting is no longer
 * a card above the map: it is a pop-up on the day's first entry (D-054, components/hello-overlay).
 */
@Component({
  selector: 'pod-learn-tab',
  imports: [ArtDirective, BridgeCardComponent, JumpButtonComponent, MapCardComponent],
  templateUrl: './learn-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearnTabComponent {
  readonly lang = input.required<AccountLocale>();
  /** The bridge card's streak badge. */
  readonly streak = input.required<number>();
  /** The Design Lab is on (an internal tool): the map card shows its time and weather controls. */
  readonly lab = input(false);
  /** The device asks for less motion and the learner has not chosen: say why the map is still. */
  readonly motionNote = input.required<boolean>();
  readonly motionOn = output();
  /** The map card's picture. */
  readonly scene = input.required<MapSceneView>();
  /** The map card's time button. */
  readonly cycleTime = output();
  /** Counts the drawings that opened a region (the map's arrival animation). */
  readonly arrivals = input.required<number>();
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly progress = input.required<MapProgress>();
  /** The form of Podi the learner has seen, 0–5. */
  readonly podiStage = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  /** Calm mode or reduced motion. */
  readonly still = input.required<boolean>();
  /** Counts the changes that redrew the world. */
  readonly redraws = input.required<number>();
  /** The jump button: scroll today's lesson into view. */
  readonly jump = output();
  /** A checkpoint was pressed. */
  readonly openLesson = output<string>();
  /** Treasures found, the chest opening in this drawing, and the map's camera. */
  readonly found = input<ReadonlySet<string>>(new Set());
  readonly opening = input<string | null>(null);
  readonly camera = input<MapCamera | null>(null);
  /** A chest was pressed. */
  readonly openSpot = output<Readonly<{ id: string; focus: string }>>();
  /** The lesson the marker walks from in this drawing, or null; the walk may wait for Podi's evolution. */
  readonly markerFrom = input<number | null>(null);
  readonly holdWalk = input(false);
  /** Podi has just evolved. */
  readonly evolved = input(false);
  /** The learning path as the map draws it; null on the classic map. */
  readonly path = input<PathView | null>(null);
  /** A stone was pressed. */
  readonly openStep = output<string>();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly sparkle = icon('sparkle');
}
