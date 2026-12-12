/*
 * POD Design Lab · Opus prototype · roleplay engine (Phase 5 "Beszélgetés Podival" / "Conversații cu Podi") · the director: the action vocabulary.
 * Scenario choreography is written in these actions (D.say, D.walk, D.reach, D.grab, D.place, D.cam, D.nod, …).
 * Every action is cancellable: a director belongs to one run (RUN.tok), and an action of a superseded run throws
 * CANCEL, so an exit or a new answer stops the old choreography at its next step.
 *
 *   create({ ui, playCue, playVoice }) → { RUN, director }
 *     ui                   () => the roleplay UI (created after the director; D.say shows its bubble there)
 *     playCue, playVoice   scene sound cues and recorded voice lines (rp-engine.js, audio section)
 *     RUN                  { tok, fast }: the current run; director() a new director for it (also RP.director)
 * Moved verbatim from roleplay/rp-engine.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * `const UI = ui();` line.
 *
 * Module: PODBOOK.define('roleplay/director', { create })
 */
(function () {
  'use strict';

  const { RP, CANCEL, M, clamp, rd, clock, tw, sleep } = PODBOOK.require('roleplay/kernel');
  const { SC, anchor } = PODBOOK.require('roleplay/scene');

  /**
   * @param {object} deps  see the header
   */
  function create({ ui, playCue, playVoice }) {
    const RUN = { tok: 0 };
    function director() {
      const tok = RUN.tok; let dead = false;
      const live = () => { if (dead || tok !== RUN.tok) throw CANCEL; };
      const rig = w => SC.rigs[w];
      const T = (k) => Math.round(k * (RUN.fast ? .55 : 1));
      const D = {
        tok, live, kill: () => { dead = true; },
        /** Quicker timings for the rest of this run (replays, repeated answers). */
        fast: v => { if (tok === RUN.tok) RUN.fast = !!v; },
        isFast: () => !!RUN.fast, instant: () => clock.instant,
        async wait(ms) { live(); await sleep(T(ms)); live(); },
        async all(...ps) { live(); await Promise.all(ps); live(); },
        sfx(id, o) { if (tok === RUN.tok) playCue(id, o); },
        /** Key a pose: { root: {x,y,face,...}, bones: { id: {r, tx, ty, sx, sy} } }. */
        async pose(w, p, d = 320, ease = 'io') {
          live(); const R = rig(w); if (!R) return;
          const ps = [];
          if (p.root) ps.push(tw(R.root, p.root, T(d), ease));
          if (p.bones) Object.entries(p.bones).forEach(([id, ch]) => { const b = R.by[id]; if (b) ps.push(tw(b.ch, ch, T(d), ease)); });
          await Promise.all(ps); live();
        },
        /** Rest pose for all bones (keeps root). */
        async rest(w, d = 320, keep = []) {
          const R = rig(w); if (!R) return;
          const bones = {}; R.bones.forEach(b => { if (!keep.includes(b.id)) bones[b.id] = { r: 0, tx: 0, ty: 0, sx: 1, sy: 1 }; });
          await D.pose(w, { bones }, d);
        },
        face(w, name) {
          const R = rig(w); if (!R) return; const F = (R.def.faces || {})[name]; if (!F) return;
          R.setFace(F); if (F.tail != null) R.proc.tail = F.tail;
        },
        look(w, target) {
          const R = rig(w); if (!R) return;
          if (!target) { R.proc.lookTo = [0, 0]; return; }
          const H = R.W[R.def.head], hp = M.ap(H, R.def.eyeAt[0], R.def.eyeAt[1]);
          const t = typeof target === 'string' && SC.rigs[target] ? (() => { const o = SC.rigs[target]; return M.ap(o.W[o.def.head], o.def.eyeAt[0], o.def.eyeAt[1]); })() : anchor(target);
          // into head-local direction (accounts for facing)
          const inv = M.inv(H), a = M.ap(inv, t[0], t[1]), b = M.ap(inv, hp[0], hp[1]);
          const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1;
          R.proc.lookTo = [rd(dx / d * R.def.lookR[0]), rd(dy / d * R.def.lookR[1])];
        },
        /** Speak: text appears at once (never waits for the mouth), mouth moves for a stylised duration. */
        async say(w, line, o = {}) {
          const UI = ui();
          live(); const R = rig(w), txt = line.ro || '';
          const dur = clamp(txt.length * 48, 650, 2600);
          if (R && !clock.instant) { R.proc.talk = 1; R.proc.talkEnd = clock.now + T(dur); R.proc.mouthIdx = 0; }
          UI.bubble(w, line, o);
          if (line.voice) playVoice(line.voice);
          await D.wait(o.beat != null ? o.beat : Math.min(dur, 900));
        },
        hush(w) { const R = rig(w); if (R) { R.proc.talk = 0; R.el.setAttribute('data-mouth', R.state.mouth); } },
        hand(w, hand, v) { const R = rig(w); if (R) R.setHand(hand, v); },
        async turn(w, face, d = 240) {
          live(); const R = rig(w); if (!R || R.root.face === face) return;
          await tw(R.root, { sx: .1 }, T(d * .5), 'in'); live();
          R.root.face = face; await tw(R.root, { sx: 1 }, T(d * .5), 'out'); live();
        },
        /** Walk the root to x (and optional depth y / scale s). */
        async walk(w, x, o = {}) {
          live(); const R = rig(w); if (!R) return;
          const dist = Math.hypot(x - R.root.x, (o.y != null ? o.y - R.root.y : 0));
          if (dist < .5) return;
          const face = x < R.root.x ? -1 : 1;
          if (o.face !== false && R.root.face !== face) await D.turn(w, face, 180);
          R.proc.walk = 1; R.proc.walkSpeed = o.speed || 1;
          const d = o.d || clamp(dist * 14, 420, 2600);
          const step = () => D.sfx('step', { who: w });   // footfalls follow the drawn walk cycle (any speed; none when calm)
          R.onStep = step;
          try { await tw(R.root, Object.assign({ x }, o.y != null ? { y: o.y } : {}, o.s != null ? { s: o.s } : {}), T(d), o.ease || 'soft'); }
          finally { if (R.onStep === step) R.onStep = null; R.proc.walk = 0; }
          live();
        },
        /** IK reach to a world point / anchor / prop (optionally with a body pose blended in). */
        async reach(w, hand, target, d = 360, o = {}) {
          live(); const R = rig(w); if (!R) return;
          const T0 = anchor(target), P = Object.assign({ bones: {} }, o.pose || {});
          if (o.pose && o.pose.bones) Object.assign(P.bones, o.pose.bones);
          const over = { root: P.root, bones: P.bones };
          const sol = R.ik(hand, [T0[0] + (o.dx || 0), T0[1] + (o.dy || 0)], over, o.bend == null ? 1 : o.bend);
          const [u, f, h] = R.def.arms[hand];
          P.bones[u] = Object.assign({}, P.bones[u] || {}, { r: sol[u] });
          P.bones[f] = Object.assign({}, P.bones[f] || {}, { r: sol[f] });
          // level: the wrist cancels the chain rotation so a held plate / tray / wrap stays level (plus an optional tilt)
          if (o.level) {
            let lean = 0, b = R.by[u].parent; while (b) { const bb = R.by[b]; lean += (P.bones[b] && P.bones[b].r != null ? P.bones[b].r : bb.ch.r); b = bb.parent; }
            P.bones[h] = { r: -(lean + sol[u] + sol[f]) + (o.wrist || 0) };
          } else if (o.wrist != null) P.bones[h] = { r: o.wrist };
          if (o.hand) R.setHand(hand, o.hand);
          await D.pose(w, P, d, o.ease || 'io');
        },
        /** Arm back to its rest pose. */
        async relax(w, hand, d = 320, handShape = 'rest') {
          const R = rig(w); if (!R) return; const [u, f, h] = R.def.arms[hand];
          if (!R.held[hand]) R.setHand(hand, handShape);
          await D.pose(w, { bones: { [u]: { r: 0 }, [f]: { r: 0 }, [h]: { r: 0 } } }, d);
        },
        /** Reach a prop, close the hand around it and attach it. */
        async grab(w, hand, id, d = 380, o = {}) {
          live(); const p = SC.props[id], R = rig(w); if (!p || !R) return;
          if (!p.visible) p.show(true);
          await D.reach(w, hand, id, d, Object.assign({ hand: 'open' }, o)); live();
          R.setHand(hand, o.grip || 'grip'); p.attach(R, hand, o.layer);
          if (o.ease !== false) await tw(p.L, { x: o.gx || 0, y: o.gy || 0, r: o.gr != null ? o.gr : p.L.r }, T(120), 'out');
          D.sfx(o.cue || 'pick');
        },
        /** Carry the held prop to a target (anchor / point) and release it there. */
        async place(w, hand, target, d = 420, o = {}) {
          live(); const R = rig(w), p = R && R.held[hand]; if (!p) return;
          await D.reach(w, hand, target, d, o); live();
          p.detach(o.layer || 'counter'); R.setHand(hand, 'open');
          if (o.snap) { const a = anchor(o.snap === true ? target : o.snap); await tw(p.L, { x: a[0], y: a[1], r: o.r || 0 }, T(140), 'out'); }
          D.sfx(o.cue || 'place');
        },
        /** Put a held prop back to its home spot (and hide it if it came from a container). */
        async putBack(w, hand, id, d = 380, o = {}) {
          const p = SC.props[id]; if (!p || !p.home) return;
          await D.place(w, hand, [p.home.x, p.home.y], d, { cue: o.cue || 'place', layer: p.homeLayer, level: true });
          await tw(p.L, { x: p.home.x, y: p.home.y, r: p.home.r || 0, s: p.home.s || 1 }, T(120), 'out');
          if (p.home.hidden) p.show(false);
        },
        spawn(id, at, o = {}) { const p = SC.props[id]; if (!p) return; const a = anchor(at); p.at(a[0], a[1], o.r || 0, o.s || 1); p.show(true); if (o.layer) SC.layer(p, o.layer); return p; },
        hide(id) { const p = SC.props[id]; if (p) p.show(false); },
        /** Toggle a named part inside a prop (wrap fillings, terminal screen, ...). */
        part(id, part, on = true, pop = true) {
          const p = SC.props[id]; if (!p) return;
          const el = p.el.querySelector(`[data-part="${part}"]`); if (!el) return;
          el.style.display = on ? '' : 'none';
          if (on && pop && !clock.instant && el.animate) el.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .65 }, { transform: 'scale(1)' }], { duration: 320 / (RUN.fast ? 1.6 : 1), easing: 'ease-out' });
        },
        async cam(focus, d = 700) {
          live(); const f = typeof focus === 'string' ? (SC.env && SC.env.cams || {})[focus] || (SC.def.cams || {})[focus] || { x: 220, y: 150, z: 1 } : focus;
          await tw(SC.camS, { x: f.x, y: f.y, z: f.z }, T(d), 'io'); live();
        },
        /** Animated scene values read by the scenario's ambient layer (door hinge, sauce stream, glow ...). */
        async val(name, to, d = 300, ease = 'io') { live(); if (SC.vals[name] == null) SC.vals[name] = 0; await tw(SC.vals, { [name]: to }, T(d), ease); live(); },
        setv(name, v) { SC.vals[name] = v; },
        /** Slide / lift a free (world) prop. */
        async move(id, to, d = 400, ease = 'io') {
          live(); const p = SC.props[id]; if (!p) return; if (p.par) p.detach();
          const a = Array.isArray(to) ? { x: to[0], y: to[1] } : typeof to === 'string' ? (() => { const q = anchor(to); return { x: q[0], y: q[1] }; })() : to;
          await tw(p.L, a, T(d), ease); live();
        },
        /** Tween the local placement of a held prop (inside the hand). */
        async inHand(id, to, d = 200, ease = 'out') { live(); const p = SC.props[id]; if (p) await tw(p.L, to, T(d), ease); live(); },
        /** Shared gesture library (rig-agnostic where possible; rigs may provide their own via def.gestures). */
        async nod(w, n = 2) { const R = rig(w); if (!R) return; const h = R.def.head; for (let i = 0; i < n; i++) { await D.pose(w, { bones: { [h]: { r: 9, ty: 1.5 } } }, 150, 'out'); await D.pose(w, { bones: { [h]: { r: -1, ty: 0 } } }, 170, 'io'); } await D.pose(w, { bones: { [h]: { r: 0 } } }, 140); },
        async shake(w, n = 2) { const R = rig(w); if (!R) return; const h = R.def.head; for (let i = 0; i < n; i++) { await D.pose(w, { bones: { [h]: { r: -7, tx: -1.5 } } }, 150); await D.pose(w, { bones: { [h]: { r: 7, tx: 1.5 } } }, 170); } await D.pose(w, { bones: { [h]: { r: 0, tx: 0 } } }, 150); },
        async tilt(w, a = 10, d = 260) { const R = rig(w); if (R) await D.pose(w, { bones: { [R.def.head]: { r: a } } }, d, 'out'); },
        async hop(w, h = 7) { const R = rig(w); if (!R) return; const y = R.root.y; await tw(R.root, { sy: .9 }, T(90), 'out'); await Promise.all([tw(R.root, { y: y - h, sy: 1.06 }, T(170), 'out')]); await tw(R.root, { y, sy: .94 }, T(150), 'in'); await tw(R.root, { sy: 1 }, T(140), 'back'); live(); },
        async jolt(w) { const R = rig(w); if (!R) return; await tw(R.root, { sy: 1.07 }, T(90), 'out'); await tw(R.root, { sy: 1 }, T(260), 'back'); live(); },
        flutter(w, k = 1, ms = 900) { const R = rig(w); if (!R || clock.instant) return; R.proc.flutter = k; const t0 = clock.now; const end = () => { if (clock.now - t0 >= ms * .98) R.proc.flutter = 0; }; sleep(T(ms)).then(end); },
        async gesture(w, name, ...a) { const R = rig(w), g = R && R.def.gestures && R.def.gestures[name]; if (g) await g(D, R, ...a); },
        fx: {},
        rig, prop: id => SC.props[id], anchor
      };
      return D;
    }
    RP.director = director;

    return { RUN, director };
  }

  PODBOOK.define('roleplay/director', { create });
})();
