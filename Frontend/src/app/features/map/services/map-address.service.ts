import { inject, Injectable } from '@angular/core';
import { NavigationEnd, Router, type ActivatedRouteSnapshot } from '@angular/router';
import { filter, map, type Observable } from 'rxjs';
import { addressOf, placeAt, type MapPlace } from '../../../core/domain/map/map-address';
import { PRACTICE_PARAM } from '../practice/practice-route.service';

/** The place the visit's address named when the page was created; the world selection when it named none. */
export function placeOnArrival(snapshot: ActivatedRouteSnapshot): MapPlace {
  const segments = snapshot.pathFromRoot.flatMap(({ url }) => url.map(({ path }) => path));
  return placeAt(segments) ?? { world: null };
}

/**
 * The map's place in the browser's address (D-059), so that a reload, Back, Forward and a shared link lead to the
 * same world and tab. The page changes first, at once, and then records where it is; `places` says where the address
 * points after every navigation, and the page follows it when the browser's own buttons moved it. The page stays the
 * same throughout: one route serves all of its addresses, so nothing of the visit is lost.
 */
@Injectable()
export class MapAddressService {
  readonly #router = inject(Router);

  /** The place the address names, after each navigation that ends on the map. */
  readonly places: Observable<MapPlace> = this.#router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    map(() => this.#read()),
    filter((place) => place !== null),
  );

  /** Adds the place to the history (nothing when the address names it already). The query string stays, but no game. */
  record(place: MapPlace): void {
    void this.#router.navigate([addressOf(place)], {
      queryParams: { [PRACTICE_PARAM]: null },
      queryParamsHandling: 'merge',
    });
  }

  #read(): MapPlace | null {
    const segments = this.#router.parseUrl(this.#router.url).root.children['primary']?.segments;
    return placeAt((segments ?? []).map(({ path }) => path));
  }
}
