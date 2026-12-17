import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import { mapCopy } from '../../map.i18n';

/**
 * The HU/RO switch (shared/core.js langToggle()). With `knob`, the header form (ui/hud.js langHtml()): the selected
 * language's knob is its own element.
 */
@Component({
  selector: 'pod-lang-toggle',
  templateUrl: './lang-toggle.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LangToggleComponent {
  readonly lang = input.required<Locale>();
  readonly knob = input(false);
  readonly choose = output<Locale>();

  protected readonly label = computed(() => mapCopy[this.lang()].langLabel);
  protected readonly classes = computed(() => (this.knob() ? 'seg w-lang' : 'seg '));
  protected readonly knobStyle = computed(() => `--i:${this.lang() === 'ro' ? '1' : '0'}`);
  protected readonly huPressed = computed(() => String(this.lang() === 'hu'));
  protected readonly roPressed = computed(() => String(this.lang() === 'ro'));
}
