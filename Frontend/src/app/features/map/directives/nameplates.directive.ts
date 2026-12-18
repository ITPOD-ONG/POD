import { afterRenderEffect, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { MapPlatesService } from '../services/map-plates.service';

/**
 * On the map card: after every drawing (`podNameplates` changes), the lesson nameplates are measured, placed and drawn
 * afresh (MapPlatesService). `plateCurrent` is the current lesson's index (the learner and Podi will stand on it).
 */
@Directive({ selector: '[podNameplates]' })
export class NameplatesDirective {
  /** The drawing the plaques belong to: a new value re-solves them. */
  readonly podNameplates = input.required<unknown>();
  readonly plateCurrent = input.required<number>();

  constructor() {
    const card = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      plates = inject(MapPlatesService);
    afterRenderEffect({
      mixedReadWrite: () => {
        this.podNameplates();
        plates.solve(card, this.plateCurrent());
      },
    });
    inject(DestroyRef).onDestroy(() => {
      plates.detach(card);
    });
  }
}
