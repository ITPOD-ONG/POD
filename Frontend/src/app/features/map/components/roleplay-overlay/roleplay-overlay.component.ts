import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import { MapRoleplayService } from '../../services/map-roleplay.service';
import type { OverlayState } from '../../services/map-store.service';

/**
 * The roleplay's place in the overlay (the prototype's RP.overlay() mount): while the overlay is the roleplay's, its
 * persistent root lives in this host (unwrapped, like every pod-* host), put back after each drawing of the overlay so
 * a redraw never restarts the scene. Its close buttons (data-action="close") go to the page, as core.js's delegated
 * click did.
 */
@Component({
  selector: 'pod-roleplay-overlay',
  template: '',
  host: { style: 'display: contents', '(click)': 'onClick($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleplayOverlayComponent {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #rp = inject(MapRoleplayService);
  readonly state = input.required<OverlayState | null>();
  readonly act = output<Readonly<{ action: 'close' }>>();
  #draw = 0;

  constructor() {
    effect(() => {
      const st = this.state();
      untracked(() => {
        if (st?.overlay.type !== 'rp') {
          this.#draw = 0;
          return;
        }
        if (st.draw === this.#draw) return;
        this.#draw = st.draw;
        this.#rp.overlay(this.#host);
      });
    });
  }

  protected onClick(e: MouseEvent): void {
    const b = (e.target as Element | null)?.closest('[data-action="close"]');
    if (b && this.#host.contains(b)) this.act.emit({ action: 'close' });
  }
}
