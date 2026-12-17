import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** A Design Lab choice: the prototype's data-action, its group label and the buttons with their pressed state. */
export type LabSegment = Readonly<{
  action: string;
  label: string;
  buttons: readonly Readonly<{ v: string; on: boolean; text: string }>[];
}>;

/** One row of exclusive Design Lab choices (book.js seg()). */
@Component({
  selector: 'pod-lab-segment',
  templateUrl: './lab-segment.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabSegmentComponent {
  readonly segment = input.required<LabSegment>();
  /** The chosen value. */
  readonly choose = output<string>();
}
