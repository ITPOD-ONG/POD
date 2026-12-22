import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { contentLocale, type AccountLocale } from '../../../../core/domain/locale';
import type { MapLesson } from '../../../../core/domain/map/map-progress';
import { ring } from '../../art/core-art';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';

/** The daily goal at the top of the desktop rail (book.js render()). */
@Component({
  selector: 'pod-goal-card',
  imports: [ArtDirective],
  templateUrl: './goal-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalCardComponent {
  readonly lang = input.required<AccountLocale>();
  readonly today = input.required<number>();
  readonly goal = input.required<number>();
  readonly currentLesson = input.required<MapLesson | null>();

  protected readonly text = computed(() => {
    const lang = this.lang(),
      today = this.today(),
      goal = this.goal();
    const value = translate(lang, 'goalVal', Math.min(today, goal), goal);
    const label = translate(lang, 'goal');
    return {
      ring: ring(today, goal, `${label}: ${value}`, 72),
      label,
      value,
      note:
        today >= goal
          ? translate(lang, 'goalDone')
          : `${translate(lang, 'todayLesson')}: ${this.currentLesson()?.title[contentLocale(lang)] ?? ''}`,
    };
  });
}
