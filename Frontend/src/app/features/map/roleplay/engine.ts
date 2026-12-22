import type { AccountLocale } from '../../../core/domain/locale';
import type { AvatarConfig } from '../art/avatar';
import { createDirector, type CueOptions, type Director } from './director';
import { CANCEL, clock, killAll, sleep, startClock, stopClock } from './kernel';
import { SC } from './scene';
import { load, save } from './store';
import type { ScenarioDef } from './types';
import { createUi, type Controller, type RoleplayHost } from './ui';

/*
 * The roleplay controller (the prototype's roleplay/rp-engine.js, ported as it was): the scene's sound links, the
 * scenario registry, the controller (an explicit state machine: select → loading → intro → podiSpeaking → awaiting →
 * learnerSpeaking → evaluating → reacting → feedback → retry | advancing → … → completing → completed → exiting) and
 * the host integration. Answer evaluation is pure (stable option ids) and runs before any animation; a broken or
 * missing animation can never block the learner (each reaction runs under a guard and the scene is re-synced from the
 * order state). Roleplay progress lives under its own key; the map's progress, XP and bridge are never read or written.
 */

/** The sound the roleplay uses (MapAudioService's engine): scene cues, the interior and recordings. */
export type RoleplayAudio = Readonly<{
  active: () => boolean;
  sfx: (asset: string, o: Readonly<Record<string, unknown>>) => void;
  enterScene: (id: string, interior: string, o: Readonly<{ restart?: boolean }>) => void;
  exitScene: (id: string) => void;
  playVoice: (src: string) => void;
}>;

export type RoleplayDeps = Readonly<{
  host: RoleplayHost;
  lang: () => AccountLocale;
  /** Calm mode or reduced motion: the scene clock runs instantly. */
  calm: () => boolean;
  detail: () => string;
  avatar: () => AvatarConfig | null;
  audio: RoleplayAudio | null;
  query: () => URLSearchParams;
  /** The internal test view (?lab in a development build): shows the venue switch of the hub. */
  lab?: () => boolean;
  /** Opens the roleplay overlay (P.openOverlay({ type: 'rp' }, null)). */
  openOverlay: () => void;
  /** Focus back on the dock's Podi button after the overlay closed. */
  focusDock: () => void;
}>;

/** Pure evaluation (stable ids, never displayed text). */
export const evaluate = (
  step:
    | Readonly<{ accept: readonly string[]; options: readonly Readonly<{ id: string }>[] }>
    | undefined,
  optionId: string,
) => ({
  ok: !!step && step.accept.includes(optionId),
  known: !!step && step.options.some((o) => o.id === optionId),
});

const ST = [
  'select',
  'loading',
  'intro',
  'podiSpeaking',
  'awaiting',
  'learnerSpeaking',
  'evaluating',
  'reacting',
  'feedback',
  'retry',
  'advancing',
  'completing',
  'completed',
  'exiting',
];
// Answer feedback always sounds. The other cues belong to an animation; calm (reduced motion) shows still frames, so
// they stay silent there instead of all firing at once.
const FEEDBACK_CUES = ['correct', 'gentle', 'complete'];

export function createRoleplay(deps: RoleplayDeps, scenarios: readonly ScenarioDef[]) {
  const { host, lang, calm, audio, query } = deps;
  const SCEN = [...scenarios];
  const CTL: Controller = {
    state: 'select',
    view: 'hub',
    scen: null,
    step: 0,
    order: null,
    tries: {},
    wrong: {},
    tableau: null,
    runSaved: false,
    log: [],
    help: false,
    confirm: false,
    replay: false,
    picked: null,
    keepCaption: false,
    restoring: null,
    entered: false,
    hostOpen: false,
    wasSpeed: 1,
    audioScene: null,
  };
  let autoStarted = false;
  const lite = (): boolean => deps.detail() === 'lite';

  /** Scene cue → the scenario's audio map ('<cue>@<rig>' is an optional per-actor variant). */
  function playCue(cueId: string, o: CueOptions = {}): void {
    const map = CTL.scen?.audio;
    if (!map || !audio) return;
    if (clock.instant && !FEEDBACK_CUES.includes(cueId)) return;
    const def = (o.who ? map[`${cueId}@${o.who}`] : undefined) ?? map[cueId];
    if (!def) return;
    const [asset, opt] = typeof def === 'string' ? [def, {}] : def;
    try {
      if (audio.active()) audio.sfx(asset, { ...opt, ...o, scene: true });
    } catch {
      /* audio must never break the scene */
    }
  }
  /** Human recordings only (manifest ids → same-origin files). None exist yet: silently skipped. */
  function playVoice(voiceId: string): void {
    const file = CTL.scen?.voiceFiles?.[voiceId];
    if (!file || !audio?.active()) return;
    try {
      audio.playVoice(file);
    } catch {
      /* missing voice is fine */
    }
  }
  /** The scene's own soundscape: entering silences the map's sounds and fades the interior in; leaving restores the
   *  map. restart: a replay (no re-fade). */
  function sceneAudio(on: boolean, restart?: boolean): void {
    if (!audio) return;
    try {
      if (on && CTL.scen?.ambience) {
        CTL.audioScene = `rp:${CTL.scen.id}`;
        audio.enterScene(CTL.audioScene, CTL.scen.ambience, restart ? { restart } : {});
      } else if (!on && CTL.audioScene) {
        audio.exitScene(CTL.audioScene);
        CTL.audioScene = null;
      }
    } catch {
      /* audio must never break the scene */
    }
  }

  const { RUN, director } = createDirector({ ui: () => UI, playCue, playVoice });

  function go(s: string): void {
    if (!ST.includes(s)) return;
    CTL.state = s;
    CTL.log.push(s);
    if (CTL.log.length > 80) CTL.log.shift();
    if (UI.root) UI.root.dataset['state'] = s;
  }
  function newRun(): Director {
    RUN.tok++;
    RUN.fast = false;
    killAll();
    clock.speed = 1;
    clock.instant = calm();
    return director();
  }
  /**
   * Guard: every choreography runs on its own director. An exception or a stuck promise can never block the learner:
   * the sub-run is killed (its tweens dropped) and the controller re-syncs the scene from the order state.
   * A superseded run (exit, new answer) still propagates CANCEL to the caller.
   */
  async function guard<T>(
    fn: (d: Director) => T | Promise<T>,
    _D: Director,
    ms = 15000,
  ): Promise<T | undefined> {
    const sub = director();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = Promise.resolve()
      .then(() => fn(sub))
      .then(
        (v): { v?: T; e?: unknown; timeout?: boolean } => ({ v }),
        (e: unknown): { v?: T; e?: unknown; timeout?: boolean } => ({ e }),
      );
    const tmo = new Promise<{ v?: T; e?: unknown; timeout?: boolean }>((res) => {
      timer = setTimeout(() => {
        res({ timeout: true });
      }, ms);
    });
    try {
      const r = await Promise.race([run, tmo]);
      if (r.timeout) {
        sub.kill();
        killAll();
        console.warn('[roleplay] animation fallback: timeout');
        return undefined;
      }
      if ('e' in r) {
        if (r.e === CANCEL) {
          if (sub.tok !== RUN.tok) throw CANCEL;
          return undefined;
        }
        console.warn('[roleplay] animation fallback:', (r.e as Error | null)?.message);
        killAll();
        return undefined;
      }
      return r.v;
    } finally {
      clearTimeout(timer);
    }
  }

  async function startScenario(
    scenId: string,
    o: Readonly<{ quick?: boolean }> = {},
  ): Promise<void> {
    const def = SCEN.find((s) => s.id === scenId);
    if (!def) return;
    CTL.scen = def;
    CTL.step = 0;
    CTL.order = def.order();
    CTL.tries = {};
    CTL.wrong = {};
    CTL.tableau = null;
    CTL.runSaved = false;
    CTL.help = false;
    CTL.picked = null;
    CTL.keepCaption = false;
    CTL.restoring = null;
    CTL.replay = !!load().done[scenId];
    const D = newRun();
    go('loading');
    UI.showScene(def);
    sceneAudio(true, true);
    def.sync(director(), CTL.order, 0, 'intro');
    startClock();
    try {
      go('intro');
      UI.skip(true);
      await guard((d) => def.intro(d, { replay: CTL.replay || !!o.quick, lang: lang() }), D, 20000);
      D.live();
      UI.skip(false);
      CTL.keepCaption = clock.instant; // calm: nothing moves, so the scene caption stays readable until the first answer
      await askStep(D);
    } catch (e) {
      if (e !== CANCEL) throw e;
    }
  }
  async function skipIntro(): Promise<void> {
    if (CTL.state !== 'intro' || !CTL.scen || !CTL.order) return;
    const D = newRun();
    UI.skip(false);
    try {
      CTL.scen.sync(D, CTL.order, 0, 'ask');
      UI.caption(null);
      await askStep(D);
    } catch (e) {
      if (e !== CANCEL) throw e;
    }
  }
  async function askStep(D: Director): Promise<void> {
    const scen = CTL.scen,
      order = CTL.order,
      step = scen?.steps[CTL.step];
    if (!scen || !order || !step) return;
    go('podiSpeaking');
    UI.progress();
    UI.options(null);
    UI.tip(null);
    UI.lbubble(null);
    UI.scrollTop();
    if (!CTL.keepCaption) UI.caption(null);
    await guard((d) => step.ask(d, order), D);
    D.live();
    go('awaiting');
    clock.speed = 1;
    RUN.fast = false;
    UI.options(step);
    UI.focusOptions();
  }
  async function choose(optId: string): Promise<boolean> {
    if (CTL.state !== 'awaiting' && CTL.state !== 'retry') return false; // no double submit, no answers mid-reaction
    const scen = CTL.scen,
      order = CTL.order,
      step = scen?.steps[CTL.step],
      opt = step?.options.find((o) => o.id === optId);
    if (!scen || !order || !step || !opt) return false;
    go('learnerSpeaking');
    CTL.picked = optId;
    UI.lockOptions(optId);
    if (CTL.keepCaption) {
      CTL.keepCaption = false;
      UI.caption(null);
    }
    if (CTL.restoring) {
      // the previous joke is still being tidied away: let it finish quickly instead of cutting it off mid-move
      const r = CTL.restoring;
      clock.speed = 3.2;
      await r;
      if ((CTL.state as string) !== 'learnerSpeaking' || CTL.picked !== optId) return false; // exit / language re-render in between
    }
    const D = newRun();
    const key = `${step.id}:${optId}`,
      seen = (CTL.tries[key] || 0) > 0;
    CTL.tries[key] = (CTL.tries[key] || 0) + 1;
    try {
      if (CTL.tableau) {
        // put the temporary props of the previous joke away first (quickly)
        const t = CTL.tableau;
        CTL.tableau = null;
        RUN.fast = true;
        await guard((d) => t(d), D, 4000);
        D.live();
        scen.sync(D, order, CTL.step, 'ask');
      }
      RUN.fast = seen; // the quicker replay path for an answer already attempted
      UI.tip(null);
      await guard((d) => scen.learnerSays(d, step, opt, order), D);
      D.live();
      if (!clock.instant) UI.lbubble(null, true); // calm keeps the said line as a still comic panel until the next question
      go('evaluating');
      const res = evaluate(step, optId);
      if (res.ok) {
        step.commit(order, optId); // the accepted order state changes only here
        go('reacting');
        UI.mark(optId, 'ok');
        playCue('correct');
        await guard((d) => opt.react(d, order, { fast: seen }), D, 20000);
        D.live();
        scen.sync(D, order, CTL.step, 'done');
        await advance(D, step.id);
      } else {
        CTL.wrong[step.id] = (CTL.wrong[step.id] || 0) + 1;
        go('reacting');
        UI.mark(optId, 'no');
        playCue('gentle');
        const undo = await guard(
          (d) => opt.react(d, order, { fast: seen, calm: clock.instant }),
          D,
          20000,
        );
        D.live();
        go('feedback');
        UI.feedback(step, opt);
        // temporary props: auto-restore after a reading pause (calm keeps the tableau until the next answer)
        CTL.tableau =
          typeof undo === 'function'
            ? (undo as (d: Director) => unknown)
            : () => {
                scen.sync(director(), order, CTL.step, 'ask');
              };
        go('retry');
        clock.speed = 1;
        UI.options(step, true);
        UI.focusOptions();
        if (!clock.instant) {
          const myTok = RUN.tok,
            t = CTL.tableau;
          void sleep(2800).then(async () => {
            if (myTok !== RUN.tok || CTL.tableau !== t || CTL.state !== 'retry') return;
            CTL.tableau = null;
            const D2 = director();
            const p = (async () => {
              try {
                await guard((d) => t(d), D2, 4000);
                D2.live();
                scen.sync(D2, order, CTL.step, 'ask');
              } catch {
                /* superseded (exit) */
              }
            })();
            CTL.restoring = p;
            await p;
            if (CTL.restoring === p) CTL.restoring = null;
          });
        }
      }
    } catch (e) {
      if (e !== CANCEL) throw e;
    }
    return true;
  }
  async function advance(D: Director, fromStep: string): Promise<void> {
    if (CTL.state === 'advancing' || CTL.scen?.steps[CTL.step]?.id !== fromStep) return; // advance exactly once
    go('advancing');
    CTL.step++;
    UI.progress();
    if (CTL.step >= CTL.scen.steps.length) {
      await complete(D);
      return;
    }
    await askStep(D);
  }
  async function complete(D: Director): Promise<void> {
    const scen = CTL.scen,
      order = CTL.order;
    if (!scen || !order) return;
    go('completing');
    UI.options(null);
    await guard((d) => scen.finale(d, order), D, 15000);
    D.live();
    if (!CTL.runSaved) {
      // one completion record per run
      CTL.runSaved = true;
      const s = load(),
        sid = scen.id,
        prev = s.done[sid] ?? { n: 0 };
      s.done[sid] = { n: prev.n + 1, at: new Date().toISOString().slice(0, 10) };
      save(s);
    }
    go('completed');
    playCue('complete');
    UI.done(true);
  }
  function exitScene(to: 'hub' | 'map' = 'hub'): void {
    go('exiting');
    RUN.tok++;
    killAll();
    RUN.fast = false;
    sceneAudio(false);
    CTL.tableau = null;
    CTL.restoring = null;
    CTL.confirm = false;
    UI.done(false);
    UI.hideScene();
    if (to === 'map') {
      host.closeOverlay();
      return;
    }
    go('select');
    UI.showHub();
  }

  const { UI, rootEl, onEscCapture, brandKey } = createUi({
    host: () => host,
    CTL,
    LINK: { avatar: deps.avatar, detail: deps.detail },
    SCEN,
    lang,
    calm,
    lite,
    lab: () => deps.lab?.() ?? false,
    query,
    choose,
    exitScene,
    skipIntro,
    startScenario,
  });

  /** The overlay was drawn (core.js renderOverlay() → RP.overlay()): the persistent root goes into `mount`, so a
   *  redraw never restarts the scene. */
  function overlay(mount: HTMLElement): void {
    CTL.hostOpen = true;
    queueMicrotask(() => {
      if (!mount.isConnected) return;
      const r = rootEl(),
        had = r.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
      if (r.parentNode !== mount) mount.replaceChildren(r);
      const wasCalm = clock.instant;
      clock.instant = calm();
      if (r.dataset['view'] === 'scene' && CTL.scen && CTL.order) {
        UI.refresh();
        if (!wasCalm && clock.instant) {
          killAll();
          CTL.scen.sync(
            director(),
            CTL.order,
            CTL.step,
            CTL.state === 'completed' ? 'final' : 'ask',
          );
        }
        if (had?.isConnected) had.focus({ preventScroll: true });
        else r.querySelector<HTMLElement>('#rp-title')?.focus({ preventScroll: true });
        if (!clock.running) startClock();
      } else {
        CTL.view = 'hub';
        UI.showHub();
        if (had?.isConnected && had.matches('[data-rp]')) {
          r.querySelector<HTMLElement>(
            `[data-rp="${had.dataset['rp'] ?? ''}"][data-v="${had.dataset['v'] || ''}"]`,
          )?.focus();
        }
      }
    });
  }
  /** The dock's Podi button: the conversation hub (and, once, the scene the address names: ?rp=…). */
  function open(): void {
    CTL.entered = false;
    CTL.view = 'hub';
    go('select');
    sceneAudio(false); // the hub is part of the map's world
    if (UI.root) UI.root.dataset['view'] = 'hub';
    const q = query().get('rp');
    deps.openOverlay();
    if (q && SCEN.find((s) => s.id === q) && !autoStarted) {
      autoStarted = true;
      setTimeout(() => {
        void startScenario(q, { quick: query().has('rpquick') });
      }, 60);
    }
  }
  /** Any overlay closed (book.js afterClose): if it was this one, everything that belongs to the scene stops. */
  function hostClosed(): void {
    if (!CTL.hostOpen || UI.root?.isConnected) return; // another overlay closed (studio, audio …): not ours
    CTL.hostOpen = false;
    RUN.tok++;
    killAll();
    stopClock();
    clock.tickers.clear();
    CTL.tableau = null;
    CTL.confirm = false;
    sceneAudio(false);
    if (UI.root) {
      UI.root.dataset['view'] = 'hub';
      UI.root.innerHTML = '';
    }
    go('select');
    deps.focusDock();
  }
  /** The page's visibility: a hidden page pauses the scene. */
  function visibility(hidden: boolean): void {
    if (!UI.root) return;
    UI.root.classList.toggle('rp-paused', hidden);
    if (hidden) stopClock();
    else if (UI.root.isConnected && UI.root.dataset['view'] === 'scene' && SC.svg) startClock();
  }
  /** The page left: the scene stops for good. */
  function dispose(): void {
    RUN.tok++;
    killAll();
    stopClock();
    clock.tickers.clear();
    sceneAudio(false);
  }

  return {
    open,
    overlay,
    hostClosed,
    visibility,
    dispose,
    onEscCapture,
    brandKey,
    /** For the scenario: the narrator caption and the order state. */
    caption: (line: Parameters<typeof UI.caption>[0]) => {
      UI.caption(line);
    },
    order: () => CTL.order,
    state: () => CTL.state,
  };
}
export type Roleplay = ReturnType<typeof createRoleplay>;
