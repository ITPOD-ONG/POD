import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RouteAnnouncerService } from './core/services/route-announcer.service';

/** The application shell. Pages render inside the router outlet; the announcer follows it, as in Next.js. */
@Component({
  selector: 'pod-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly announcer = inject(RouteAnnouncerService);

  constructor() {
    this.announcer.connect(inject(DestroyRef));
  }
}
