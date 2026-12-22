import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { contentLangAttr, contentLocale, type AccountLocale } from '../../../../core/domain/locale';
import type {
  GoalState,
  Suggestion,
  SuggestionTarget,
} from '../../../../core/domain/map/learning-goal';
import { STEP_COUNT } from '../../../../core/domain/map/lesson-path';
import type { MapLesson } from '../../../../core/domain/map/map-progress';
import { ring } from '../../art/core-art';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';
import { fill, profileCopy } from '../../profile.i18n';

/** A suggestion as the panel shows it. */
type Item = Readonly<{
  target: SuggestionTarget;
  /** The lesson or chapter in the map's terms: its sheet is what the button opens. */
  id: string;
  why: string;
  title: string;
  meta: string;
  label: string;
  primary: boolean;
}>;

/**
 * The Profile tab's progress panel (D-048): the three figures (XP, bridge building, lessons), the daily learning-time
 * goal with today's minutes, and what to learn now to reach it. Each suggestion names a lesson and has a button that
 * leads straight to it. The suggestions are the store's, from the learner's state; this panel only words them.
 */
@Component({
  selector: 'pod-progress-panel',
  imports: [ArtDirective],
  templateUrl: './progress-panel.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressPanelComponent {
  readonly lang = input.required<AccountLocale>();
  readonly xp = input.required<number>();
  readonly streak = input.required<number>();
  readonly done = input.required<number>();
  readonly lessonCount = input.required<number>();
  /** Today's learning time against the daily goal. */
  readonly study = input.required<GoalState>();
  readonly suggestions = input.required<readonly Suggestion[]>();
  /** The map's lessons: a suggestion is named after its lesson or chapter. */
  readonly lessons = input.required<readonly MapLesson[]>();
  /** A suggestion's button: the page leads to that lesson. */
  readonly open = output<SuggestionTarget>();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly own = computed(() => profileCopy[this.lang()]);
  /** The lessons' titles are content: in Hungarian under the English interface, and marked as such there. */
  protected readonly contentLang = computed(() => contentLangAttr(this.lang()));
  protected readonly lessonsDone = computed(
    () => `${String(this.done())}/${String(this.lessonCount())}`,
  );
  protected readonly arrow = icon('arrow');

  protected readonly goal = computed(() => {
    const own = this.own(),
      { minutes, goal, left, reached } = this.study();
    const value = fill(own.timeVal, Math.min(minutes, goal), goal);
    return {
      ring: ring(minutes, goal, `${own.timeGoal}: ${value}`, 72),
      value,
      lead: reached
        ? own.leadDone
        : minutes === 0
          ? fill(own.leadNone, goal)
          : fill(own.leadLeft, left),
    };
  });

  protected readonly items = computed((): readonly Item[] => {
    const own = this.own(),
      lessons = this.lessons(),
      locale = contentLocale(this.lang());
    return this.suggestions().map((s, i) => {
      const t = s.target,
        title = lessons.find((l) => l.key === t.key)?.title[locale] ?? '';
      const meta = [
        t.kind === 'step' ? fill(own.stepOf, t.n, STEP_COUNT) : '',
        s.minutes ? fill(own.about, s.minutes) : '',
      ].filter(Boolean);
      return {
        target: t,
        id: t.kind === 'step' ? t.id : t.key,
        why: own[`why_${s.why}`],
        title,
        meta: meta.join(' · '),
        label:
          s.why === 'repeat'
            ? own.goRepeat
            : t.kind === 'chapter'
              ? own.goChapter
              : t.kind === 'lesson' && t.test
                ? own.goTest
                : own.goLesson,
        primary: i === 0,
      };
    });
  });
}
