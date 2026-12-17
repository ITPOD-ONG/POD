import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy, type Params } from '@angular/router';

const sameParams = (a: Params, b: Params): boolean => {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key])
  );
};

/**
 * Recreates a route's components when its path parameters change, as the former Next.js app remounted a page
 * when its dynamic segment changed (HU ↔ RO restarts the lesson page and reloads progress). Angular would
 * otherwise keep the component and only update its inputs.
 */
@Injectable()
export class RemountOnParamChangeStrategy extends BaseRouteReuseStrategy {
  override shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot) {
    return future.routeConfig === current.routeConfig && sameParams(future.params, current.params);
  }
}
