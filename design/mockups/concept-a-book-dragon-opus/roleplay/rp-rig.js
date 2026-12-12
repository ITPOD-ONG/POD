/*
 * POD Design Lab · Opus prototype · roleplay engine (Phase 5 "Beszélgetés Podival" / "Conversații cu Podi") · the character rig and the movable props.
 * Rig: a layered SVG character with bones and pivots, forward kinematics, two-bone IK for the arms, and procedural
 * breathing, blinking, tail, wings, walk cycle and talking mouth on top of keyed poses. Prop: every movable object has a
 * parent (the world or a hand) and a local transform, so a held object follows the hand and is handed over without a
 * jump. Rigs are defined by each scenario (see roleplay/rp-art.js and docs/ROLEPLAY_ENGINE.md).
 *
 *   Rig    new Rig(svgElement, def, { name, x, y, s, face }) (also RP.Rig)
 *   Prop   new Prop(scene, id, svgElement)
 * Moved verbatim from roleplay/rp-engine.js in Phase 7 (Batch E). New are only this wrapper and its comments.
 *
 * Module: PODBOOK.define('roleplay/rig', { Rig, Prop })
 */
(function () {
  'use strict';

  const { RP, M, clamp, rd } = PODBOOK.require('roleplay/kernel');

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

  PODBOOK.define('roleplay/rig', { Rig, Prop });
})();
