import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PHASES } from '../../../../core/domain/map/life';
import { STAGE_PRESETS, type StagePreset } from '../../../../core/domain/map/map-progress';
import {
  CITIES,
  CONDITIONS,
  DEVICE_PLACE,
  placeOf,
  SEASONS,
  sourceKey,
  type Phase,
  type WeatherNow,
  type WeatherState,
} from '../../../../core/domain/map/weather';
import { icon, WX_IC } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy, translate, translateAny, type MapCopyKey } from '../../map.i18n';
import type { LifeReadout } from '../../scene/map-scene';
import type { MapDetail } from '../../services/map-preferences';
import type { SoundState } from '../../services/map-audio.service';
import type { Festive, MapTime } from '../../services/map-store.service';
import { LabSegmentComponent, type LabSegment } from './lab-segment.component';

/** A Design Lab control: the prototype's data-action and the chosen value. */
export type LabAction = Readonly<{
  action:
    | 'time'
    | 'wxmode'
    | 'wxcond'
    | 'season'
    | 'festive'
    | 'city'
    | 'wxlive'
    | 'detail'
    | 'stage'
    | 'dstage'
    | 'evoplay'
    | 'dmove'
    | 'cineplay'
    | 'audio';
  value: string;
}>;

const hhmm = (m: number): string =>
  `${String(Math.floor((((m % 1440) + 1440) % 1440) / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;

const DRAGON_STAGES = [0, 1, 2, 3, 4, 5] as const;
const STAGE_NAMES = ['ds_0', 'ds_1', 'ds_2', 'ds_3', 'ds_4', 'ds_5'] as const;

/**
 * The Design Lab card (book.js labCard(), weatherControls() and lifePanel()), below the map (`suffix` is
 * the ending of its ids, "-m" as in the prototype; the desktop rail's card went with the rail, D-060): the time of day, the weather, the readout of the villagers, the detail
 * level and the progress previews. The prototype's links to its former art styles are not ported (their pages are
 * gone). The sound row opens the sound and animation settings, its icon showing the sound state of the card's drawing.
 */
@Component({
  selector: 'pod-lab-card',
  imports: [ArtDirective, LabSegmentComponent],
  templateUrl: './lab-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabCardComponent {
  readonly lang = input.required<AccountLocale>();
  /** '' in the rail, '-m' below the map. */
  readonly suffix = input.required<string>();
  readonly time = input.required<MapTime>();
  readonly timeNow = input.required<Phase>();
  readonly weather = input.required<WeatherState>();
  readonly weatherNow = input.required<WeatherNow>();
  readonly festive = input.required<Festive>();
  readonly detail = input.required<MapDetail>();
  readonly stage = input.required<StagePreset | null>();
  readonly podiStage = input.required<number>();
  readonly sound = input.required<SoundState>();
  readonly life = input.required<LifeReadout>();
  readonly act = output<LabAction>();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly cities = CITIES;
  protected readonly devicePlace = DEVICE_PLACE;

  protected readonly segs = computed(() => {
    const lang = this.lang(),
      st = this.weather();
    const seg = (
      action: LabAction['action'],
      values: readonly string[],
      cur: string,
      labelKey: MapCopyKey,
      pre: string,
    ): LabSegment & { action: LabAction['action'] } => ({
      action,
      label: translate(lang, labelKey),
      buttons: values.map((v) => ({
        v,
        on: cur === v,
        text: translate(lang, `${pre}${v}` as MapCopyKey),
      })),
    });
    return {
      time: seg('time', ['auto', ...PHASES], this.time(), 'timeLbl', 't_'),
      mode: seg('wxmode', ['auto', 'manual'], st.mode, 'wxModeLbl', 'wm_'),
      condition: seg(
        'wxcond',
        CONDITIONS,
        st.mode === 'manual' ? st.manual.condition : '',
        'weatherLbl',
        'wx_',
      ),
      season: seg('season', ['auto', ...SEASONS], st.manual.season, 'seasonLbl', 'se_'),
      festive: seg('festive', ['auto', 'on', 'off'], this.festive(), 'festiveLbl', 'fe_'),
      detail: seg('detail', ['rich', 'lite'], this.detail(), 'detailLbl', 'dt_'),
      stage: seg('stage', STAGE_PRESETS, this.stage() ?? '', 'stageLbl', 'st_'),
    };
  });

  protected readonly status = computed(() => {
    const lang = this.lang(),
      st = this.weather(),
      w = this.weatherNow(),
      src = sourceKey(st);
    return {
      cls: `w-wxstatus is-${src}`,
      icon: icon(
        w.condition === 'sunny' && this.timeNow() === 'night' ? 'moon' : WX_IC[w.condition],
      ),
      head: `${translate(lang, `wx_${w.condition}`)} · ${String(w.tempC)} °C · ${translate(lang, `se_${w.season}`)}`,
      // The real sun times are today's own; the estimate's are named as estimated.
      sub: `${translate(lang, 'wxStatus', translate(lang, `src_${src}`))} · ${translate(lang, w.source === 'live' ? 'sunLineLive' : 'sunLine', hhmm(w.sunrise), hhmm(w.sunset))}`,
      // The place the weather is for: the device's own once the learner shared it, else the chosen city.
      placeId: placeOf(st).id,
      device: st.device !== null,
      live: st.liveOptIn,
    };
  });

  protected readonly lifeText = computed(() => {
    const lang = this.lang(),
      L = this.life();
    const why = L.weather
      ? translate(lang, 'lifeWhy', translateAny(lang, `wx_${L.weather}`))
      : L.night
        ? translate(lang, 'lifeNight')
        : translate(lang, 'lifeSched');
    return {
      counts: translate(lang, 'lifeCounts', L.out, L.shelter, L.in),
      why,
      rows: L.rows.map((r) => {
        const act = translateAny(lang, `act_${r.act}`);
        return {
          cls: `is-${r.place}`,
          who: translateAny(lang, r.label),
          what: r.place === 'shelter' ? translate(lang, 'lifeShelter', act) : act,
        };
      }),
    };
  });

  protected readonly dragon = computed(() => {
    const lang = this.lang();
    return DRAGON_STAGES.map((k) => ({
      k,
      on: this.podiStage() === k,
      name: translate(lang, STAGE_NAMES[k]),
    }));
  });

  protected readonly icons = computed(() => ({
    sparkle: icon('sparkle'),
    chev: icon('chev'),
    sound: icon(this.sound() === 'on' ? 'speaker' : 'speakerOff'),
  }));

  protected choose(action: LabAction['action'], value: string): void {
    this.act.emit({ action, value });
  }

  protected chooseCity(event: Event): void {
    if (event.target instanceof HTMLSelectElement) this.choose('city', event.target.value);
  }
}
