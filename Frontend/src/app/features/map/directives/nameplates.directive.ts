import { afterRenderEffect, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import type { Point } from '../../../core/domain/map/geometry';
import { MapPlatesService } from '../services/map-plates.service';

/**
 * On the map card: after every drawing (`podNameplates` changes), the lesson nameplates are measured, placed and drawn
 * afresh (MapPlatesService). `plateCurrent` is the current lesson's index (the learner and Podi will stand on it, or
 * on `plateDest`, a stone of the learning path).
 */
@Directive({ selector: '[podNameplates]' })
export class NameplatesDirective {
  /** The drawing the plaques belong to: a new value re-solves them. */
  readonly podNameplates = input.required<unknown>();
  readonly plateCurrent = input.required<number>();
  /** Where the learner will stand when it is not the current checkpoint: the current lesson's stone (world units). */
  readonly plateDest = input<Point | null>(null);

  constructor() {
    const card = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      plates = inject(MapPlatesService);
    afterRenderEffect({
      mixedReadWrite: () => {
        this.podNameplates();
        plates.solve(card, this.plateCurrent(), this.plateDest());
      },
    });
    inject(DestroyRef).onDestroy(() => {
      plates.detach(card);
    });
  }
}
