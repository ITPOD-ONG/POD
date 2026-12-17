import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** XP, bridge pieces and unlocked regions. Styled by the page stylesheet (development.component.css). */
@Component({
  selector: 'pod-progress-summary',
  templateUrl: './progress-summary.component.html',
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressSummaryComponent {
  readonly xp = input.required<number>();
  readonly bridgeUnits = input.required<number>();
  readonly regions = input.required<number>();
  readonly labels = input.required<Readonly<{ xp: string; bridge: string; regions: string }>>();
}
