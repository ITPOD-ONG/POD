import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import type { Phase } from '../../../../core/domain/map/weather';
import { MH, MW } from '../../../../core/domain/map/world-map';
import { icon, TIME_IC, WX_IC } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { MapIdleDirective } from '../../directives/map-idle.directive';
import { mapCopy, translate } from '../../map.i18n';
import type { MapSceneView } from '../../services/map-scene.service';

/** Production lighting palette names (src/world/environment.ts): dawn sunrise · day daylight · dusk sunset · night moonlight. */
const PALETTE: Readonly<Record<Phase, string>> = {
  dawn: 'sunrise',
  day: 'daylight',
  dusk: 'sunset',
  night: 'moonlight',
};

/**
 * The map card of the Learn tab (book.js render() and weatherPill()): the time-of-day button, the weather pill and the
 * map picture with its light and weather layers. The checkpoints, the marker and the map's tappable spots arrive with
 * their slices.
 */
@Component({
  selector: 'pod-map-card',
  imports: [ArtDirective, MapIdleDirective],
  templateUrl: './map-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapCardComponent {
  readonly lang = input.required<Locale>();
  readonly scene = input.required<MapSceneView>();
  /** The time button: show the next time of day. */
  readonly cycleTime = output();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly mapStyle = `aspect-ratio:${String(MW)}/${String(MH)}`;
  protected readonly viewBox = `0 0 ${String(MW)} ${String(MH)}`;
  protected readonly text = computed(() => {
    const lang = this.lang(),
      v = this.scene(),
      tm = v.time,
      timeName = translate(lang, `t_${tm}`);
    const src = v.source,
      wxIcon = v.condition === 'sunny' && tm === 'night' ? 'moon' : WX_IC[v.condition];
    return {
      palette: PALETTE[tm],
      timeIcon: icon(TIME_IC[tm]),
      timeName,
      timeAria: translate(lang, 'timeBtn', timeName),
      pillClass: `w-wxpill is-${src}`,
      pillAria: translate(
        lang,
        'wxAria',
        translate(lang, `wx_${v.condition}`),
        v.tempC,
        translate(lang, 'wxStatus', translate(lang, `src_${src}`)),
      ),
      wxIcon: icon(wxIcon),
      temp: `${String(v.tempC)}°`,
      source: translate(lang, src === 'fallback' ? 'src_simulated' : `src_${src}`),
    };
  });
}
