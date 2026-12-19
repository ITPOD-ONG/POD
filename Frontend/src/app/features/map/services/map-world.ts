import { InjectionToken } from '@angular/core';
import { CLASSIC_WORLD, PATH_WORLD, type WorldSpace } from '../../../core/domain/map/world-space';

/**
 * The world space of the visit: the learning path's map (the chapters' stones on the road, 400 × 1770), or the classic
 * map (400 × 1400) for `?path=classic`. The map page provides the visit's choice; anything created outside a page (a
 * component on its own) draws the classic map, which is the design map unit for unit.
 */
export const MAP_WORLD = new InjectionToken<WorldSpace>('MAP_WORLD', {
  providedIn: 'root',
  factory: () => CLASSIC_WORLD,
});

/** The world for the address's `path` parameter: every address shows the learning path except `?path=classic`. */
export const worldFor = (path: string | null): WorldSpace =>
  path === 'classic' ? CLASSIC_WORLD : PATH_WORLD;
