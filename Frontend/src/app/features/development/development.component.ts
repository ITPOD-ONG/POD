import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Locale } from '../../core/domain/locale';

/**
 * The temporary bilingual development lesson at /hu and /ro. The route, locale and progress store are in place;
 * the lesson page itself is ported in restructure Phase 5a.
 */
@Component({
  selector: 'pod-development',
  templateUrl: './development.component.html',
  styleUrl: './development.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevelopmentComponent {
  /** From the route (component input binding); the locale guard admits only hu and ro. */
  readonly locale = input.required<Locale>();
}
