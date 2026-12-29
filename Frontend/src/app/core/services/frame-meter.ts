import { InjectionToken } from '@angular/core';

/**
 * Whether the map measures its frame rate, to lower its detail on a slow device (D-066). Off unless the application
 * turns it on (app.config.ts), so that unit tests do not change the map under themselves.
 */
export const MAP_FRAME_METER = new InjectionToken<boolean>('MAP_FRAME_METER', {
  providedIn: 'root',
  factory: () => false,
});

/**
 * The application's answer: yes, except in a browser driven by automation (`navigator.webdriver`), whose speed says
 * nothing about a learner's device. The browser tests that check the automatic quality say that they are not one.
 */
export const measuresFrames = (): boolean =>
  typeof navigator !== 'undefined' && !navigator.webdriver;
