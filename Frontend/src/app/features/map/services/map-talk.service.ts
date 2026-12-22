import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { AccountLocale } from '../../../core/domain/locale';
import { matchAnswer, pickReg, type RegText, type Register } from '../../../core/domain/map/talk';
import {
  NOT_YET,
  ORDER,
  PRAISE,
  SCEN,
  type ChoiceStep,
  type TalkAge,
  type TalkAnim,
  type TalkCard,
  type TalkMood,
  type TalkScen,
  type TalkScenId,
  type TypeStep,
} from '../talk/talk-content';
import { TALK_HELP_LINES, talkHelp, talkHelpLang } from '../talk/talk-content.en';

/** A message about to join the conversation: Podi's line (with its kind), the learner's answer, or a card. */
type NewMessage = Readonly<
  | { who: 'podi'; ro: string; hu: string; kind?: string }
  | { who: 'me'; text: string; ok: boolean }
  | { who: 'card'; card: TalkCard }
>;
/** A message in the conversation, numbered in order. */
export type TalkMessage = NewMessage & Readonly<{ id: number }>;
/** What waits for the learner: a choice, a typed answer, or Continue (after the model answer). */
export type TalkWait = ChoiceStep | TypeStep | Readonly<{ t: 'next' }>;
export type TalkScreen = 'setup' | 'chat' | 'done';

/** The conversation's state (the prototype's T), kept across openings of the overlay for the whole visit. */
type TalkState = {
  lang: AccountLocale;
  calm: boolean;
  closeAction: boolean;
  screen: TalkScreen;
  age: TalkAge;
  scen: TalkScenId;
  hu: boolean;
  huTouched: boolean;
  step: number;
  log: TalkMessage[];
  seq: number;
  seen: number;
  wait: TalkWait | null;
  tries: number;
  wrong: number[];
  typed: string;
  first: number;
  answered: number;
  mood: TalkMood;
  anim: TalkAnim;
  busy: boolean;
  run: number;
  learned: string[];
};

/** One drawing of the conversation: the state as it was drawn, and what to do once it is on the page. */
export type TalkDrawing = Readonly<{
  n: number;
  state: Readonly<Omit<TalkState, 'log' | 'wrong' | 'learned'>> &
    Readonly<{
      log: readonly TalkMessage[];
      wrong: readonly number[];
      learned: readonly string[];
    }>;
  /** Messages after this one are new in this drawing (they enter). */
  seen: number;
  /** The log was scrolled to its end: it is kept there. */
  atEnd: boolean;
  /** The control to focus. */
  focus: string | null;
}>;

export type TalkMountOptions = Readonly<{
  lang: AccountLocale;
  calm: boolean;
  closeAction: boolean;
  /** The learner's age group (the studio's), the default audience. */
  age: TalkAge;
}>;

/*
 * "Talk with Podi" (the prototype's shared/talk.js, PODTALK): scripted, deterministic conversations with Podi in four
 * situations, for three audiences (each with its register). Podi's lines appear after a short "typing" pause (none in
 * calm mode); the learner picks an answer (two tries, the wrong ones are crossed out) or types one (matched without
 * diacritics, with a note on them; after two misses Podi gives the model answer). The end shows a synthetic reward and
 * the words learned; nothing is stored or added to the progress. Provided by the map page: like the prototype's module,
 * the conversation stays where it was between openings during the visit. The DOM work (scroll, focus) is the
 * overlay's; the service reads the overlay's root only to keep focus and the scroll position across drawings.
 */
@Injectable()
export class MapTalkService {
  readonly #document = inject(DOCUMENT);
  readonly #T: TalkState = {
    lang: 'hu',
    calm: false,
    closeAction: false,
    screen: 'setup',
    age: 'adult',
    scen: 'shop',
    hu: false,
    huTouched: false,
    step: 0,
    log: [],
    seq: 0,
    seen: 0,
    wait: null,
    tries: 0,
    wrong: [],
    typed: '',
    first: 0,
    answered: 0,
    mood: 'idle',
    anim: 'wave',
    busy: false,
    run: 0,
    learned: [],
  };
  #root: HTMLElement | null = null;
  #n = 0;
  readonly #drawing = signal<TalkDrawing | null>(null);
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  /** The latest drawing, or null before the first. */
  readonly drawing = this.#drawing.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.#T.run++;
      for (const t of this.#timers) clearTimeout(t);
    });
  }

  /** The overlay opened on `root` (PODTALK.mount): a conversation interrupted mid-line resumes. */
  mount(root: HTMLElement, o: TalkMountOptions): void {
    if (this.#root && this.#root !== root) this.unmount();
    const T = this.#T;
    this.#root = root;
    T.lang = o.lang;
    T.calm = o.calm;
    T.closeAction = o.closeAction;
    if (!T.huTouched && T.screen === 'setup') {
      T.age = o.age;
      T.hu = o.age !== 'adult';
    }
    // A scripted pause may have been interrupted by closing: resume deterministically.
    if (T.screen === 'chat' && T.busy) {
      T.busy = false;
      T.run++;
      this.#render();
      void this.#play(T.run);
      return;
    }
    this.#render('#t-title');
  }

  /** The overlay closed: what was typed is kept. */
  unmount(): void {
    if (!this.#root) return;
    const inp = this.#input();
    if (inp) this.#T.typed = inp.value;
    this.#root = null;
  }

  /** The page's language or calm mode changed while the overlay is open (PODTALK.update). */
  update(o: Readonly<{ lang: AccountLocale; calm: boolean }>): void {
    const inp = this.#input();
    if (inp) this.#T.typed = inp.value;
    this.#T.lang = o.lang;
    this.#T.calm = o.calm;
    this.#render();
  }

  /** A control pressed (its data-t action, with its value). */
  act(action: string, v = ''): void {
    const T = this.#T;
    switch (action) {
      case 'age': {
        const age = (['kid', 'teen', 'adult'] as const).find((a) => a === v);
        if (!age) return;
        T.age = age;
        if (!this.#sc().ages.includes(T.age)) T.scen = this.#firstFor(T.age);
        if (!T.huTouched) T.hu = T.age !== 'adult';
        this.#render(`[data-t="age"][data-v="${T.age}"]`);
        return;
      }
      case 'scen': {
        const scen = ORDER.find((k) => k === v);
        if (!scen || !SCEN[scen].ages.includes(T.age)) return;
        T.scen = scen;
        this.#render(`[data-t="scen"][data-v="${T.scen}"]`);
        return;
      }
      case 'hu': {
        const inp = this.#input();
        if (inp) T.typed = inp.value;
        T.hu = !T.hu;
        T.huTouched = true;
        this.#render('[data-t="hu"]');
        return;
      }
      case 'start':
        this.#start();
        return;
      case 'setup':
        T.run++;
        T.screen = 'setup';
        T.busy = false;
        T.wait = null;
        T.anim = 'wave';
        this.#render('#t-title');
        return;
      case 'pick':
        void this.#answerChoice(Number(v));
        return;
      case 'send':
        void this.#answerType();
        return;
      case 'hint':
        void this.#giveHint();
        return;
      case 'next':
        if (T.wait?.t !== 'next') return;
        T.wait = null;
        T.step++;
        void this.#play(T.run);
        return;
    }
  }

  /** A key in the conversation: Enter in the answer field sends it; 1–3 pick an answer. Returns whether it was used. */
  key(e: KeyboardEvent): boolean {
    const T = this.#T;
    if ((e.target as Element | null)?.id === 't-in') {
      if (e.key !== 'Enter') return false;
      void this.#answerType();
      return true;
    }
    const w = T.wait;
    if (w?.t === 'choice' && /^[1-3]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const i = Number(e.key) - 1;
      if (w.opts[i] && !T.wrong.includes(i)) {
        void this.#answerChoice(i);
        return true;
      }
    }
    return false;
  }

  /** The answer field changed. */
  typed(v: string): void {
    this.#T.typed = v;
  }

  /** The register of the dialog chosen for the audience chosen. */
  register(scen: TalkScen, age: TalkAge): Register {
    return scen.reg[age] ?? 'dv';
  }

  #sc(): TalkScen {
    return SCEN[this.#T.scen];
  }
  #reg(): Register {
    return this.register(this.#sc(), this.#T.age);
  }
  #pick(x: RegText): string {
    return pickReg(x, this.#reg());
  }
  /** Help texts in the help's language (English with the English interface, D-047), joined by a space. */
  #help(...hu: readonly string[]): string {
    return hu
      .map((text) => talkHelp(text, this.#T.lang))
      .filter(Boolean)
      .join(' ');
  }
  #firstFor(age: TalkAge): TalkScenId {
    return ORDER.find((k) => SCEN[k].ages.includes(age)) ?? 'shop';
  }
  #input(): HTMLInputElement | null {
    return this.#root?.querySelector<HTMLInputElement>('#t-in') ?? null;
  }
  #wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const t = setTimeout(
        () => {
          this.#timers.delete(t);
          resolve();
        },
        this.#T.calm ? 0 : ms,
      );
      this.#timers.add(t);
    });
  }

  /** A drawing (render()): focus stays on the "same" control across drawings unless another is named. */
  #render(focus: string | null = null): void {
    const root = this.#root;
    if (!root) return;
    const T = this.#T;
    const scroller = root.querySelector('.t-log');
    const atEnd =
      !scroller || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 40;
    const ae = this.#document.activeElement;
    if (!focus && ae instanceof HTMLElement && root.contains(ae)) {
      const t = ae.dataset['t'],
        v = ae.dataset['v'];
      focus = ae.id
        ? `#${ae.id}`
        : t
          ? `[data-t="${t}"]${v != null ? `[data-v="${v}"]` : ''}`
          : null;
    }
    this.#drawing.set({
      n: ++this.#n,
      state: { ...T, log: [...T.log], wrong: [...T.wrong], learned: [...T.learned] },
      seen: T.seen,
      atEnd,
      focus,
    });
    T.seen = T.seq;
  }

  #push(m: NewMessage): void {
    const T = this.#T;
    const msg: TalkMessage = { ...m, id: ++T.seq };
    T.log.push(msg);
    // vocabulary cards feed the "learned so far" list on the stage
    if (msg.who === 'card' && msg.card.kind === 'vocab')
      for (const w of msg.card.items) if (!T.learned.includes(w.ro)) T.learned.push(w.ro);
  }

  async #podiSays(
    ro: string,
    hu: string,
    o: Readonly<{
      card?: TalkCard | undefined;
      mood?: TalkMood | undefined;
      anim?: TalkAnim | undefined;
      kind?: string;
      quick?: boolean;
    }>,
    id: number,
  ): Promise<boolean> {
    const T = this.#T;
    T.busy = true;
    T.mood = 'talk';
    T.anim = 'talk';
    this.#render();
    await this.#wait(o.quick ? 260 : 520);
    if (id !== T.run) return false;
    this.#push(o.kind ? { who: 'podi', ro, hu, kind: o.kind } : { who: 'podi', ro, hu });
    if (o.card) this.#push({ who: 'card', card: o.card });
    T.mood = 'talk';
    T.anim = 'talk';
    this.#render();
    await this.#wait(780);
    if (id !== T.run) return false;
    T.mood = o.mood ?? 'idle';
    T.anim = o.anim ?? 'idle';
    T.busy = false;
    return true;
  }

  async #play(id: number): Promise<void> {
    const T = this.#T;
    const steps = this.#sc().steps;
    while (T.step < steps.length) {
      if (id !== T.run) return;
      const st = steps[T.step];
      if (!st) return;
      if (st.t === 'say') {
        const ok = await this.#podiSays(
          this.#pick(st.ro),
          this.#help(this.#pick(st.hu)),
          { card: st.card, mood: st.mood, anim: st.anim },
          id,
        );
        if (!ok) return;
        T.step++;
        this.#render();
        continue;
      }
      if (st.t === 'type') {
        const ok = await this.#podiSays(
          this.#pick(st.ask.ro),
          this.#help(this.#pick(st.ask.hu)),
          { mood: 'idle', anim: 'point', quick: true },
          id,
        );
        if (!ok) return;
      }
      T.wait = st;
      T.tries = 0;
      T.wrong = [];
      T.typed = '';
      this.#render(st.t === 'type' ? '#t-in' : '.t-opt:not([disabled])');
      return; // resumes on the learner's action
    }
    this.#finish();
  }

  #finish(): void {
    const T = this.#T;
    T.screen = 'done';
    T.wait = null;
    T.busy = false;
    this.#render('#t-done-title');
  }

  #praise(): readonly [string, string] {
    const p = PRAISE[this.#T.age];
    return p[this.#T.step % 3] ?? ['', ''];
  }

  async #answerChoice(i: number): Promise<void> {
    const T = this.#T;
    const st = T.wait;
    if (st?.t !== 'choice' || T.busy) return;
    const o = st.opts[i];
    if (!o || T.wrong.includes(i)) return;
    const id = T.run;
    this.#push({ who: 'me', text: o.ro, ok: o.ok });
    if (o.ok) {
      if (!T.wrong.length) T.first++;
      T.answered++;
      T.wait = null;
      const p = this.#praise();
      const ok = await this.#podiSays(
        `${p[0]} ${o.why.ro}`,
        this.#help(p[1], o.why.hu),
        { mood: 'happy', anim: T.wrong.length ? 'nod' : 'celebrate', kind: 'ok', quick: true },
        id,
      );
      if (!ok) return;
      T.step++;
      void this.#play(id);
    } else {
      T.wrong.push(i);
      const n = NOT_YET[T.age];
      const ok = await this.#podiSays(
        `${n[0]} ${o.why.ro}`,
        this.#help(n[1], o.why.hu),
        { mood: 'concerned', anim: 'tilt', kind: 'retry', quick: true },
        id,
      );
      if (!ok) return;
      this.#render('.t-opt:not([disabled])');
    }
  }

  async #answerType(): Promise<void> {
    const T = this.#T;
    const st = T.wait;
    if (st?.t !== 'type' || T.busy) return;
    const inp = this.#input();
    const v = (inp ? inp.value : T.typed).trim();
    if (!v) {
      inp?.focus();
      return;
    }
    const id = T.run,
      r = matchAnswer(st.accept, v);
    T.tries++;
    T.typed = '';
    this.#push({ who: 'me', text: v, ok: r.lenient });
    if (r.lenient) {
      if (T.tries === 1) T.first++;
      T.answered++;
      T.wait = null;
      const p = this.#praise();
      let ok = await this.#podiSays(
        `${p[0]} ${this.#pick({ tu: 'Te-am înțeles perfect.', dv: 'V-am înțeles perfect.' })}`,
        this.#help(
          p[1],
          this.#pick({ tu: 'Tökéletesen értettelek.', dv: 'Tökéletesen értettem.' }),
        ),
        { mood: 'happy', anim: 'celebrate', kind: 'ok', quick: true },
        id,
      );
      if (!ok) return;
      if (!r.exact) {
        const group = r.group ?? [];
        ok = await this.#podiSays(
          `Un mic detaliu: cu diacritice se scrie ${group.map((w) => `„**${w}**”`).join(', ')}.`,
          TALK_HELP_LINES[talkHelpLang(T.lang)].accents(group.map((w) => `„${w}”`).join(', ')),
          { mood: 'idle', anim: 'point', kind: 'note', quick: true },
          id,
        );
        if (!ok) return;
      }
      T.step++;
      void this.#play(id);
    } else if (T.tries < 2) {
      const n = NOT_YET[T.age];
      const ok = await this.#podiSays(
        `${n[0]} ${this.#pick(st.hint.ro)}`,
        this.#help(n[1], this.#pick(st.hint.hu)),
        { mood: 'think', anim: 'point', kind: 'retry', quick: true },
        id,
      );
      if (!ok) return;
      this.#render('#t-in');
    } else {
      T.answered++;
      T.wait = null;
      const ok = await this.#podiSays(
        `Nu-i nimic! Uite cum se spune: **${st.model}**`,
        TALK_HELP_LINES[talkHelpLang(T.lang)].model(st.model),
        { mood: 'idle', anim: 'nod', kind: 'model', quick: true },
        id,
      );
      if (!ok) return;
      T.wait = { t: 'next' };
      this.#render('[data-t="next"]');
    }
  }

  async #giveHint(): Promise<void> {
    const T = this.#T;
    const st = T.wait;
    if (st?.t !== 'type' || T.busy) return;
    const inp = this.#input();
    if (inp) T.typed = inp.value;
    const ok = await this.#podiSays(
      this.#pick(st.hint.ro),
      this.#help(this.#pick(st.hint.hu)),
      { mood: 'think', anim: 'point', kind: 'hint', quick: true },
      T.run,
    );
    if (ok) this.#render('#t-in');
  }

  #start(): void {
    const T = this.#T;
    if (!this.#sc().ages.includes(T.age)) T.scen = this.#firstFor(T.age);
    T.run++;
    T.screen = 'chat';
    T.step = 0;
    T.log = [];
    T.seq = 0;
    T.seen = 0;
    T.wait = null;
    T.busy = false;
    T.tries = 0;
    T.wrong = [];
    T.typed = '';
    T.first = 0;
    T.answered = 0;
    T.mood = 'idle';
    T.anim = 'idle';
    T.learned = [];
    this.#render('#t-title');
    void this.#play(T.run);
  }
}
