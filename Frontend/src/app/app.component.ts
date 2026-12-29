import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { loginRedirect } from './core/guards/auth.guard';
import { AuthService } from './core/services/auth.service';
import { RouteAnnouncerService } from './core/services/route-announcer.service';
import { StartScreenService } from './core/services/start-screen.service';
import { StartScreenComponent } from './start-screen/start-screen.component';

/**
 * The application shell. Pages render inside the router outlet; the announcer follows it, as in Next.js. While the
 * application starts (the server is asked whether this browser is signed in, the first page loads), the loading
 * screen stands over the page (D-067). After a start with no network it has the session confirmed when the network
 * returns.
 */
@Component({
  selector: 'pod-root',
  imports: [RouterOutlet, StartScreenComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly announcer = inject(RouteAnnouncerService);
  protected readonly auth = inject(AuthService);
  protected readonly start = inject(StartScreenService);

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.announcer.connect(destroyRef);
    // The app opened with no network, for the account the device held (D-042). Back on the network, the server is
    // asked who is signed in: a session that ended meanwhile leads to the sign-in page.
    const window = inject(DOCUMENT).defaultView;
    const router = inject(Router);
    const onOnline = (): void => {
      if (!this.auth.offline()) return;
      void this.auth.confirm().then((confirmed) => {
        if (!confirmed) void router.navigateByUrl(loginRedirect(router, router.url));
      });
    };
    window?.addEventListener('online', onOnline);
    destroyRef.onDestroy(() => {
      window?.removeEventListener('online', onOnline);
    });
  }
}
