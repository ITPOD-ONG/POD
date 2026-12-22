import { CANCEL, clamp, clock, M, rd, sleep, tw, type EaseName, type Pt } from './kernel';
import type { Hand, PoseKey, Prop, Rig } from './rig';
import { anchor, SC, type Shot, type Target } from './scene';

/*
 * The roleplay director (the prototype's roleplay/rp-director.js, ported as it was): the cancellable action vocabulary
 * that scenario choreography is written in. Every action belongs to one run; an action of a superseded run throws
 * CANCEL at its next step, so old choreography stops instead of fighting the new one. Durations are milliseconds of
 * scene time.
 */

/** A spoken line: always Romanian, with an optional Hungarian translation and a recording id. */
export type RoleplayLine = Readonly<{ ro: string; hu?: string; en?: string; voice?: string }>;
/** Options of a scene sound cue: who makes it, a delay. */
export type CueOptions = Readonly<{ who?: string; at?: number }>;

export type Director = {
  readonly tok: number;
  live(): void;
  kill(): void;
  fast(on: boolean): void;
  isFast(): boolean;
  instant(): boolean;
  wait(ms: number): Promise<void>;
  all(...ps: Promise<unknown>[]): Promise<void>;
  sfx(cue: string, o?: CueOptions): void;
  pose(w: string, p: PoseKey, d?: number, ease?: EaseName): Promise<void>;
  rest(w: string, d?: number, keep?: readonly string[]): Promise<void>;
  face(w: string, name: string): void;
  look(w: string, target?: Target | null): void;
  say(w: string, line: RoleplayLine, o?: Readonly<{ beat?: number }>): Promise<void>;
  hush(w: string): void;
  hand(w: string, hand: Hand, v: string): void;
  turn(w: string, face: number, d?: number): Promise<void>;
  walk(
    w: string,
    x: number,
    o?: Readonly<{
      y?: number;
      s?: number;
      d?: number;
      face?: boolean;
      speed?: number;
      ease?: EaseName;
    }>,
  ): Promise<void>;
  reach(w: string, hand: Hand, target: Target, d?: number, o?: ReachOptions): Promise<void>;
  relax(w: string, hand: Hand, d?: number, handShape?: string): Promise<void>;
  grab(w: string, hand: Hand, id: string, d?: number, o?: GrabOptions): Promise<void>;
  place(w: string, hand: Hand, target: Target, d?: number, o?: PlaceOptions): Promise<void>;
  putBack(
    w: string,
    hand: Hand,
    id: string,
    d?: number,
    o?: Readonly<{ cue?: string }>,
  ): Promise<void>;
  spawn(
    id: string,
    at: Target,
    o?: Readonly<{ r?: number; s?: number; layer?: string }>,
  ): Prop | undefined;
  hide(id: string): void;
  part(id: string, part: string, on?: boolean, pop?: boolean): void;
  cam(focus: string | Shot, d?: number): Promise<void>;
  val(name: string, to: number, d?: number, ease?: EaseName): Promise<void>;
  setv(name: string, v: number | string): void;
  move(
    id: string,
    to: Target | Readonly<{ x?: number; y?: number; r?: number; s?: number }>,
    d?: number,
    ease?: EaseName,
  ): Promise<void>;
  inHand(
    id: string,
    to: Readonly<{ x?: number; y?: number; r?: number; s?: number }>,
    d?: number,
    ease?: EaseName,
  ): Promise<void>;
  nod(w: string, n?: number): Promise<void>;
  shake(w: string, n?: number): Promise<void>;
  tilt(w: string, a?: number, d?: number): Promise<void>;
  hop(w: string, h?: number): Promise<void>;
  jolt(w: string): Promise<void>;
  flutter(w: string, k?: number, ms?: number): void;
  gesture(w: string, name: string, ...a: unknown[]): Promise<void>;
  /** Scratch space for a scenario's own helpers. */
  fx: Record<string, unknown>;
  rig(w: string): Rig | undefined;
  prop(id: string): Prop | undefined;
  anchor(target: Target): Pt;
};
export type ReachOptions = Readonly<{
  pose?: PoseKey;
  dx?: number;
  dy?: number;
  bend?: number;
  level?: boolean;
  wrist?: number;
  hand?: string;
  ease?: EaseName;
}>;
export type GrabOptions = Omit<ReachOptions, 'ease'> &
  Readonly<{
    grip?: string;
    layer?: string;
    gx?: number;
    gy?: number;
    gr?: number;
    cue?: string;
    ease?: EaseName | false;
  }>;
export type PlaceOptions = ReachOptions &
  Readonly<{ layer?: string; snap?: boolean | Target; r?: number; cue?: string }>;

/** What the director needs from the interface: the speech bubble. */
export type DirectorUi = {
  bubble(who: string, line: RoleplayLine, o?: Readonly<{ beat?: number }>): void;
};

export function createDirector(deps: {
  ui: () => DirectorUi;
  playCue: (id: string, o?: CueOptions) => void;
  playVoice: (id: string) => void;
}): { RUN: { tok: number; fast: boolean }; director: () => Director } {
  const { ui, playCue, playVoice } = deps;
  const RUN = { tok: 0, fast: false };
  function director(): Director {
    const tok = RUN.tok;
    let dead = false;
    const live = (): void => {
      if (dead || tok !== RUN.tok) throw CANCEL;
    };
    const rig = (w: string): Rig | undefined => SC.rigs[w];
    const T = (k: number): number => Math.round(k * (RUN.fast ? 0.55 : 1));
    const D: Director = {
      tok,
      live,
      kill: () => {
        dead = true;
      },
      /** Quicker timings for the rest of this run (replays, repeated answers). */
      fast: (v) => {
        if (tok === RUN.tok) RUN.fast = v;
      },
      isFast: () => RUN.fast,
      instant: () => clock.instant,
      async wait(ms) {
        live();
        await sleep(T(ms));
        live();
      },
      async all(...ps) {
        live();
        await Promise.all(ps);
        live();
      },
      sfx(id, o) {
        if (tok === RUN.tok) playCue(id, o);
      },
      /** Key a pose: { root: {x,y,face,...}, bones: { id: {r, tx, ty, sx, sy} } }. */
      async pose(w, p, d = 320, ease = 'io') {
        live();
        const R = rig(w);
        if (!R) return;
        const ps: Promise<unknown>[] = [];
        if (p.root) ps.push(tw(R.root, p.root as Record<string, number>, T(d), ease));
        if (p.bones)
          for (const [id, ch] of Object.entries(p.bones)) {
            const b = R.by[id];
            if (b) ps.push(tw(b.ch, ch, T(d), ease));
          }
        await Promise.all(ps);
        live();
      },
      /** Rest pose for all bones (keeps root). */
      async rest(w, d = 320, keep = []) {
        const R = rig(w);
        if (!R) return;
        const bones: Record<string, Record<string, number>> = {};
        for (const b of R.bones)
          if (!keep.includes(b.id)) bones[b.id] = { r: 0, tx: 0, ty: 0, sx: 1, sy: 1 };
        await D.pose(w, { bones }, d);
      },
      face(w, name) {
        const R = rig(w);
        if (!R) return;
        const F = R.def.faces?.[name];
        if (!F) return;
        R.setFace(F);
        if (F.tail != null) R.proc.tail = F.tail;
      },
      look(w, target) {
        const R = rig(w);
        if (!R) return;
        if (!target) {
          R.proc.lookTo = [0, 0];
          return;
        }
        const H = R.W[R.def.head] ?? M.I(),
          hp = M.ap(H, R.def.eyeAt[0], R.def.eyeAt[1]);
        const other = typeof target === 'string' ? SC.rigs[target] : undefined;
        const t = other
          ? M.ap(other.W[other.def.head] ?? M.I(), other.def.eyeAt[0], other.def.eyeAt[1])
          : anchor(target);
        // into head-local direction (accounts for facing)
        const inv = M.inv(H),
          a = M.ap(inv, t[0], t[1]),
          b = M.ap(inv, hp[0], hp[1]);
        const dx = a[0] - b[0],
          dy = a[1] - b[1],
          d = Math.hypot(dx, dy) || 1;
        R.proc.lookTo = [rd((dx / d) * R.def.lookR[0]), rd((dy / d) * R.def.lookR[1])];
      },
      /** Speak: text appears at once (never waits for the mouth), mouth moves for a stylised duration. */
      async say(w, line, o = {}) {
        const UI = ui();
        live();
        const R = rig(w),
          txt = line.ro || '';
        const dur = clamp(txt.length * 48, 650, 2600);
        if (R && !clock.instant) {
          R.proc.talk = 1;
          R.proc.talkEnd = clock.now + T(dur);
          R.proc.mouthIdx = 0;
        }
        UI.bubble(w, line, o);
        if (line.voice) playVoice(line.voice);
        await D.wait(o.beat ?? Math.min(dur, 900));
      },
      hush(w) {
        const R = rig(w);
        if (R) {
          R.proc.talk = 0;
          R.el.setAttribute('data-mouth', R.state.mouth);
        }
      },
      hand(w, hand, v) {
        rig(w)?.setHand(hand, v);
      },
      async turn(w, face, d = 240) {
        live();
        const R = rig(w);
        if (!R || R.root.face === face) return;
        await tw(R.root, { sx: 0.1 }, T(d * 0.5), 'in');
        live();
        R.root.face = face;
        await tw(R.root, { sx: 1 }, T(d * 0.5), 'out');
        live();
      },
      /** Walk the root to x (and optional depth y / scale s). */
      async walk(w, x, o = {}) {
        live();
        const R = rig(w);
        if (!R) return;
        const dist = Math.hypot(x - R.root.x, o.y != null ? o.y - R.root.y : 0);
        if (dist < 0.5) return;
        const face = x < R.root.x ? -1 : 1;
        if (o.face !== false && R.root.face !== face) await D.turn(w, face, 180);
        R.proc.walk = 1;
        R.proc.walkSpeed = o.speed || 1;
        const d = o.d || clamp(dist * 14, 420, 2600);
        const step = (): void => {
          D.sfx('step', { who: w });
        }; // footfalls follow the drawn walk cycle (any speed; none when calm)
        R.onStep = step;
        try {
          await tw(
            R.root,
            { x, ...(o.y != null ? { y: o.y } : {}), ...(o.s != null ? { s: o.s } : {}) },
            T(d),
            o.ease ?? 'soft',
          );
        } finally {
          if (R.onStep === step) R.onStep = null;
          R.proc.walk = 0;
        }
        live();
      },
      /** IK reach to a world point / anchor / prop (optionally with a body pose blended in). */
      async reach(w, hand, target, d = 360, o = {}) {
        live();
        const R = rig(w);
        if (!R) return;
        const T0 = anchor(target);
        const bones: Record<string, Record<string, number>> = {};
        if (o.pose?.bones) Object.assign(bones, o.pose.bones);
        const P: { root?: PoseKey['root']; bones: Record<string, Record<string, number>> } = {
          ...(o.pose?.root ? { root: o.pose.root } : {}),
          bones,
        };
        const over: PoseKey = { ...(P.root ? { root: P.root } : {}), bones: P.bones };
        const sol = R.ik(hand, [T0[0] + (o.dx || 0), T0[1] + (o.dy || 0)], over, o.bend ?? 1);
        const [u, f, h] = R.def.arms[hand];
        P.bones[u] = { ...(P.bones[u] ?? {}), r: sol[u] ?? 0 };
        P.bones[f] = { ...(P.bones[f] ?? {}), r: sol[f] ?? 0 };
        // level: the wrist cancels the chain rotation so a held plate / tray / wrap stays level (plus an optional tilt)
        if (o.level) {
          let lean = 0,
            b = R.by[u]?.parent ?? null;
          while (b) {
            const bb = R.by[b];
            if (!bb) break;
            const pb = P.bones[b];
            lean += pb?.['r'] != null ? pb['r'] : bb.ch.r;
            b = bb.parent;
          }
          P.bones[h] = { r: -(lean + (sol[u] ?? 0) + (sol[f] ?? 0)) + (o.wrist || 0) };
        } else if (o.wrist != null) P.bones[h] = { r: o.wrist };
        if (o.hand) R.setHand(hand, o.hand);
        await D.pose(w, P as PoseKey, d, o.ease ?? 'io');
      },
      /** Arm back to its rest pose. */
      async relax(w, hand, d = 320, handShape = 'rest') {
        const R = rig(w);
        if (!R) return;
        const [u, f, h] = R.def.arms[hand];
        if (!R.held[hand]) R.setHand(hand, handShape);
        await D.pose(w, { bones: { [u]: { r: 0 }, [f]: { r: 0 }, [h]: { r: 0 } } }, d);
      },
      /** Reach a prop, close the hand around it and attach it. */
      async grab(w, hand, id, d = 380, o = {}) {
        live();
        const p = SC.props[id],
          R = rig(w);
        if (!p || !R) return;
        if (!p.visible) p.show(true);
        const { ease: grabEase, ...reach } = o;
        await D.reach(w, hand, id, d, {
          hand: 'open',
          ...reach,
          ...(grabEase !== false && grabEase !== undefined ? { ease: grabEase } : {}),
        });
        live();
        R.setHand(hand, o.grip ?? 'grip');
        p.attach(R, hand, o.layer);
        if (o.ease !== false)
          await tw(p.L, { x: o.gx || 0, y: o.gy || 0, r: o.gr ?? p.L.r }, T(120), 'out');
        D.sfx(o.cue ?? 'pick');
      },
      /** Carry the held prop to a target (anchor / point) and release it there. */
      async place(w, hand, target, d = 420, o = {}) {
        live();
        const R = rig(w),
          p = R?.held[hand];
        if (!R || !p) return;
        await D.reach(w, hand, target, d, o);
        live();
        p.detach(o.layer ?? 'counter');
        R.setHand(hand, 'open');
        if (o.snap) {
          const a = anchor(o.snap === true ? target : o.snap);
          await tw(p.L, { x: a[0], y: a[1], r: o.r || 0 }, T(140), 'out');
        }
        D.sfx(o.cue ?? 'place');
      },
      /** Put a held prop back to its home spot (and hide it if it came from a container). */
      async putBack(w, hand, id, d = 380, o = {}) {
        const p = SC.props[id];
        if (!p?.home) return;
        const home = p.home;
        await D.place(w, hand, [home.x, home.y], d, {
          cue: o.cue ?? 'place',
          layer: p.homeLayer,
          level: true,
        });
        await tw(p.L, { x: home.x, y: home.y, r: home.r || 0, s: home.s || 1 }, T(120), 'out');
        if (home.hidden) p.show(false);
      },
      spawn(id, at, o = {}) {
        const p = SC.props[id];
        if (!p) return undefined;
        const a = anchor(at);
        p.at(a[0], a[1], o.r || 0, o.s || 1);
        p.show(true);
        if (o.layer) SC.layer(p, o.layer);
        return p;
      },
      hide(id) {
        SC.props[id]?.show(false);
      },
      /** Toggle a named part inside a prop (wrap fillings, terminal screen, ...). */
      part(id, part, on = true, pop = true) {
        const p = SC.props[id];
        if (!p) return;
        const el = p.el.querySelector<SVGElement>(`[data-part="${part}"]`);
        if (!el) return;
        el.style.display = on ? '' : 'none';
        if (on && pop && !clock.instant && typeof el.animate === 'function')
          el.animate(
            [
              { transform: 'scale(.2)', opacity: 0 },
              { transform: 'scale(1.12)', opacity: 1, offset: 0.65 },
              { transform: 'scale(1)' },
            ],
            { duration: 320 / (RUN.fast ? 1.6 : 1), easing: 'ease-out' },
          );
      },
      async cam(focus, d = 700) {
        live();
        const f: Shot =
          typeof focus === 'string'
            ? (SC.env?.cams?.[focus] ?? SC.def?.cams?.[focus] ?? { x: 220, y: 150, z: 1 })
            : focus;
        await tw(SC.camS, { x: f.x, y: f.y, z: f.z }, T(d), 'io');
        live();
      },
      /** Animated scene values read by the scenario's ambient layer (door hinge, sauce stream, glow ...). */
      async val(name, to, d = 300, ease = 'io') {
        live();
        if (SC.vals[name] == null) SC.vals[name] = 0;
        await tw(SC.vals, { [name]: to }, T(d), ease);
        live();
      },
      setv(name, v) {
        if (typeof v === 'string') SC.tags[name] = v;
        else SC.vals[name] = v;
      },
      /** Slide / lift a free (world) prop. */
      async move(id, to, d = 400, ease = 'io') {
        live();
        const p = SC.props[id];
        if (!p) return;
        if (p.par) p.detach();
        const a: Record<string, number> = Array.isArray(to)
          ? { x: (to as Pt)[0], y: (to as Pt)[1] }
          : typeof to === 'string'
            ? (() => {
                const q = anchor(to);
                return { x: q[0], y: q[1] };
              })()
            : (to as Record<string, number>);
        await tw(p.L, a, T(d), ease);
        live();
      },
      /** Tween the local placement of a held prop (inside the hand). */
      async inHand(id, to, d = 200, ease = 'out') {
        live();
        const p = SC.props[id];
        if (p) await tw(p.L, to, T(d), ease);
        live();
      },
      /** Shared gesture library (rig-agnostic where possible; rigs may provide their own via def.gestures). */
      async nod(w, n = 2) {
        const R = rig(w);
        if (!R) return;
        const h = R.def.head;
        for (let i = 0; i < n; i++) {
          await D.pose(w, { bones: { [h]: { r: 9, ty: 1.5 } } }, 150, 'out');
          await D.pose(w, { bones: { [h]: { r: -1, ty: 0 } } }, 170, 'io');
        }
        await D.pose(w, { bones: { [h]: { r: 0 } } }, 140);
      },
      async shake(w, n = 2) {
        const R = rig(w);
        if (!R) return;
        const h = R.def.head;
        for (let i = 0; i < n; i++) {
          await D.pose(w, { bones: { [h]: { r: -7, tx: -1.5 } } }, 150);
          await D.pose(w, { bones: { [h]: { r: 7, tx: 1.5 } } }, 170);
        }
        await D.pose(w, { bones: { [h]: { r: 0, tx: 0 } } }, 150);
      },
      async tilt(w, a = 10, d = 260) {
        const R = rig(w);
        if (R) await D.pose(w, { bones: { [R.def.head]: { r: a } } }, d, 'out');
      },
      async hop(w, h = 7) {
        const R = rig(w);
        if (!R) return;
        const y = R.root.y;
        await tw(R.root, { sy: 0.9 }, T(90), 'out');
        await Promise.all([tw(R.root, { y: y - h, sy: 1.06 }, T(170), 'out')]);
        await tw(R.root, { y, sy: 0.94 }, T(150), 'in');
        await tw(R.root, { sy: 1 }, T(140), 'back');
        live();
      },
      async jolt(w) {
        const R = rig(w);
        if (!R) return;
        await tw(R.root, { sy: 1.07 }, T(90), 'out');
        await tw(R.root, { sy: 1 }, T(260), 'back');
        live();
      },
      flutter(w, k = 1, ms = 900) {
        const R = rig(w);
        if (!R || clock.instant) return;
        R.proc.flutter = k;
        const t0 = clock.now;
        const end = (): void => {
          if (clock.now - t0 >= ms * 0.98) R.proc.flutter = 0;
        };
        void sleep(T(ms)).then(end);
      },
      async gesture(w, name, ...a) {
        const R = rig(w),
          g = R?.def.gestures?.[name] as
            ((D: Director, R: Rig, ...args: unknown[]) => Promise<void>) | undefined;
        if (R && g) await g(D, R, ...a);
      },
      fx: {},
      rig,
      prop: (id) => SC.props[id],
      anchor,
    };
    return D;
  }
  return { RUN, director };
}
