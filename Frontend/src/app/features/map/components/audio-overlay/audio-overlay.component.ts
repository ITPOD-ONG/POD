import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  untracked,
} from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import {
  ACCESS_SWITCHES,
  HANDS,
  type AccessSettings,
} from '../../../../core/domain/map/accessibility';
import { LanguageMenuComponent } from '../../../../shared/components/language-menu/language-menu.component';
import { accessCopy } from '../../access.i18n';
import { ACCESS_ICON } from '../../art/access-icon';
import { gameCoreIcon } from '../../art/core-icons';
import { gameIcon, hasGameIcon } from '../../art/game-icons';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { translate, translateAny } from '../../map.i18n';
import { profileCopy } from '../../profile.i18n';
import type { AudioSheet } from '../../services/map-audio.service';
import { QUALITIES, type MapDetail, type MapQuality } from '../../services/map-preferences';
import type { OverlayState } from '../../services/map-store.service';

export type AudioAction =
  | Readonly<{ action: 'close' | 'soundtoggle' | 'voicetest' }>
  | Readonly<{ action: 'motionmode' | 'quality'; v: string }>
  /** An accessibility option (D-073): a switch by its name, or 'hand' with the hand chosen. */
  | Readonly<{ action: 'access'; k: string; v?: string }>
  | Readonly<{ action: 'vol'; k: string; v: number }>;

export type MotionMode = 'auto' | 'rich' | 'calm';
const MODES: readonly MotionMode[] = ['auto', 'rich', 'calm'];

/** A channel's row: its icon, name, description, volume and (the voice) the ducking test. */
type VolumeRow = Readonly<{
  c: string;
  cls: string;
  icon: string;
  name: string;
  desc: string;
  v: string;
  style: string;
  test: boolean;
}>;

/**
 * The settings (features/audio-settings.js audioHTML() and motionSetting()), each group in a box of its own (D-067):
 * the interface's language, in the same menu as the sign-in pages (D-043; here since D-047); the animation choice
 * (Automatic, Rich, Calm) and what it does now; the graphics quality (Automatic, High, Low; D-070) and what the map
 * shows now; the accessibility options (D-073: larger text, high contrast, the sound-free mode, the one-handed mode),
 * second, so that who needs them finds them; and the sounds: one switch, "Sounds", and while it is on the four
 * channel volumes with the ducking test and what plays now. The prototype's "Turn sound on" button, its mute switch
 * and its "Turn sound off" button are gone: the one switch does what they did. The prototype drew the sheet again
 * after each change, so each drawing builds it afresh from the sound settings of that moment; a volume slider only
 * updates its own readout.
 */
@Component({
  selector: 'pod-audio-overlay',
  imports: [ArtDirective, LanguageMenuComponent],
  templateUrl: './audio-overlay.component.html',
  host: { style: 'display: contents', '(click)': 'onClick($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AudioOverlayComponent {
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<OverlayState | null>();
  /** The sound settings, read when the sheet is drawn. */
  readonly sheet = input.required<() => AudioSheet>();
  readonly motion = input.required<MotionMode>();
  /** The device asks for less motion. */
  readonly deviceReduce = input.required<boolean>();
  /** The graphics quality chosen on this device, and the map's detail it comes to. */
  readonly quality = input.required<MapQuality>();
  readonly detail = input.required<MapDetail>();
  /** The accessibility options chosen on this device (D-073). */
  readonly access = input.required<AccessSettings>();
  readonly act = output<AudioAction>();
  /** The interface's language, chosen in the sheet's menu. */
  readonly chooseLang = output<AccountLocale>();

  protected readonly t = (key: Parameters<typeof translate>[1], ...args: (string | number)[]) =>
    translate(this.lang(), key, ...args);
  protected readonly icons = {
    x: gameCoreIcon('x'),
    speaker: icon('speaker'),
    speakerOff: icon('speakerOff'),
    note: icon('note'),
    wind: icon('wind'),
    sparkle: icon('sparkle'),
    globe: icon('globe'),
    sound: icon('speaker'),
    leaf: icon('leaf'),
    access: ACCESS_ICON,
  };
  /** The map's own text (not the prototype's): the name of the sounds' switch, the graphics quality's box. */
  protected readonly own = computed(() => profileCopy[this.lang()]);

  /** The sheet's drawing, as a one-item list keyed by its count: each drawing builds it afresh. */
  protected readonly draws = computed(() => {
    const st = this.state();
    return st?.overlay.type === 'audio' ? [{ draw: st.draw, enter: st.enter }] : [];
  });

  /** The sound settings as of the sheet's last drawing. */
  readonly #sound = computed(() => {
    this.state();
    return untracked(this.sheet)();
  });

  protected readonly view = computed(() => {
    const s = this.#sound(),
      lang = this.lang(),
      t = (key: string, ...args: (string | number)[]) => translateAny(lang, key, ...args);
    const on = s.on,
      muted = s.settings.muted,
      sounding = on && !muted;
    const m = this.motion(),
      now =
        m === 'calm'
          ? 'motionNowCalm'
          : m === 'auto' && this.deviceReduce()
            ? 'motionNowDev'
            : 'motionNowRun';
    const vols = s.channels.map((c): VolumeRow => {
      const v = String(Math.round((s.settings.volumes[c] || 0) * 100)),
        gi = hasGameIcon(c) ? gameIcon(c, 'g-vol-ic') : '';
      return {
        c,
        cls: `w-vol${gi ? ' g-has-ic' : ''}`,
        icon: gi,
        name: t(`ch_${c}`),
        desc: t(`chd_${c}`),
        v,
        style: `--v:${v}%`,
        test: c === 'voice',
      };
    });
    const sc = s.scape;
    return {
      badge: sounding ? this.icons.speaker : this.icons.speakerOff,
      kicker: t(on ? (muted ? 'audioMutedLbl' : 'audioOn') : 'audioOff'),
      /** The switch is on while sound is heard: turned on and not muted (a mute saved before D-067). */
      checked: String(sounding),
      sounding,
      vols,
      playing:
        on && sc
          ? t(
              'audioNow',
              t('sc_profile', t(`pr_${sc.profile}`), s.sounds.map((k) => t(`snd_${k}`)).join(', ')),
            )
          : null,
      modes: MODES.map((v) => ({
        v,
        id: `mo-${v}`,
        pressed: String(m === v),
        label: t(`mo_${v}`),
      })),
      motionNow: t(now),
    };
  });

  /** The graphics quality: the three choices, and what the map shows now (Automatic says when it chose the lighter). */
  protected readonly graphics = computed(() => {
    const own = this.own(),
      q = this.quality(),
      light = this.detail() === 'lite';
    return {
      choices: QUALITIES.map((v) => ({
        v,
        id: `q-${v}`,
        pressed: String(q === v),
        label: own[`q_${v}`],
      })),
      now: !light ? own.qualityNowFull : q === 'auto' ? own.qualityNowSlow : own.qualityNowLight,
    };
  });

  /** The accessibility box: its three switches and the one-handed mode's three choices. */
  protected readonly accessBox = computed(() => {
    const copy = accessCopy[this.lang()],
      access = this.access();
    return {
      copy,
      switches: ACCESS_SWITCHES.map((k) => ({
        k,
        id: `access-${k}`,
        name: copy[k],
        desc: copy[`${k}Desc`],
        checked: String(access[k]),
      })),
      hands: HANDS.map((v) => ({
        v,
        id: `hand-${v}`,
        pressed: String(access.hand === v),
        label: copy.hands[v],
      })),
    };
  });

  /** A press on the backdrop closes the sheet (Escape does the same from the keyboard). */
  protected onClick(e: MouseEvent): void {
    if (e.target instanceof Element && e.target.classList.contains('pod-backdrop'))
      this.act.emit({ action: 'close' });
  }

  /** A volume slider moved: its readout follows at once, the volume goes to the page (nothing is drawn again). */
  protected onVolume(event: Event, c: string): void {
    const el = event.target as HTMLInputElement,
      v = Number(el.value);
    this.act.emit({ action: 'vol', k: c, v: v / 100 });
    el.setAttribute('aria-valuetext', `${String(v)}%`);
    el.style.setProperty('--v', `${String(v)}%`);
    const o = el.parentNode?.querySelector('output');
    if (o) o.textContent = `${String(v)}%`;
  }
}
