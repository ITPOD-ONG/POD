import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * The 404 page. It reproduces the Next.js 16.5 built-in "not found" page the former app showed for every unknown
 * path, including its body colours while it is on screen (hence no view encapsulation).
 */
@Component({
  selector: 'pod-not-found',
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {}
