/*
 * POD Design Lab · Opus prototype · Podi's growth arc and travel. Podi grows with the checkpoints the learner clears
 * (thresholds in config/evolution.js). The form the learner has seen lags the lesson count until its evolution moment
 * has played: a short, skippable sheet (anticipation, one soft bloom, the new form). Movement between lessons follows
 * the growth stage: Podi walks with the learner, and the winged form flies with the learner on its back (with a
 * victory lap over the town once every lesson is done). The Design Lab rows jump to any stage, replay an evolution or
 * replay the last move.
 * Moved verbatim from book.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * `const P = core();` lines.
 *
 *   stageOf(n)          growth stage for n cleared checkpoints
 *   nextIn(stage, n)    checkpoints left until the stage after `stage` (0 at the final stage)
 *   create({ core, W, actions, applyStage, arrive, walk, refocus, sfx, reduced })
 *     → { syncDragon, applyDone, growLine, dragonLab, openEvo, finishEvo, evoHTML, anchor, walkD }
 *     core        () => the shared core handle (null before the first render)
 *     W           the prototype's world state; create() adds the growth fields (dstage, evo, pendingWalk, …)
 *     actions     book.js action map; create() adds dstage, evoplay and dmove
 *     applyStage  Design Lab stage presets (applyDone() uses them)
 *     walk        walking between two checkpoints (the forms before the winged one, and reduced motion)
 *     arrive      what runs when the marker reaches a checkpoint (called when a flight lands)
 *     refocus, sfx, reduced   focus restore, sound effects, reduced-motion check
 *   Creating it also makes DRAGON.current() report the stage the learner has seen.
 *
 * Module: PODBOOK.define('features/companion-growth', { stageOf, nextIn, create })
 */
(function () {
  'use strict';

  /* Growth thresholds and movement per stage: config/evolution.js. */
  const { DSTAGE_AT, FIRST_AT, MOVE } = PODBOOK.require('config/evolution');
  const { MW, MH, N } = PODBOOK.require('config/world-map');
  const { rd } = PODBOOK.require('art/draw-kit');
  const { icon } = PODBOOK.require('ui/icons');

  /** Growth stage for n cleared checkpoints, and checkpoints left until the next stage (pure rules). */
  const stageOf = n => DSTAGE_AT[Math.max(0, Math.min(DSTAGE_AT.length - 1, n))];
  function nextIn(stage, n) { const nx = FIRST_AT[stage + 1]; return nx == null ? 0 : Math.max(1, nx - n); }

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, actions, applyStage, arrive, walk, refocus, sfx, reduced }) {
    /** Checkpoints cleared, the level test included (core doneCount() leaves the test out). */
    const cleared = () => { const P = core(); return P.LESSONS.filter(l => P.S.status[l.id] === 'done').length; };
    Object.assign(W, { dstage: null, evo: null, pendingWalk: null, evoOpen: false, stageJump: false, justEvolved: false });
    DRAGON.current = () => (W.dstage == null ? 0 : W.dstage);

    /** The form the learner has *seen* lags the lesson count until its evolution moment has played. */
    function syncDragon() {
      const st = stageOf(cleared());
      if (W.dstage == null || W.stageJump || st < W.dstage) { W.dstage = st; W.evo = null; W.pendingWalk = null; W.stageJump = false; return; }
      if (st > W.dstage && !W.evo) W.evo = { from: W.dstage, to: st };
    }
    /** Design Lab: jump to any lesson count (same shape as the stage presets). */
    function applyDone(n) {
      const P = core();
      applyStage(n === 0 ? 'start' : n <= 3 ? 'today' : n <= 6 ? 'bridge' : n === 7 ? 'town' : 'end');
      P.LESSONS.forEach((l, i) => { P.S.status[l.id] = i < n ? 'done' : i === n ? 'current' : 'locked'; });
      P.S.tier = n > 6 ? P.S.tier || 'gold' : null; W.stage = null; W.stageJump = true;
    }
    const dName = k => { const P = core(); return P.t('ds_' + k); };
    function growLine() {
      const P = core();
      const s = W.dstage, left = nextIn(s, cleared());
      const pips = MOVE.map((_, i) => `<i class="${i < s ? 'is-past' : i === s ? 'is-now' : ''}"></i>`).join('');
      return `<p class="w-wears w-grow"><span class="w-grow-pips" aria-hidden="true">${pips}</span><span>${P.esc(P.t('growLine', dName(s)))} · ${P.esc(left ? P.t(left === 1 ? 'growNext1' : 'growNext', left) : P.t('growFinal'))}</span></p>`;
    }
    function dragonLab(sfxId) {
      const P = core();
      return `<div class="w-labrow"><span>${P.t('dLabLbl')}</span><div class="w-cmp">${[0, 1, 2, 3, 4, 5].map(k => `<button type="button" class="w-chipbtn" data-action="dstage" data-v="${k}" aria-pressed="${W.dstage === k}">${P.esc(dName(k))}</button>`).join('')}</div></div>` +
        `<div class="w-labrow"><span>${P.t('dLabPlay')}</span><div class="w-cmp">${[1, 2, 3, 4, 5].map(k => `<button type="button" class="w-chipbtn" data-action="evoplay" data-v="${k}" id="evo-play-${k}${sfxId}">${icon('sparkle')}${P.esc(dName(k))}</button>`).join('')}` +
        `<button type="button" class="w-chipbtn" data-action="dmove" id="dmove${sfxId}">${icon('chev')}${P.t('dLabMove')}</button></div><small class="a-sub">${P.t('dLabDesc')}</small></div>`;
    }

    /** Evolution moment: a short, skippable sheet (anticipation → one soft bloom → the new form). */
    function openEvo() {
      const P = core();
      if (!W.evo || W.evoOpen || P.S.overlay) return;
      W.evoOpen = true; if (!W.evo.preview) W.dirty = true;
      sfx('sfx.discovery'); sfx('sfx.achievement', { at: reduced() ? 0 : 1.15 });
      P.openOverlay({ type: 'evo' }, null);
    }
    function finishEvo() {
      const P = core();
      const e = W.evo; W.evoOpen = false; W.evo = null; if (!e || e.preview) return;
      W.dstage = e.to; W.justEvolved = true; W.dirty = true;
      if (W.pendingWalk) { P.S.markerFrom = W.pendingWalk[0]; W.pendingWalk = null; }   // now travel in the new form
    }
    function evoHTML() {
      const P = core();
      const e = W.evo || { from: 0, to: 1 }, n = e.preview ? FIRST_AT[e.to] : cleared(), left = nextIn(e.to, n);
      const track = MOVE.map((_, i) => `<li class="${i < e.to ? 'is-past' : i === e.to ? 'is-now' : ''}"${i === e.to ? ' aria-current="step"' : ''}><span aria-hidden="true">${DRAGON.render({ stage: i, size: 34, anim: 'still' })}</span><small>${P.esc(dName(i))}</small></li>`).join('');
      return `<div class="pod-backdrop" data-action="close"></div><section class="pod-sheet w-evo evo-k${e.to}${reduced() ? ' is-static' : ''}" role="dialog" aria-modal="true" aria-labelledby="evo-title" aria-describedby="evo-line"><div class="sheet-grip" aria-hidden="true"></div>` +
        `<div class="evo-stage" aria-hidden="true"><span class="evo-glow"></span><span class="evo-ring"></span>` +
        `<span class="evo-from">${DRAGON.render({ stage: e.from, size: 150, anim: 'still' })}</span>` + (e.to === 3 ? `<span class="evo-halves">${DRAGON.halves(150)}</span>` : '') +
        `<span class="evo-to">${DRAGON.render({ stage: e.to, size: 150, mood: 'happy', anim: 'evo' })}</span><span class="evo-sparks">${'<i></i>'.repeat(10)}</span></div>` +
        `<p class="sheet-kicker evo-kicker">${P.t('evoKicker')} · ${P.esc(dName(e.from))} → ${P.esc(dName(e.to))}</p>` +
        `<h2 id="evo-title" tabindex="-1">${P.t('evoT' + e.to)}</h2><p id="evo-line" class="sheet-text">${P.t('evoL' + e.to)}</p>` +
        `<ol class="evo-track" aria-label="${P.esc(P.t('evoTrack'))}">${track}</ol>` +
        `<p class="evo-next">${left ? P.t(left === 1 ? 'evoNext1' : 'evoNext', left) : P.t('evoFinal')}</p>` +
        `<footer class="sheet-foot"><button type="button" class="btn btn-primary btn-block" data-action="close">${icon('sparkle')}${P.t('evoGo')}</button></footer></section>`;
    }

    /** Movement between lessons follows the growth stage; the winged form flies with the learner on its back. */
    /** Feet on the checkpoint's top face: a disc's face centre sits ~4px above its node, a podium's top tier ~17px. */
    const anchor = (el, i) => { const P = core(); if (el && P.LESSONS[i]) el.style.setProperty('--lift', P.LESSONS[i].kind ? '14px' : '5px'); };
    function walkD(el, from, to, red) {
      const P = core();
      anchor(el, to);
      if (W.evo && !W.evo.preview && !(W.announce.bridge && !W.suppressCine)) {   // grow first, then travel in the new form
        W.pendingWalk = [from, to]; W.walkEndsAt = 0; setTimeout(openEvo, red ? 0 : 450); return;
      }
      if (W.dstage === 5 && !red) {
        const all = cleared() >= P.LESSONS.length;
        if (from === to && all) return flight(el, [N[to], [300, 318], [214, 250], [112, 312], [160, 392], N[to]], 5200);   // victory lap over the town
        if (from !== to) return flight(el, [N[from], N[to]]);
      }
      walk(el, from, to, red);
    }
    function flight(el, pts, fixed) {
      const place = ([x, y]) => { el.style.left = rd(x / MW * 100) + '%'; el.style.top = rd(y / MH * 100) + '%'; };
      const seg = []; let total = 0;
      for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); total += l; }
      const lift = 520, dur = fixed || Math.max(1500, Math.min(3200, total / 120 * 1000)) + lift, tok = ++W.walkTok, t0 = performance.now();
      W.walkEndsAt = t0 + dur + lift;
      el.classList.add('is-walking', 'is-moving', 'is-flying', 'is-setting-off'); setTimeout(() => el.classList.remove('is-setting-off'), 340);
      sfx('cine.air');
      const step = now => {
        if (tok !== W.walkTok || !el.isConnected) return;
        const raw = Math.max(0, (now - t0 - lift * .6) / (dur - lift)), k = Math.min(1, raw), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        let d = e * total, i = 0;
        while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
        const f = seg[i] ? d / seg[i] : 1, p0 = pts[i], p1 = pts[i + 1];
        place([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
        if (Math.abs(p1[0] - p0[0]) > 4) el.classList.toggle('face-left', p1[0] < p0[0]);
        if (k < 1) requestAnimationFrame(step);
        else {
          el.classList.remove('is-flying'); el.classList.add('is-landing');
          setTimeout(() => { el.classList.remove('is-walking', 'is-moving', 'is-landing'); el.classList.add('is-arrived'); setTimeout(() => el.classList.remove('is-arrived'), 1400); arrive(); }, lift);
        }
      };
      requestAnimationFrame(step);
    }
    Object.assign(actions, {
      dstage(el) { const P = core(); W.suppressCine = true; applyDone(FIRST_AT[+el.dataset.v]); P.rerender(); refocus(`[data-action="dstage"][data-v="${el.dataset.v}"]`); },
      evoplay(el) { const k = +el.dataset.v; if (W.evoOpen) return; W.evo = { from: k - 1, to: k, preview: true }; openEvo(); },
      dmove() {
        const P = core();
        const m = document.querySelector('.w-world .pod-marker'); if (!m) return;
        const cur = P.currentIdx(), all = cleared() >= P.LESSONS.length, from = all ? cur : Math.max(0, cur - 1);
        if (from === cur && !all) return;
        m.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
        setTimeout(() => walkD(m, from, cur, reduced()), reduced() ? 0 : 450);
      }
    });

    return { syncDragon, applyDone, growLine, dragonLab, openEvo, finishEvo, evoHTML, anchor, walkD };
  }

  PODBOOK.define('features/companion-growth', { stageOf, nextIn, create });
})();
