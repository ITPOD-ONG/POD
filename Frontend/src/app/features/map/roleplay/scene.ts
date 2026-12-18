import { clamp, M, type Mat, type Pt, type Tweenable } from './kernel';
import { Prop, Rig, type Placement, type RigDef } from './rig';

/*
 * The mounted roleplay scene (the prototype's roleplay/rp-scene.js, ported as it was): its rigs, props, anchors,
 * layers and camera. One scene at a time, like the prototype's SC.
 */

/** A camera shot: centre and zoom. */
export type Shot = Readonly<{ x: number; y: number; z: number }>;
/** What a scenario's env() draws and places. */
export type SceneEnv = Readonly<{
  svg: string;
  rigs: Readonly<
    Record<
      string,
      Readonly<{ def: RigDef; at: Readonly<{ x: number; y: number; s?: number; face?: number }> }>
    >
  >;
  props?: Readonly<Record<string, Placement>>;
  anchors?: Readonly<Record<string, Pt>>;
  cams?: Readonly<Record<string, Shot>>;
}>;
/** The parts of a scenario definition the scene reads. */
export type SceneDef = Readonly<{ cams?: Readonly<Record<string, Shot>> }>;

export const SC: {
  svg: SVGSVGElement | null;
  cam: Element | null;
  rigs: Record<string, Rig>;
  props: Record<string, Prop>;
  anchors: Readonly<Record<string, Pt>>;
  layers: Record<string, Element>;
  def: SceneDef | null;
  env: SceneEnv | null;
  camS: Tweenable & { x: number; y: number; z: number };
  camM?: Mat;
  vals: Tweenable;
  /** Text values the ambient layer reads (which bottle pours, its colour). */
  tags: Record<string, string>;
  view: { w: number; h: number };
  layer(prop: Prop, name: string): void;
  toStage(x: number, y: number): [number, number];
} = {
  svg: null,
  cam: null,
  rigs: {},
  props: {},
  anchors: {},
  layers: {},
  def: null,
  env: null,
  camS: { x: 220, y: 150, z: 1 },
  vals: {},
  tags: {},
  /**
   * The stage may be taller than the 440 × 300 world (tall phones): the SVG then covers the stage ("slice") and shows a
   * narrower slice of the world, so the characters read larger. SC.view is that visible world size at zoom 1.
   */
  view: { w: 440, h: 300 },
  layer: (prop, name) => {
    const host = SC.layers[name] ?? SC.layers['counter'];
    if (host && prop.el.parentNode !== host) host.appendChild(prop.el);
  },
  /** World point → fraction of the stage box (for HTML bubbles); the visible slice is centred in the 440 × 300 viewBox. */
  toStage: (x, y) => {
    const p = M.ap(SC.camM ?? M.I(), x, y),
      v = SC.view;
    return [(p[0] - 220 + v.w / 2) / v.w, (p[1] - 150 + v.h / 2) / v.h];
  },
};

export function mountScene(svg: SVGSVGElement, def: SceneDef, env: SceneEnv): void {
  SC.svg = svg;
  SC.def = def;
  SC.env = env;
  SC.vals = {};
  SC.tags = {};
  SC.cam = svg.querySelector('[data-cam]');
  SC.layers = {};
  svg.querySelectorAll<SVGElement>('[data-layer]').forEach((g) => {
    const name = g.dataset['layer'];
    if (name) SC.layers[name] = g;
  });
  SC.rigs = {};
  for (const [name, r] of Object.entries(env.rigs)) {
    const el = svg.querySelector<SVGElement>(`[data-rig="${name}"]`);
    if (el) SC.rigs[name] = new Rig(el, r.def, { name, ...r.at });
  }
  SC.props = {};
  svg.querySelectorAll<SVGElement>('[data-prop]').forEach((el) => {
    const p = new Prop(SC, el.dataset['prop'] ?? '', el);
    p.homeLayer = (el.parentNode as SVGElement | null)?.dataset['layer'] || 'counter';
    SC.props[p.id] = p;
  });
  for (const [pid, o] of Object.entries(env.props ?? {})) {
    const p = SC.props[pid];
    if (p) {
      p.home = o;
      p.at(o.x, o.y, o.r || 0, o.s || 1);
      if (o.hidden) p.show(false);
    }
  }
  SC.anchors = env.anchors ?? {};
  SC.camS = { x: 220, y: 150, z: 1 };
  measureView();
  applyCam();
}

export function measureView(): void {
  const box = (SC.svg?.parentNode as Element | null)?.getBoundingClientRect();
  if (!box?.width || !box.height) return;
  const a = box.width / box.height;
  SC.view = a < 440 / 300 ? { w: 300 * a, h: 300 } : { w: 440, h: 440 / a };
}

export function applyCam(): void {
  if (!SC.cam) return;
  // A tall phone stage already shows a narrower slice of the world (measureView), so no shot zooms in tighter than
  // ~280 world units there: both characters and Podi's tail stay in frame. Wider stages keep every shot's own zoom.
  const c = SC.camS,
    z = clamp(Math.min(c.z, Math.max(1, SC.view.w / 280)), 1, 1.6),
    hw = SC.view.w / 2 / z,
    hh = SC.view.h / 2 / z;
  const x = clamp(c.x, hw, 440 - hw),
    y = clamp(c.y, hh, 300 - hh);
  SC.camM = M.mul(M.mul(M.t(220, 150), M.s(z)), M.t(-x, -y));
  SC.cam.setAttribute('transform', M.str(SC.camM));
}

/** A target: a world point, a named anchor, or a prop's position (else the counter's middle). */
export type Target = string | Pt;
export const anchor = (a: Target): Pt => {
  if (typeof a !== 'string') return a;
  const named = SC.anchors[a];
  if (named) return named;
  const p = SC.props[a];
  if (p) {
    const d = M.dec(p.M());
    return [d.x, d.y];
  }
  return [220, 180];
};
