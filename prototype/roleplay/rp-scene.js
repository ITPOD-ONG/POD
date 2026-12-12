/*
 * POD Design Lab · Opus prototype · roleplay engine (Phase 5 "Beszélgetés Podival" / "Conversații cu Podi") · the mounted scene.
 * SC holds the scene that is on screen: its SVG, rigs, props, anchors, layers, camera and animated values.
 * mountScene() builds it from a scenario environment; the camera keeps both characters in frame on tall phones.
 *
 *   SC                          the scene state (also RP.SC)
 *   mountScene(svg, def, env)   create the rigs and props of a scenario environment
 *   measureView(), applyCam()   fit the visible world to the stage box; apply the camera (also RP.measureView)
 *   anchor(a)                   a named anchor, a prop or a point → [x, y] (also RP.anchor)
 * Moved verbatim from roleplay/rp-engine.js in Phase 7 (Batch E). New are only this wrapper and its comments.
 *
 * Module: PODBOOK.define('roleplay/scene', { SC, mountScene, measureView, applyCam, anchor })
 */
(function () {
  'use strict';

  const { RP, M, clamp } = PODBOOK.require('roleplay/kernel');
  const { Rig, Prop } = PODBOOK.require('roleplay/rig');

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

  PODBOOK.define('roleplay/scene', { SC, mountScene, measureView, applyCam, anchor });
})();
