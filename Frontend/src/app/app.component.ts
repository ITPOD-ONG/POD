import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { RouteAnnouncerService } from './core/services/route-announcer.service';

/**
 * The application shell. Pages render inside the router outlet; the announcer follows it, as in Next.js. While the
 * server is asked whether this browser is signed in, a skeleton stands in for the page.
 */
@Component({
  selector: 'pod-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly announcer = inject(RouteAnnouncerService);
  protected readonly auth = inject(AuthService);

  constructor() {
    this.announcer.connect(inject(DestroyRef));
  }
}
