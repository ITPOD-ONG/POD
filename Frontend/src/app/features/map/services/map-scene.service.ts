import { computed, inject, Injectable, untracked } from '@angular/core';
import {
  bridgeCount,
  currentIndex,
  regionInfo,
  type BridgeCount,
  type RegionInfo,
} from '../../../core/domain/map/map-progress';
import {
  sourceKey,
  type Condition,
  type Phase,
  type Season,
  type WeatherStatus,
} from '../../../core/domain/map/weather';
import type { PodiContext } from '../../../core/domain/map/life';
import { PLANKS } from '../../../core/domain/map/map-progress';
import { REGIONS, type Region, type RegionId } from '../../../core/domain/map/world-map';
import { createMapScene, type LifeReadout, type Reaction } from '../scene/map-scene';
import { cinematicHTML } from '../scene/cinematic';
import { sceneLife, type SceneWorld } from '../scene/scene-world';
import { MapMotionService } from './map-motion.service';
import { MapStore } from './map-store.service';
import type { MapDetail } from './map-preferences';
import { MAP_WORLD } from './map-world';

/** What the map card shows: its data attributes, the weather pill's facts and the drawn picture. */
export type MapSceneView = Readonly<{
  time: Phase;
  condition: Condition;
  season: Season;
  detail: MapDetail;
  /** The weather's source as the pill names it. */
  source: WeatherStatus;
  /** The temperature shown: the real one, or the one the living world uses for the estimate (season-plausible). */
  tempC: number;
  /** The map picture (svg.map-art content). */
  art: string;
  /** The light, weather and sky layers over the picture. */
  layers: string;
  /** The tappable reactions on the map now. */
  reactions: readonly Reaction[];
  /** Podi's companion behaviour for the time, season and weather. */
  podi: PodiContext;
  /** The characters' weather gear: winter cold counts as snow gear even under a grey sky. */
  gear: Condition;
  /** The Design Lab's readout of the villagers. */
  life: LifeReadout;
  /** What this drawing opened since the one before it (book.js W.announce). */
  announce: Readonly<{ opened: readonly RegionId[]; bridge: boolean }>;
  /** Each region's state, progress and growth stage. */
  regions: Readonly<Record<RegionId, RegionInfo>>;
  /** The bridge's planks and where they came from. */
  bridge: BridgeCount;
  /** Planks laid since the drawing before, in the order they were laid (they animate in). */
  freshPlanks: readonly number[];
  /** The lesson just finished since the drawing before: its checkpoint bursts open. */
  burst: string | null;
  /** The current lesson's index. */
  current: number;
}>;

type Snapshot = Readonly<{
  built: number;
  stages: Readonly<Record<RegionId, number>>;
  open: Readonly<Record<RegionId, boolean>>;
  cur: number;
}>;

/** One value per region (REGIONS lists every region id once). */
const record = <T>(of: (region: Region) => T): Record<RegionId, T> =>
  Object.fromEntries(REGIONS.map((r) => [r.id, of(r)])) as Record<RegionId, T>;

/*
 * The map picture of the visit (book.js snapshot() and the map part of render()). It keeps the prototype's world
 * object between drawings, so a change can be animated against the drawing before it: a region opening or growing,
 * a plank landing, someone walking out of a door. Provided by the map page.
 */
@Injectable()
export class MapSceneService {
  readonly #store = inject(MapStore);
  readonly #motion = inject(MapMotionService);
  readonly #ws = inject(MAP_WORLD);
  #world: SceneWorld | null = null;
  #scene: ReturnType<typeof createMapScene> | null = null;
  #prev: Snapshot | null = null;
  #visit = -1;

  /**
   * The map card's picture, redrawn whenever the progress, weather, time or settings change, and on every change that
   * redraws the world: the prototype rebuilt it on each, so what one drawing laid or grew is not new in the next.
   */
  readonly view = computed((): MapSceneView => {
    this.#motion.redraws();
    const store = this.#store,
      lessons = store.lessons(),
      progress = store.progress(),
      wx = store.weatherNow(),
      time = store.timeNow(),
      reduced = store.reduced(),
      detail = store.detail(),
      visit = store.visit();
    if (visit !== this.#visit) {
      this.#visit = visit;
      this.#prev = null;
    }
    const R: Record<RegionId, RegionInfo> = record((r) => regionInfo(lessons, progress, r));
    const W = this.#worldFor(wx, R);
    W.wx = wx;
    W.R = R;
    W.bridge = bridgeCount(lessons, progress);
    W.detail = detail;
    W.festive = store.festive();
    const scene = this.#sceneFor(W);
    scene.simulate();

    const now: Snapshot = {
      built: W.bridge.built,
      stages: record((r) => R[r.id].stage),
      open: record((r) => R[r.id].st === 'now' || R[r.id].st === 'done'),
      cur: currentIndex(lessons, progress),
    };
    const p = this.#prev;
    W.fresh = { planks: [], opened: [], grown: [], burst: null };
    if (p && !reduced) {
      for (let i = p.built; i < now.built; i++) W.fresh.planks.push(i);
      for (const r of REGIONS) {
        if (now.open[r.id] && !p.open[r.id]) W.fresh.opened.push(r.id);
        if (now.stages[r.id] > p.stages[r.id]) W.fresh.grown.push(r.id);
      }
      if (now.cur > p.cur) W.fresh.burst = lessons[p.cur]?.key ?? null;
    }
    const announce = p
      ? {
          opened: REGIONS.filter((r) => now.open[r.id] && !p.open[r.id]).map((r) => r.id),
          bridge: p.built < PLANKS && now.built >= PLANKS,
        }
      : { opened: [], bridge: false };
    W.prevStages = p ? p.stages : null;
    this.#prev = now;

    const art = scene.mapArt();
    const layers = scene.mapLayers();
    return {
      time,
      condition: wx.condition,
      season: wx.season,
      detail,
      source: sourceKey(store.weather()),
      tempC: wx.source === 'live' ? wx.tempC : Math.round(W.life?.ctx.tempC ?? wx.tempC),
      art,
      layers,
      reactions: scene.reactions(),
      podi: sceneLife(W).podi,
      gear:
        wx.season === 'winter' &&
        wx.tempC <= 3 &&
        wx.condition !== 'rain' &&
        wx.condition !== 'storm'
          ? 'snow'
          : wx.condition,
      life: scene.lifeReadout(),
      announce,
      regions: R,
      bridge: W.bridge,
      freshPlanks: [...W.fresh.planks],
      burst: W.fresh.burst,
      current: now.cur,
    };
  });

  /**
   * The bridge cinematic, in the world of the map's current picture (its weather, season, time, trees); null while
   * it is not open. Its shot and end are read as they are now: the timeline changes them without drawing it again.
   */
  readonly cinematic = computed((): string | null => {
    const store = this.#store;
    if (!store.cineOpen()) return null;
    const v = this.view(),
      scene = this.#scene,
      W = this.#world;
    if (!scene || !W) return null;
    return cinematicHTML({
      cine: untracked(() => store.cinematic()),
      wx: W.wx,
      time: v.time,
      gear: v.gear,
      avatar: store.avatar(),
      podiStage: store.podiStage(),
      tier: store.progress().tier,
      reduced: store.reduced(),
      scene: scene.cineScene(W.wx),
      t: (key, ...args) => store.t(key, ...args),
    });
  });

  #worldFor(wx: SceneWorld['wx'], R: SceneWorld['R']): SceneWorld {
    this.#world ??= {
      wx,
      R,
      bridge: { built: 0, daily: 0, lessons: 0, test: 0 },
      life: null,
      lifePrev: null,
      fresh: { planks: [], opened: [], grown: [], burst: null },
      prevStages: null,
      detail: 'rich',
      festive: 'auto',
      shutOpening: false,
      lastShut: null,
      lanterns: [],
      lastPhase: null,
    };
    return this.#world;
  }

  #sceneFor(W: SceneWorld): ReturnType<typeof createMapScene> {
    const store = this.#store;
    this.#scene ??= createMapScene({
      W,
      t: (key, ...args) => store.t(key, ...args),
      reduced: () => store.reduced(),
      timeNow: () => store.timeNow(),
      currentIdx: () => currentIndex(store.lessons(), store.progress()),
      ws: this.#ws,
      roadIndex: (current) => store.roadIndex(current),
    });
    return this.#scene;
  }
}
