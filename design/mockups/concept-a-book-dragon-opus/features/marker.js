/*
 * POD Design Lab · Opus prototype · the learner's marker on the map: the avatar with Podi in its current form (the egg
 * stages are carried by the learner, from the hatchling on Podi walks beside, the winged form is ridden), Podi's small
 * companion cue (from life.js), and the walk along the road and across the bridge from one lesson to the next.
 * The winged form's flight is in features/companion-growth.js (walkD), which uses this walk otherwise.
 * Moved verbatim from book.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * `const P = core();` line.
 *
 *   podiCue(k), podiMood(k)    Podi's cue icon and mood for a life.js companion state (pure; the hello card uses them)
 *   create({ core, W, gearCond, sfx, arrive }) → { marker, walk }
 *     core       () => the shared core handle (null before the first render)
 *     W          world state: avatar, style, Podi's stage (dstage), life.podi, walk token and end time
 *     gearCond   weather outfit for the avatar; sfx: sound effects (footsteps, wood on the bridge)
 *     arrive     what runs when the marker reaches the lesson
 *     marker()                 the marker markup (POD.register marker)
 *     walk(el, from, to, red)  walk the marker element between two lessons (instant with reduced motion)
 *
 * Module: PODBOOK.define('features/marker', { podiCue, podiMood, create })
 */
(function () {
  'use strict';

  const { MW, MH, ROUTE, RIDX } = PODBOOK.require('config/world-map');
  const { MOVE } = PODBOOK.require('config/evolution');
  const { rd } = PODBOOK.require('art/draw-kit');
  const { icon } = PODBOOK.require('ui/icons');

  /** Podi's contextual companion cue (life.js → podi): a small vector sign next to Podi. Cosmetic only. */
  const PODI_CUE = { yawn: 'zz', snowplay: 'snow', sunny: 'sun', leaf: 'leaf', bloom: 'flower' };
  const podiCue = k => (PODI_CUE[k] ? `<i class="w-pcue is-${k}" aria-hidden="true">${icon(PODI_CUE[k])}</i>` : '');
  const podiMood = k => (k === 'sunny' ? 'happy' : undefined);

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, gearCond, sfx, arrive }) {
    /** Dragon: egg stages are carried by the learner; from the hatchling on Podi walks beside; the winged form is ridden. */
    const DSIZE = [0, 0, 0, 34, 48, 58];
    function marker() {
      const P = core();
      const k = W.life.podi, s = W.dstage;
      const av = AVATAR.render(W.avatar, { style: W.style, size: 34, weather: gearCond() });
      const held = s <= 2 ? `<span class="w-carry">${DRAGON.render({ stage: s, size: s ? 21 : 13, tight: true, anim: 'carry' })}</span>` : '';
      const pal = s >= 3 ? `<span class="w-podi pc-${k}">${P.podi({ size: DSIZE[s], medal: P.S.tier, mood: podiMood(k) })}${podiCue(k)}</span>` : '';
      const rider = s === 5 ? DRAGON.ride(AVATAR.render(W.avatar, { style: W.style, size: 26, anim: 'still' })) : '';
      return `<span class="marker-shadow w-mshadow"></span><span class="w-duo ds-${s} mv-${MOVE[s]}">${pal}<span class="w-av">${av}${held}</span></span>${rider}`;
    }

    /** Walk avatar + Podi along the road (and across the bridge) from one lesson to the next. */
    function walk(el, from, to, red) {
      const a = RIDX[from], b = RIDX[to];
      let pts = ROUTE.slice(Math.min(a, b), Math.max(a, b) + 1); if (a > b) pts = pts.reverse();
      const place = ([x, y]) => { el.style.left = rd(x / MW * 100) + '%'; el.style.top = rd(y / MH * 100) + '%'; };
      if (red || pts.length < 2) { place(pts[pts.length - 1]); W.walkEndsAt = 0; return; }
      const seg = []; let total = 0;
      for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); total += l; }
      const dur = Math.max(1000, Math.min(3400, total / 105 * 1000)), tok = ++W.walkTok, t0 = performance.now();
      W.walkEndsAt = t0 + dur;
      el.classList.add('is-walking', 'is-moving', 'is-setting-off'); setTimeout(() => el.classList.remove('is-setting-off'), 340);
      let lastStep = 0;
      const step = now => {
        if (tok !== W.walkTok || !el.isConnected) return;
        const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        let d = e * total, i = 0;
        while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
        const f = seg[i] ? d / seg[i] : 1, p0 = pts[i], p1 = pts[i + 1];
        place([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
        if (Math.abs(p1[0] - p0[0]) > 4) el.classList.toggle('face-left', p1[0] < p0[0]);
        el.classList.toggle('on-bridge', p0[0] === 200 && p1[0] === 200);
        if (k < .96 && now - lastStep > 330) { lastStep = now; sfx('sfx.step', { wood: p0[0] === 200 && p1[0] === 200 }); }
        if (k < 1) requestAnimationFrame(step);
        else { el.classList.remove('is-walking', 'is-moving', 'on-bridge'); el.classList.add('is-arrived'); setTimeout(() => el.classList.remove('is-arrived'), 1400); arrive(); }
      };
      requestAnimationFrame(step);
    }

    return { marker, walk };
  }

  PODBOOK.define('features/marker', { podiCue, podiMood, create });
})();
