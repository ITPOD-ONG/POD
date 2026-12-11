/*
 * POD Design Lab · Opus variant · Phase 5 · Roleplay engine ("Beszélgetés Podival" / "Conversații cu Podi").
 * Disposable design prototype, not production code. Variant-local: shared files and other variants are untouched.
 *
 * Layers (all inside window.PODRP):
 *   clock + tweens      one rAF loop, a scene clock that can run faster (tap to hurry) or instantly (calm / reduced)
 *   Rig                 layered SVG character: bones with pivots, forward kinematics, two-bone IK for arms,
 *                       procedural breathing / blinking / tail / walk cycle / speech mouth on top of keyed poses
 *   props               every movable object has a parent (the world or a hand) and a local transform, so a held
 *                       object follows the hand exactly and is handed over without jumping
 *   director (D)        the cancellable action vocabulary scenario choreography is written in
 *   controller          explicit state machine: select → loading → intro → podiSpeaking → awaiting → learnerSpeaking →
 *                       evaluating → reacting → feedback → retry | advancing → … → completing → completed → exiting
 *   UI                  hub (scenario selection), scene chrome, bubbles, answers, hints, progress, completion, exit confirm
 * Answer evaluation is pure (stable option ids) and runs before any animation; a broken or missing animation can
 * never block the learner (each reaction runs under a guard and the scene is re-synced from the order state).
 * Roleplay progress lives under its own versioned key; map progress, XP and the bridge are never read or written.
 */
(function () {
  'use strict';
  const RP = window.PODRP = window.PODRP || {};
  const STORE_KEY = 'pod.design-lab.book-dragon.roleplay.v1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rd = (n, k = 100) => Math.round(n * k) / k;
  const CANCEL = { cancelled: true };

  /* ================================================================== 2D affine matrices [a b c d e f] */
  const M = {
    I: () => [1, 0, 0, 1, 0, 0],
    mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
    t: (x, y) => [1, 0, 0, 1, x, y],
    r: deg => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
    s: (x, y = x) => [x, 0, 0, y, 0, 0],
    inv: m => { const det = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]; },
    ap: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
    str: m => `matrix(${m.map(v => Math.round(v * 1000) / 1000).join(' ')})`,
    /** x, y, rotation (deg) and uniform-ish scale of a matrix (enough for props). */
    dec: m => ({ x: m[4], y: m[5], r: Math.atan2(m[1], m[0]) * 180 / Math.PI, s: Math.hypot(m[0], m[1]), fx: Math.sign(m[0] * m[3] - m[1] * m[2]) || 1 })
  };
  RP.M = M;

  /* ================================================================== clock, tweens, easing */
  const EASE = {
    linear: k => k,
    io: k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: k => 1 - Math.pow(1 - k, 3),
    in: k => k * k * k,
    back: k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    soft: k => 1 - Math.pow(1 - k, 2),
    spring: k => 1 - Math.exp(-6.5 * k) * Math.cos(11 * k)
  };
  RP.EASE = EASE;
  const clock = { now: 0, speed: 1, test: 1, instant: false, last: 0, raf: 0, running: false, tickers: new Set() };   // test: review-only time multiplier (debug.speed)
  const tweens = new Map();   // key: obj + prop -> tween
  const timers = new Set();
  let objId = 0;
  const oid = o => o.__rpid || (Object.defineProperty(o, '__rpid', { value: ++objId }), o.__rpid);
  function loop(ts) {
    clock.raf = 0;
    if (!clock.running) return;
    const dt = Math.min(64, clock.last ? ts - clock.last : 16);
    clock.last = ts; clock.now += dt * clock.speed * clock.test;
    tweens.forEach((tw, k) => {
      const kk = clamp((clock.now - tw.t0) / tw.d, 0, 1), e = tw.ease(kk);
      tw.obj[tw.p] = tw.from + (tw.to - tw.from) * e;
      if (kk >= 1) { tweens.delete(k); tw.res(); }
    });
    timers.forEach(tm => { if (clock.now >= tm.at) { timers.delete(tm); tm.res(); } });
    clock.tickers.forEach(fn => { try { fn(clock.now, dt * clock.speed); } catch (e) { /* a decorative ticker must never stop the scene */ } });
    clock.raf = requestAnimationFrame(loop);
  }
  function startClock() { if (clock.running) return; clock.running = true; clock.last = 0; clock.raf = requestAnimationFrame(loop); }
  function stopClock() { clock.running = false; if (clock.raf) cancelAnimationFrame(clock.raf); clock.raf = 0; clock.last = 0; }
  function killAll() { tweens.forEach(tw => tw.res()); tweens.clear(); timers.forEach(tm => tm.res()); timers.clear(); }
  /** Tween numeric props of obj. Last writer wins per (obj, prop). Instant mode applies the end values at once. */
  function tw(obj, to, d = 300, ease = 'io') {
    const fn = typeof ease === 'function' ? ease : EASE[ease] || EASE.io;
    const ps = Object.keys(to).map(p => {
      const key = oid(obj) + ':' + p, old = tweens.get(key);
      if (old) { tweens.delete(key); old.res(); }
      if (clock.instant || d <= 0 || !clock.running) { obj[p] = to[p]; return Promise.resolve(); }
      return new Promise(res => tweens.set(key, { obj, p, from: obj[p], to: to[p], t0: clock.now, d, ease: fn, res }));
    });
    return Promise.all(ps);
  }
  function sleep(ms) { if (clock.instant || ms <= 0 || !clock.running) return Promise.resolve(); return new Promise(res => timers.add({ at: clock.now + ms, res })); }

  /* ================================================================== Rig */
  /**
   * def: { bones: [{ id, parent, p: [x, y] }], arms: { near: [upper, fore, hand], far: [...] }, grip: { near: [x, y], far: [x, y] },
   *        head: boneId, body: boneId, faceSel }  — art is drawn in rig-local rest coordinates (facing right, feet at 0,0).
   * Root channels: x, y, s (depth scale), face (+1 right / -1 left), sy (squash).
   */
  class Rig {
    constructor(el, def, o = {}) {
      this.el = el; this.def = def; this.name = o.name;
      this.root = { x: o.x || 0, y: o.y || 0, s: o.s || 1, face: o.face || 1, sy: 1, sx: 1, flip: 1 };
      this.bones = def.bones.map(b => ({ id: b.id, parent: b.parent || null, p: b.p, ch: { r: 0, tx: 0, ty: 0, sx: 1, sy: 1 }, add: { r: 0, tx: 0, ty: 0 }, el: el.querySelector(`[data-b="${b.id}"]`), W: M.I() }));
      this.by = {}; this.bones.forEach(b => { this.by[b.id] = b; });
      this.held = { near: null, far: null };
      this.proc = { breath: 1, sway: 1, tail: .6, walk: 0, walkPh: 0, flutter: 0, talk: 0, blinkAt: 1800 + Math.random() * 2000, blinking: 0, look: [0, 0], lookTo: [0, 0] };
      this.state = { eyes: 'open', brows: 'neutral', mouth: 'smile', blush: .4, hand: { near: 'rest', far: 'rest' } };
      this.faceEl = el;
      this.gaze = el.querySelector('[data-gaze]');
      this.setFace({}); this.setHand('near', 'rest'); this.setHand('far', 'rest');
      this.apply();
    }
    rootM(over) {
      const r = Object.assign({}, this.root, over || {});
      return M.mul(M.t(r.x, r.y), M.s(r.s * r.face * r.sx * r.flip, r.s * r.sy));
    }
    boneLocal(b, ch) {
      const [px, py] = b.p, c = ch || b.ch, a = b.add;
      return M.mul(M.mul(M.mul(M.t(px + c.tx + a.tx, py + c.ty + a.ty), M.r(c.r + a.r)), M.s(c.sx, c.sy)), M.t(-px, -py));
    }
    /** Forward kinematics. over: { root: {...}, bones: { id: {r,...} } } evaluates a hypothetical pose without applying it. */
    fk(over) {
      const out = {}, R = this.rootM(over && over.root);
      for (const b of this.bones) {
        const ch = over && over.bones && over.bones[b.id] ? Object.assign({}, b.ch, over.bones[b.id]) : b.ch;
        const L = this.boneLocal(b, ch);
        out[b.id] = M.mul(b.parent ? out[b.parent] : R, L);
      }
      out.__root = R;
      return out;
    }
    apply() {
      const W = this.fk();
      for (const b of this.bones) { b.W = W[b.id]; if (b.el) b.el.setAttribute('transform', M.str(b.W)); }
      this.W = W;
      ['near', 'far'].forEach(h => { const p = this.held[h]; if (p) p.sync(); });
    }
    /** World position of the grip point of a hand (near / far). */
    gripW(hand, W = this.W) { const g = this.def.grip[hand], b = this.def.arms[hand][2]; return M.ap(W[b], g[0], g[1]); }
    gripM(hand, W = this.W) { const g = this.def.grip[hand], b = this.def.arms[hand][2]; return M.mul(W[b], M.t(g[0], g[1])); }
    /** Point in rig-local rest coordinates → world. */
    toWorld(boneId, x, y) { return M.ap(this.W[boneId], x, y); }
    /**
     * Two-bone IK: rotations for [upper, fore] so the grip point reaches world point T. Solved in the rest frame of the
     * upper arm's parent (so leaning, mirroring and depth scale are all accounted for). bend: +1 elbow down/back.
     */
    ik(hand, T, over, bend = 1) {
      const [u, f, h] = this.def.arms[hand], U = this.by[u], F = this.by[f], H = this.by[h];
      const W = this.fk(over), PW = U.parent ? W[U.parent] : W.__root;
      const [tx, ty] = M.ap(M.inv(PW), T[0], T[1]);
      const S = U.p, E = F.p, G = this.def.grip[hand];
      const L1 = Math.hypot(E[0] - S[0], E[1] - S[1]), L2 = Math.hypot(G[0] - E[0], G[1] - E[1]);
      let dx = tx - S[0], dy = ty - S[1], d = Math.hypot(dx, dy);
      const dd = clamp(d, Math.abs(L1 - L2) + .5, L1 + L2 - .3);
      const th = Math.atan2(dy, dx);
      const a1 = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
      const a2 = Math.acos(clamp((L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2), -1, 1));
      // choose the elbow side: in the local frame +y is down; the rig faces +x, so "elbow down / behind" is the + side
      const pick = sg => { const p1 = th + sg * a1; return { p1, p2: p1 - sg * (Math.PI - a2), ey: S[1] + L1 * Math.sin(p1) }; };
      let A = pick(1), B = pick(-1);
      const sol = (bend >= 0 ? (A.ey >= B.ey ? A : B) : (A.ey < B.ey ? A : B));
      const r1 = Math.atan2(E[1] - S[1], E[0] - S[0]), r2 = Math.atan2(G[1] - E[1], G[0] - E[0]);
      const deg = x => x * 180 / Math.PI, norm = x => { while (x > 180) x -= 360; while (x < -180) x += 360; return x; };
      return { [u]: norm(deg(sol.p1 - r1)), [f]: norm(deg((sol.p2 - sol.p1) - (r2 - r1))), reach: d <= L1 + L2 };
    }
    setFace(o) {
      Object.assign(this.state, o);
      const el = this.el, s = this.state;
      el.setAttribute('data-eyes', this.proc.blinking ? 'closed' : s.eyes);
      el.setAttribute('data-brows', s.brows); el.setAttribute('data-mouth', s.mouth);
      el.style.setProperty('--blush', s.blush);
    }
    setHand(hand, v) { this.state.hand[hand] = v; this.el.setAttribute('data-hand-' + hand, v); }
    /** Procedural layers (additive, zero when reduced). */
    tick(t, dt, calm) {
      const P = this.proc, B = this.by;
      for (const b of this.bones) { b.add.r = 0; b.add.tx = 0; b.add.ty = 0; }
      if (!calm) {
        const body = B[this.def.body], head = B[this.def.head];
        const br = Math.sin(t / 3200 * Math.PI * 2) * P.breath;
        if (body) { body.add.ty += br * .9; body.add.r += Math.sin(t / 4100 * Math.PI * 2) * .6 * P.sway; }
        if (head) { head.add.r += Math.sin(t / 3700 * Math.PI * 2 + 1) * .9 * P.sway; head.add.ty += br * .5; }
        if (this.def.tail) this.def.tail.forEach((id, i) => { const b = B[id]; if (b) b.add.r += Math.sin(t / (1400 - P.tail * 420) + i * .9) * (3 + i * 3) * P.tail; });
        if (this.def.wings && P.flutter > 0) this.def.wings.forEach((id, i) => { const b = B[id]; if (b) b.add.r += Math.sin(t / 42 + i * 1.7) * 14 * P.flutter; });
        if (P.walk > 0 && this.def.legs) {
          const f0 = Math.floor(P.walkPh / Math.PI - .5);
          P.walkPh += dt * .0105 * (P.walkSpeed || 1);
          if (this.onStep && Math.floor(P.walkPh / Math.PI - .5) !== f0) this.onStep();   // a foot lands: legs at full stride
          const s = Math.sin(P.walkPh), c = Math.cos(P.walkPh), k = P.walk;
          const [ln, lf, kn, kf] = this.def.legs;
          if (B[ln]) B[ln].add.r += s * 22 * k; if (B[lf]) B[lf].add.r -= s * 22 * k;
          if (B[kn]) B[kn].add.r += Math.max(0, -c) * 28 * k; if (B[kf]) B[kf].add.r += Math.max(0, c) * 28 * k;
          if (body) body.add.ty -= Math.abs(c) * 2.6 * k;
          if (this.def.swing) this.def.swing.forEach(([id, sg]) => { const b = B[id]; if (b && !this.held[id === this.def.arms.near[0] ? 'near' : 'far']) b.add.r += -s * 16 * k * sg; });
        }
        // blink
        if (t >= P.blinkAt && !P.blinking && this.state.eyes !== 'happy' && this.state.eyes !== 'closed') { P.blinking = 1; P.blinkEnd = t + 120; this.setFace({}); }
        if (P.blinking && t >= P.blinkEnd) { P.blinking = 0; P.blinkAt = t + 1900 + Math.random() * 3200; this.setFace({}); }
        // speech mouth: stylised shapes while talking (no lip-sync claim)
        if (P.talk > 0) {
          if (!P.mouthAt || t >= P.mouthAt) {
            const seq = this.def.talkShapes || ['talkA', 'talkO', 'talkE', 'smile'];
            P.mouthIdx = (P.mouthIdx + 1 + Math.floor(Math.random() * 2)) % seq.length || 0;
            this.el.setAttribute('data-mouth', seq[P.mouthIdx]); P.mouthAt = t + 85 + Math.random() * 70;
          }
          if (t >= P.talkEnd) { P.talk = 0; P.mouthAt = 0; this.el.setAttribute('data-mouth', this.state.mouth); }
        }
      }
      // gaze easing
      P.look[0] += (P.lookTo[0] - P.look[0]) * (calm ? 1 : Math.min(1, dt * .012));
      P.look[1] += (P.lookTo[1] - P.look[1]) * (calm ? 1 : Math.min(1, dt * .012));
      if (this.gaze) this.gaze.setAttribute('transform', `translate(${rd(P.look[0])} ${rd(P.look[1])})`);
      this.apply();
    }
  }
  RP.Rig = Rig;

  /* ================================================================== props */
  /** Rotation / scale / translation of a matrix whose x axis may be mirrored (read from the y column, which never flips). */
  const decK = m => ({ x: m[4], y: m[5], r: Math.atan2(-m[2], m[3]) * 180 / Math.PI, s: Math.hypot(m[2], m[3]) });
  class Prop {
    constructor(scene, id, el) { this.scene = scene; this.id = id; this.el = el; this.par = null; this.L = { x: 0, y: 0, r: 0, s: 1 }; this.home = null; this.visible = el.style.display !== 'none'; this.last = ''; }
    /**
     * World matrix. A held prop follows the hand (its offset mirrors with a character that faces left, so a tray is
     * still carried in front), but its own artwork is flipped back so text and the card never read mirrored.
     */
    M() {
      const L = this.L;
      if (!this.par) return M.mul(M.mul(M.t(L.x, L.y), M.r(L.r)), M.s(L.s));
      const G = this.par.rig.gripM(this.par.hand), fx = Math.sign(G[0] * G[3] - G[1] * G[2]) || 1;
      return M.mul(G, M.mul(M.mul(M.t(L.x, L.y), M.r(L.r)), M.s(L.s * fx, L.s)));
    }
    sync() { const s = M.str(this.M()); if (s !== this.last) { this.last = s; this.el.setAttribute('transform', s); } }
    show(v = true) { this.visible = v; this.el.style.display = v ? '' : 'none'; }
    /** Attach to a hand keeping the current world placement (then ease into the grip pose). */
    attach(rig, hand, layer) {
      const Wm = this.M(), G = rig.gripM(hand), d = decK(M.mul(M.inv(G), Wm));
      this.par = { rig, hand }; rig.held[hand] = this;
      Object.assign(this.L, { x: d.x, y: d.y, r: d.r, s: d.s });
      this.scene.layer(this, layer || (rig.name + '-' + hand));
      this.sync();
    }
    /** Release into the world at the current place. */
    detach(layer = 'counter') {
      const d = decK(this.M());
      if (this.par) this.par.rig.held[this.par.hand] = null;
      this.par = null; Object.assign(this.L, { x: d.x, y: d.y, r: d.r, s: d.s });
      this.scene.layer(this, layer); this.sync();
    }
    at(x, y, r = 0, s = 1) { if (this.par) this.detach(); Object.assign(this.L, { x, y, r, s }); this.sync(); return this; }
  }

  /* ================================================================== scene runtime */
  const SC = { root: null, svg: null, cam: null, rigs: {}, props: {}, anchors: {}, layers: {}, def: null, camS: { x: 220, y: 150, z: 1 }, vals: {} };
  RP.SC = SC;
  function mountScene(svg, def, env) {
    SC.svg = svg; SC.def = def; SC.env = env; SC.vals = {};
    SC.cam = svg.querySelector('[data-cam]');
    SC.layers = {};
    svg.querySelectorAll('[data-layer]').forEach(g => { SC.layers[g.dataset.layer] = g; });
    SC.rigs = {};
    Object.entries(env.rigs).forEach(([name, r]) => {
      const el = svg.querySelector(`[data-rig="${name}"]`);
      SC.rigs[name] = new Rig(el, r.def, Object.assign({ name }, r.at));
    });
    SC.props = {};
    svg.querySelectorAll('[data-prop]').forEach(el => { const p = new Prop(SC, el.dataset.prop, el); p.homeLayer = (el.parentNode && el.parentNode.dataset && el.parentNode.dataset.layer) || 'counter'; SC.props[p.id] = p; });
    Object.entries(env.props || {}).forEach(([id, o]) => { const p = SC.props[id]; if (p) { p.home = o; p.at(o.x, o.y, o.r || 0, o.s || 1); if (o.hidden) p.show(false); } });
    SC.anchors = env.anchors || {};
    SC.camS = { x: 220, y: 150, z: 1 };
    measureView();
    applyCam();
  }
  /**
   * The stage may be taller than the 440 × 300 world (tall phones): the SVG then covers the stage ("slice") and shows a
   * narrower slice of the world, so the characters read larger. SC.view is that visible world size at zoom 1.
   */
  SC.view = { w: 440, h: 300 };
  function measureView() {
    const box = SC.svg && SC.svg.parentNode && SC.svg.parentNode.getBoundingClientRect();
    if (!box || !box.width || !box.height) return;
    const a = box.width / box.height;
    SC.view = a < 440 / 300 ? { w: 300 * a, h: 300 } : { w: 440, h: 440 / a };
  }
  RP.measureView = measureView;
  SC.layer = (prop, name) => {
    const host = SC.layers[name] || SC.layers.counter;
    if (host && prop.el.parentNode !== host) host.appendChild(prop.el);
  };
  function applyCam() {
    if (!SC.cam) return;
    // A tall phone stage already shows a narrower slice of the world (measureView), so no shot zooms in tighter than
    // ~280 world units there: both characters and Podi's tail stay in frame. Wider stages keep every shot's own zoom.
    const c = SC.camS, z = clamp(Math.min(c.z, Math.max(1, SC.view.w / 280)), 1, 1.6), hw = SC.view.w / 2 / z, hh = SC.view.h / 2 / z;
    const x = clamp(c.x, hw, 440 - hw), y = clamp(c.y, hh, 300 - hh);
    SC.camM = M.mul(M.mul(M.t(220, 150), M.s(z)), M.t(-x, -y));
    SC.cam.setAttribute('transform', M.str(SC.camM));
  }
  /** World point → fraction of the stage box (for HTML bubbles); the visible slice is centred in the 440 × 300 viewBox. */
  SC.toStage = (x, y) => { const p = M.ap(SC.camM || M.I(), x, y), v = SC.view; return [(p[0] - 220 + v.w / 2) / v.w, (p[1] - 150 + v.h / 2) / v.h]; };
  const anchor = a => (Array.isArray(a) ? a : SC.anchors[a] || (SC.props[a] ? (() => { const d = M.dec(SC.props[a].M()); return [d.x, d.y]; })() : [220, 180]));
  RP.anchor = anchor;

  /* ================================================================== director: the action vocabulary */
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

  /* ================================================================== persistence (roleplay only) */
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      const out = { v: 1, done: {}, brand: null, tr: false };
      if (!raw || raw.v !== 1 || typeof raw !== 'object') return out;
      if (raw.done && typeof raw.done === 'object') Object.entries(raw.done).forEach(([k, v]) => {
        if (/^[a-z0-9-]{1,40}$/.test(k) && v && Number.isInteger(v.n) && v.n > 0 && v.n < 1e5) out.done[k] = { n: v.n, at: /^\d{4}-\d{2}-\d{2}$/.test(v.at) ? v.at : '' };
      });
      if (raw.brand === 'concept' || raw.brand === 'neutral') out.brand = raw.brand;
      out.tr = raw.tr === true;
      return out;
    } catch (e) { return { v: 1, done: {}, brand: null, tr: false }; }
  }
  function save(d) { try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } }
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

  /* ================================================================== UI */
  const UI = { root: null };
  RP.UI = UI;
  const TXT = {
    hu: { hubKicker: 'Podi', hubTitle: 'Beszélgetés Podival', hubLede: 'Valódi helyzetek, románul. Lépj be a jelenetbe, és beszélj Podival!', start: 'Indítás', replay: 'Újrajátszás', done: 'Teljesítve', doneN: 'Teljesítve · {0}×',
      steps: '{0} lépés', mins: 'kb. {0} perc', close: 'Bezárás', back: 'Vissza', help: 'Segítség', tr: 'Magyar fordítás', skip: 'Átugrás', answerAsk: 'Válaszolj Podinak románul:', you: 'Te', podi: 'Podi', narrator: 'Mesélő',
      stepOf: '{0}. lépés / {1}', progress: 'Haladás', retryTag: 'Próbáld újra', okTag: 'Jó válasz', tipTitle: 'Tipp', wordsTitle: 'Szavak', hintLvl2: 'Figyeld ezt:', hintLvl3: 'Podi segít: a kiemelt válasz illik ide.',
      exitQ: 'Kilépsz a jelenetből?', exitBody: 'A beszélgetés nem mentődik – legközelebb elölről kezded.', stay: 'Maradok', exit: 'Kilépés',
      completeKicker: 'Beszélgetés teljesítve', timesN: '{0}×', phrases: 'Hasznos kifejezések', again: 'Újra', toHub: 'Beszélgetések', toMap: 'Vissza a térképre',
      legacyTitle: 'Írásos párbeszédek', legacyDesc: 'Bolt, orvos, rendőrség – válassz választ, vagy írj románul.', labBrand: 'Helyszín (Design Lab)', brandConcept: 'Mama Manu – koncepció', brandNeutral: 'Márka nélkül',
      labReset: 'Beszélgetések nullázása', resetDone: 'A beszélgetések állapota törölve.', hurry: 'Koppints a jelenetre a gyorsításhoz', sceneLabel: 'Jelenet: {0}', youSaid: 'Te mondtad', podiSaid: 'Podi mondta',
      noXp: 'Gyakorló jelenet: nem ad XP-t, és nem változtat a térképen.' },
    ro: { hubKicker: 'Podi', hubTitle: 'Conversații cu Podi', hubLede: 'Situații reale, în limba română. Intră în scenă și vorbește cu Podi!', start: 'Începe', replay: 'Joacă din nou', done: 'Finalizat', doneN: 'Finalizat · de {0} ori',
      steps: '{0} pași', mins: 'cca {0} minute', close: 'Închide', back: 'Înapoi', help: 'Ajutor', tr: 'Traducere în maghiară', skip: 'Sari peste', answerAsk: 'Răspunde-i lui Podi în română:', you: 'Tu', podi: 'Podi', narrator: 'Narator',
      stepOf: 'Pasul {0} din {1}', progress: 'Progres', retryTag: 'Mai încearcă', okTag: 'Răspuns bun', tipTitle: 'Indiciu', wordsTitle: 'Cuvinte', hintLvl2: 'Fii atent la:', hintLvl3: 'Podi te ajută: răspunsul evidențiat se potrivește aici.',
      exitQ: 'Ieși din scenă?', exitBody: 'Conversația nu se salvează – data viitoare începi de la capăt.', stay: 'Rămân', exit: 'Ieșire',
      completeKicker: 'Conversație finalizată', timesN: 'de {0} ori', phrases: 'Expresii utile', again: 'Din nou', toHub: 'Conversații', toMap: 'Înapoi la hartă',
      legacyTitle: 'Dialoguri în scris', legacyDesc: 'Magazin, doctor, poliție – alege un răspuns sau scrie în română.', labBrand: 'Locație (Design Lab)', brandConcept: 'Mama Manu – concept', brandNeutral: 'Fără marcă',
      labReset: 'Resetează conversațiile', resetDone: 'Starea conversațiilor a fost ștearsă.', hurry: 'Atinge scena ca să accelerezi', sceneLabel: 'Scenă: {0}', youSaid: 'Tu ai spus', podiSaid: 'Podi a spus',
      noXp: 'Scenă de exersare: nu oferă XP și nu schimbă harta.' }
  };
  const tx = (k, ...a) => String((TXT[lang()] || TXT.hu)[k] ?? TXT.hu[k] ?? k).replace(/\{(\d)\}/g, (_, i) => a[+i]);
  const L = o => (o == null ? '' : typeof o === 'string' ? o : (o[lang()] ?? o.hu ?? ''));
  RP.tx = tx; RP.L = L;
  /** A UI string in a given language (for the host's nav label, rendered before the hub has opened). */
  RP.txl = (l, k) => String((TXT[l === 'ro' ? 'ro' : 'hu'] || TXT.hu)[k] ?? TXT.hu[k] ?? k);
  const brandKey = () => { const q = new URLSearchParams(location.search).get('rpbrand'); if (q === 'off' || q === 'neutral') return 'neutral'; if (q === 'on' || q === 'concept') return 'concept'; return load().brand || 'concept'; };
  RP.brandKey = brandKey;
  const IC = {
    back: '<path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    bulb: '<path d="M12 3.2a6.3 6.3 0 0 0-3.6 11.5c.7.5 1.1 1.2 1.1 2V18h5v-1.3c0-.8.4-1.5 1.1-2A6.3 6.3 0 0 0 12 3.2Z" fill="#FFD862" stroke="#9A6210" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 20.4h4.8" stroke="#9A6210" stroke-width="1.8" stroke-linecap="round"/><path d="M10 8.6a2.6 2.6 0 0 1 2.4-1.8" fill="none" stroke="#FFF6D2" stroke-width="1.6" stroke-linecap="round"/>',
    tr: '<path d="M3.6 5.5h9.2v7.6H8.2l-3 2.6v-2.6H3.6Z" fill="#E8F9F3" stroke="#127370" stroke-width="1.7" stroke-linejoin="round"/><path d="M11.2 10h9.2v7.6h-1.6v2.6l-3-2.6h-4.6Z" fill="#FFE7A6" stroke="#9A6210" stroke-width="1.7" stroke-linejoin="round"/>',
    retry: '<path d="M6.4 12a5.6 5.6 0 1 0 1.8-4.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7.6 4.4v3.9h3.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="M5.5 12.5l4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M8.5 6.2v11.6c0 .9 1 1.4 1.7.9l8.4-5.8a1.1 1.1 0 0 0 0-1.8l-8.4-5.8c-.7-.5-1.7 0-1.7.9Z" fill="currentColor"/>',
    skip: '<path d="M6 6.5l6 5.5-6 5.5M12.5 6.5l6 5.5-6 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    map: '<path d="M4 7 9 5l6 2 5-2v12l-5 2-6-2-5 2Z" fill="#FFF7E2" stroke="#0F5853" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 5v12M15 7v12" stroke="#0F5853" stroke-width="1.6"/>',
    chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z" fill="#E8F9F3" stroke="#127370" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 9.5h7M8.5 12.5h4.5" stroke="#127370" stroke-width="1.8" stroke-linecap="round"/>',
    book: '<path d="M4 5.5c2.8-.9 5.4-.6 8 1 2.6-1.6 5.2-1.9 8-1v13c-2.8-.9-5.4-.6-8 1-2.6-1.6-5.2-1.9-8-1Z" fill="#FFF7E2" stroke="#0F5853" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.5v13" stroke="#0F5853" stroke-width="1.5"/>'
  };
  const ic = (k, cls = '') => `<svg class="rp-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[k]}</svg>`;
  RP.ic = ic;

  function rootEl() {
    if (UI.root) return UI.root;
    const el = document.createElement('div');
    el.className = 'rp-root'; el.dataset.view = 'hub';
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKeyLocal);
    // tap the scene to hurry a running sequence (never skips content: the scene simply plays faster)
    el.addEventListener('pointerdown', e => { if (e.target.closest('.rp-stage') && !e.target.closest('button') && ['intro', 'learnerSpeaking', 'reacting', 'advancing', 'completing', 'podiSpeaking'].includes(CTL.state) && !clock.instant) clock.speed = 2.6; }, { passive: true });
    UI.root = el;
    return el;
  }
  function onClick(e) {
    const b = e.target.closest('[data-rp]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const a = b.dataset.rp;
    if (a === 'start') { e.preventDefault(); startScenario(b.dataset.id); }
    else if (a === 'pick') { e.preventDefault(); choose(b.dataset.id); }
    else if (a === 'skip') { e.preventDefault(); skipIntro(); }
    else if (a === 'back') { e.preventDefault(); requestBack(); }
    else if (a === 'stay') { e.preventDefault(); UI.confirm(false); }
    else if (a === 'exit') { e.preventDefault(); UI.confirm(false); exitScene('hub'); }
    else if (a === 'again') { e.preventDefault(); UI.done(false); startScenario(CTL.scen.id, { quick: true }); }
    else if (a === 'tohub') { e.preventDefault(); exitScene('hub'); }
    else if (a === 'tomap') { e.preventDefault(); exitScene('map'); }
    else if (a === 'help') { e.preventDefault(); CTL.help = !CTL.help; b.setAttribute('aria-pressed', CTL.help); UI.hint(); if (CTL.help) requestAnimationFrame(() => UI.reveal(UI.root.querySelector('.rp-hint'))); }
    else if (a === 'tr') { e.preventDefault(); const s = load(); s.tr = !s.tr; save(s); b.setAttribute('aria-pressed', s.tr); UI.root.classList.toggle('rp-tr', s.tr); }
    else if (a === 'brand') { e.preventDefault(); const s = load(); s.brand = b.dataset.v; save(s); UI.showHub(); const nb = UI.root.querySelector(`[data-rp="brand"][data-v="${b.dataset.v}"]`); if (nb) nb.focus(); }
    else if (a === 'labreset') { e.preventDefault(); RP.store.reset(); UI.showHub(); if (P) P.toast(tx('resetDone')); }
    else if (a === 'legacy' && P) { e.preventDefault(); P.openOverlay({ type: 'talk' }, 'rp-legacy-return'); }   // the existing scripted dialogues (unchanged)
  }
  function onKeyLocal(e) {
    if (UI.root.dataset.view !== 'scene') return;
    // the completion card and the exit question are modal layers: Tab cycles inside them (before the host's own trap)
    if (e.key === 'Tab') {
      const layer = modalLayer();
      if (layer) {
        const f = [...layer.querySelectorAll('button:not([disabled])')].filter(x => x.offsetParent !== null);
        e.preventDefault(); e.stopPropagation();
        if (f.length) { const i = f.indexOf(document.activeElement); f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1)].focus(); }
        return;
      }
    }
    if ((CTL.state === 'awaiting' || CTL.state === 'retry') && !e.altKey && !e.ctrlKey && !e.metaKey && !CTL.confirm) {
      const k = e.key.toLowerCase(), i = '123'.indexOf(k) >= 0 ? '123'.indexOf(k) : 'abc'.indexOf(k);
      const step = CTL.scen.steps[CTL.step];
      if (i >= 0 && step.options[i] && !(e.target && e.target.matches && e.target.matches('input, textarea'))) { e.preventDefault(); choose(step.options[i].id); }
    }
  }
  function modalLayer() {
    const c = UI.root.querySelector('.rp-confirm'), d = UI.root.querySelector('.rp-done');
    return c && !c.hidden ? c : d && !d.hidden ? d : null;
  }
  /** Everything behind an open modal layer is inert (not focusable, hidden from assistive tech). */
  function syncInert() {
    if (!UI.root) return;
    const c = UI.root.querySelector('.rp-confirm'), d = UI.root.querySelector('.rp-done'), cOn = !!(c && !c.hidden), dOn = !!(d && !d.hidden);
    UI.root.querySelectorAll('.rp-head, .rp-stagewrap, .rp-talk, .rp-answers').forEach(n => { n.inert = cOn || dOn; });
    if (d) d.inert = cOn && dOn;
  }
  /** Escape inside the scene: confirm first while a conversation is in progress (capture phase, before core closes). */
  function onEscCapture(e) {
    if (e.key !== 'Escape' || !UI.root || !UI.root.isConnected) return;
    if (UI.root.dataset.view !== 'scene') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (CTL.confirm) UI.confirm(false); else requestBack();
  }
  function requestBack() {
    if (UI.root.dataset.view !== 'scene') return;
    if (CTL.state === 'completed' || CTL.state === 'select') return exitScene('hub');
    UI.confirm(true);
  }

  /* ---- hub ---- */
  UI.showHub = () => {
    const r = rootEl(); r.dataset.view = 'hub'; CTL.view = 'hub';
    const s = load(), cards = SCEN.map(def => {
      const d = s.done[def.id], brand = def.branding[brandKey()] || def.branding.neutral;
      return `<article class="rp-card" aria-labelledby="rp-card-${def.id}">` +
        `<div class="rp-card-art" aria-hidden="true">${def.cardArt(brandKey())}</div>` +
        `<div class="rp-card-body"><p class="rp-card-kicker">${esc(L(def.kicker))}</p><h3 id="rp-card-${def.id}">${esc(L(def.title))}</h3>` +
        `<p class="rp-card-desc">${esc(L(def.desc(brand)))}</p>` +
        `<p class="rp-card-meta"><span>${esc(tx('steps', def.steps.length))}</span><span aria-hidden="true">·</span><span>${esc(tx('mins', def.minutes))}</span>` +
        (d ? `<span class="rp-done-pill">${ic('check')}${esc(d.n > 1 ? tx('doneN', d.n) : tx('done'))}</span>` : '') + `</p>` +
        `<button type="button" class="rp-cta" data-rp="start" data-id="${def.id}">${ic('play')}<span>${esc(d ? tx('replay') : tx('start'))}</span></button>` +
        (brand.disclaimer ? `<p class="rp-card-note">${esc(L(brand.disclaimer))}</p>` : '') + `</div></article>`;
    }).join('');
    const bk = brandKey();
    r.innerHTML = `<div class="rp-backdrop" data-action="close"></div>` +
      `<section class="rp-hub" role="dialog" aria-modal="true" aria-labelledby="rp-hub-title"><div class="rp-grip" aria-hidden="true"></div>` +
      `<header class="rp-hub-head"><div><p class="rp-kicker">${esc(tx('hubKicker'))}</p><h2 id="rp-hub-title" tabindex="-1">${esc(tx('hubTitle'))}</h2></div>` +
      `<button type="button" class="rp-icbtn" data-action="close" aria-label="${esc(tx('close'))}">${ic('x')}</button></header>` +
      `<p class="rp-hub-lede">${esc(tx('hubLede'))}</p>${cards}` +
      `<p class="rp-hub-note">${esc(tx('noXp'))}</p>` +
      `<button type="button" class="rp-legacy" data-rp="legacy">${ic('chat')}<span><b>${esc(tx('legacyTitle'))}</b><small>${esc(tx('legacyDesc'))}</small></span></button>` +
      `<div class="rp-lab"><span class="rp-lab-lbl">${esc(tx('labBrand'))}</span><div class="rp-seg" role="group" aria-label="${esc(tx('labBrand'))}">` +
      ['concept', 'neutral'].map(v => `<button type="button" data-rp="brand" data-v="${v}" aria-pressed="${bk === v}">${esc(tx(v === 'concept' ? 'brandConcept' : 'brandNeutral'))}</button>`).join('') +
      `</div><button type="button" class="rp-linkbtn" data-rp="labreset">${esc(tx('labReset'))}</button></div></section>`;
    if (!CTL.entered) { CTL.entered = true; r.querySelectorAll('.rp-hub, .rp-backdrop').forEach(n => n.classList.add('is-enter')); }
    const h = r.querySelector('#rp-hub-title'); if (h) h.focus({ preventScroll: true });
  };

  /* ---- scene chrome ---- */
  UI.showScene = def => {
    const r = rootEl(); r.dataset.view = 'scene'; CTL.view = 'scene';
    const env = def.env({ brand: brandKey(), avatar: LINK.avatar ? LINK.avatar() : null, lite: lite() });
    const steps = def.steps.map((s, i) => `<li data-i="${i}"><span class="rp-stone" aria-hidden="true">${def.stepIcon(s.icon)}</span><span class="sr-only">${esc(L(s.label))}</span></li>`).join('');
    const brand = def.branding[brandKey()] || def.branding.neutral;
    r.classList.toggle('rp-tr', load().tr && lang() === 'hu');
    r.innerHTML = `<section class="rp-scene is-enter" role="dialog" aria-modal="true" aria-labelledby="rp-title" data-motion="${calm() ? 'calm' : 'full'}" data-detail="${lite() ? 'lite' : 'rich'}">` +
      `<header class="rp-head"><button type="button" class="rp-icbtn rp-back" data-rp="back" aria-label="${esc(tx('back'))}">${ic('back')}</button>` +
      `<div class="rp-titles"><h2 id="rp-title" tabindex="-1">${esc(L(def.title))}</h2><ol class="rp-steps" aria-hidden="true">${steps}</ol></div>` +
      `<button type="button" class="rp-icbtn rp-helpbtn" data-rp="help" aria-pressed="false" aria-label="${esc(tx('help'))}">${ic('bulb')}</button>` +
      `<button type="button" class="rp-icbtn rp-trbtn" data-rp="tr" aria-pressed="${load().tr}" aria-label="${esc(tx('tr'))}">${ic('tr')}</button></header>` +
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
    mountScene(r.querySelector('.rp-stage svg'), def, env);
    UI.stage = r.querySelector('.rp-stage');
    if (UI.ro) UI.ro.disconnect();
    if (window.ResizeObserver) { UI.ro = new ResizeObserver(() => { measureView(); applyCam(); UI.place(); }); UI.ro.observe(UI.stage); }
    clock.tickers.clear();
    clock.tickers.add((t, dt) => { const c = clock.instant; Object.values(SC.rigs).forEach(R => R.tick(t, dt, c)); Object.values(SC.props).forEach(p => { if (!p.par && p.visible) p.sync(); }); applyCam(); UI.place(); });
    if (def.ambient) clock.tickers.add((t, dt) => def.ambient(t, dt, { calm: clock.instant, lite: lite() }));
    const h = r.querySelector('#rp-title'); if (h) h.focus({ preventScroll: true });
    UI.progress();
  };
  UI.hideScene = () => { stopClock(); clock.tickers.clear(); if (UI.ro) { UI.ro.disconnect(); UI.ro = null; } SC.svg = null; SC.rigs = {}; SC.props = {}; };
  UI.skip = on => { const b = UI.root && UI.root.querySelector('.rp-skip'); if (b) b.hidden = !on; };
  UI.caption = line => {
    const c = UI.root && UI.root.querySelector('.rp-caption'); if (!c) return;
    if (!line) { c.hidden = true; return; }
    c.hidden = false; c.querySelector('p').innerHTML = (line.ro ? `<span lang="ro">${esc(line.ro)}</span>` : '') + (line.ui ? `<small>${esc(L(line.ui))}</small>` : '');
    UI.say(tx('narrator') + ': ' + (line.ro || '') + ' ' + L(line.ui));
  };
  /** Podi's line lives in the dialogue area (tail toward Podi); the learner's line floats in the scene above them. */
  UI.bubble = (who, line) => {
    if (who === 'learner') return UI.lbubble(line);
    const b = UI.root && UI.root.querySelector('.rp-bubble'); if (!b) return;
    b.hidden = false; b.dataset.speaker = who;
    b.querySelector('.rp-who').textContent = tx(who === 'podi' ? 'podi' : 'narrator');
    b.querySelector('.rp-line').textContent = line.ro || '';
    b.querySelector('.rp-trline').textContent = line.hu || '';
    if (!clock.instant && b.animate) b.animate([{ transform: 'translateY(6px) scale(.97)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    UI.say(tx('podi') + ': ' + (line.ro || ''));
  };
  UI.lbubble = (line, fade) => {
    const b = UI.root && UI.root.querySelector('.rp-lbubble'); if (!b) return;
    if (b.getAnimations) b.getAnimations().forEach(a => a.cancel());
    if (!line) {
      if (b.hidden) return;
      if (fade && !clock.instant && b.animate) {   // the line has been said: it drifts away so Podi's reaction owns the scene
        const a = b.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
        a.onfinish = () => { b.hidden = true; a.cancel(); };
        return;
      }
      b.hidden = true; return;
    }
    b.hidden = false; b.querySelector('.rp-line').textContent = line.ro || ''; b.querySelector('.rp-trline').textContent = line.hu || '';
    UI.place(true);
    if (!clock.instant && b.animate) b.animate([{ transform: 'translateY(8px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    UI.say(tx('you') + ': ' + (line.ro || ''));
  };
  /** Keep the learner bubble above the learner's head and Podi's bubble tail under Podi (per frame, cheap). */
  UI.place = force => {
    const r = UI.root; if (!r || !SC.rigs.learner) return;
    const lb = r.querySelector('.rp-lbubble');
    if (lb && (!lb.hidden || force)) {
      const R = SC.rigs.learner, hp = M.ap(R.W[R.def.head], R.def.topAt[0], R.def.topAt[1]), [fx, fy] = SC.toStage(hp[0], hp[1]);
      lb.style.setProperty('--hx', rd(fx * 100, 10) + '%'); lb.style.setProperty('--hy', rd(fy * 100, 10) + '%');
      // share of the bubble left of the head: keeps the bubble inside the stage while its tail points at the head
      lb.style.setProperty('--k', rd(clamp((fx - .05) / .9, .08, .92), 100));
    }
    const pb = r.querySelector('.rp-bubble');
    if (pb && SC.rigs.podi) { const R = SC.rigs.podi, hp = M.ap(R.W[R.def.head], R.def.eyeAt[0], R.def.eyeAt[1]), [fx] = SC.toStage(hp[0], hp[1]); pb.style.setProperty('--tx', rd(clamp(fx, .08, .92) * 100, 10) + '%'); }
  };
  UI.say = msg => { const l = UI.root && UI.root.querySelector('.rp-live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };
  UI.progress = () => {
    const r = UI.root; if (!r || !CTL.scen) return;
    const n = CTL.scen.steps.length, i = Math.min(CTL.step, n);
    r.querySelectorAll('.rp-steps li').forEach((li, k) => { li.className = k < i ? 'is-done' : k === i ? 'is-now' : ''; });
    const sr = r.querySelector('.rp-progress-sr');
    if (sr) sr.textContent = i < n ? tx('progress') + ': ' + tx('stepOf', i + 1, n) + ' · ' + L(CTL.scen.steps[i].label) : '';
  };
  UI.options = (step, keepMarks) => {
    const box = UI.root && UI.root.querySelector('.rp-answers'); if (!box) return;
    if (!step) { box.hidden = true; return; }
    const wrongN = CTL.wrong[step.id] || 0;
    box.hidden = false;
    box.querySelector('.rp-opts').innerHTML = step.options.map((o, i) => {
      const tried = CTL.tries[step.id + ':' + o.id] && !step.accept.includes(o.id);
      const glow = wrongN >= 3 && step.accept.includes(o.id);
      return `<button type="button" class="rp-opt${tried ? ' is-tried' : ''}${glow ? ' is-hinted' : ''}" data-rp="pick" data-id="${o.id}">` +
        `<span class="rp-opt-k" aria-hidden="true">${'ABC'[i]}</span><span class="rp-opt-txt"><span class="rp-opt-ro" lang="ro">${esc(o.ro)}</span>` +
        `<span class="rp-opt-tr" lang="hu">${esc(o.hu)}</span></span>` +
        (tried ? `<span class="rp-opt-tag">${ic('retry')}<span>${esc(tx('retryTag'))}</span></span>` : glow ? `<span class="rp-opt-tag is-hint">${ic('bulb')}<span class="sr-only">${esc(tx('hintLvl3'))}</span></span>` : '') + `</button>`;
    }).join('');
    if (!keepMarks && !clock.instant) box.querySelectorAll('.rp-opt').forEach((b, i) => b.animate && b.animate([{ opacity: 0, transform: 'translateY(10px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 60 + i * 70, easing: 'cubic-bezier(.3,1.35,.5,1)', fill: 'backwards' }));
    UI.hint();
  };
  UI.focusOptions = () => {
    const ae = document.activeElement, inOpts = ae && ae.closest && ae.closest('.rp-answers');
    const first = UI.root && UI.root.querySelector('.rp-opt:not(.is-tried)');
    if (first && (inOpts || !ae || ae === document.body || (ae.closest && ae.closest('.rp-root')))) first.focus({ preventScroll: true });
  };
  UI.lockOptions = id => { UI.root.querySelectorAll('.rp-opt').forEach(b => { b.setAttribute('aria-disabled', 'true'); if (b.dataset.id === id) b.classList.add('is-picked'); }); };
  UI.mark = (id, k) => {
    const b = UI.root.querySelector(`.rp-opt[data-id="${id}"]`); if (!b) return;
    b.classList.add(k === 'ok' ? 'is-ok' : 'is-no');
    const tag = document.createElement('span'); tag.className = 'rp-opt-tag' + (k === 'ok' ? ' is-ok' : '');
    tag.innerHTML = ic(k === 'ok' ? 'check' : 'retry') + `<span>${esc(tx(k === 'ok' ? 'okTag' : 'retryTag'))}</span>`;
    b.querySelector('.rp-opt-tag') ? b.querySelector('.rp-opt-tag').replaceWith(tag) : b.appendChild(tag);
  };
  UI.tip = html => { const t = UI.root && UI.root.querySelector('.rp-tip'); if (!t) return; if (!html) { t.hidden = true; t.innerHTML = ''; return; } t.hidden = false; t.innerHTML = html; };
  /** Phones: the answers are pinned to the bottom, so a tip / help card that slides under them is scrolled up into view. */
  UI.reveal = el => {
    const sc = UI.root && UI.root.querySelector('.rp-scene'), ans = UI.root && UI.root.querySelector('.rp-answers');
    if (!sc || !el || el.hidden || !ans || ans.hidden || getComputedStyle(ans).position !== 'sticky') return;
    const over = el.getBoundingClientRect().bottom + 10 - ans.querySelector('.rp-ask').getBoundingClientRect().top;
    if (over > 0) sc.scrollBy({ top: over, behavior: clock.instant ? 'auto' : 'smooth' });
  };
  /** A new question starts with the whole picture in view. */
  UI.scrollTop = () => { const sc = UI.root && UI.root.querySelector('.rp-scene'); if (sc && sc.scrollTop) sc.scrollTo({ top: 0, behavior: clock.instant ? 'auto' : 'smooth' }); };
  UI.feedback = (step, opt) => {
    const n = CTL.wrong[step.id] || 0, ex = L(opt.explain);
    let extra = '';
    if (n >= 2 && step.key) extra = `<p class="rp-tip-key"><b>${esc(tx('hintLvl2'))}</b> <span lang="ro">${esc(step.key.ro)}</span>${lang() === 'hu' && step.key.hu ? ` <span class="rp-tip-gloss">(${esc(step.key.hu)})</span>` : ''}</p>`;
    if (n >= 3) extra += `<p class="rp-tip-key">${esc(tx('hintLvl3'))}</p>`;
    UI.tip(`${ic('bulb', 'rp-tip-ic')}<div><p class="rp-tip-title">${esc(tx('tipTitle'))}</p><p>${esc(ex)}</p>${extra}</div>`);
    UI.say(tx('tipTitle') + ': ' + ex);
    requestAnimationFrame(() => UI.reveal(UI.root && UI.root.querySelector('.rp-tip')));
  };
  UI.hint = () => {
    const h = UI.root && UI.root.querySelector('.rp-hint'); if (!h) return;
    const step = CTL.scen && CTL.scen.steps[CTL.step];
    if (!CTL.help || !step || CTL.view === 'hub') { h.hidden = true; return; }
    const words = (step.words || []).map(w => `<li><span lang="ro">${esc(w[0])}</span>${lang() === 'hu' ? ` – ${esc(w[1])}` : ''}</li>`).join('');
    h.hidden = false;
    h.innerHTML = `${ic('bulb', 'rp-tip-ic')}<div><p class="rp-tip-title">${esc(tx('help'))}</p><p>${esc(L(step.hint))}</p>` + (words ? `<p class="rp-tip-title">${esc(tx('wordsTitle'))}</p><ul class="rp-words">${words}</ul>` : '') + `</div>`;
  };
  UI.done = on => {
    const d = UI.root && UI.root.querySelector('.rp-done'); if (!d) return;
    if (!on) { d.hidden = true; d.innerHTML = ''; syncInert(); return; }
    const def = CTL.scen, s = load().done[def.id], C = def.completion;
    d.innerHTML = `<div class="rp-done-card"><p class="rp-kicker">${ic('check')}${esc(tx('completeKicker'))}${s && s.n > 1 ? ` · ${esc(tx('timesN', s.n))}` : ''}</p>` +
      `<h2 id="rp-done-title" tabindex="-1">${esc(L(C.title))}</h2>` +
      `<p class="rp-done-sub">${esc(tx('noXp'))}</p>` +
      `<h3>${esc(tx('phrases'))}</h3><ul class="rp-phrases">${C.phrases.map(p => `<li><span lang="ro">${esc(p.ro)}</span>${lang() === 'hu' ? `<small lang="hu">${esc(p.hu)}</small>` : ''}</li>`).join('')}</ul>` +
      `<div class="rp-done-row"><button type="button" class="rp-cta" data-rp="again">${ic('retry')}<span>${esc(tx('again'))}</span></button>` +
      `<button type="button" class="rp-btn2" data-rp="tohub">${ic('chat')}<span>${esc(tx('toHub'))}</span></button>` +
      `<button type="button" class="rp-btn2" data-rp="tomap">${ic('map')}<span>${esc(tx('toMap'))}</span></button></div></div>`;
    d.hidden = false;
    UI.root.querySelector('.rp-answers').hidden = true;
    syncInert();
    const h = d.querySelector('#rp-done-title'); if (h) setTimeout(() => h.focus({ preventScroll: false }), clock.instant ? 0 : 350);
  };
  UI.confirm = on => {
    const c = UI.root && UI.root.querySelector('.rp-confirm'); if (!c) return;
    CTL.confirm = on; c.hidden = !on; syncInert();
    if (on) { CTL.wasSpeed = clock.speed; clock.speed = 0; c.querySelector('[data-rp="stay"]').focus(); }
    else { clock.speed = CTL.wasSpeed || 1; const h = UI.root.querySelector('#rp-title'); if (h && UI.root.dataset.view === 'scene') h.focus({ preventScroll: true }); }
  };
  /** Re-render text after a language switch without touching the running scene. */
  UI.refresh = () => {
    const r = UI.root; if (!r) return;
    if (r.dataset.view === 'hub') return UI.showHub();
    if (!CTL.scen) return;
    const s = load(); r.classList.toggle('rp-tr', s.tr && lang() === 'hu');
    const set = (sel, v) => { const n = r.querySelector(sel); if (n) n.textContent = v; };
    set('.rp-titles .rp-kicker', tx('hubTitle')); set('#rp-title', L(CTL.scen.title)); set('.rp-ask', tx('answerAsk'));
    set('.rp-skip', ''); const sk = r.querySelector('.rp-skip'); if (sk) sk.innerHTML = esc(tx('skip')) + ic('skip');
    r.querySelector('.rp-back').setAttribute('aria-label', tx('back')); r.querySelector('.rp-helpbtn').setAttribute('aria-label', tx('help')); r.querySelector('.rp-trbtn').setAttribute('aria-label', tx('tr'));
    set('#rp-confirm-q', tx('exitQ')); set('#rp-confirm-b', tx('exitBody')); set('[data-rp="stay"]', tx('stay')); set('[data-rp="exit"]', tx('exit'));
    const step = CTL.scen.steps[CTL.step];
    if (step && (CTL.state === 'awaiting' || CTL.state === 'retry')) UI.options(step, true);
    if (step && !r.querySelector('.rp-tip').hidden && CTL.picked) { const o = step.options.find(x => x.id === CTL.picked); if (o) UI.feedback(step, o); }
    UI.hint(); UI.progress();
    if (CTL.state === 'completed') UI.done(true);
    const sc = r.querySelector('.rp-scene'); if (sc) { sc.dataset.motion = calm() ? 'calm' : 'full'; }
  };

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
