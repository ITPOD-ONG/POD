import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { contentLocale, LOCALES, type Locale } from '../../core/domain/locale';
import { ExerciseStepComponent } from './components/exercise-step/exercise-step.component';
import { ProgressSummaryComponent } from './components/progress-summary/progress-summary.component';
import { developmentCopy } from './development.i18n';
import { LessonSessionService } from './services/lesson-session.service';

/**
 * The temporary bilingual development lesson at /hu and /ro, ported from the former DevelopmentLessonPanel.
 * The stylesheet is the former page CSS, unencapsulated so its cascade (and the children's look) is unchanged;
 * Angular removes it when the page closes.
 */
@Component({
  selector: 'pod-development',
  imports: [RouterLink, ProgressSummaryComponent, ExerciseStepComponent],
  templateUrl: './development.component.html',
  styleUrl: './development.component.css',
  encapsulation: ViewEncapsulation.None,
  providers: [LessonSessionService],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevelopmentComponent {
  /** From the route (component input binding); the locale guard admits only the interface languages. */
  readonly locale = input.required<Locale>();

  protected readonly session = inject(LessonSessionService);
  protected readonly copy = computed(() => developmentCopy[this.locale()]);
  /** The lesson's own language: the API serves it in Hungarian and Romanian, so English reads the Hungarian. */
  protected readonly content = computed(() => contentLocale(this.locale()));
  protected readonly links = computed(() =>
    LOCALES.map((code) => ({
      code,
      label: code.toUpperCase(),
      path: `/${code}`,
      current: code === this.locale() ? 'page' : null,
    })),
  );
  protected readonly loading = computed(() => this.session.phase() === 'loading');
  protected readonly counts = computed(() => {
    const learning = this.session.progress()?.learning;
    return {
      xp: learning?.xp ?? 0,
      bridgeUnits: learning?.bridgeUnits ?? 0,
      regions: learning?.unlockedRegionIds.length ?? 0,
    };
  });
  protected readonly total = computed(() => this.session.lesson()?.exercises.length ?? 0);
  protected readonly buttonLabel = computed(() =>
    this.session.feedback()?.correct ? this.copy().next : this.copy().submit,
  );
  protected readonly feedbackLine = computed(() => {
    const feedback = this.session.feedback();
    if (!feedback) return null;
    const copy = this.copy();
    const { message } = feedback;
    if (message.kind === 'storage_error') return { correct: false, message: copy.storageError };
    const text = message.text?.[this.content()] ?? copy.unavailable;
    return {
      correct: feedback.correct,
      message: message.checkDiacritics ? `${text} ${copy.checkDiacritics}` : text,
    };
  });
}
