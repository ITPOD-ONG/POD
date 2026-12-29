import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, RouteReuseStrategy, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { MAP_FRAME_METER, measuresFrames } from './core/services/frame-meter';
import { RemountOnParamChangeStrategy } from './core/services/remount-on-param-change.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: RouteReuseStrategy, useClass: RemountOnParamChangeStrategy },
    provideHttpClient(withInterceptors([authInterceptor])),
    // The map lowers its detail on a device that does not keep 30 frames a second (D-070).
    { provide: MAP_FRAME_METER, useFactory: measuresFrames },
    // The app opens with no network (D-042): the production build's service worker keeps the app's files and the
    // lessons on the device (ngsw-config.json). Not in development: the dev server's files change under it.
    // Angular's documented call: the options are a plain object, though their type is declared as a class.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:5000',
    }),
  ],
};
