import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { contentLabel, labelText } from '../../../../core/domain/content-label';
import { otherLocale, type AccountLocale } from '../../../../core/domain/locale';
import { question, type LessonSession } from '../../../../core/domain/map/lesson-session';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import { treasureById, treasureRegion } from '../../../../core/domain/map/treasures';
import { clean, render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { PEOPLE, person, ring, streakBridge } from '../../art/core-art';
import { icon } from '../../art/icons';
import { IC_KIND } from '../../art/treasure-art';
import { gameCoreIcon } from '../../art/core-icons';
import { checkpoint } from '../../art/checkpoints';
import { halves, render as renderDragon } from '../../art/dragon';
import { FIRST_AT, MOVE, nextIn, type Evolution } from '../../../../core/domain/map/podi-growth';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';
import type { OverlayState } from '../../services/map-store.service';

/** Romanian letters with diacritics, inserted at the cursor by the keys under the answer field. */
const DIA = ['ă', 'â', 'î', 'ș', 'ț'] as const;
const TIERS = ['Bronze', 'Silver', 'Gold'] as const;
const COUNT_MS = 700;
const STAGE_NAMES = ['ds_0', 'ds_1', 'ds_2', 'ds_3', 'ds_4', 'ds_5'] as const;
const EVO_TITLES = ['evoT1', 'evoT2', 'evoT3', 'evoT4', 'evoT5'] as const;
const EVO_LINES = ['evoL1', 'evoL2', 'evoL3', 'evoL4', 'evoL5'] as const;

export type OverlayAction =
  | Readonly<{ action: 'close' | 'check' | 'next' | 'enter' }>
  | Readonly<{ action: 'start' | 'wear'; id: string }>
  | Readonly<{ action: 'pick'; v: string; byKey: boolean }>;

/**
 * The lesson overlay (core.js sheetHTML(), lessonHTML(), doneHTML(), with book.js's illustrated icons and Podi's
 * encouragement): a lesson's sheet with its words, the lesson itself (choices with number keys, a typed answer with
 * diacritic keys, feedback), and the reward screen counting up its XP. It is a modal dialog: focus stays inside (Tab
 * wraps), Escape closes it. What the learner does goes to the page as actions; typing and the diacritic keys only
 * change the answer field.
 */
@Component({
  selector: 'pod-lesson-overlay',
  imports: [ArtDirective],
  templateUrl: './lesson-overlay.component.html',
  host: {
    style: 'display: contents',
    '(document:keydown)': 'onKey($event)',
    '(click)': 'onClick($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonOverlayComponent {
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<OverlayState | null>();
  readonly session = input.required<LessonSession | null>();
  readonly lessons = input.required<readonly MapLesson[]>();
  /** The progress shown: after a completed lesson, the new one. */
  readonly progress = input.required<MapProgress>();
  /** The form of Podi the learner has seen. */
  readonly podiStage = input.required<number>();
  /** Podi's line on the reward screen. */
  readonly podiLine = input.required<string>();
  /** Calm mode or reduced motion: the XP does not count up. */
  readonly still = input.required<boolean>();
  /** The learner's character (a treasure's item is tried on it). */
  readonly avatar = input<AvatarConfig>(clean({}));
  /** Podi's evolution on its sheet, and the checkpoints cleared. */
  readonly evolution = input<Evolution | null>(null);
  /** The bridge cinematic's markup while it is open. */
  readonly cinematic = input<string | null>(null);
  readonly cleared = input(0);
  readonly act = output<OverlayAction>();
  readonly typed = output<string>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #count = signal<number | null>(null);
  #frame = 0;

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      cancelAnimationFrame(this.#frame);
    });
    // The reward screen counts its XP up when it appears (core.js countUp()).
    afterRenderEffect({
      write: () => {
        const st = this.state(),
          s = this.session();
        untracked(() => {
          cancelAnimationFrame(this.#frame);
          this.#count.set(null);
          const gain = s?.result?.gain;
          if (!st?.enter || !s?.done || gain === undefined || this.still()) return;
          const t0 = performance.now();
          const step = (now: number): void => {
            const k = Math.min(1, (now - t0) / COUNT_MS);
            this.#count.set(Math.round(gain * (1 - Math.pow(1 - k, 3))));
            if (k < 1) this.#frame = requestAnimationFrame(step);
          };
          this.#frame = requestAnimationFrame(step);
        });
      },
    });
  }

  protected readonly t = (key: Parameters<typeof translate>[1], ...args: (string | number)[]) =>
    translate(this.lang(), key, ...args);
  protected readonly icons = {
    x: gameCoreIcon('x'),
    clock: gameCoreIcon('clock'),
    xp: gameCoreIcon('xp'),
    lock: gameCoreIcon('lock'),
    arrow: gameCoreIcon('arrow'),
    check: gameCoreIcon('check'),
    star: gameIcon('star', 'g-stat-ic'),
    tick: gameIcon('tick', 'g-stat-ic'),
    goal: gameIcon('goal', 'g-stat-ic'),
  };
  protected readonly presenter = person(PEOPLE.ana, { bust: true });
  protected readonly dia = DIA;

  /** The overlay's drawing, as a one-item list keyed by its count: each drawing builds the overlay afresh. */
  protected readonly draws = computed(() => [{ draw: this.state()?.draw ?? 0 }]);

  /** The sheet of the lesson pressed. */
  protected readonly sheet = computed(() => {
    const st = this.state(),
      lang = this.lang();
    if (st?.overlay.type !== 'sheet') return null;
    const id = st.overlay.id,
      l = this.lessons().find((x) => x.key === id);
    if (!l) return null;
    const { status, tier } = this.progress(),
      s = status[id] ?? 'locked',
      pod = l.kind === 'podium';
    return {
      enter: st.enter,
      id,
      cls: `pod-sheet sheet-${s}`,
      artCls: `sheet-art cp cp-${s}${pod ? ' cp-podium' : ''}${pod && tier ? ` tier-${tier}` : ''}`,
      art: checkpoint(l, s, tier),
      kicker: `${pod ? this.t('podiumName') : this.t('lessonN', l.number)} · ${this.t(s)}`,
      name: contentLabel(l.title, lang).text,
      nameLang: contentLabel(l.title, lang).lang,
      otherLang: otherLocale(lang),
      other: l.title[otherLocale(lang)],
      pod,
      tiers: TIERS.map((k) => ({
        cls: `tier tier-${k.toLowerCase()}${tier === k.toLowerCase() ? ' is-earned' : ''}`,
        label: this.t(`tier${k}`),
      })),
      words: l.words,
      minutes: this.t('minutes', l.minutes),
      reward: this.t('reward', s === 'done' ? 5 : pod ? 50 : 30),
      locked: s === 'locked',
      startLabel: s === 'done' ? this.t('replay') : pod ? this.t('startTest') : this.t('start'),
    };
  });

  /** A treasure's sheet (features/treasure.js sheetHTML()): its words, dialogue, fact or item, and "wear it". */
  protected readonly spot = computed(() => {
    const st = this.state(),
      lang = this.lang();
    if (st?.overlay.type !== 'spot') return null;
    const t = treasureById(st.overlay.id);
    if (!t) return null;
    const other = otherLocale(lang),
      avatar = this.avatar(),
      item = t.item;
    return {
      enter: st.enter,
      id: t.id,
      cls: `pod-sheet w-spotsheet w-k-${t.kind}`,
      badge: icon(IC_KIND[t.kind]),
      kicker: `${this.t(`k_${t.kind}`)} · ${this.t(`r_${treasureRegion(t)}`)}`,
      title: contentLabel(t.title, lang).text,
      titleLang: contentLabel(t.title, lang).lang,
      otherLang: other,
      other: t.title[other],
      kind: t.kind,
      words: t.words ?? [],
      lines: (t.lines ?? []).map((l, i) => ({
        ro: l[0],
        hu: l[1],
        cls: i % 2 ? 'is-them' : 'is-you',
      })),
      text: t.body?.[lang] ?? '',
      reward: item
        ? {
            art: renderAvatar(clean({ ...avatar, [item[0]]: item[1] }), {
              bust: true,
              size: 52,
              anim: 'still',
            }),
            label: this.t('unlocked', this.t(`v_${item[1]}`)),
          }
        : null,
      wear: !!item && avatar[item[0]] !== item[1],
    };
  });
  protected readonly shirt = icon('shirt');
  protected readonly sparkleIcon = icon('sparkle');
  protected readonly sparks = Array.from({ length: 10 }, (_, i) => i);

  /**
   * Podi's evolution (companion-growth.js evoHTML()): anticipation, one soft bloom, the new form; the growth track,
   * and how far the next form is. Still with reduced motion.
   */
  protected readonly evo = computed(() => {
    const st = this.state();
    if (st?.overlay.type !== 'evo') return null;
    const e = this.evolution() ?? { from: 0, to: 1 },
      to = e.to as 0 | 1 | 2 | 3 | 4 | 5,
      n = e.preview ? FIRST_AT[to] : this.cleared(),
      left = nextIn(e.to, n),
      name = (i: number) => this.t(STAGE_NAMES[i] ?? 'ds_0');
    return {
      enter: st.enter,
      cls: `pod-sheet w-evo evo-k${String(e.to)}${this.still() ? ' is-static' : ''}`,
      from: renderDragon({ stage: e.from, size: 150, anim: 'still' }),
      halves: e.to === 3 ? halves(150) : null,
      to: renderDragon({ stage: e.to, size: 150, mood: 'happy', anim: 'evo' }),
      kicker: `${this.t('evoKicker')} · ${name(e.from)} → ${name(e.to)}`,
      title: this.t(EVO_TITLES[to - 1] ?? 'evoT1'),
      line: this.t(EVO_LINES[to - 1] ?? 'evoL1'),
      track: MOVE.map((_, i) => ({
        i,
        cls: i < e.to ? 'is-past' : i === e.to ? 'is-now' : '',
        current: i === e.to ? 'step' : null,
        art: renderDragon({ stage: i, size: 34, anim: 'still' }),
        name: name(i),
      })),
      next: left ? (left === 1 ? this.t('evoNext1') : this.t('evoNext', left)) : this.t('evoFinal'),
    };
  });

  /** The question on screen. */
  protected readonly lesson = computed(() => {
    const st = this.state(),
      s = this.session();
    if (st?.overlay.type !== 'lesson' || !s || s.done) return null;
    const lang = this.lang(),
      q = question(s),
      n = s.qs.length,
      inFb = s.phase === 'feedback',
      les = this.lessons().find((l) => l.key === s.key);
    const progressNow = s.i + (inFb ? 1 : 0);
    // A colour lesson shows the colour of a right answer (core.js les.swatch).
    const swatch =
      inFb && s.ok && les?.words.some((w) => w.swatch)
        ? `background:${les.words.find((w) => w.ro === q.answer)?.swatch ?? 'undefined'}`
        : null;
    const fb = s.fb;
    return {
      enter: st.enter,
      name: les ? labelText(les.title, lang) : '',
      max: n,
      now: progressNow,
      barStyle: `width:${String((progressNow / n) * 100)}%`,
      count: `${String(s.i + 1)}/${String(n)}`,
      say: q.type === 'choice' ? this.t('sayChoice') : this.t('sayType'),
      ask: q.type === 'choice' ? this.t('askChoice') : this.t('askType'),
      prompt: q.prompt,
      swatch,
      options:
        q.type === 'choice'
          ? q.options.map((o, k) => ({
              v: o,
              key: String(k + 1),
              cls:
                'opt' +
                (inFb && o === q.answer
                  ? ' is-correct'
                  : (o === s.wrong ? ' is-wrong' : '') + (o === s.pick ? ' is-picked' : '')),
              pressed: String(o === s.pick),
              mark: inFb && o === q.answer ? this.icons.check : o === s.wrong ? this.icons.x : '',
            }))
          : null,
      fieldCls: `type-field${inFb ? (s.ok ? ' is-correct' : ' is-wrong') : s.wrong != null ? ' is-wrong' : ''}`,
      inFb,
      fbCls: `q-feedback${fb ? ` fb-${fb}` : ''}`,
      fbIcon: fb
        ? fb === 'retry'
          ? this.icons.x
          : fb === 'reveal'
            ? this.icons.arrow
            : this.icons.check
        : null,
      fbText:
        fb === 'ok'
          ? this.t('correct')
          : fb === 'dia'
            ? this.t('diacritic', q.answer)
            : fb === 'retry'
              ? this.t('retry')
              : fb === 'reveal'
                ? this.t('reveal', q.answer)
                : '',
      cheer: st.cheer && fb === 'retry',
      action: inFb ? 'next' : 'check',
      actionDisabled: !inFb && q.type === 'choice' && !s.pick,
      actionLabel: inFb ? (s.i === n - 1 ? this.t('finish') : this.t('next')) : this.t('check'),
    };
  });

  /** The answer field's text as last drawn (the prototype redrew the field only with the overlay). */
  protected readonly drawnTyped = computed(() => {
    this.state();
    return untracked(this.session)?.typed ?? '';
  });

  protected readonly cheer = computed(() =>
    renderDragon({ stage: this.podiStage(), size: 30, anim: 'nod', mood: 'happy' }),
  );

  /** The reward screen. */
  protected readonly done = computed(() => {
    const st = this.state(),
      s = this.session(),
      R = s?.result;
    if (st?.overlay.type !== 'lesson' || !s?.done || !R) return null;
    const lang = this.lang(),
      p = this.progress(),
      les = this.lessons().find((l) => l.key === s.key);
    const tierName = R.tier
      ? this.t(`tier${R.tier === 'gold' ? 'Gold' : R.tier === 'silver' ? 'Silver' : 'Bronze'}`)
      : '';
    const goalValue = this.t('goalVal', Math.min(p.today, p.goal), p.goal);
    return {
      enter: st.enter,
      cls: `pod-lesson pod-done${R.tier ? ` tier-${R.tier}` : ''}`,
      podi: renderDragon({
        stage: this.podiStage(),
        mood: 'happy',
        anim: 'celebrate',
        size: 132,
      }),
      name: les ? contentLabel(les.title, lang).text : '',
      nameLang: les ? contentLabel(les.title, lang).lang : null,
      title: R.tier ? this.t('tierTitle', tierName.toLowerCase()) : this.t('doneTitle'),
      gain: R.gain,
      first: s.score
        ? `${String(s.score.first)}/${String(s.score.total)}`
        : `${String(s.first)}/${String(s.qs.length)}`,
      ring: ring(p.today, p.goal, `${this.t('goal')}: ${goalValue}`, 46),
      plank: R.plank ? this.t('plankNew') : this.t('plankPlaced'),
      streak: this.t('streakDays', p.streak),
      bridge: streakBridge(
        p,
        this.t('days').split(','),
        this.t('streakDays', p.streak),
        'flat',
        R.plank,
      ),
    };
  });
  protected readonly countText = computed(() => {
    const c = this.#count(),
      gain = this.done()?.gain ?? 0;
    return `+${String(c ?? gain)}`;
  });

  protected onInput(event: Event): void {
    this.typed.emit((event.target as HTMLInputElement).value);
  }

  /** A diacritic key: the letter goes in at the cursor, and the field keeps focus (core.js dia). */
  protected insert(c: string): void {
    const inp = this.#host.ownerDocument.querySelector<HTMLInputElement>('#type-in');
    if (!inp || inp.readOnly) return;
    const s = inp.selectionStart ?? inp.value.length,
      e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + c + inp.value.slice(e);
    this.typed.emit(inp.value);
    inp.focus();
    inp.setSelectionRange(s + 1, s + 1);
  }

  /**
   * A press on the backdrop around a sheet closes it (Escape does the same from the keyboard); so do the cinematic's
   * Continue and Skip, which are part of its drawn markup.
   */
  protected onClick(e: MouseEvent): void {
    if (!(e.target instanceof Element)) return;
    if (e.target.classList.contains('pod-backdrop')) {
      this.act.emit({ action: 'close' });
      return;
    }
    const b = e.target.closest('.w-cine [data-action]');
    const action = b?.getAttribute('data-action');
    if (action === 'close' || action === 'cineskip') this.act.emit({ action: 'close' });
  }

  protected readonly cine = computed(() =>
    this.state()?.overlay.type === 'cine' ? this.cinematic() : null,
  );

  /** The overlay's keys (core.js onKey()): Escape, Tab kept inside, Enter in the field, 1–3 for the options. */
  protected onKey(e: KeyboardEvent): void {
    if (!this.state()) return;
    if (e.key === 'Escape') {
      // An open menu inside the overlay (the settings' language list) takes the key: it closes itself, not the sheet.
      if (this.#host.ownerDocument.querySelector('#pod-overlay [role="menu"]')) return;
      e.preventDefault();
      this.act.emit({ action: 'close' });
      return;
    }
    if (e.key === 'Tab') {
      const host = this.#host.ownerDocument.getElementById('pod-overlay');
      const f = [
        ...(host?.querySelectorAll<HTMLElement>('button:not([disabled]), input, [tabindex="0"]') ??
          []),
      ].filter((x) => x.offsetParent !== null);
      const first = f[0],
        last = f[f.length - 1];
      if (!first || !last) return;
      const active = this.#host.ownerDocument.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    const s = this.session();
    if (!s || s.done) return;
    if (e.key === 'Enter' && (e.target as Element | null)?.id === 'type-in') {
      e.preventDefault();
      // The page chooses between checking and going on, from the lesson as it is now: the session here is the one
      // last drawn, so a second Enter straight after the first would check again and be lost.
      this.act.emit({ action: 'enter' });
      return;
    }
    const q = question(s);
    if (q.type === 'choice' && s.phase === 'answer' && /^[1-3]$/.test(e.key)) {
      const o = q.options[Number(e.key) - 1];
      if (o) this.act.emit({ action: 'pick', v: o, byKey: true });
    }
  }
}
