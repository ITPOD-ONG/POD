/*
 * POD Design Lab · Opus variant · Phase 5 · Roleplay engine ("Beszélgetés Podival" / "Conversații cu Podi").
 * Disposable design prototype, not production code. Variant-local: shared files and other variants are untouched.
 *
 * Layers (all inside window.PODRP; Phase 7 moved each into its own file, loaded before this one):
 *   roleplay/rp-kernel.js    one rAF loop, a scene clock that can run faster (tap to hurry) or instantly (calm / reduced),
 *                            tweens, easing, 2D matrices
 *   roleplay/rp-rig.js       Rig: layered SVG character: bones with pivots, forward kinematics, two-bone IK for arms,
 *                            procedural breathing / blinking / tail / walk cycle / speech mouth on top of keyed poses;
 *                            props: every movable object has a parent (the world or a hand) and a local transform, so a
 *                            held object follows the hand exactly and is handed over without jumping
 *   roleplay/rp-scene.js     the mounted scene (rigs, props, anchors, layers, camera)
 *   roleplay/rp-director.js  director (D): the cancellable action vocabulary scenario choreography is written in
 *   roleplay/rp-store.js     roleplay progress (its own versioned key)
 *   roleplay/rp-ui.js        UI: hub (scenario selection), scene chrome, bubbles, answers, hints, progress, completion,
 *                            exit confirm (its text and icons: roleplay/rp-ui-text.js)
 *   this file                scene audio links, the scenario registry, the controller (an explicit state machine:
 *                            select → loading → intro → podiSpeaking → awaiting → learnerSpeaking → evaluating →
 *                            reacting → feedback → retry | advancing → … → completing → completed → exiting) and the
 *                            host integration (book.js)
 * Answer evaluation is pure (stable option ids) and runs before any animation; a broken or missing animation can
 * never block the learner (each reaction runs under a guard and the scene is re-synced from the order state).
 * Roleplay progress lives under its own versioned key; map progress, XP and the bridge are never read or written.
 */
(function () {
  'use strict';
  const RP = window.PODRP = PODBOOK.require('roleplay/kernel').RP;   // the object the layers share (rp-kernel.js)
  /* Layers below the controller (loaded before this file): kernel (clock, tweens, matrices), rig and props, scene,
   * director, store, UI. See the header and docs/ROLEPLAY_ENGINE.md. */
  const { CANCEL, clock, tweens, timers, startClock, stopClock, killAll, sleep } = PODBOOK.require('roleplay/kernel');
  const { SC } = PODBOOK.require('roleplay/scene');
  const { STORE_KEY, load, save } = PODBOOK.require('roleplay/store');

  /* ================================================================== director (the action vocabulary): roleplay/rp-director.js */
  const { RUN, director } = PODBOOK.require('roleplay/director').create({ ui: () => UI, playCue, playVoice });   // UI: created below; playCue, playVoice: audio, below

  /* ================================================================== audio (reuses the variant's PODAUDIO via book.js) */
  const LINK = { sfx: null, audio: null, avatar: null, name: null, detail: null };
  // Answer feedback always sounds. The other cues belong to an animation; calm (reduced motion) shows still frames, so
  // they stay silent there instead of all firing at once.
  const FEEDBACK_CUES = ['correct', 'gentle', 'complete'];
  /** Scene cue → the scenario's audio map ('<cue>@<rig>' is an optional per-actor variant, e.g. 'step@podi'). */
  function playCue(id, o = {}) {
    const map = SC.def && SC.def.audio; if (!map || !LINK.sfx) return;
    if (clock.instant && !FEEDBACK_CUES.includes(id)) return;
    const def = (o.who && map[id + '@' + o.who]) || map[id]; if (!def) return;
    const [asset, opt] = Array.isArray(def) ? def : [def, {}];
    try { LINK.sfx(asset, Object.assign({}, opt, o, { scene: true })); } catch (e) { /* audio must never break the scene */ }
  }
  /** Human recordings only (manifest ids → same-origin files). None exist yet: silently skipped. The voice channel
   *  ducks ambience and music while a line plays; a line still playing when the scene is left is stopped. */
  function playVoice(id) {
    const file = SC.def && SC.def.voiceFiles && SC.def.voiceFiles[id];
    if (!file || !LINK.audio || !LINK.audio.active) return;
    try { LINK.audio.playVoice(file, { scene: true }); } catch (e) { /* missing voice is fine */ }
  }
  /** The scene's own soundscape (scenario `ambience`): entering silences the map's music, ambience and sounds and fades
   *  the interior in; leaving cancels the scene's pending sounds and restores the map. restart: a replay (no re-fade). */
  function sceneAudio(on, restart) {
    const A = LINK.audio; if (!A || typeof A.enterScene !== 'function') return;
    try {
      if (on && CTL.scen && CTL.scen.ambience) { CTL.audioScene = 'rp:' + CTL.scen.id; A.enterScene(CTL.audioScene, CTL.scen.ambience, { restart }); }
      else if (!on && CTL.audioScene) { A.exitScene(CTL.audioScene); CTL.audioScene = null; }
    } catch (e) { /* audio must never break the scene */ }
  }

  /* ================================================================== persistence (roleplay only): roleplay/rp-store.js */
  RP.store = { key: STORE_KEY, load, save, reset: () => { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ } } };

  /* ================================================================== scenario registry */
  const SCEN = [];
  RP.define = def => { if (!SCEN.find(s => s.id === def.id)) SCEN.push(def); };
  RP.scenarios = () => SCEN.slice();
  /** Pure evaluation (stable ids, never displayed text). */
  RP.evaluate = (step, optionId) => ({ ok: !!step && step.accept.includes(optionId), known: !!step && step.options.some(o => o.id === optionId) });

  /* ================================================================== controller */
  const ST = ['select', 'loading', 'intro', 'podiSpeaking', 'awaiting', 'learnerSpeaking', 'evaluating', 'reacting', 'feedback', 'retry', 'advancing', 'completing', 'completed', 'exiting'];
  const CTL = { state: 'select', view: 'hub', scen: null, step: 0, order: null, tries: {}, wrong: {}, tableau: null, runSaved: false, log: [], help: false, confirm: false, replay: false, picked: null };
  RP.CTL = CTL;
  function go(s) { if (!ST.includes(s)) return; CTL.state = s; CTL.log.push(s); if (CTL.log.length > 80) CTL.log.shift(); if (UI.root) UI.root.dataset.state = s; }
  let P = null;
  const lang = () => (P && P.S.lang === 'ro' ? 'ro' : 'hu');
  const calm = () => !!(P && P.reduced());
  const lite = () => (LINK.detail ? LINK.detail() === 'lite' : false);

  function newRun() {
    RUN.tok++; RUN.fast = false; killAll(); clock.speed = 1; clock.instant = calm();
    return director();
  }
  /**
   * Guard: every choreography runs on its own director. An exception or a stuck promise can never block the learner:
   * the sub-run is killed (its tweens dropped) and the controller re-syncs the scene from the order state.
   * A superseded run (exit, new answer) still propagates CANCEL to the caller.
   */
  async function guard(fn, D, ms = 15000) {
    const sub = director(); let timer;
    const run = Promise.resolve().then(() => fn(sub)).then(v => ({ v }), e => ({ e }));
    const tmo = new Promise(res => { timer = setTimeout(() => res({ timeout: true }), ms); });
    try {
      const r = await Promise.race([run, tmo]);
      if (r.timeout) { sub.kill(); killAll(); if (window.console) console.warn('[roleplay] animation fallback: timeout'); return undefined; }
      if (r.e) {
        if (r.e === CANCEL) { if (sub.tok !== RUN.tok) throw CANCEL; return undefined; }
        if (window.console) console.warn('[roleplay] animation fallback:', r.e && r.e.message); killAll(); return undefined;
      }
      return r.v;
    } finally { clearTimeout(timer); }
  }

  async function startScenario(id, o = {}) {
    const def = SCEN.find(s => s.id === id); if (!def) return;
    CTL.scen = def; CTL.step = 0; CTL.order = def.order(); CTL.tries = {}; CTL.wrong = {}; CTL.tableau = null; CTL.runSaved = false; CTL.help = false; CTL.picked = null; CTL.keepCaption = false; CTL.restoring = null;
    CTL.replay = !!(load().done[id]);
    const D = newRun(); go('loading');
    UI.showScene(def);
    sceneAudio(true, true);
    def.sync(director(), CTL.order, 0, 'intro');
    startClock();
    try {
      go('intro');
      UI.skip(true);
      await guard(d => def.intro(d, { replay: CTL.replay || o.quick, lang: lang() }), D, 20000);
      D.live(); UI.skip(false);
      CTL.keepCaption = clock.instant;   // calm: nothing moves, so the scene caption stays readable until the first answer
      await askStep(D);
    } catch (e) { if (e !== CANCEL) throw e; }
  }
  async function skipIntro() {
    if (CTL.state !== 'intro') return;
    const D = newRun(); UI.skip(false);
    try { CTL.scen.sync(D, CTL.order, 0, 'ask'); UI.caption(null); await askStep(D); } catch (e) { if (e !== CANCEL) throw e; }
  }
  async function askStep(D) {
    const step = CTL.scen.steps[CTL.step];
    go('podiSpeaking'); UI.progress(); UI.options(null); UI.tip(null); UI.lbubble(null); UI.scrollTop();
    if (!CTL.keepCaption) UI.caption(null);
    await guard(d => step.ask(d, CTL.order), D);
    D.live();
    go('awaiting'); clock.speed = 1; RUN.fast = false; UI.options(step); UI.focusOptions();
  }
  async function choose(optId) {
    if (CTL.state !== 'awaiting' && CTL.state !== 'retry') return false;   // no double submit, no answers mid-reaction
    const step = CTL.scen.steps[CTL.step], opt = step && step.options.find(o => o.id === optId);
    if (!opt) return false;
    go('learnerSpeaking'); CTL.picked = optId;
    UI.lockOptions(optId);
    if (CTL.keepCaption) { CTL.keepCaption = false; UI.caption(null); }
    if (CTL.restoring) {   // the previous joke is still being tidied away: let it finish quickly instead of cutting it off mid-move
      const r = CTL.restoring; clock.speed = 3.2; await r;
      if (CTL.state !== 'learnerSpeaking' || CTL.picked !== optId) return false;   // exit / language re-render in between
    }
    const D = newRun();
    const key = step.id + ':' + optId, seen = (CTL.tries[key] || 0) > 0;
    CTL.tries[key] = (CTL.tries[key] || 0) + 1;
    try {
      if (CTL.tableau) {   // put the temporary props of the previous joke away first (quickly)
        const t = CTL.tableau; CTL.tableau = null; RUN.fast = true;
        await guard(d => t(d), D, 4000); D.live(); CTL.scen.sync(D, CTL.order, CTL.step, 'ask');
      }
      RUN.fast = seen;   // the quicker replay path for an answer already attempted
      UI.tip(null);
      await guard(d => CTL.scen.learnerSays(d, step, opt, CTL.order), D);
      D.live();
      if (!clock.instant) UI.lbubble(null, true);   // calm keeps the said line as a still comic panel until the next question
      go('evaluating');
      const res = RP.evaluate(step, optId);
      if (res.ok) {
        step.commit(CTL.order, optId);   // the accepted order state changes only here
        go('reacting'); UI.mark(optId, 'ok'); playCue('correct');
        await guard(d => opt.react(d, CTL.order, { fast: seen }), D, 20000);
        D.live();
        CTL.scen.sync(D, CTL.order, CTL.step, 'done');
        await advance(D, step.id);
      } else {
        CTL.wrong[step.id] = (CTL.wrong[step.id] || 0) + 1;
        go('reacting'); UI.mark(optId, 'no'); playCue('gentle');
        const undo = await guard(d => opt.react(d, CTL.order, { fast: seen, calm: clock.instant }), D, 20000);
        D.live();
        go('feedback'); UI.feedback(step, opt);
        // temporary props: auto-restore after a reading pause (calm keeps the tableau until the next answer)
        CTL.tableau = typeof undo === 'function' ? undo : () => CTL.scen.sync(director(), CTL.order, CTL.step, 'ask');
        go('retry'); clock.speed = 1; UI.options(step, true); UI.focusOptions();
        if (!clock.instant) {
          const myTok = RUN.tok, t = CTL.tableau;
          sleep(2800).then(async () => {
            if (myTok !== RUN.tok || CTL.tableau !== t || CTL.state !== 'retry') return;
            CTL.tableau = null; const D2 = director();
            const p = (async () => { try { await guard(d => t(d), D2, 4000); D2.live(); CTL.scen.sync(D2, CTL.order, CTL.step, 'ask'); } catch (e) { /* superseded (exit) */ } })();
            CTL.restoring = p; await p; if (CTL.restoring === p) CTL.restoring = null;
          });
        }
      }
    } catch (e) { if (e !== CANCEL) throw e; }
    return true;
  }
  async function advance(D, fromStep) {
    if (CTL.state === 'advancing' || CTL.scen.steps[CTL.step].id !== fromStep) return;   // advance exactly once
    go('advancing');
    CTL.step++;
    UI.progress();
    if (CTL.step >= CTL.scen.steps.length) return complete(D);
    await askStep(D);
  }
  async function complete(D) {
    go('completing'); UI.options(null);
    await guard(d => CTL.scen.finale(d, CTL.order), D, 15000);
    D.live();
    if (!CTL.runSaved) {   // one completion record per run
      CTL.runSaved = true;
      const s = load(), id = CTL.scen.id, prev = s.done[id] || { n: 0 };
      s.done[id] = { n: prev.n + 1, at: new Date().toISOString().slice(0, 10) }; save(s);
    }
    go('completed'); playCue('complete'); UI.done(true);
  }
  function exitScene(to = 'hub') {
    go('exiting');
    RUN.tok++; killAll(); RUN.fast = false;
    sceneAudio(false);
    CTL.tableau = null; CTL.restoring = null; CTL.confirm = false;
    UI.done(false); UI.hideScene();
    if (to === 'map') { if (P) P.closeOverlay(); return; }
    go('select'); UI.showHub();
  }

  /* ================================================================== UI: roleplay/rp-ui.js (interface text and icons: roleplay/rp-ui-text.js) */
  const { UI, tx, L, rootEl, onEscCapture } = PODBOOK.require('roleplay/ui').create({ host: () => P, CTL, LINK, SCEN, lang, calm, lite, choose, exitScene, skipIntro, startScenario });

  /* ================================================================== host integration (book.js) */
  /** Core overlay renderer: returns a mount point; the persistent root is re-inserted so a re-render never restarts the scene. */
  RP.overlay = (p, o) => {
    P = p; CTL.hostOpen = true;
    queueMicrotask(() => {
      const host = document.querySelector('#pod-overlay .rp-mount'); if (!host) return;
      const r = rootEl(), had = r.contains(document.activeElement) ? document.activeElement : null;
      host.replaceWith(r);
      const wasCalm = clock.instant; clock.instant = calm();
      if (r.dataset.view === 'scene' && CTL.scen) {
        UI.refresh();
        if (!wasCalm && clock.instant) { killAll(); CTL.scen.sync(director(), CTL.order, CTL.step, CTL.state === 'completed' ? 'final' : 'ask'); }
        if (had && had.isConnected) had.focus({ preventScroll: true }); else { const h = r.querySelector('#rp-title'); if (h) h.focus({ preventScroll: true }); }
        if (!clock.running) startClock();
      } else { CTL.view = 'hub'; UI.showHub(); if (had && had.isConnected && had.matches('[data-rp]')) { const same = r.querySelector(`[data-rp="${had.dataset.rp}"][data-v="${had.dataset.v || ''}"]`); if (same) same.focus(); } }
    });
    return '<div class="rp-mount"></div>';
  };
  /** Podi dock button → the conversation hub. */
  RP.open = p => {
    P = p; CTL.entered = false; CTL.view = 'hub'; go('select');
    sceneAudio(false);   // the hub is part of the map's world
    if (UI.root) { UI.root.dataset.view = 'hub'; }
    const q = new URLSearchParams(location.search).get('rp');
    p.openOverlay({ type: 'rp' }, null);
    if (q && SCEN.find(s => s.id === q) && !RP._autoStarted) { RP._autoStarted = true; setTimeout(() => startScenario(q, { quick: new URLSearchParams(location.search).has('rpquick') }), 60); }
  };
  /** Called from book.js afterClose (Escape, close button, back to map): stop everything that belongs to the scene. */
  RP.hostClosed = () => {
    if (!CTL.hostOpen || (UI.root && UI.root.isConnected)) return;   // another overlay closed (studio, audio …): not ours
    CTL.hostOpen = false;
    RUN.tok++; killAll(); stopClock(); clock.tickers.clear(); CTL.tableau = null; CTL.confirm = false;
    sceneAudio(false);
    if (UI.root) { UI.root.dataset.view = 'hub'; UI.root.innerHTML = ''; }
    go('select');
    const nav = [...document.querySelectorAll('.w-world .nav-talk')].find(b => b.getClientRects().length);
    if (nav) nav.focus({ preventScroll: true });
  };
  RP.connect = o => Object.assign(LINK, o);
  window.addEventListener('keydown', onEscCapture, true);
  document.addEventListener('visibilitychange', () => {
    if (!UI.root) return;
    UI.root.classList.toggle('rp-paused', document.hidden);
    if (document.hidden) stopClock(); else if (UI.root.isConnected && UI.root.dataset.view === 'scene' && SC.svg) startClock();
  });

  /** Test / review hooks (Design Lab only): read state, answer by id, jump straight to a step. */
  RP.debug = {
    state: () => ({ state: CTL.state, view: UI.root && UI.root.dataset.view, step: CTL.step, stepId: CTL.scen && CTL.scen.steps[CTL.step] && CTL.scen.steps[CTL.step].id, order: CTL.order && JSON.parse(JSON.stringify(CTL.order)), wrong: Object.assign({}, CTL.wrong), log: CTL.log.slice(-30), tok: RUN.tok, clock: { running: clock.running, instant: clock.instant, speed: clock.speed, tweens: tweens.size, timers: timers.size, tickers: clock.tickers.size } }),
    choose, start: startScenario, skip: skipIntro, exit: exitScene,
    speed: v => { clock.test = v > 0 ? v : 1; },
    async jump(n) {
      if (!CTL.scen) return; const D = newRun(); CTL.order = CTL.scen.order();
      for (let i = 0; i < n; i++) CTL.scen.steps[i].commit(CTL.order, CTL.scen.steps[i].accept[0]);
      CTL.step = n; CTL.tableau = null; CTL.keepCaption = false; UI.skip(false); UI.caption(null); UI.done(false);
      CTL.scen.sync(D, CTL.order, n, 'ask'); startClock();
      try { await askStep(D); } catch (e) { if (e !== CANCEL) throw e; }
    },
    rigs: () => SC.rigs, props: () => SC.props, SC, clock
  };
})();
