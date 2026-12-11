/*
 * POD plush sprite baker: BUILD-TIME ONLY, never loaded by the app.
 *
 * Turns flat vector shapes into small pre-lit "plush" bitmaps:
 *   1. Height map: the blurred alpha of the shape, which gives an inflated, pillow-like volume.
 *   2. Diffuse plus soft specular lighting from the top left, with ambient lift, so shadows never go black.
 *   3. Velvet rim sheen: a light band just inside the silhouette, like fabric pile catching light.
 *   4. Fibre fuzz: fine high-frequency fractal noise as light and dark speckles.
 *   5. Fibrous edges: a sub-pixel displacement of the result.
 *   6. Ambient-occlusion cast shadow: optional. Blurred and offset, then masked to the shape it falls on
 *      (the "receiver"), so it never spills onto the background.
 *
 * Two kinds of sprite:
 *   colour  The finished, fully coloured part. Used for fixed-colour art: Podi, houses, bridge, clouds.
 *   shade   A colour-neutral lighting overlay: white highlights and navy shadows on a transparent
 *           background. It is laid over flat vector fills, so customisable colours (the avatar) keep working.
 *
 * Expensive SVG filters run once here, in headless Chrome. The app only draws <image> elements.
 */
(function () {
  'use strict';
  const NAVY = '30,42,59';

  /** @param {object} o depth: blur of the height map, in rig units; lift: surface scale. */
  function filter(id, o, kind) {
    const d = o.depth ?? 4, s = o.lift ?? 6, f = o.fuzzF ?? 1.25, fz = o.fuzz ?? .3, rimR = o.rimR ?? Math.max(.6, d * .35);
    const az = 235;
    const lightMain = `<feDistantLight azimuth="${az}" elevation="${o.elev ?? 50}"/>`;
    const lightSpec = `<feDistantLight azimuth="${az}" elevation="${o.specElev ?? 34}"/>`;
    const amb = o.amb ?? .34, gain = o.gain ?? .74;
    const lin = (slope, icpt) => ['R', 'G', 'B'].map(c => `<feFunc${c} type="linear" slope="${slope}" intercept="${icpt}"/>`).join('');
    const common =
      // Height map, dithered with fibre noise: hides 8-bit terracing and adds a felt micro-surface.
      `<feGaussianBlur in="SourceAlpha" stdDeviation="${d}" result="h0"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="${f * .9}" numOctaves="2" seed="${(o.seed ?? 3) + 11}" result="nh"/>` +
      `<feComposite in="h0" in2="nh" operator="arithmetic" k2="1" k3="${o.felt ?? .07 / s}" k4="${-(o.felt ?? .07 / s) / 2}" result="h"/>` +
      `<feDiffuseLighting in="h" surfaceScale="${s}" diffuseConstant="1.3" lighting-color="#fff" result="dif">${lightMain}</feDiffuseLighting>` +
      `<feComponentTransfer in="dif" result="difA">${lin(gain, amb)}</feComponentTransfer>` +
      `<feSpecularLighting in="h" surfaceScale="${s}" specularConstant="${o.spec ?? .32}" specularExponent="${o.specExp ?? 10}" lighting-color="#fff" result="spc">${lightSpec}</feSpecularLighting>` +
      `<feComposite in="spc" in2="SourceAlpha" operator="in" result="specIn"/>` +
      // Velvet rim: the band between the silhouette and an eroded, blurred copy of it.
      `<feMorphology in="SourceAlpha" operator="erode" radius="${rimR}" result="er"/>` +
      `<feGaussianBlur in="er" stdDeviation="${rimR * .9}" result="erb"/>` +
      `<feComposite in="SourceAlpha" in2="erb" operator="out" result="edge"/>` +
      `<feFlood flood-color="${o.rimC || '#fff'}" flood-opacity="${o.rim ?? .16}"/><feComposite in2="edge" operator="in" result="rimL"/>` +
      // Inner occlusion on the shadow side: the same band, darker, shifted down and right.
      `<feOffset in="edge" dx="${d * .25}" dy="${d * .3}" result="edgeO"/>` +
      `<feFlood flood-color="rgb(${NAVY})" flood-opacity="${o.occ ?? .16}"/><feComposite in2="edgeO" operator="in" result="occL"/>` +
      // Fibre fuzz.
      `<feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="3" seed="${o.seed ?? 3}" result="n"/>` +
      `<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${.85 * fz} 0 0 0 ${-.4 * fz}" result="nL"/>` +
      `<feColorMatrix in="n" type="matrix" values="0 0 0 0 .12  0 0 0 0 .16  0 0 0 0 .23  ${-.8 * fz} 0 0 0 ${.3 * fz}" result="nD"/>`;
    const edgeFuzz = (src) => (o.edge ?? .4) > 0
      ? `<feTurbulence type="fractalNoise" baseFrequency="${f * 1.3}" numOctaves="2" seed="${(o.seed ?? 3) + 4}" result="n2"/>` +
        `<feDisplacementMap in="${src}" in2="n2" scale="${o.edge ?? .4}" xChannelSelector="R" yChannelSelector="G"/>`
      : '';
    if (kind === 'shade') {
      // Light: white, alpha ∝ (L - neutral). Dark: navy, alpha ∝ (neutral - L). Neutral is the flat interior value.
      const n = o.neutral ?? .54, kl = o.kLight ?? 2.4, kd = o.kDark ?? 1.9;
      return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${o.box[0]}" y="${o.box[1]}" width="${o.box[2]}" height="${o.box[3]}" color-interpolation-filters="sRGB">` + common +
        // Keep alpha at 1 here: feColorMatrix works on unpremultiplied values.
        `<feComponentTransfer in="difA" result="Lh">${lin(.5, 0)}</feComponentTransfer>` +
        `<feComponentTransfer in="specIn" result="sp"><feFuncR type="linear" slope=".55"/><feFuncG type="linear" slope=".55"/><feFuncB type="linear" slope=".55"/><feFuncA type="linear" slope=".55"/></feComponentTransfer>` +
        `<feBlend in="Lh" in2="sp" mode="screen" result="L"/>` +
        `<feColorMatrix in="L" type="matrix" values="0 0 0 0 1  0 0 0 0 .99  0 0 0 0 .96  ${kl} 0 0 0 ${-kl * n}" result="li"/>` +
        `<feColorMatrix in="L" type="matrix" values="0 0 0 0 .12  0 0 0 0 .16  0 0 0 0 .23  ${-kd} 0 0 0 ${kd * n}" result="dk"/>` +
        `<feMerge result="m"><feMergeNode in="dk"/><feMergeNode in="li"/><feMergeNode in="occL"/><feMergeNode in="rimL"/><feMergeNode in="nL"/><feMergeNode in="nD"/></feMerge>` +
        `<feComposite in="m" in2="SourceAlpha" operator="in" result="clip"/>` + edgeFuzz('clip') + `</filter>`;
    }
    return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${o.box[0]}" y="${o.box[1]}" width="${o.box[2]}" height="${o.box[3]}" color-interpolation-filters="sRGB">` + common +
      `<feComposite in="SourceGraphic" in2="difA" operator="arithmetic" k1="1" result="lit"/>` +
      `<feComposite in="lit" in2="specIn" operator="arithmetic" k2="1" k3="${o.specMix ?? .3}" result="lit2"/>` +
      `<feMerge result="m"><feMergeNode in="lit2"/><feMergeNode in="occL"/><feMergeNode in="rimL"/><feMergeNode in="nL"/><feMergeNode in="nD"/></feMerge>` +
      `<feComposite in="m" in2="SourceAlpha" operator="in" result="clip"/>` + edgeFuzz('clip') + `</filter>`;
  }

  /**
   * Build the standalone SVG document for one sprite.
   * def: { name, kind: 'colour'|'shade', box: [x,y,w,h] (rig units), scale (px per unit), src: markup,
   *        opts: filter options, ao: [{ recv: receiver markup, dx, dy, blur, op, self?: markup }],
   *        drop: { dx, dy, blur, op } soft shadow cast onto the ground (outside any receiver) }
   */
  function svgFor(def) {
    const [x, y, w, h] = def.box, sc = def.scale || 3, o = Object.assign({ box: def.box }, def.opts || {});
    const shade = def.kind === 'shade';
    const ao = (def.ao || []).map((a, i) =>
      `<mask id="m${i}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><g fill="#fff" stroke="#fff">${a.recv}</g><g fill="#000" stroke="#000">${a.self ?? def.src}</g></mask>` +
      `<filter id="b${i}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${a.blur ?? 2}"/></filter>`).join('');
    const aoLayers = (def.ao || []).map((a, i) =>
      `<g mask="url(#m${i})"><g filter="url(#b${i})" opacity="${a.op ?? .35}"><g transform="translate(${a.dx ?? 0} ${a.dy ?? 2})" fill="rgb(${NAVY})" stroke="rgb(${NAVY})">${a.self ?? def.src}</g></g></g>`).join('');
    const drop = def.drop ? `<filter id="dr" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${def.drop.blur ?? 3}"/></filter>` +
      '' : '';
    const dropLayer = def.drop ? `<g filter="url(#dr)" opacity="${def.drop.op ?? .3}"><g transform="translate(${def.drop.dx ?? 0} ${def.drop.dy ?? 3})" fill="rgb(${NAVY})" stroke="rgb(${NAVY})">${def.drop.shape ?? def.src}</g></g>` : '';
    // A shade sprite only needs the silhouette: grey fill/stroke, so any colours in the source do not matter.
    // Optional extra layers, each with its own volume (e.g. roof + wall, or one puff per canopy blob), drawn
    // after the main source. Each may cast a soft contact shadow onto what is already drawn (layer.cast).
    const layers = (def.layers || []).map((l, i) => {
      const lo = Object.assign({ box: def.box }, def.opts || {}, l.opts || {});
      const cast = l.cast ? `<filter id="lc${i}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${l.cast.blur ?? 1.5}"/></filter>` : '';
      return {
        defs: filter('lf' + i, lo, def.kind) + cast,
        draw: (l.cast ? `<g filter="url(#lc${i})" opacity="${l.cast.op ?? .3}"><g transform="translate(${l.cast.dx ?? 0} ${l.cast.dy ?? 1.5})" fill="rgb(${NAVY})">${l.src}</g></g>` : '') +
          `<g filter="url(#lf${i})">${shade ? `<g fill="#888">${l.src}</g>` : l.src}</g>`
      };
    });
    const body = !def.src ? '' : shade ? `<g filter="url(#f)"><g fill="#888" stroke-opacity="1">${def.src}</g></g>` : `<g filter="url(#f)">${def.src}</g>`;
    const post = def.blur ? `<filter id="dof" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${def.blur}"/></filter>` : '';
    const inner = `${dropLayer}${aoLayers}${body}${layers.map(l => l.draw).join('')}${def.over || ''}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w * sc)}" height="${Math.round(h * sc)}">` +
      `<defs>${filter('f', o, def.kind)}${ao}${drop}${layers.map(l => l.defs).join('')}${post}</defs>` +
      (def.blur ? `<g filter="url(#dof)">${inner}</g>` : inner) + `</svg>`;
  }

  /** Rasterise one sprite to a WebP (or PNG) data URL. */
  function bake(def, type = 'image/webp', q = .9) {
    const svg = svgFor(def), [, , w, h] = def.box, sc = def.scale || 3;
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = Math.round(w * sc); c.height = Math.round(h * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL(type, q));
      };
      img.onerror = () => rej(new Error('render failed: ' + def.name));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  window.PLUSH_BAKE = { svgFor, bake };
})();
