/*
 * The world state the map scene draws from (the prototype's W object, map part). The scene keeps a few values between
 * renders on it (the previous inhabitants, shutters, the time of day of the lights), as the prototype did, so changes
 * can be animated: someone walking out of a door, shutters opening, lights switching on.
 */
import type { BridgeCount, RegionInfo } from '../../../core/domain/map/map-progress';
import type { LifeId } from './inhabitants';
import type { Ambient, LifeContext, PodiContext, Resolution } from '../../../core/domain/map/life';
import type { Phase, WeatherNow } from '../../../core/domain/map/weather';
import type { RegionId } from '../../../core/domain/map/world-map';
import type { WorldSpace } from '../../../core/domain/map/world-space';
import type { MapCopyKey } from '../map.i18n';

export type SceneLife = {
  ctx: LifeContext;
  res: Readonly<Record<LifeId, Resolution>>;
  amb: Ambient;
  podi: PodiContext;
  lit: Set<string>;
};
export type Move = readonly [string, readonly [number, number]];
export type Lantern = Readonly<{ x: number; y: number; mv: Move | null }>;
export type Fresh = {
  planks: number[];
  opened: RegionId[];
  grown: RegionId[];
  burst: string | null;
};
export type Detail = 'rich' | 'lite';
export type Festive = 'auto' | 'on' | 'off';

export type SceneWorld = {
  wx: WeatherNow;
  R: Record<RegionId, RegionInfo>;
  bridge: BridgeCount;
  /** Set by the scene's simulate() before the first drawing. */
  life: SceneLife | null;
  lifePrev: Readonly<Record<LifeId, Resolution>> | null;
  fresh: Fresh;
  prevStages: Readonly<Record<RegionId, number>> | null;
  detail: Detail;
  festive: Festive;
  shutOpening: boolean;
  lastShut: 'open' | 'closed' | null;
  lanterns: Lantern[];
  lastPhase: Phase | null;
};

/** The inhabitants' current state; the scene simulates before it draws. */
export function sceneLife(W: SceneWorld): SceneLife {
  if (!W.life) throw new Error('The map scene draws only after simulate()');
  return W.life;
}

export type SceneText = (key: MapCopyKey, ...args: (string | number)[]) => string;

export type SceneDeps = Readonly<{
  W: SceneWorld;
  t: SceneText;
  reduced: () => boolean;
  timeNow: () => Phase;
  currentIdx: () => number;
  /** The visit's world space: the learning path's stretched map, or the classic map (plain). */
  ws: WorldSpace;
  /** The road point the teal progress line reaches (the current stone while a chapter's lessons are under way). */
  roadIndex: (current: number) => number;
}>;
