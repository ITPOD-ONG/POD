import type { AccountLocale } from '../../../core/domain/locale';
import type { AvatarConfig } from '../art/avatar';
import type { RoleplayLine } from './director';
import { clamp, clock, esc, M, rd, stopClock } from './kernel';
import { roleplayIcon, roleplayTextAny } from './roleplay.i18n';
import { applyCam, measureView, mountScene, SC } from './scene';
import { load, reset, save } from './store';
import type { Caption, LText, ScenarioDef, ScenarioOption, ScenarioStep } from './types';

/*
 * The roleplay interface (the prototype's roleplay/rp-ui.js, ported as it was): the hub (scenario cards), the scene
 * chrome (title, step stones, help, translation), Podi's and the learner's speech bubbles, the answers with their
 * hints and tips, progress for screen readers, the completion card and the exit question. Keyboard: 1–3 or A–C
 * answer, Tab stays inside the completion card and the exit question, Escape asks first. It stays a DOM layer, as in
 * the prototype: the engine updates it frame by frame while the scene plays.
 */

/** The controller's state the interface reads and writes. */
export type Controller = {
  state: string;
  view: 'hub' | 'scene';
  scen: ScenarioDef | null;
  step: number;
  order: object | null;
  tries: Record<string, number>;
  wrong: Record<string, number>;
  tableau: ((D: import('./director').Director) => unknown) | null;
  runSaved: boolean;
  log: string[];
  help: boolean;
  confirm: boolean;
  replay: boolean;
  picked: string | null;
  keepCaption: boolean;
  restoring: Promise<void> | null;
  entered: boolean;
  hostOpen: boolean;
  wasSpeed: number;
  audioScene: string | null;
};

/** What the page gives the roleplay: toast, Talk, the learner's look, the detail level. */
export type RoleplayHost = {
  toast(text: string): void;
  openTalk(focusId: string): void;
  closeOverlay(): void;
};
export type RoleplayLinks = {
  avatar: (() => AvatarConfig | null) | null;
  detail: (() => string) | null;
};

export type RoleplayUi = {
  root: HTMLElement | null;
  stage: Element | null;
  ro: ResizeObserver | null;
  showHub(): void;
  showScene(def: ScenarioDef): void;
  hideScene(): void;
  skip(on: boolean): void;
  caption(line: Caption | null): void;
  bubble(who: string, line: RoleplayLine): void;
  lbubble(line: RoleplayLine | null, fade?: boolean): void;
  place(force?: boolean): void;
  say(msg: string): void;
  progress(): void;
  options(step: ScenarioStep | null, keepMarks?: boolean): void;
  focusOptions(): void;
  lockOptions(id: string): void;
  mark(id: string, k: 'ok' | 'no'): void;
  tip(html: string | null): void;
  reveal(el: Element | null): void;
  scrollTop(): void;
  feedback(step: ScenarioStep, opt: ScenarioOption): void;
  hint(): void;
  done(on: boolean): void;
  confirm(on: boolean): void;
  refresh(): void;
};

export function createUi(deps: {
  host: () => RoleplayHost | null;
  CTL: Controller;
  LINK: RoleplayLinks;
  SCEN: readonly ScenarioDef[];
  lang: () => AccountLocale;
  calm: () => boolean;
  lite: () => boolean;
  query: () => URLSearchParams;
  lab: () => boolean;
  choose: (id: string) => Promise<boolean>;
  exitScene: (to?: 'hub' | 'map') => void;
  skipIntro: () => Promise<void>;
  startScenario: (id: string, o?: Readonly<{ quick?: boolean }>) => Promise<void>;
}) {
  const {
    host,
    CTL,
    LINK,
    SCEN,
    lang,
    calm,
    lite,
    query,
    lab,
    choose,
    exitScene,
    skipIntro,
    startScenario,
  } = deps;
  const tx = (k: string, ...a: readonly (string | number)[]): string =>
    roleplayTextAny(lang(), k, ...a);
  /** Text about the scene follows the interface; the Romanian lines being learned stay Romanian. */
  const L = (o: LText | string | null | undefined): string =>
    o == null ? '' : typeof o === 'string' ? o : o[lang()];
  /** What a Romanian line means: nothing under a Romanian interface, else in the interface's language. */
  const glossLang = (): 'hu' | 'en' | null =>
    lang() === 'ro' ? null : lang() === 'en' ? 'en' : 'hu';
  const gloss = (o: Readonly<{ hu?: string; en?: string }>): string => {
    const g = glossLang();
    return (g && o[g]) || '';
  };
  const setGloss = (el: Element | null, o: Readonly<{ hu?: string; en?: string }>): void => {
    if (!el) return;
    el.textContent = gloss(o);
    const g = glossLang();
    if (g) el.setAttribute('lang', g);
    else el.removeAttribute('lang');
  };
  const brandKey = (): 'concept' | 'neutral' => {
    const q = query().get('rpbrand');
    if (q === 'off' || q === 'neutral') return 'neutral';
    if (q === 'on' || q === 'concept') return 'concept';
    return load().brand ?? 'concept';
  };
  const ic = (k: string, cls = ''): string =>
    `<svg class="rp-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${roleplayIcon(k)}</svg>`;
  const q = (sel: string): HTMLElement | null =>
    UI.root ? UI.root.querySelector<HTMLElement>(sel) : null;

  const UI = { root: null, stage: null, ro: null } as unknown as RoleplayUi;

  function rootEl(): HTMLElement {
    if (UI.root) return UI.root;
    const el = document.createElement('div');
    el.className = 'rp-root';
    el.dataset['view'] = 'hub';
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKeyLocal);
    // tap the scene to hurry a running sequence (never skips content: the scene simply plays faster)
    el.addEventListener(
      'pointerdown',
      (e) => {
        const t = e.target as Element | null;
        if (
          t?.closest('.rp-stage') &&
          !t.closest('button') &&
          [
            'intro',
            'learnerSpeaking',
            'reacting',
            'advancing',
            'completing',
            'podiSpeaking',
          ].includes(CTL.state) &&
          !clock.instant
        )
          clock.speed = 2.6;
      },
      { passive: true },
    );
    UI.root = el;
    return el;
  }
  function onClick(e: MouseEvent): void {
    const P = host();
    const b = (e.target as Element | null)?.closest<HTMLElement>('[data-rp]');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const a = b.dataset['rp'];
    if (a === 'start') {
      e.preventDefault();
      void startScenario(b.dataset['id'] ?? '');
    } else if (a === 'pick') {
      e.preventDefault();
      void choose(b.dataset['id'] ?? '');
    } else if (a === 'skip') {
      e.preventDefault();
      void skipIntro();
    } else if (a === 'back') {
      e.preventDefault();
      requestBack();
    } else if (a === 'stay') {
      e.preventDefault();
      UI.confirm(false);
    } else if (a === 'exit') {
      e.preventDefault();
      UI.confirm(false);
      exitScene('hub');
    } else if (a === 'again') {
      e.preventDefault();
      UI.done(false);
      if (CTL.scen) void startScenario(CTL.scen.id, { quick: true });
    } else if (a === 'tohub') {
      e.preventDefault();
      exitScene('hub');
    } else if (a === 'tomap') {
      e.preventDefault();
      exitScene('map');
    } else if (a === 'help') {
      e.preventDefault();
      CTL.help = !CTL.help;
      b.setAttribute('aria-pressed', String(CTL.help));
      UI.hint();
      if (CTL.help)
        requestAnimationFrame(() => {
          UI.reveal(q('.rp-hint'));
        });
    } else if (a === 'tr') {
      e.preventDefault();
      const s = load();
      s.tr = !s.tr;
      save(s);
      b.setAttribute('aria-pressed', String(s.tr));
      UI.root?.classList.toggle('rp-tr', s.tr);
    } else if (a === 'brand') {
      e.preventDefault();
      const s = load();
      const v = b.dataset['v'];
      s.brand = v === 'neutral' ? 'neutral' : 'concept';
      save(s);
      UI.showHub();
      q(`[data-rp="brand"][data-v="${v ?? ''}"]`)?.focus();
    } else if (a === 'labreset') {
      e.preventDefault();
      reset();
      UI.showHub();
      if (P) P.toast(tx('resetDone'));
    } else if (a === 'legacy' && P) {
      // the existing scripted dialogues (unchanged)
      e.preventDefault();
      P.openTalk('rp-legacy-return');
    }
  }
  function onKeyLocal(e: KeyboardEvent): void {
    if (UI.root?.dataset['view'] !== 'scene') return;
    // the completion card and the exit question are modal layers: Tab cycles inside them (before the host's own trap)
    if (e.key === 'Tab') {
      const layer = modalLayer();
      if (layer) {
        const f = [...layer.querySelectorAll<HTMLElement>('button:not([disabled])')].filter(
          (x) => x.offsetParent !== null,
        );
        e.preventDefault();
        e.stopPropagation();
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          f[
            e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i < 0 || i === f.length - 1 ? 0 : i + 1
          ]?.focus();
        }
        return;
      }
    }
    if (
      (CTL.state === 'awaiting' || CTL.state === 'retry') &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !CTL.confirm
    ) {
      const k = e.key.toLowerCase(),
        i = '123'.includes(k) ? '123'.indexOf(k) : 'abc'.indexOf(k);
      const step = CTL.scen?.steps[CTL.step];
      const t = e.target as Element | null;
      const opt = i >= 0 ? step?.options[i] : undefined;
      if (opt && !t?.matches('input, textarea')) {
        e.preventDefault();
        void choose(opt.id);
      }
    }
  }
  function modalLayer(): HTMLElement | null {
    const c = q('.rp-confirm'),
      d = q('.rp-done');
    return c && !c.hidden ? c : d && !d.hidden ? d : null;
  }
  /** Everything behind an open modal layer is inert (not focusable, hidden from assistive tech). */
  function syncInert(): void {
    if (!UI.root) return;
    const c = q('.rp-confirm'),
      d = q('.rp-done'),
      cOn = !!(c && !c.hidden),
      dOn = !!(d && !d.hidden);
    UI.root
      .querySelectorAll<HTMLElement>('.rp-head, .rp-stagewrap, .rp-talk, .rp-answers')
      .forEach((n) => {
        n.inert = cOn || dOn;
      });
    if (d) d.inert = cOn && dOn;
  }
  /** Escape inside the scene: confirm first while a conversation is in progress (capture phase, before core closes). */
  function onEscCapture(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || !UI.root?.isConnected) return;
    if (UI.root.dataset['view'] !== 'scene') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (CTL.confirm) UI.confirm(false);
    else requestBack();
  }
  function requestBack(): void {
    if (UI.root?.dataset['view'] !== 'scene') return;
    if (CTL.state === 'completed' || CTL.state === 'select') {
      exitScene('hub');
      return;
    }
    UI.confirm(true);
  }

  /* ---- hub ---- */
  UI.showHub = () => {
    const r = rootEl();
    r.dataset['view'] = 'hub';
    CTL.view = 'hub';
    const s = load(),
      cards = SCEN.map((def) => {
        const d = s.done[def.id],
          brand = def.branding[brandKey()];
        return (
          `<article class="rp-card" aria-labelledby="rp-card-${def.id}">` +
          `<div class="rp-card-art" aria-hidden="true">${def.cardArt(brandKey())}</div>` +
          `<div class="rp-card-body"><p class="rp-card-kicker">${esc(L(def.kicker))}</p><h3 id="rp-card-${def.id}">${esc(L(def.title))}</h3>` +
          `<p class="rp-card-desc">${esc(L(def.desc(brand)))}</p>` +
          `<p class="rp-card-meta"><span>${esc(tx('steps', def.steps.length))}</span><span aria-hidden="true">·</span><span>${esc(tx('mins', def.minutes))}</span>` +
          (d
            ? `<span class="rp-done-pill">${ic('check')}${esc(d.n > 1 ? tx('doneN', d.n) : tx('done'))}</span>`
            : '') +
          `</p>` +
          `<button type="button" class="rp-cta" data-rp="start" data-id="${def.id}">${ic('play')}<span>${esc(d ? tx('replay') : tx('start'))}</span></button>` +
          (brand.disclaimer ? `<p class="rp-card-note">${esc(L(brand.disclaimer))}</p>` : '') +
          `</div></article>`
        );
      }).join('');
    const bk = brandKey();
    r.innerHTML =
      `<div class="rp-backdrop" data-action="close"></div>` +
      `<section class="rp-hub" role="dialog" aria-modal="true" aria-labelledby="rp-hub-title"><div class="rp-grip" aria-hidden="true"></div>` +
      `<header class="rp-hub-head"><div><p class="rp-kicker">${esc(tx('hubKicker'))}</p><h2 id="rp-hub-title" tabindex="-1">${esc(tx('hubTitle'))}</h2></div>` +
      `<button type="button" class="rp-icbtn" data-action="close" aria-label="${esc(tx('close'))}">${ic('x')}</button></header>` +
      `<p class="rp-hub-lede">${esc(tx('hubLede'))}</p>${cards}` +
      `<p class="rp-hub-note">${esc(tx('noXp'))}</p>` +
      `<button type="button" class="rp-legacy" data-rp="legacy">${ic('chat')}<span><b>${esc(tx('legacyTitle'))}</b><small>${esc(tx('legacyDesc'))}</small></span></button>` +
      (lab()
        ? `<div class="rp-lab"><span class="rp-lab-lbl">${esc(tx('labBrand'))}</span><div class="rp-seg" role="group" aria-label="${esc(tx('labBrand'))}">` +
          (['concept', 'neutral'] as const)
            .map(
              (v) =>
                `<button type="button" data-rp="brand" data-v="${v}" aria-pressed="${String(bk === v)}">${esc(tx(v === 'concept' ? 'brandConcept' : 'brandNeutral'))}</button>`,
            )
            .join('') +
          `</div><button type="button" class="rp-linkbtn" data-rp="labreset">${esc(tx('labReset'))}</button></div>`
        : '') +
      `</section>`;
    if (!CTL.entered) {
      CTL.entered = true;
      r.querySelectorAll('.rp-hub, .rp-backdrop').forEach((n) => {
        n.classList.add('is-enter');
      });
    }
    r.querySelector<HTMLElement>('#rp-hub-title')?.focus({ preventScroll: true });
  };

  /* ---- scene chrome ---- */
  UI.showScene = (def) => {
    const r = rootEl();
    r.dataset['view'] = 'scene';
    CTL.view = 'scene';
    const env = def.env({
      brand: brandKey(),
      avatar: LINK.avatar ? LINK.avatar() : null,
      lite: lite(),
    });
    const steps = def.steps
      .map(
        (s, i) =>
          `<li data-i="${String(i)}"><span class="rp-stone" aria-hidden="true">${def.stepIcon(s.icon)}</span><span class="sr-only">${esc(L(s.label))}</span></li>`,
      )
      .join('');
    const brand = def.branding[brandKey()];
    r.classList.toggle('rp-tr', load().tr && glossLang() !== null);
    r.innerHTML =
      `<section class="rp-scene is-enter" role="dialog" aria-modal="true" aria-labelledby="rp-title" data-motion="${calm() ? 'calm' : 'full'}" data-detail="${lite() ? 'lite' : 'rich'}">` +
      `<header class="rp-head"><button type="button" class="rp-icbtn rp-back" data-rp="back" aria-label="${esc(tx('back'))}">${ic('back')}</button>` +
      `<div class="rp-titles"><h2 id="rp-title" tabindex="-1">${esc(L(def.title))}</h2><ol class="rp-steps" aria-hidden="true">${steps}</ol></div>` +
      `<button type="button" class="rp-icbtn rp-helpbtn" data-rp="help" aria-pressed="false" aria-label="${esc(tx('help'))}">${ic('bulb')}</button>` +
      `<button type="button" class="rp-icbtn rp-trbtn" data-rp="tr" aria-pressed="${String(load().tr)}" aria-label="${esc(tx('tr'))}">${ic('tr')}</button></header>` +
      `<div class="rp-stagewrap"><div class="rp-stage"><div class="rp-art" role="img" aria-label="${esc(tx('sceneLabel', L(brand.scene)))}">${env.svg}</div>` +
      `<div class="rp-lbubble" hidden><p class="rp-line" lang="ro"></p><p class="rp-trline" lang="hu"></p></div>` +
      `<button type="button" class="rp-skip" data-rp="skip" hidden>${esc(tx('skip'))}${ic('skip')}</button></div></div>` +
      `<p class="sr-only rp-progress-sr" aria-live="polite"></p>` +
      `<div class="rp-talk"><div class="rp-bubble" data-speaker="podi" hidden><span class="rp-who" aria-hidden="true"></span><p class="rp-line" lang="ro"></p><p class="rp-trline" lang="hu"></p></div>` +
      `<div class="rp-caption" hidden>${ic('book')}<p></p></div>` +
      `<div class="rp-tip" role="status" hidden></div><div class="rp-hint" hidden></div></div>` +
      `<div class="rp-answers" role="group" aria-labelledby="rp-ask" hidden><p class="rp-ask" id="rp-ask">${esc(tx('answerAsk'))}</p><div class="rp-opts"></div></div>` +
      `<div class="rp-live sr-only" aria-live="polite"></div>` +
      `<section class="rp-done" hidden aria-labelledby="rp-done-title"></section>` +
      `<div class="rp-confirm" hidden role="alertdialog" aria-modal="true" aria-labelledby="rp-confirm-q" aria-describedby="rp-confirm-b"><div class="rp-confirm-card"><p class="rp-confirm-q" id="rp-confirm-q">${esc(tx('exitQ'))}</p><p id="rp-confirm-b">${esc(tx('exitBody'))}</p>` +
      `<div class="rp-confirm-row"><button type="button" class="rp-cta" data-rp="stay">${esc(tx('stay'))}</button><button type="button" class="rp-btn2" data-rp="exit">${esc(tx('exit'))}</button></div></div></div></section>`;
    const svg = r.querySelector<SVGSVGElement>('.rp-stage svg');
    if (svg) mountScene(svg, def, env);
    UI.stage = r.querySelector('.rp-stage');
    UI.ro?.disconnect();
    if (typeof ResizeObserver !== 'undefined' && UI.stage) {
      UI.ro = new ResizeObserver(() => {
        measureView();
        applyCam();
        UI.place();
      });
      UI.ro.observe(UI.stage);
    }
    clock.tickers.clear();
    clock.tickers.add((t, dt) => {
      const c = clock.instant;
      for (const R of Object.values(SC.rigs)) R.tick(t, dt, c);
      for (const p of Object.values(SC.props)) if (!p.par && p.visible) p.sync();
      applyCam();
      UI.place();
    });
    if (def.ambient) {
      const ambient = def.ambient.bind(def);
      clock.tickers.add((t, dt) => {
        ambient(t, dt, { calm: clock.instant, lite: lite() });
      });
    }
    r.querySelector<HTMLElement>('#rp-title')?.focus({ preventScroll: true });
    UI.progress();
  };
  UI.hideScene = () => {
    stopClock();
    clock.tickers.clear();
    UI.ro?.disconnect();
    UI.ro = null;
    SC.svg = null;
    SC.rigs = {};
    SC.props = {};
  };
  UI.skip = (on) => {
    const b = q('.rp-skip');
    if (b) b.hidden = !on;
  };
  UI.caption = (line) => {
    const c = q('.rp-caption');
    if (!c) return;
    if (!line) {
      c.hidden = true;
      return;
    }
    c.hidden = false;
    const p = c.querySelector('p');
    if (p)
      p.innerHTML =
        (line.ro ? `<span lang="ro">${esc(line.ro)}</span>` : '') +
        (line.ui ? `<small>${esc(L(line.ui))}</small>` : '');
    UI.say(`${tx('narrator')}: ${line.ro || ''} ${L(line.ui)}`);
  };
  /** Podi's line lives in the dialogue area (tail toward Podi); the learner's line floats in the scene above them. */
  UI.bubble = (who, line) => {
    if (who === 'learner') {
      UI.lbubble(line);
      return;
    }
    const b = q('.rp-bubble');
    if (!b) return;
    b.hidden = false;
    b.dataset['speaker'] = who;
    const w = b.querySelector('.rp-who'),
      l = b.querySelector('.rp-line'),
      t = b.querySelector('.rp-trline');
    if (w) w.textContent = tx(who === 'podi' ? 'podi' : 'narrator');
    if (l) l.textContent = line.ro || '';
    setGloss(t, line);
    if (!clock.instant && typeof b.animate === 'function')
      b.animate(
        [
          { transform: 'translateY(6px) scale(.97)', opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 260, easing: 'cubic-bezier(.3,1.4,.5,1)' },
      );
    UI.say(`${tx('podi')}: ${line.ro || ''}`);
  };
  UI.lbubble = (line, fade) => {
    const b = q('.rp-lbubble');
    if (!b) return;
    if (typeof b.getAnimations === 'function')
      b.getAnimations().forEach((a) => {
        a.cancel();
      });
    if (!line) {
      if (b.hidden) return;
      if (fade && !clock.instant && typeof b.animate === 'function') {
        // the line has been said: it drifts away so Podi's reaction owns the scene
        const a = b.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], {
          duration: 240,
          easing: 'ease-in',
          fill: 'forwards',
        });
        a.onfinish = () => {
          b.hidden = true;
          a.cancel();
        };
        return;
      }
      b.hidden = true;
      return;
    }
    b.hidden = false;
    const l = b.querySelector('.rp-line'),
      t = b.querySelector('.rp-trline');
    if (l) l.textContent = line.ro || '';
    setGloss(t, line);
    UI.place(true);
    if (!clock.instant && typeof b.animate === 'function')
      b.animate(
        [
          { transform: 'translateY(8px) scale(.9)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 280, easing: 'cubic-bezier(.3,1.5,.5,1)' },
      );
    UI.say(`${tx('you')}: ${line.ro || ''}`);
  };
  /** Keep the learner bubble above the learner's head and Podi's bubble tail under Podi (per frame, cheap). */
  UI.place = (force) => {
    const r = UI.root,
      learnerRig = SC.rigs['learner'];
    if (!r || !learnerRig) return;
    const lb = r.querySelector<HTMLElement>('.rp-lbubble');
    if (lb && (!lb.hidden || force)) {
      const R = learnerRig,
        top = (R.def as { topAt?: readonly [number, number] }).topAt ?? [0, 0],
        hp = M.ap(R.W[R.def.head] ?? M.I(), top[0], top[1]),
        [fx, fy] = SC.toStage(hp[0], hp[1]);
      lb.style.setProperty('--hx', `${String(rd(fx * 100, 10))}%`);
      lb.style.setProperty('--hy', `${String(rd(fy * 100, 10))}%`);
      // share of the bubble left of the head: keeps the bubble inside the stage while its tail points at the head
      lb.style.setProperty('--k', String(rd(clamp((fx - 0.05) / 0.9, 0.08, 0.92), 100)));
    }
    const pb = r.querySelector<HTMLElement>('.rp-bubble'),
      podiRig = SC.rigs['podi'];
    if (pb && podiRig) {
      const R = podiRig,
        hp = M.ap(R.W[R.def.head] ?? M.I(), R.def.eyeAt[0], R.def.eyeAt[1]),
        [fx] = SC.toStage(hp[0], hp[1]);
      pb.style.setProperty('--tx', `${String(rd(clamp(fx, 0.08, 0.92) * 100, 10))}%`);
    }
  };
  UI.say = (msg) => {
    const l = q('.rp-live');
    if (l) {
      l.textContent = '';
      setTimeout(() => {
        l.textContent = msg;
      }, 30);
    }
  };
  UI.progress = () => {
    const r = UI.root,
      scen = CTL.scen;
    if (!r || !scen) return;
    const n = scen.steps.length,
      i = Math.min(CTL.step, n);
    r.querySelectorAll('.rp-steps li').forEach((li, k) => {
      li.className = k < i ? 'is-done' : k === i ? 'is-now' : '';
    });
    const sr = r.querySelector('.rp-progress-sr'),
      st = scen.steps[i];
    if (sr)
      sr.textContent =
        i < n && st ? `${tx('progress')}: ${tx('stepOf', i + 1, n)} · ${L(st.label)}` : '';
  };
  UI.options = (step, keepMarks) => {
    const box = q('.rp-answers');
    if (!box) return;
    if (!step) {
      box.hidden = true;
      return;
    }
    const wrongN = CTL.wrong[step.id] || 0;
    box.hidden = false;
    const opts = box.querySelector('.rp-opts');
    if (opts)
      opts.innerHTML = step.options
        .map((o, i) => {
          const tried = !!CTL.tries[`${step.id}:${o.id}`] && !step.accept.includes(o.id);
          const glow = wrongN >= 3 && step.accept.includes(o.id);
          return (
            `<button type="button" class="rp-opt${tried ? ' is-tried' : ''}${glow ? ' is-hinted' : ''}" data-rp="pick" data-id="${o.id}">` +
            `<span class="rp-opt-k" aria-hidden="true">${'ABC'[i] ?? ''}</span><span class="rp-opt-txt"><span class="rp-opt-ro" lang="ro">${esc(o.ro)}</span>` +
            `<span class="rp-opt-tr"${glossLang() ? ` lang="${glossLang()}"` : ''}>${esc(gloss(o))}</span></span>` +
            (tried
              ? `<span class="rp-opt-tag">${ic('retry')}<span>${esc(tx('retryTag'))}</span></span>`
              : glow
                ? `<span class="rp-opt-tag is-hint">${ic('bulb')}<span class="sr-only">${esc(tx('hintLvl3'))}</span></span>`
                : '') +
            `</button>`
          );
        })
        .join('');
    if (!keepMarks && !clock.instant)
      box.querySelectorAll<HTMLElement>('.rp-opt').forEach((b, i) => {
        if (typeof b.animate === 'function')
          b.animate(
            [
              { opacity: 0, transform: 'translateY(10px) scale(.97)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 300,
              delay: 60 + i * 70,
              easing: 'cubic-bezier(.3,1.35,.5,1)',
              fill: 'backwards',
            },
          );
      });
    UI.hint();
  };
  UI.focusOptions = () => {
    const ae = document.activeElement,
      inOpts = ae?.closest('.rp-answers');
    const first = q('.rp-opt:not(.is-tried)');
    if (first && (inOpts || !ae || ae === document.body || ae.closest('.rp-root')))
      first.focus({ preventScroll: true });
  };
  UI.lockOptions = (oid) => {
    UI.root?.querySelectorAll<HTMLElement>('.rp-opt').forEach((b) => {
      b.setAttribute('aria-disabled', 'true');
      if (b.dataset['id'] === oid) b.classList.add('is-picked');
    });
  };
  UI.mark = (oid, k) => {
    const b = q(`.rp-opt[data-id="${oid}"]`);
    if (!b) return;
    b.classList.add(k === 'ok' ? 'is-ok' : 'is-no');
    const tag = document.createElement('span');
    tag.className = `rp-opt-tag${k === 'ok' ? ' is-ok' : ''}`;
    tag.innerHTML = `${ic(k === 'ok' ? 'check' : 'retry')}<span>${esc(tx(k === 'ok' ? 'okTag' : 'retryTag'))}</span>`;
    const old = b.querySelector('.rp-opt-tag');
    if (old) old.replaceWith(tag);
    else b.appendChild(tag);
  };
  UI.tip = (html) => {
    const t = q('.rp-tip');
    if (!t) return;
    if (!html) {
      t.hidden = true;
      t.innerHTML = '';
      return;
    }
    t.hidden = false;
    t.innerHTML = html;
  };
  /** Phones: the answers are pinned to the bottom, so a tip / help card that slides under them is scrolled up into view. */
  UI.reveal = (el) => {
    const sc = q('.rp-scene'),
      ans = q('.rp-answers');
    if (
      !sc ||
      !el ||
      (el as HTMLElement).hidden ||
      !ans ||
      ans.hidden ||
      getComputedStyle(ans).position !== 'sticky'
    )
      return;
    const ask = ans.querySelector('.rp-ask');
    if (!ask) return;
    const over = el.getBoundingClientRect().bottom + 10 - ask.getBoundingClientRect().top;
    if (over > 0) sc.scrollBy({ top: over, behavior: clock.instant ? 'auto' : 'smooth' });
  };
  /** A new question starts with the whole picture in view. */
  UI.scrollTop = () => {
    const sc = q('.rp-scene');
    if (sc?.scrollTop) sc.scrollTo({ top: 0, behavior: clock.instant ? 'auto' : 'smooth' });
  };
  UI.feedback = (step, opt) => {
    const n = CTL.wrong[step.id] || 0,
      ex = L(opt.explain);
    let extra = '';
    if (n >= 2 && step.key)
      extra = `<p class="rp-tip-key"><b>${esc(tx('hintLvl2'))}</b> <span lang="ro">${esc(step.key.ro)}</span>${gloss(step.key) ? ` <span class="rp-tip-gloss">(${esc(gloss(step.key))})</span>` : ''}</p>`;
    if (n >= 3) extra += `<p class="rp-tip-key">${esc(tx('hintLvl3'))}</p>`;
    UI.tip(
      `${ic('bulb', 'rp-tip-ic')}<div><p class="rp-tip-title">${esc(tx('tipTitle'))}</p><p>${esc(ex)}</p>${extra}</div>`,
    );
    UI.say(`${tx('tipTitle')}: ${ex}`);
    requestAnimationFrame(() => {
      UI.reveal(q('.rp-tip'));
    });
  };
  UI.hint = () => {
    const h = q('.rp-hint');
    if (!h) return;
    const step = CTL.scen?.steps[CTL.step];
    if (!CTL.help || !step || CTL.view === 'hub') {
      h.hidden = true;
      return;
    }
    const words = (step.words ?? [])
      .map(
        (w) =>
          `<li><span lang="ro">${esc(w[0])}</span>${glossLang() ? ` – ${esc(gloss({ hu: w[1], en: w[2] }))}` : ''}</li>`,
      )
      .join('');
    h.hidden = false;
    h.innerHTML =
      `${ic('bulb', 'rp-tip-ic')}<div><p class="rp-tip-title">${esc(tx('help'))}</p><p>${esc(L(step.hint))}</p>` +
      (words
        ? `<p class="rp-tip-title">${esc(tx('wordsTitle'))}</p><ul class="rp-words">${words}</ul>`
        : '') +
      `</div>`;
  };
  UI.done = (on) => {
    const d = q('.rp-done');
    if (!d) return;
    if (!on || !CTL.scen) {
      d.hidden = true;
      d.innerHTML = '';
      syncInert();
      return;
    }
    const def = CTL.scen,
      s = load().done[def.id],
      C = def.completion;
    d.innerHTML =
      `<div class="rp-done-card"><p class="rp-kicker">${ic('check')}${esc(tx('completeKicker'))}${s && s.n > 1 ? ` · ${esc(tx('timesN', s.n))}` : ''}</p>` +
      `<h2 id="rp-done-title" tabindex="-1">${esc(L(C.title))}</h2>` +
      `<p class="rp-done-sub">${esc(tx('noXp'))}</p>` +
      `<h3>${esc(tx('phrases'))}</h3><ul class="rp-phrases">${C.phrases.map((p) => `<li><span lang="ro">${esc(p.ro)}</span>${glossLang() ? `<small lang="${glossLang()}">${esc(gloss(p))}</small>` : ''}</li>`).join('')}</ul>` +
      `<div class="rp-done-row"><button type="button" class="rp-cta" data-rp="again">${ic('retry')}<span>${esc(tx('again'))}</span></button>` +
      `<button type="button" class="rp-btn2" data-rp="tohub">${ic('chat')}<span>${esc(tx('toHub'))}</span></button>` +
      `<button type="button" class="rp-btn2" data-rp="tomap">${ic('map')}<span>${esc(tx('toMap'))}</span></button></div></div>`;
    d.hidden = false;
    const ans = q('.rp-answers');
    if (ans) ans.hidden = true;
    syncInert();
    const h = d.querySelector<HTMLElement>('#rp-done-title');
    if (h)
      setTimeout(
        () => {
          h.focus({ preventScroll: false });
        },
        clock.instant ? 0 : 350,
      );
  };
  UI.confirm = (on) => {
    const c = q('.rp-confirm');
    if (!c) return;
    CTL.confirm = on;
    c.hidden = !on;
    syncInert();
    if (on) {
      CTL.wasSpeed = clock.speed;
      clock.speed = 0;
      c.querySelector<HTMLElement>('[data-rp="stay"]')?.focus();
    } else {
      clock.speed = CTL.wasSpeed || 1;
      const h = q('#rp-title');
      if (h && UI.root?.dataset['view'] === 'scene') h.focus({ preventScroll: true });
    }
  };
  /** Re-render text after a language switch without touching the running scene. */
  UI.refresh = () => {
    const r = UI.root;
    if (!r) return;
    if (r.dataset['view'] === 'hub') {
      UI.showHub();
      return;
    }
    const scen = CTL.scen;
    if (!scen) return;
    const s = load();
    r.classList.toggle('rp-tr', s.tr && glossLang() !== null);
    const set = (sel: string, v: string): void => {
      const n = r.querySelector(sel);
      if (n) n.textContent = v;
    };
    set('.rp-titles .rp-kicker', tx('hubTitle'));
    set('#rp-title', L(scen.title));
    set('.rp-ask', tx('answerAsk'));
    set('.rp-skip', '');
    const sk = r.querySelector('.rp-skip');
    if (sk) sk.innerHTML = esc(tx('skip')) + ic('skip');
    r.querySelector('.rp-back')?.setAttribute('aria-label', tx('back'));
    r.querySelector('.rp-helpbtn')?.setAttribute('aria-label', tx('help'));
    r.querySelector('.rp-trbtn')?.setAttribute('aria-label', tx('tr'));
    set('#rp-confirm-q', tx('exitQ'));
    set('#rp-confirm-b', tx('exitBody'));
    set('[data-rp="stay"]', tx('stay'));
    set('[data-rp="exit"]', tx('exit'));
    const step = scen.steps[CTL.step];
    if (step && (CTL.state === 'awaiting' || CTL.state === 'retry')) UI.options(step, true);
    if (step && !r.querySelector<HTMLElement>('.rp-tip')?.hidden && CTL.picked) {
      const o = step.options.find((x) => x.id === CTL.picked);
      if (o) UI.feedback(step, o);
    }
    UI.hint();
    UI.progress();
    if (CTL.state === 'completed') UI.done(true);
    const sc = r.querySelector<HTMLElement>('.rp-scene');
    if (sc) sc.dataset['motion'] = calm() ? 'calm' : 'full';
  };

  return { UI, tx, L, brandKey, rootEl, onEscCapture };
}
