import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  untracked,
} from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import type { Phase } from '../../../../core/domain/map/weather';
import {
  clean,
  isLocked,
  OPTIONS,
  render as renderAvatar,
  type AvatarConfig,
} from '../../art/avatar';
import { gameCoreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { translate, translateAny } from '../../map.i18n';
import {
  AGES,
  JOBS,
  STUDIO_TABS,
  type LearnerAge,
  type LearnerJob,
  type OverlayState,
  type StudioTab,
} from '../../services/map-store.service';

export type StudioAction =
  | Readonly<{ action: 'stab' | 'age' | 'job'; v: string }>
  | Readonly<{ action: 'av'; k: keyof AvatarConfig; v: string }>
  | Readonly<{ action: 'rand' | 'close' }>
  | Readonly<{ action: 'name'; v: string }>;

/** A button among a slot's options: its value, the try-on art, its name, pressed and locked. */
type StudioOption = Readonly<{
  k: keyof AvatarConfig;
  v: string;
  art: string;
  label: string;
  pressed: string;
  locked: boolean;
}>;
/** A colour swatch. */
type StudioSwatch = Readonly<{
  k: keyof AvatarConfig;
  v: string;
  style: string;
  pressed: string;
  label: string;
}>;
/** One labelled group of the panel: options, swatches, or the "about me" choosers. */
type StudioGroup = Readonly<{
  legend: string;
  options?: readonly StudioOption[];
  swatches?: readonly StudioSwatch[];
}>;
type StudioChoice = Readonly<{ v: string; label: string; pressed: string }>;
type StudioRule = Readonly<{ podi: string; ctx: string; acc: string }>;

type OptionSlot = 'hair' | 'top' | 'bottom' | 'hat' | 'eyes' | 'extra';
type ColourSlot = 'skin' | 'hairC' | 'topC' | 'bottomC';

/**
 * The avatar studio (features/avatar-studio.js studioHTML()): the learner's character and Podi on a small stage lit
 * for the time of day, the name field and the shuffle, and four tabs: look (skin, hair, hair colour), clothes, extras
 * (hats, eyewear and items, some found on the map first) and "about me" (age group and job, which decide the outfit
 * Podi would wear, with its rules). The prototype drew the whole studio again after every choice, so each drawing
 * builds it afresh. Choices go to the page; the name field only reports what was typed.
 */
@Component({
  selector: 'pod-studio-overlay',
  imports: [ArtDirective],
  templateUrl: './studio-overlay.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudioOverlayComponent {
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<OverlayState | null>();
  readonly avatar = input.required<AvatarConfig>();
  /** The learner's name when the studio is drawn (read then, so typing never redraws the field). */
  readonly name = input.required<() => string>();
  readonly tab = input.required<StudioTab>();
  readonly owned = input.required<ReadonlySet<string>>();
  readonly age = input.required<LearnerAge>();
  readonly job = input.required<LearnerJob>();
  /** The form of Podi the learner has seen. */
  readonly podiStage = input.required<number>();
  /** The time of day, which lights the stage. */
  readonly time = input.required<Phase>();
  readonly act = output<StudioAction>();

  protected readonly t = (key: Parameters<typeof translate>[1], ...args: (string | number)[]) =>
    translate(this.lang(), key, ...args);
  protected readonly closeIcon = gameCoreIcon('x');
  protected readonly shuffleIcon = icon('shuffle');
  protected readonly lockIcon = icon('lock');

  /** The studio's drawing, as a one-item list keyed by its count: each drawing builds it afresh. */
  protected readonly draws = computed(() => {
    const st = this.state();
    return st?.overlay.type === 'studio' ? [{ draw: st.draw, enter: st.enter }] : [];
  });

  /** The learner's name as of the studio's last drawing. */
  readonly #drawnName = computed(() => {
    this.state();
    return untracked(this.name)();
  });

  /** The stage: the character (named), Podi waving, the name field's text and the tabs. */
  protected readonly stage = computed(() => {
    const name = this.#drawnName();
    const lang = this.lang(),
      tab = this.tab();
    return {
      avatar: renderAvatar(this.avatar(), { size: 92, label: name }),
      podi: renderDragon({ stage: this.podiStage(), anim: 'wave', size: 96 }),
      name,
      tabs: STUDIO_TABS.map((k) => ({
        v: k,
        label: translate(lang, `tab_${k}`),
        pressed: String(tab === k),
      })),
    };
  });

  /** The open tab's groups (studioPanel()). */
  protected readonly panel = computed((): readonly StudioGroup[] => {
    const tab = this.tab();
    if (tab === 'about') return [];
    const group = (key: Parameters<typeof translate>[1], body: Omit<StudioGroup, 'legend'>) => ({
      legend: this.t(key),
      ...body,
    });
    switch (tab) {
      case 'clothes':
        return [
          group('o_top', { options: this.#options('top', 'body') }),
          group('o_topC', { swatches: this.#swatches('topC') }),
          group('o_bottom', { options: this.#options('bottom', 'body') }),
          group('o_bottomC', { swatches: this.#swatches('bottomC') }),
        ];
      case 'extras':
        return [
          group('o_hat', { options: this.#options('hat', 'bust', true) }),
          group('o_eyes', { options: this.#options('eyes', 'bust', true) }),
          group('o_extra', { options: this.#options('extra', 'body', true) }),
        ];
      default:
        return [
          group('o_skin', { swatches: this.#swatches('skin') }),
          group('o_hair', { options: this.#options('hair', 'bust') }),
          group('o_hairC', { swatches: this.#swatches('hairC') }),
        ];
    }
  });

  /** The "about me" tab: age group, job, and the rules of Podi's outfit. */
  protected readonly about = computed(() => {
    if (this.tab() !== 'about') return null;
    const lang = this.lang(),
      age = this.age(),
      job = this.job(),
      stage = this.podiStage();
    const rule = (ctx: string, acc: string): StudioRule => ({
      podi: renderDragon({ stage, anim: 'still', size: 40 }),
      ctx: translateAny(lang, `ctx_${ctx}`),
      acc: translateAny(lang, `acc_${acc}`),
    });
    return {
      ages: AGES.map((v): StudioChoice => ({
        v,
        label: translate(lang, `age_${v}`),
        pressed: String(age === v),
      })),
      jobs: JOBS.map((v): StudioChoice => ({
        v,
        label: translate(lang, `job_${v}`),
        pressed: String(job === v),
      })),
      rules: [
        rule('lesson', 'student'),
        rule('bridge', 'builder'),
        job !== 'none' && age !== 'kid' ? rule('job', job) : rule('explore', 'explorer'),
        rule('camp', 'camp'),
      ],
    };
  });

  /** A slot's options, each tried on: the head and shoulders (`bust`) or the whole body. */
  #options(slot: OptionSlot, view: 'bust' | 'body', lockable = false): readonly StudioOption[] {
    const avatar = this.avatar(),
      owned = this.owned(),
      lang = this.lang();
    return (OPTIONS[slot] as readonly string[]).map((v) => {
      const tried = clean({ ...avatar, [slot]: v });
      return {
        k: slot,
        v,
        art:
          view === 'bust'
            ? renderAvatar(tried, { bust: true, size: 52, anim: 'still' })
            : renderAvatar(tried, { size: 34, anim: 'still' }),
        label: translateAny(lang, `v_${v}`),
        pressed: String(avatar[slot] === v),
        locked: lockable && isLocked(v, owned),
      };
    });
  }

  #swatches(slot: ColourSlot): readonly StudioSwatch[] {
    const avatar = this.avatar();
    return OPTIONS[slot].map((c, i) => ({
      k: slot,
      v: String(i),
      style: `--c:${c}`,
      pressed: String(avatar[slot] === i),
      label: this.t('swatch', i + 1),
    }));
  }

  /** The name field (book.js input handler): the page keeps the name; nothing is drawn again. */
  protected onName(event: Event): void {
    this.act.emit({ action: 'name', v: (event.target as HTMLInputElement).value });
  }
}
