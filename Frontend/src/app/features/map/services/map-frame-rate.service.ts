import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, untracked } from '@angular/core';
import {
  addFrame,
  isSlow,
  newFrameMeter,
  type FrameMeter,
} from '../../../core/domain/map/frame-rate';
import { MAP_FRAME_METER } from '../../../core/services/frame-meter';
import { MapMotionService } from './map-motion.service';
import { MapStore } from './map-store.service';

/** The map settles for this long after it is shown (its drawing, its entrance) before frames are counted. */
export const FRAME_WARM_UP_MS = 2500;
/** A measurement ends after this long: the device keeps up, and a frame callback no longer runs for nothing. */
export const FRAME_MEASURE_MS = 15_000;

/*
 * The automatic graphics quality (D-070). While the learner looks at the moving map (the Learn tab, no sheet over
 * it, animations on) with the quality on Automatic and the full detail, the frames the browser draws are counted
 * (core/domain/map/frame-rate.ts). A device that does not keep 30 frames a second gets the lighter detail, once, and
 * keeps it; a device that keeps up is left alone until the map is shown again. Provided by the map page.
 */
@Injectable()
export class MapFrameRateService {
  readonly #store = inject(MapStore);
  readonly #motion = inject(MapMotionService);
  readonly #view = inject(DOCUMENT).defaultView;
  #timer: ReturnType<typeof setTimeout> | null = null;
  #frame = 0;
  #meter: FrameMeter = newFrameMeter();
  #until = 0;

  /** The moving map with the full detail is on screen, and Automatic may lower it. */
  readonly #watching = computed(() => {
    const store = this.#store;
    return (
      store.quality() === 'auto' &&
      store.detail() === 'rich' &&
      store.screen() === 'world' &&
      store.tab() === 'learn' &&
      !store.overlay() &&
      !store.reduced()
    );
  });

  constructor() {
    if (!inject(MAP_FRAME_METER) || !this.#view) return;
    effect(() => {
      const watching = this.#watching();
      untracked(() => {
        this.#stop();
        if (watching) this.#start();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.#stop();
    });
  }

  #start(): void {
    const view = this.#view;
    if (!view) return;
    this.#timer = setTimeout(() => {
      this.#timer = null;
      this.#meter = newFrameMeter();
      this.#until = view.performance.now() + FRAME_MEASURE_MS;
      this.#frame = view.requestAnimationFrame(this.#tick);
    }, FRAME_WARM_UP_MS);
  }

  #stop(): void {
    if (this.#timer !== null) clearTimeout(this.#timer);
    this.#timer = null;
    if (this.#frame) this.#view?.cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  readonly #tick = (now: number): void => {
    this.#frame = 0;
    this.#meter = addFrame(this.#meter, now);
    if (isSlow(this.#meter)) {
      // The map is drawn again with the lighter detail; the effect above then stops watching.
      this.#motion.change(() => {
        this.#store.lowerDetail();
      });
      return;
    }
    if (now < this.#until) this.#frame = this.#view?.requestAnimationFrame(this.#tick) ?? 0;
  };
}
