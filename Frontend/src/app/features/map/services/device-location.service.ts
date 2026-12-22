import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { coarsePlace, type Place } from '../../../core/domain/map/weather';

/** What the browser would do if asked for the position: give it, ask the learner first, or refuse. */
export type LocationPermission = 'granted' | 'prompt' | 'denied';

/** A position this recent is good enough for the weather: the device is not asked to find itself again. */
const MAX_AGE_MS = 30 * 60_000;
const TIMEOUT_MS = 10_000;

/**
 * The device's position, for the map's weather only (D-044). The browser asks the learner before it gives one, and
 * remembers the answer. What leaves this service is rounded to a tenth of a degree (coarse(), about 8 to 11 km): the
 * exact position is never kept, stored or sent anywhere.
 */
@Injectable({ providedIn: 'root' })
export class DeviceLocationService {
  readonly #navigator = inject(DOCUMENT).defaultView?.navigator;

  async permission(): Promise<LocationPermission> {
    const nav = this.#navigator;
    if (!nav || !('geolocation' in nav)) return 'denied';
    try {
      return (await nav.permissions.query({ name: 'geolocation' })).state;
    } catch {
      // A browser that cannot say: it asks the learner when the position is asked for.
      return 'prompt';
    }
  }

  /** The device's rounded position; null when the learner or the device does not give one. */
  locate(): Promise<Place | null> {
    const nav = this.#navigator;
    if (!nav || !('geolocation' in nav)) return Promise.resolve(null);
    return new Promise((resolve) => {
      nav.geolocation.getCurrentPosition(
        ({ coords }) => {
          resolve(coarsePlace({ lat: coords.latitude, lon: coords.longitude }));
        },
        () => {
          resolve(null);
        },
        // The network's rough position is enough (no GPS fix, no battery use).
        { enableHighAccuracy: false, maximumAge: MAX_AGE_MS, timeout: TIMEOUT_MS },
      );
    });
  }
}
