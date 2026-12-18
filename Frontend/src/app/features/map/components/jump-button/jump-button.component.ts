import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';
import { MapJumpService } from '../../services/map-jump.service';

/**
 * The "jump to today's lesson" button after the map card (ui/hud.js jumpHtml()), with the illustrated arrow. It is
 * shown while the current lesson is out of view, pointing towards it (MapJumpService); hidden, it cannot be tapped or
 * focused (CSS).
 */
@Component({
  selector: 'pod-jump-button',
  imports: [ArtDirective],
  templateUrl: './jump-button.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JumpButtonComponent {
  readonly lang = input.required<Locale>();
  readonly jump = output();

  protected readonly cta = inject(MapJumpService).cta;
  protected readonly label = computed(() => translate(this.lang(), 'jump'));
  protected readonly arrow = gameIcon('arrow', 'uic uic-arrow');

  constructor() {
    const service = inject(MapJumpService);
    afterEveryRender(() => {
      service.watch();
    });
  }
}
