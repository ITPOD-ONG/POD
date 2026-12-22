import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { talkXp } from '../../../../core/domain/map/talk';
import { render as renderDragon } from '../../art/dragon';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';
import {
  MapTalkService,
  type TalkDrawing,
  type TalkMessage,
} from '../../services/map-talk.service';
import type { OverlayState } from '../../services/map-store.service';
import {
  ORDER,
  SCEN,
  TALK_ICONS,
  TALK_UI,
  type TalkAge,
  type TalkCard,
} from '../../talk/talk-content';
import { talkHelp, talkHelpLang } from '../../talk/talk-content.en';

export type TalkAction = Readonly<{ action: 'close' }>;

/** A Talk icon (24 × 24 outline; decorative). */
const ic = (k: string, cls = ''): string =>
  `<svg class="t-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${TALK_ICONS[k] ?? ''}</svg>`;
const ESC: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/** Podi's line: escaped, then its **bold** markers as <b> (talk.js rich()). */
const rich = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ESC[c] ?? c).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const AGES: readonly TalkAge[] = ['kid', 'teen', 'adult'];
const DIA = ['ă', 'â', 'î', 'ș', 'ț'] as const;

/**
 * "Talk with Podi" (shared/talk.js, mounted by core.js renderTalk()): the full-screen conversation overlay. Its frame
 * is made once when it opens; its content is drawn afresh at each of the conversation's drawings (MapTalkService), with
 * the setup (audience, situation, Hungarian help), the chat (Podi on its stage, the log, the answers) or the end. Focus
 * and the log's scroll position follow each drawing as in the prototype.
 */
@Component({
  selector: 'pod-talk-overlay',
  imports: [ArtDirective],
  templateUrl: './talk-overlay.component.html',
  host: { style: 'display: contents', '(keydown)': 'onKey($event)', '(input)': 'onInput($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TalkOverlayComponent {
  readonly #talk = inject(MapTalkService);
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<OverlayState | null>();
  /** Calm mode or reduced motion: no pauses. */
  readonly still = input.required<boolean>();
  /** The learner's age group (the studio's): the default audience. */
  readonly age = input.required<TalkAge>();
  /** The form of Podi the learner has seen, read at each drawing. */
  readonly podiStage = input.required<number>();
  readonly act = output<TalkAction>();

  protected readonly rootRef = viewChild<ElementRef<HTMLElement>>('root');
  protected readonly open = computed(() => this.state()?.overlay.type === 'talk');
  /** The frame's label, in the page's language when the overlay opened (the frame is not drawn again). */
  protected readonly label = computed(() =>
    this.open() ? translate(untracked(this.lang), 'talkLabel') : '',
  );

  #mounted: HTMLElement | null = null;
  #draw = 0;

  constructor() {
    effect(() => {
      const el = this.rootRef()?.nativeElement,
        st = this.state();
      untracked(() => {
        if (!el || st?.overlay.type !== 'talk') {
          if (this.#mounted) this.#talk.unmount();
          this.#mounted = null;
          return;
        }
        if (this.#mounted !== el) {
          this.#mounted = el;
          this.#draw = st.draw;
          this.#talk.mount(el, {
            lang: this.lang(),
            calm: this.still(),
            closeAction: true,
            age: this.age(),
          });
          return;
        }
        // The page drew the overlay again (its language changed): the conversation follows.
        if (st.draw !== this.#draw) {
          this.#draw = st.draw;
          this.#talk.update({ lang: this.lang(), calm: this.still() });
        }
      });
    });
    // Once a drawing is on the page: the log stays at its end, and focus goes where the conversation says.
    afterRenderEffect(() => {
      const d = this.#talk.drawing(),
        root = this.rootRef()?.nativeElement;
      if (!d || !root) return;
      const log = root.querySelector('.t-log');
      if (log && d.atEnd) log.scrollTop = log.scrollHeight;
      const f = d.focus ? root.querySelector<HTMLElement>(d.focus) : null;
      f?.focus({ preventScroll: true });
    });
  }

  /** The conversation's drawing, as a one-item list keyed by its number: each drawing builds it afresh. */
  protected readonly draws = computed(() => {
    const d = this.#talk.drawing();
    return this.open() && d ? [this.#view(d)] : [];
  });
  protected readonly rootClass = computed(() => {
    const d = this.#talk.drawing();
    return d && this.open()
      ? `pod-talk-root t-screen-${d.state.screen}${d.state.calm ? ' is-calm' : ''}`
      : 'pod-talk-root';
  });
  protected readonly rootLang = computed(() =>
    this.open() ? this.#talk.drawing()?.state.lang : null,
  );

  #view(d: TalkDrawing) {
    const T = d.state,
      u = TALK_UI[T.lang],
      lang = T.lang,
      cl = lang,
      s = SCEN[T.scen],
      reg = this.#talk.register(s, T.age),
      stage = untracked(this.podiStage);
    const podi = (o: Readonly<{ mood?: string; anim: string; size: number; label?: string }>) =>
      renderDragon({
        stage,
        anim: o.anim,
        size: o.size,
        ...(o.mood ? { mood: o.mood } : {}),
        ...(o.label ? { label: o.label } : {}),
      });
    const head = {
      left:
        T.screen === 'setup'
          ? T.closeAction
            ? { kind: 'close' as const, label: u.close, icon: ic('x') }
            : null
          : { kind: 'back' as const, label: u.back, icon: ic('back') },
      close: T.screen !== 'setup' && T.closeAction ? { label: u.close, icon: ic('x') } : null,
      title: u.title,
      sub: T.screen === 'setup' ? '' : s.name[cl],
    };
    const sw = { checked: String(T.hu), label: u.huHelp };
    const base = {
      n: d.n,
      screen: T.screen,
      lang: cl,
      /** The situations' names, descriptions and roles follow the interface (D-047). */
      contentLang: null,
      u,
      /** The language of the help under Podi's lines (D-047). */
      helpLang: talkHelpLang(lang),
      head,
      sw,
      hu: T.hu,
    };
    const setup =
      T.screen === 'setup'
        ? {
            hero: podi({ anim: 'wave', mood: 'happy', size: 132, label: 'Podi' }),
            ok: ic('ok'),
            ages: AGES.map((a) => ({
              a,
              cls: `t-age${T.age === a ? ' is-on' : ''}`,
              pressed: String(T.age === a),
              art: podi({ mood: a === 'kid' ? 'happy' : 'idle', anim: 'still', size: 64 }),
              name: u.ages[a][0],
              desc: u.ages[a][1],
            })),
            scens: ORDER.map((k) => {
              const sc = SCEN[k],
                ok = sc.ages.includes(T.age),
                on = T.scen === k && ok;
              return {
                k,
                cls: `t-scen${on ? ' is-on' : ''}`,
                pressed: String(on),
                disabled: !ok,
                art: podi({ anim: 'still', size: 56 }),
                name: sc.name[cl],
                desc: sc.desc[cl],
                ok,
                icon: ic(sc.icon),
                roles: `${sc.role[cl][0]} ↔ ${sc.role[cl][1]}`,
                reg: u.register[sc.reg[T.age] ?? 'dv'],
              };
            }),
            start: `${u.start} · ${s.name[cl]}`,
          }
        : null;
    const done =
      T.screen === 'done'
        ? {
            podi: podi({ mood: 'happy', anim: 'celebrate', size: 150, label: 'Podi' }),
            xp: `+${String(talkXp(T.first))}`,
            firstTry: `${String(T.first)}/${String(T.answered)}`,
            learn: s.learn.map(([ro, hu]) => [ro, talkHelp(hu, lang)] as const),
          }
        : null;
    if (T.screen !== 'chat') return { ...base, setup, done, chat: null };
    const total = s.steps.length,
      pct = Math.round((Math.min(T.step, total) / total) * 100);
    const w = T.wait;
    return {
      ...base,
      setup,
      done,
      chat: {
        pct: String(pct),
        bar: `width:${String(pct)}%`,
        podi: podi({ mood: T.mood, anim: T.anim, size: 168, label: `Podi · ${s.role[cl][0]}` }),
        roles: s.role[cl],
        reg: u.register[reg],
        learned: T.learned,
        log: T.log.map((m) => this.#message(m, d.seen, T.hu, lang)),
        dock:
          T.busy || !w
            ? ({ kind: 'typing' } as const)
            : w.t === 'choice'
              ? ({
                  kind: 'choice',
                  opts: w.opts.map((o, i) => ({
                    v: String(i),
                    key: String(i + 1),
                    bad: T.wrong.includes(i),
                    ro: o.ro,
                    hu: talkHelp(o.hu, lang),
                  })),
                } as const)
              : w.t === 'type'
                ? ({ kind: 'type', typed: T.typed, send: ic('send'), hint: ic('hint') } as const)
                : ({ kind: 'next' } as const),
      },
    };
  }

  #message(m: TalkMessage, seen: number, hu: boolean, lang: AccountLocale) {
    const fresh = m.id > seen ? ' is-new' : '';
    if (m.who === 'me')
      return {
        id: m.id,
        who: m.who,
        cls: `t-msg t-me${!m.ok ? ' is-wrong' : ' is-ok'}${fresh}`,
        text: m.text,
      };
    if (m.who === 'card')
      return {
        id: m.id,
        who: m.who,
        cls: `t-msg t-cardmsg${fresh}`,
        card: this.#card(m.card, hu, lang),
      };
    return {
      id: m.id,
      who: m.who,
      cls: `t-msg t-podi${m.kind ? ` k-${m.kind}` : ''}${fresh}`,
      html: rich(m.ro),
      hu: hu && m.hu ? m.hu : null,
    };
  }

  #card(c: TalkCard, hu: boolean, lang: AccountLocale) {
    const u = TALK_UI[lang];
    if (c.kind === 'vocab')
      return {
        kind: c.kind,
        label: u.vocab,
        items: c.items.map((w) => ({
          icon: ic(w.icon),
          ro: w.ro,
          hu: hu ? talkHelp(w.hu, lang) : null,
        })),
      };
    return {
      kind: c.kind,
      label: u.grammar,
      icon: ic('hint'),
      title: c.title[lang],
      rows: c.rows.map((r) => ({
        hu: r.hu.map((w, i) => ({ w, cls: `t-chip${i === r.hi ? ' is-hl-hu' : ''}` })),
        ro: r.ro.map((w, i) => ({ w, cls: `t-chip${i === r.hi ? ' is-hl' : ''}` })),
      })),
      noteLang: hu ? talkHelpLang(lang) : 'ro',
      note: hu ? talkHelp(c.note.hu, lang) : c.note.ro,
    };
  }

  protected readonly dia = DIA;

  protected press(action: string, v = ''): void {
    this.#talk.act(action, v);
  }

  /** A diacritic key: the letter goes in at the cursor, and the field keeps focus. */
  protected insert(c: string): void {
    const inp = this.rootRef()?.nativeElement.querySelector<HTMLInputElement>('#t-in');
    if (!inp) return;
    const s = inp.selectionStart ?? inp.value.length,
      e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + c + inp.value.slice(e);
    this.#talk.typed(inp.value);
    inp.focus();
    inp.setSelectionRange(s + 1, s + 1);
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.#talk.key(e)) e.preventDefault();
  }

  protected onInput(e: Event): void {
    if ((e.target as Element | null)?.id === 't-in')
      this.#talk.typed((e.target as HTMLInputElement).value);
  }
}
