import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import { PLANKS } from '../../../../core/domain/map/map-progress';
import { ring } from '../../art/core-art';
import { gameIcon } from '../../art/game-icons';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import type { MapSceneView } from '../../services/map-scene.service';
import { MapCardComponent } from '../map-card/map-card.component';
import { mapCopy, translate } from '../../map.i18n';

/**
 * The Learn tab around the map (book.js render()): Podi's greeting (projected), the level, today's goal and bridge on
 * mobile, the note shown while the device's reduced-motion request keeps the map still, the map card, and below it on
 * mobile the Design Lab card (projected). The jump button and the progress cards arrive with their slices.
 */
@Component({
  selector: 'pod-learn-tab',
  imports: [ArtDirective, MapCardComponent],
  templateUrl: './learn-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearnTabComponent {
  readonly lang = input.required<Locale>();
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
