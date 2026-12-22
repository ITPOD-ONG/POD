import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LOCALE_NAMES, LOCALES, type Locale } from '../../../../core/domain/locale';
import { mapCopy } from '../../map.i18n';

/**
 * The interface-language switch, HU / RO / EN (shared/core.js langToggle(), with English added by D-042). With
 * `knob`, the header form (ui/hud.js langHtml()): the selected language's knob is its own element. With `names`,
 * each language under its own name (Magyar, Română, English), for the settings.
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
  readonly names = input(false);
  readonly choose = output<Locale>();

  protected readonly label = computed(() => mapCopy[this.lang()].langLabel);
  protected readonly classes = computed(() =>
    this.knob() ? 'seg w-lang' : this.names() ? 'seg seg-names' : 'seg ',
  );
  protected readonly knobStyle = computed(
    () => `--i:${String(LOCALES.indexOf(this.lang()))};--n:${String(LOCALES.length)}`,
  );
  protected readonly options = computed(() =>
    LOCALES.map((code) => ({
      code,
      // A language is always named in itself, so that its speakers recognise it.
      text: this.names() ? LOCALE_NAMES[code] : code.toUpperCase(),
      pressed: String(code === this.lang()),
    })),
  );
}
