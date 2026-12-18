import { clamp, M, rd, type Mat, type Pt, type Tweenable } from './kernel';

/*
 * The roleplay's character rig and movable props (the prototype's roleplay/rp-rig.js, ported as it was).
 * Rig: a layered SVG character with bones and pivots, forward kinematics, two-bone IK for the arms, and procedural
 * breathing, blinking, tail, wings, walk cycle and talking mouth on top of keyed poses. Prop: every movable object has a
 * parent (the world or a hand) and a local transform, so a held object follows the hand and is handed over without a
 * jump. Rigs are defined by each scenario (art.ts).
 */

export type Hand = 'near' | 'far';
/** Bone channels: rotation (degrees), translation, scale. */
export type Channels = Record<'r' | 'tx' | 'ty' | 'sx' | 'sy', number>;
export type PoseBones = Readonly<Record<string, Partial<Channels>>>;
export type PoseRoot = Readonly<Partial<Record<string, number>>>;
/** A keyed pose: root placement and bone channels. */
export type PoseKey = Readonly<{ root?: PoseRoot; bones?: PoseBones }>;
/** An expression: eyes, brows, mouth, blush, and the tail's liveliness. */
export type Face = Readonly<
  Partial<{ eyes: string; brows: string; mouth: string; blush: number; tail: number }>
>;

/**
 * A rig definition: art is drawn in rig-local rest coordinates (facing right, feet at 0,0).
 * Root channels: x, y, s (depth scale), face (+1 right / -1 left), sy (squash).
 */
export type RigDef = Readonly<{
  bones: readonly Readonly<{ id: string; parent?: string; p: Pt }>[];
  arms: Readonly<Record<Hand, readonly [string, string, string]>>;
  grip: Readonly<Record<Hand, Pt>>;
  head: string;
  body: string;
  eyeAt: Pt;
  lookR: Pt;
  tail?: readonly string[];
  wings?: readonly string[];
  legs?: readonly [string, string, string | null, string | null];
  swing?: readonly (readonly [string, number])[];
  talkShapes?: readonly string[];
  faces?: Readonly<Record<string, Face>>;
  /** Rig-specific gestures, called with the director, the rig and their arguments. */
  gestures?: Readonly<Record<string, (D: never, R: Rig, ...args: never[]) => Promise<void>>>;
}>;

export type Bone = {
  id: string;
  parent: string | null;
  p: Pt;
  ch: Channels & Tweenable;
  add: { r: number; tx: number; ty: number };
  el: Element | null;
  W: Mat;
};
type FaceState = {
  tail?: number;
  eyes: string;
  brows: string;
  mouth: string;
  blush: number;
  hand: Record<Hand, string>;
};
type Proc = {
  breath: number;
  sway: number;
  tail: number;
  walk: number;
  walkPh: number;
  walkSpeed?: number;
  flutter: number;
  talk: number;
  talkEnd?: number;
  mouthAt?: number;
  mouthIdx?: number;
  blinkAt: number;
  blinkEnd?: number;
  blinking: number;
  look: [number, number];
  lookTo: [number, number];
};
/** The scene a prop belongs to: it moves the prop's element between layers. */
export type PropScene = { layer(prop: Prop, name: string): void };

export class Rig {
  readonly el: SVGElement;
  readonly def: RigDef;
  readonly name: string;
  readonly root: Tweenable & {
    x: number;
    y: number;
    s: number;
    face: number;
    sy: number;
    sx: number;
    flip: number;
  };
  readonly bones: Bone[];
  readonly by: Record<string, Bone> = {};
  readonly held: Record<Hand, Prop | null> = { near: null, far: null };
  readonly proc: Proc;
  readonly state: FaceState = {
    eyes: 'open',
    brows: 'neutral',
    mouth: 'smile',
    blush: 0.4,
    hand: { near: 'rest', far: 'rest' },
  };
  readonly gaze: Element | null;
  W: Record<string, Mat> = {};
  /** Called when a foot lands while walking (footstep cues). */
  onStep: (() => void) | null = null;

  constructor(
    el: SVGElement,
    def: RigDef,
    o: Readonly<{ name: string; x?: number; y?: number; s?: number; face?: number }>,
  ) {
    this.el = el;
    this.def = def;
    this.name = o.name;
    this.root = { x: o.x || 0, y: o.y || 0, s: o.s || 1, face: o.face || 1, sy: 1, sx: 1, flip: 1 };
    this.bones = def.bones.map((b) => ({
      id: b.id,
      parent: b.parent || null,
      p: b.p,
      ch: { r: 0, tx: 0, ty: 0, sx: 1, sy: 1 },
      add: { r: 0, tx: 0, ty: 0 },
      el: el.querySelector(`[data-b="${b.id}"]`),
      W: M.I(),
    }));
    for (const b of this.bones) this.by[b.id] = b;
    this.proc = {
      breath: 1,
      sway: 1,
      tail: 0.6,
      walk: 0,
      walkPh: 0,
      flutter: 0,
      talk: 0,
      blinkAt: 1800 + Math.random() * 2000,
      blinking: 0,
      look: [0, 0],
      lookTo: [0, 0],
    };
    this.gaze = el.querySelector('[data-gaze]');
    this.setFace({});
    this.setHand('near', 'rest');
    this.setHand('far', 'rest');
    this.apply();
  }
  rootM(over?: PoseRoot): Mat {
    const r = { ...this.root, ...(over ?? {}) };
    return M.mul(M.t(r.x, r.y), M.s(r.s * r.face * r.sx * r.flip, r.s * r.sy));
  }
  boneLocal(b: Bone, ch?: Channels): Mat {
    const [px, py] = b.p,
      c = ch ?? b.ch,
      a = b.add;
    return M.mul(
      M.mul(M.mul(M.t(px + c.tx + a.tx, py + c.ty + a.ty), M.r(c.r + a.r)), M.s(c.sx, c.sy)),
      M.t(-px, -py),
    );
  }
  /** Forward kinematics. over: { root, bones } evaluates a hypothetical pose without applying it. */
  fk(over?: PoseKey): Record<string, Mat> {
    const out: Record<string, Mat> = {},
      R = this.rootM(over?.root);
    for (const b of this.bones) {
      const ob = over?.bones?.[b.id];
      const ch: Channels = ob ? { ...b.ch, ...ob } : b.ch;
      const L = this.boneLocal(b, ch);
      out[b.id] = M.mul(b.parent ? (out[b.parent] ?? R) : R, L);
    }
    out['__root'] = R;
    return out;
  }
  apply(): void {
    const W = this.fk();
    for (const b of this.bones) {
      b.W = W[b.id] ?? M.I();
      if (b.el) b.el.setAttribute('transform', M.str(b.W));
    }
    this.W = W;
    for (const h of ['near', 'far'] as const) this.held[h]?.sync();
  }
  /** A bone the rig is known to have (the scenario's own bone names). */
  b(id: string): Bone {
    const b = this.by[id];
    if (!b) throw new Error(`rig ${this.name}: no bone ${id}`);
    return b;
  }
  /** The world matrix of a bone, as last applied. */
  wm(id: string): Mat {
    return this.#m(id, this.W);
  }
  /** The matrix of a bone in a forward-kinematics result. */
  fkm(W: Record<string, Mat>, id: string): Mat {
    return this.#m(id, W);
  }
  #m(id: string, W: Record<string, Mat>): Mat {
    return W[id] ?? M.I();
  }
  /** World position of the grip point of a hand. */
  gripW(hand: Hand, W = this.W): [number, number] {
    const g = this.def.grip[hand],
      b = this.def.arms[hand][2];
    return M.ap(this.#m(b, W), g[0], g[1]);
  }
  gripM(hand: Hand, W = this.W): Mat {
    const g = this.def.grip[hand],
      b = this.def.arms[hand][2];
    return M.mul(this.#m(b, W), M.t(g[0], g[1]));
  }
  /** Point in rig-local rest coordinates → world. */
  toWorld(boneId: string, x: number, y: number): [number, number] {
    return M.ap(this.#m(boneId, this.W), x, y);
  }
  /**
   * Two-bone IK: rotations for [upper, fore] so the grip point reaches world point T. Solved in the rest frame of the
   * upper arm's parent (so leaning, mirroring and depth scale are all accounted for). bend: +1 elbow down/back.
   */
  ik(hand: Hand, T: Pt, over?: PoseKey, bend = 1): Record<string, number> & { reach: number } {
    const [u, f] = this.def.arms[hand],
      U = this.by[u],
      F = this.by[f];
    if (!U || !F) return { reach: 0 };
    const W = this.fk(over),
      PW = U.parent ? this.#m(U.parent, W) : this.#m('__root', W);
    const [tx, ty] = M.ap(M.inv(PW), T[0], T[1]);
    const S = U.p,
      E = F.p,
      G = this.def.grip[hand];
    const L1 = Math.hypot(E[0] - S[0], E[1] - S[1]),
      L2 = Math.hypot(G[0] - E[0], G[1] - E[1]);
    const dx = tx - S[0],
      dy = ty - S[1],
      d = Math.hypot(dx, dy);
    const dd = clamp(d, Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.3);
    const th = Math.atan2(dy, dx);
    const a1 = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
    const a2 = Math.acos(clamp((L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2), -1, 1));
    // choose the elbow side: in the local frame +y is down; the rig faces +x, so "elbow down / behind" is the + side
    const pick = (sg: number) => {
      const p1 = th + sg * a1;
      return { p1, p2: p1 - sg * (Math.PI - a2), ey: S[1] + L1 * Math.sin(p1) };
    };
    const A = pick(1),
      B = pick(-1);
    const sol = bend >= 0 ? (A.ey >= B.ey ? A : B) : A.ey < B.ey ? A : B;
    const r1 = Math.atan2(E[1] - S[1], E[0] - S[0]),
      r2 = Math.atan2(G[1] - E[1], G[0] - E[0]);
    const deg = (x: number) => (x * 180) / Math.PI,
      norm = (x: number) => {
        while (x > 180) x -= 360;
        while (x < -180) x += 360;
        return x;
      };
    return {
      [u]: norm(deg(sol.p1 - r1)),
      [f]: norm(deg(sol.p2 - sol.p1 - (r2 - r1))),
      reach: d <= L1 + L2 ? 1 : 0,
    };
  }
  setFace(o: Face): void {
    Object.assign(this.state, o);
    const el = this.el,
      s = this.state;
    el.setAttribute('data-eyes', this.proc.blinking ? 'closed' : s.eyes);
    el.setAttribute('data-brows', s.brows);
    el.setAttribute('data-mouth', s.mouth);
    el.style.setProperty('--blush', String(s.blush));
  }
  setHand(hand: Hand, v: string): void {
    this.state.hand[hand] = v;
    this.el.setAttribute(`data-hand-${hand}`, v);
  }
  /** Procedural layers (additive, zero when reduced). */
  tick(t: number, dt: number, calm: boolean): void {
    const P = this.proc,
      B = this.by;
    for (const b of this.bones) {
      b.add.r = 0;
      b.add.tx = 0;
      b.add.ty = 0;
    }
    if (!calm) {
      const body = B[this.def.body],
        head = B[this.def.head];
      const br = Math.sin((t / 3200) * Math.PI * 2) * P.breath;
      if (body) {
        body.add.ty += br * 0.9;
        body.add.r += Math.sin((t / 4100) * Math.PI * 2) * 0.6 * P.sway;
      }
      if (head) {
        head.add.r += Math.sin((t / 3700) * Math.PI * 2 + 1) * 0.9 * P.sway;
        head.add.ty += br * 0.5;
      }
      this.def.tail?.forEach((id, i) => {
        const b = B[id];
        if (b) b.add.r += Math.sin(t / (1400 - P.tail * 420) + i * 0.9) * (3 + i * 3) * P.tail;
      });
      if (P.flutter > 0)
        this.def.wings?.forEach((id, i) => {
          const b = B[id];
          if (b) b.add.r += Math.sin(t / 42 + i * 1.7) * 14 * P.flutter;
        });
      if (P.walk > 0 && this.def.legs) {
        const f0 = Math.floor(P.walkPh / Math.PI - 0.5);
        P.walkPh += dt * 0.0105 * (P.walkSpeed || 1);
        if (this.onStep && Math.floor(P.walkPh / Math.PI - 0.5) !== f0) this.onStep(); // a foot lands: legs at full stride
        const s = Math.sin(P.walkPh),
          c = Math.cos(P.walkPh),
          k = P.walk;
        const [ln, lf, kn, kf] = this.def.legs;
        const bLn = B[ln],
          bLf = B[lf],
          bKn = kn ? B[kn] : undefined,
          bKf = kf ? B[kf] : undefined;
        if (bLn) bLn.add.r += s * 22 * k;
        if (bLf) bLf.add.r -= s * 22 * k;
        if (bKn) bKn.add.r += Math.max(0, -c) * 28 * k;
        if (bKf) bKf.add.r += Math.max(0, c) * 28 * k;
        if (body) body.add.ty -= Math.abs(c) * 2.6 * k;
        this.def.swing?.forEach(([id, sg]) => {
          const b = B[id];
          if (b && !this.held[id === this.def.arms.near[0] ? 'near' : 'far'])
            b.add.r += -s * 16 * k * sg;
        });
      }
      // blink
      if (
        t >= P.blinkAt &&
        !P.blinking &&
        this.state.eyes !== 'happy' &&
        this.state.eyes !== 'closed'
      ) {
        P.blinking = 1;
        P.blinkEnd = t + 120;
        this.setFace({});
      }
      if (P.blinking && t >= (P.blinkEnd ?? 0)) {
        P.blinking = 0;
        P.blinkAt = t + 1900 + Math.random() * 3200;
        this.setFace({});
      }
      // speech mouth: stylised shapes while talking (no lip-sync claim)
      if (P.talk > 0) {
        if (!P.mouthAt || t >= P.mouthAt) {
          const seq = this.def.talkShapes ?? ['talkA', 'talkO', 'talkE', 'smile'];
          P.mouthIdx = ((P.mouthIdx ?? 0) + 1 + Math.floor(Math.random() * 2)) % seq.length || 0;
          this.el.setAttribute('data-mouth', seq[P.mouthIdx] ?? 'smile');
          P.mouthAt = t + 85 + Math.random() * 70;
        }
        if (t >= (P.talkEnd ?? 0)) {
          P.talk = 0;
          P.mouthAt = 0;
          this.el.setAttribute('data-mouth', this.state.mouth);
        }
      }
    }
    // gaze easing
    P.look[0] += (P.lookTo[0] - P.look[0]) * (calm ? 1 : Math.min(1, dt * 0.012));
    P.look[1] += (P.lookTo[1] - P.look[1]) * (calm ? 1 : Math.min(1, dt * 0.012));
    if (this.gaze)
      this.gaze.setAttribute(
        'transform',
        `translate(${String(rd(P.look[0]))} ${String(rd(P.look[1]))})`,
      );
    this.apply();
  }
}

/* ================================================================== props */
/** Rotation / scale / translation of a matrix whose x axis may be mirrored (read from the y column, which never flips). */
const decK = (m: Mat) => ({
  x: m[4],
  y: m[5],
  r: (Math.atan2(-m[2], m[3]) * 180) / Math.PI,
  s: Math.hypot(m[2], m[3]),
});
/** Where a prop sits: x, y, rotation, scale; hidden ones are shown when used. */
export type Placement = Readonly<{
  x: number;
  y: number;
  r?: number;
  s?: number;
  hidden?: boolean;
}>;

export class Prop {
  readonly scene: PropScene;
  readonly id: string;
  readonly el: SVGElement;
  par: { rig: Rig; hand: Hand } | null = null;
  readonly L: Tweenable & { x: number; y: number; r: number; s: number } = {
    x: 0,
    y: 0,
    r: 0,
    s: 1,
  };
  home: Placement | null = null;
  homeLayer = 'counter';
  visible: boolean;
  last = '';

  constructor(scene: PropScene, id: string, el: SVGElement) {
    this.scene = scene;
    this.id = id;
    this.el = el;
    this.visible = el.style.display !== 'none';
  }
  /**
   * World matrix. A held prop follows the hand (its offset mirrors with a character that faces left, so a tray is
   * still carried in front), but its own artwork is flipped back so text and the card never read mirrored.
   */
  M(): Mat {
    const L = this.L;
    if (!this.par) return M.mul(M.mul(M.t(L.x, L.y), M.r(L.r)), M.s(L.s));
    const G = this.par.rig.gripM(this.par.hand),
      fx = Math.sign(G[0] * G[3] - G[1] * G[2]) || 1;
    return M.mul(G, M.mul(M.mul(M.t(L.x, L.y), M.r(L.r)), M.s(L.s * fx, L.s)));
  }
  sync(): void {
    const s = M.str(this.M());
    if (s !== this.last) {
      this.last = s;
      this.el.setAttribute('transform', s);
    }
  }
  show(v = true): void {
    this.visible = v;
    this.el.style.display = v ? '' : 'none';
  }
  /** Attach to a hand keeping the current world placement (then ease into the grip pose). */
  attach(rig: Rig, hand: Hand, layer?: string): void {
    const Wm = this.M(),
      G = rig.gripM(hand),
      d = decK(M.mul(M.inv(G), Wm));
    this.par = { rig, hand };
    rig.held[hand] = this;
    Object.assign(this.L, { x: d.x, y: d.y, r: d.r, s: d.s });
    this.scene.layer(this, layer ?? `${rig.name}-${hand}`);
    this.sync();
  }
  /** Release into the world at the current place. */
  detach(layer = 'counter'): void {
    const d = decK(this.M());
    if (this.par) this.par.rig.held[this.par.hand] = null;
    this.par = null;
    Object.assign(this.L, { x: d.x, y: d.y, r: d.r, s: d.s });
    this.scene.layer(this, layer);
    this.sync();
  }
  at(x: number, y: number, r = 0, s = 1): this {
    if (this.par) this.detach();
    Object.assign(this.L, { x, y, r, s });
    this.sync();
    return this;
  }
}
