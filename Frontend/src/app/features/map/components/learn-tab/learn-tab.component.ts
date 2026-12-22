import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PLANKS, type MapLesson, type MapProgress } from '../../../../core/domain/map/map-progress';
import type { AvatarConfig } from '../../art/avatar';
import { ring } from '../../art/core-art';
import { gameIcon } from '../../art/game-icons';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import type { MapSceneView } from '../../services/map-scene.service';
import { JumpButtonComponent } from '../jump-button/jump-button.component';
import { MapCardComponent } from '../map-card/map-card.component';
import { BridgeCardComponent } from '../progress-cards/bridge-card.component';
import { JourneyCardComponent } from '../progress-cards/journey-card.component';
import { TreasureCardComponent } from '../treasure-card/treasure-card.component';
import type { MapCamera, PathView } from '../../services/map-store.service';
import { mapCopy, translate } from '../../map.i18n';

/**
 * The Learn tab around the map (book.js render()): Podi's greeting (projected), the level, today's goal and bridge on
 * mobile, the note shown while the device's reduced-motion request keeps the map still, the map card, the jump button,
 * and below it on mobile the bridge and journey cards and the Design Lab card (projected). The treasure card arrives
 * with its slice.
 */
@Component({
  selector: 'pod-learn-tab',
  imports: [
    ArtDirective,
    BridgeCardComponent,
    JourneyCardComponent,
    JumpButtonComponent,
    MapCardComponent,
    TreasureCardComponent,
  ],
  templateUrl: './learn-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearnTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly percent = input.required<number>();
  readonly done = input.required<number>();
  readonly lessonCount = input.required<number>();
  readonly today = input.required<number>();
  readonly goal = input.required<number>();
  readonly planks = input.required<number>();
  readonly streak = input.required<number>();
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
  protected readonly text = computed(() => {
    const lang = this.lang(),
      today = this.today(),
      goal = this.goal();
    const value = translate(lang, 'goalVal', Math.min(today, goal), goal);
    return {
      pct: `${String(this.percent())}%`,
      barStyle: `width:${String(this.percent())}%`,
      lessons: translate(lang, 'lessonsOf', this.done(), this.lessonCount()),
      ring: ring(today, goal, `${translate(lang, 'goal')}: ${value}`, 44),
      goalValue: value,
      planks: translate(lang, 'planks', this.planks(), PLANKS),
      streak: translate(lang, 'streakDays', this.streak()),
    };
  });
  protected readonly bridgeIcon = gameIcon('bridge', 'uic uic-bridge');
  protected readonly sparkle = icon('sparkle');
}
