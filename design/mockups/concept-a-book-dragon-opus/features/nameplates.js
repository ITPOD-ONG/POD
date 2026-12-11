/*
 * POD Design Lab · Opus prototype · lesson nameplates: the illustrated plaque and number badge beside every checkpoint,
 * placed automatically so that it hides as little of the map as possible.
 * Moved from book.js in Phase 7 (Batch C); markup and placement are unchanged.
 *
 *   PLATE_AT                authored first guess [side, dx, dy] per lesson; the solver uses it as a tie-breaker
 *   dressMap(html)          adds the first guess to the shared map markup (data-pl, --pdx, --pdy) and drops the leading
 *                           zero of checkpoint numbers; book.js render() wraps the core map HTML with it
 *   PL, badgeD(kind, R)     plaque colours per state and badge shapes; book.js regionMedal() (journey card) reuses them
 *   plateSVG(key, w, h, state, side, podium)   one plaque with its badge, sized to the measured label box
 *   create({ core }) → { plates, start }
 *     plates()              after every render: measures the labels, solves the placement, draws plaques and badges
 *     start()               installs the re-solve listeners (map width change, web font loaded); call once at startup
 *
 * Tuning: candidate offsets, tier weights and penalties are in placePlates(); colours per state are in PL.
 * Styles: .cp-label, .cp-plate and .cp-num in book.css, opus.css and game-ui.css.
 *
 * Module: PODBOOK.define('features/nameplates', { PLATE_AT, dressMap, PL, badgeD, plateSVG, create })
 */
(function () {
  'use strict';

  const { MW, N, ROUTE, LAMPS, GATE, NEST, HAY, POPLARS } = PODBOOK.require('config/world-map');
  const { rd, STAR_D } = PODBOOK.require('art/draw-kit');

  /* ================================================================== lesson nameplates (cozy cloud glass)
   * Each lesson name floats on a soft cloud of frosted glass beside its checkpoint (art and materials below, next to
   * plateSVG). Placement is solved at runtime by placePlates(); PLATE_AT is only the authored first guess / tie-breaker. */
  const PLATE_AT = {
    l1: ['r', 0, 0], l2: ['l', 0, 0], l3: ['l', 0, 0], l4: ['r', 0, 0], l5: ['r', 0, 0], l6: ['l', 0, 8],
    p1: ['b', 32, -4], l7: ['l', 0, 0], l8: ['r', 4, 0]
  };
  /** Adds the first-guess placement to the shared map markup (no change to ids, actions or accessible names). */
  const dressMap = html => html.replace(/<span class="cp-num">0(\d)<\/span>/g, '<span class="cp-num">$1</span>').replace(/<button type="button" class="cp ([^"]*)" id="node-(\w+)"/g, (m, cls, id) => {
    const [side, dx, dy] = PLATE_AT[id] || ['r', 0, 0];
    return `<button type="button" class="cp ${cls}" id="node-${id}" data-pl="${side}" style="--pdx:${dx}px;--pdy:${dy}px"`;
  });

  /* Illustrated nameplates (Phase 6.1, proposed). Each lesson name sits on a warm cream plaque with an organic outline
   * (the top arches gently, the bottom sags a touch, the ends are fully round), a flat lower shade band, a warm lower
   * edge it stands on and a soft contact shadow — flat fills, no outlines, no gloss. The badge nearest the checkpoint
   * carries the number: a green medal rosette when done, a big honey star for the current lesson, a stone disc when
   * locked (the level test shows a star). State is also carried by the label text and its icon, never by colour alone.
   * Static and opaque; body and badge sit inside the label box, so the placement solver measures what is drawn. */
  const PL = {
    done: { body: '#FFF8E9', shade: '#F5E6C8', edge: '#E3C894', hi: '#FFFFFF', badge: 'rosette', b: ['#7DCB58', '#62B245', '#3F8A30', '#B4E68F'] },
    current: { body: '#FFF4D2', shade: '#FFE6A6', edge: '#EDB24A', hi: '#FFFDF2', badge: 'star', b: ['#FFC83D', '#F3A22C', '#C77C14', '#FFE9A0'] },
    locked: { body: '#F6F3ED', shade: '#E8E2D7', edge: '#CEC6B7', hi: '#FFFFFF', badge: 'disc', b: ['#E4DFD5', '#D6D0C4', '#B0A99C', '#F2EFE9'] }
  };
  const PL_TOP = 5;   // the label keeps its top room (padding), so the plate body starts a little below the box top
  const plNumX = (w, st, side) => { const rN = st === 'current' ? 14 : 12.5; return [side === 'l' ? w - 6 - rN : 6 + rN, rN]; };
  /** The organic plaque outline in label-box coordinates. */
  function plaqueD(w, y0, y1, seed) {
    const r = rd((y1 - y0) / 2), mid = rd(w / 2 + ((seed * 7) % 5 - 2) * 4), up = 2.6, down = 1.4;
    return `M${r} ${y0}Q${mid} ${rd(y0 - up * 2)} ${rd(w - r)} ${y0}A${r} ${r} 0 0 1 ${rd(w - r)} ${y1}Q${mid} ${rd(y1 + down * 2)} ${r} ${y1}A${r} ${r} 0 0 1 ${r} ${y0}Z`;
  }
  /** Badge shapes centred on 0,0: a 12-lobed rosette, a plump rounded star, a disc. */
  function badgeD(kind, R) {
    if (kind === 'disc') return `M0 ${-R}a${R} ${R} 0 1 1 0 ${2 * R}a${R} ${R} 0 1 1 0 ${-2 * R}Z`;
    const pts = [], n = kind === 'star' ? 10 : 48;
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2 - Math.PI / 2;
      const r = kind === 'star' ? (i % 2 ? R * .56 : R * 1.08) : R * (1 + .085 * Math.cos(12 * (t + Math.PI / 2)));
      pts.push(rd(r * Math.cos(t)) + ' ' + rd(r * Math.sin(t)));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function plateSVG(key, w, h, st, side, pod) {
    const p = PL[st], id = 'pl' + key, y0 = PL_TOP - 1, y1 = h - 2, bh = y1 - y0, pad = 16, my = rd((y0 + y1) / 2);
    const [nx, rN] = plNumX(w, st, side), seed = [...key].reduce((a, c) => a + c.charCodeAt(0), 0);
    const d = plaqueD(w, y0, y1, seed), kind = pod ? (st === 'current' ? 'star' : 'rosette') : p.badge, b = p.b;
    const R = kind === 'star' ? rN + 3.2 : rN + 1;
    const lw = kind === 'star' ? 3.2 : 0;   // rounded star corners
    const sh = (dd, f, extra = '') => `<path d="${dd}" fill="${f}"${lw ? ` stroke="${f}" stroke-width="${lw}" stroke-linejoin="round"` : ''}${extra}/>`;
    const bd = badgeD(kind, R), inner = kind === 'rosette' ? `<circle r="${rd(R - 4.2)}" fill="${b[1]}"/><path d="M${rd(-(R - 4.2) * .72)} ${rd(-(R - 4.2) * .36)}a${rd(R - 4.2)} ${rd(R - 4.2)} 0 0 1 ${rd((R - 4.2) * .9)} ${rd(-(R - 4.2) * .62)}" fill="none" stroke="${b[3]}" stroke-width="1.6" stroke-linecap="round"/>`
      : kind === 'disc' ? `<circle r="${rd(R - 3)}" fill="${b[1]}"/>` : '';
    const podStar = pod ? `<path d="${STAR_D}" transform="scale(.7)" fill="${st === 'current' ? '#FFFBEA' : '#FFF3C4'}" stroke="${st === 'current' ? '#FFFBEA' : '#FFF3C4'}" stroke-width="2.6" stroke-linejoin="round"/>` : '';
    return `<svg class="cp-plate" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" style="left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px" aria-hidden="true" focusable="false">` +
      `<defs><clipPath id="${id}c"><path d="${d}"/></clipPath></defs>` +
      // contact shadow · lower edge · cream body · flat lower shade band · soft top light
      `<path d="${d}" fill="#3B2A14" opacity=".14" transform="translate(1.5 7)"/>` +
      `<path d="${d}" fill="${p.edge}" transform="translate(0 3.6)"/>` +
      `<path d="${d}" fill="${p.body}"/>` +
      `<g clip-path="url(#${id}c)"><rect x="0" y="${rd(y1 - bh * .3)}" width="${w}" height="${rd(bh * .3 + 4)}" fill="${p.shade}"/>` +
      `<path d="M${rd(bh * .5 + 2)} ${rd(y0 + 3.2)}Q${rd(w / 2)} ${rd(y0 - 1.6)} ${rd(w - bh * .5 - 2)} ${rd(y0 + 3.2)}" fill="none" stroke="${p.hi}" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>` +
      // the badge: lower edge, body, lower-right shade (flat), inner face, a small light
      `<g transform="translate(${rd(nx)} ${my})">` + sh(bd, b[2], ' transform="translate(0 2)"') + sh(bd, b[0]) +
      (kind === 'star' ? `<path d="${badgeD('star', R * .78)}" fill="${b[3]}" opacity=".55" transform="translate(-1 -1.6)"/>` : '') + inner + podStar + `</g>` +
      (st === 'current' ? `<path d="M${rd(side === 'l' ? 8 : w - 8)} ${rd(y0 - 3)}q.5 2.4 2.8 2.8-2.3.4-2.8 2.8-.5-2.4-2.8-2.8 2.3-.4 2.8-2.8Z" fill="#FFC83D"/>` : '') + `</svg>`;
  }

  /**
   * The placement solver and the per-render pass. They read the live DOM, so they run in the browser only.
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P (the solver reads P.currentIdx())
   */
  function create({ core }) {
    /* ------------------------------------------------------------------ smart plaque placement
     * Every plaque is a callout attached to its plinth. After layout we measure what is actually drawn around each
     * checkpoint and pick, per plaque, the anchor that hides the least valuable content:
     *   sides   r / l   (beside the plinth, medallion tucked into it), slid up or down → right, upper-right, lower-right …
     *           t / b   (stacked above / below for narrow spots), slid left or right
     * Each candidate is scored as  preference + Σ (overlap area × tier weight) + fixed penalties for any touch of a
     * must-avoid object. Tiers:
     *   must    other plinths, the learner + Podi (at their destination), chests, region ribbons, lock tags, map controls,
     *           other plaques, the map edge (hard)
     *   high    houses, bakery, well, mill, hives, bell tower, fountain, market, bridge, barn, gate, nest, festive tree,
     *           snowman, the tappable centre of landmark hotspots
     *   folk    villagers (they wander, so a little below landmarks)
     *   medium  trees, poplars, haystacks, lamps, animals and small props, the route itself (sampled points)
     * Composition rules: above/below is a fallback for wide or boxed-in plinths (it costs more than any side slide), and
     * plaques keep clear air between each other so they never read as a stacked list. Re-solved on width change.
     * Plaques are solved jointly: the current lesson first, then a few passes so neighbours settle around each other.
     * Pure layout: it reads rects, writes data-pl and two custom properties, and never touches state or ids. */
    const PL_MUST = '.w-ribbon, .w-locktag', PL_UI = '.w-timebtn, .w-wxpill, .w-soundbtn';
    const PL_HIGH = '[id^="h-"], #b-bakery, #b-well, #r-mill, #b-hives, #b-crow, #r-bell, #b-fountain, #b-market, .w-xmas, .w-snowman';
    // Villagers wander (their spots change with time and weather), so they rank between landmarks and props.
    const PL_FOLK = '.map-art g.f';
    const PL_MED = '.w-tree,.map-art [class^="a-"]:not([class^="a-"] [class^="a-"]), .map-art [class^="p-"]:not([class^="p-"] [class^="p-"])';
    // Static props without their own group, in map units [x0, y0, x1, y1] (drawn from the same constants as the art).
    const plStatic = () => [[GATE[0] - 14, GATE[1] - 26, GATE[0] + 14, GATE[1] + 2, 'h'], [NEST[0] - 12, NEST[1] - 44, NEST[0] + 12, NEST[1] + 2, 'h'],
      [176, 440, 224, 572, 'h'],   // the bridge
      [146, 842, 188, 876, 'h'], [322, 1168, 346, 1186, 'h'], [300, 1142, 350, 1162, 'm'], [72, 306, 96, 326, 'h'],   // barn, kennel, laundry line, notice board
      [212, 276, 240, 288, 'm'], [126, 560, 156, 578, 'm'], [44, 1334, 72, 1348, 'm']]   // bench, pier, woodpile
      .concat(HAY.map(([x, y]) => [x - 12, y - 22, x + 12, y + 2, 'm']), POPLARS.map(([x, y]) => [x - 6, y - 34, x + 6, y + 2, 'm']),
        LAMPS.map(([x, y]) => [x - 3, y - 14, x + 3, y + 7, 'm']));
    function placePlates(cps, dims) {
      const P = core();
      const map = document.querySelector('.w-mapcard .map');
      if (!map || !dims.length) return;
      const M = map.getBoundingClientRect(), k = M.width / MW;
      if (!M.width) return;
      const rel = b => ({ l: b.left - M.left, t: b.top - M.top, r: b.right - M.left, b: b.bottom - M.top });
      const box = (el, ins = 0) => { const b = rel(el.getBoundingClientRect()); return b.r - b.l < 1 ? null : { l: b.l + ins, t: b.t + ins, r: b.r - ins, b: b.b - ins }; };
      const obs = [];   // { r, w (cost per px² hidden), hit (fixed cost on any touch) }
      const add = (r, w, hit = 0) => { if (r && r.r > r.l && r.b > r.t) obs.push({ r, w, hit }); };
      const q = sel => [...map.querySelectorAll(sel)].concat(sel === PL_UI ? [...document.querySelectorAll('.w-mapcard ' + sel)].filter(e => !map.contains(e)) : []);
      cps.forEach(cp => { const a = cp.querySelector('.cp-art'); const r = a && box(a); if (r) { r.t += (r.b - r.t) * .2; add(Object.assign(r, { own: cp }), 9, 6000); } });
      // chests: keep plates off the whole 44 px tap area, not just the (now smaller) drawing
      map.querySelectorAll('.w-spot').forEach(s => add(box(s), 9, 6000));
      q(PL_MUST).forEach(e => add(box(e), 9, 6000));
      q(PL_UI).forEach(e => add(box(e, -4), 9, 6000));
      // Learner + Podi: measured where they stand now, then moved to where they will stand (the current plinth).
      const mk = document.querySelector('.w-world .pod-marker'), cur = P.currentIdx(), dest = N[cur];
      if (mk && dest) {
        const mx = parseFloat(mk.style.left), my = parseFloat(mk.style.top);
        const dx = isNaN(mx) ? 0 : dest[0] * k - mx / 100 * M.width, dy = isNaN(my) ? 0 : dest[1] * k - my / 100 * M.height;
        mk.querySelectorAll(':scope :is(.w-av, .w-podi, .w-carry) > svg').forEach(s => { const r = box(s, 4); if (r) add({ l: r.l + dx, r: r.r + dx, t: r.t + dy, b: r.b + dy }, 9, 6000); });
      }
      q(PL_HIGH).forEach(e => { const r = box(e, 1); if (r && (r.r - r.l) * (r.b - r.t) < 9000) add(r, 2.6); });
      // Landmark tap targets are 44 px hit areas over art that is already counted: only keep their centre tappable.
      q('.w-react').forEach(e => add(box(e, 14), 2.6));
      q(PL_FOLK).forEach(e => { const r = box(e, 1); if (r && (r.r - r.l) * (r.b - r.t) < 4000) add(r, 2.2); });
      q(PL_MED).forEach(e => { const r = box(e, 1); if (r && (r.r - r.l) * (r.b - r.t) < 5000) add(r, .7); });
      plStatic().forEach(([x0, y0, x1, y1, t]) => add({ l: x0 * k, t: y0 * k, r: x1 * k, b: y1 * k }, t === 'h' ? 2.6 : .7));
      // The route: points every 7 map units; a plaque pays a little for every stretch of road it hides.
      const road = [];
      for (let i = 1; i < ROUTE.length; i++) { const [ax, ay] = ROUTE[i - 1], [bx, by] = ROUTE[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 7);
        for (let j = 0; j < n; j++) road.push([(ax + (bx - ax) * j / n) * k, (ay + (by - ay) * j / n) * k]); }
      const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
      const EL = 4, ER = M.width - 4, ET = 2, EB = M.height - 2;
      // Candidates per plaque (css px offsets), each with its preference cost.
      const items = dims.map(([cp, lab, w, h]) => {
        const c = rel(cp.getBoundingClientRect()), cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2, ch = c.b - c.t;
        const id = cp.id.replace('node-', ''), au = (PLATE_AT[id] || ['r'])[0], crest = 0;   // cloud plates stay inside the label box; their soft halo is covered by the 3 px margin
        const cand = [], reach = Math.max(10, ch / 2 + h / 2 - 18), push = (side, dx, dy, pref) => {
          const x = side === 'r' ? c.r - 4 + dx : side === 'l' ? c.l + 4 - w + dx : cx - w / 2 + dx;
          const y = side === 'b' ? c.b - 12 + dy : side === 't' ? c.t + 20 - h + dy : cy - h / 2 + dy;
          cand.push({ side, dx, dy, pref: pref + (side === au ? 0 : 90), r: { l: x - 3, t: y - 3 - crest, r: x + w + 3, b: y + h + 3 } });
        };
        ['r', 'l'].forEach(s => [0, 7].forEach(gx => [0, -10, 10, -20, 20, -30, 30, -40, 40].forEach(dy => {
          if (Math.abs(dy) <= reach) push(s, s === 'r' ? gx : -gx, dy, dy * dy * .25 + gx * 9);
        })));
        ['t', 'b'].forEach(s => [0, -18, 18, -36, 36].forEach(dx => { if (Math.abs(dx) <= w / 2 - 26) push(s, dx, 0, 1300 + dx * dx * .25 + (s === 't' ? 60 : 0)); }));
        return { cp, lab, w, h, cur: cp.classList.contains('cp-current'), cand, pick: null };
      });
      const score = (it, cd) => {
        const r = cd.r; let s = cd.pref;
        s += (Math.max(0, EL - r.l) + Math.max(0, r.r - ER) + Math.max(0, ET - r.t) + Math.max(0, r.b - EB)) * 4000;
        for (const o of obs) { if (o.r.own === it.cp) continue; const a = ov(r, o.r); if (a > 0) s += o.hit + a * o.w; }
        for (const [x, y] of road) if (x > r.l && x < r.r && y > r.t && y < r.b) s += 22;
        for (const o of items) if (o !== it && o.pick) {
          const a = ov(r, o.pick.r); if (a > 0) s += 9000 + a * 30;
          else {   // keep air between plaques (graded, so a squeeze between three plaques settles in the middle): no stacked columns
            const q2 = o.pick.r, gx = Math.max(0, Math.max(r.l, q2.l) - Math.min(r.r, q2.r)), gy = Math.max(0, Math.max(r.t, q2.t) - Math.min(r.b, q2.b));
            if (gx < 22 && gy < 30) s += 600 + 1600 * Math.min(1 - gx / 22, 1 - gy / 30);
          }
        }
        return s;
      };
      const best = it => it.cand.reduce((b, cd) => { const s = score(it, cd); return s < b.s ? { cd, s } : b; }, { cd: null, s: Infinity }).cd;
      const order = items.slice().sort((a, b) => b.cur - a.cur);
      for (let pass = 0; pass < 4; pass++) order.forEach(it => { it.pick = best(it); });
      // Write phase (no reads after this point).
      items.forEach(it => { const p = it.pick; if (!p) return; it.cp.dataset.pl = p.side; it.cp.style.setProperty('--pdx', rd(p.dx) + 'px'); it.cp.style.setProperty('--pdy', rd(p.dy) + 'px'); });
    }
    /** After layout: read every label size first, then draw (one forced layout per render, no read/write thrash). */
    function plates() {
      const cps = [...document.querySelectorAll('.w-mapcard .map-nodes .cp')];
      cps.forEach(cp => cp.querySelectorAll(':scope .cp-label > :is(.cp-glass, .cp-plate, .cp-shine)').forEach(e => e.remove()));
      const dims = cps.map(cp => { const lab = cp.querySelector('.cp-label'); return lab ? [cp, lab, lab.offsetWidth, lab.offsetHeight] : null; }).filter(Boolean);
      placePlates(cps, dims);
      dims.forEach(([cp, lab, w, h], i) => {
        if (!w || !h) return;
        const st = cp.classList.contains('cp-current') ? 'current' : cp.classList.contains('cp-done') ? 'done' : 'locked';
        const key = cp.id.replace('node-', '') + st[0], side = cp.dataset.pl || 'r', pod = cp.classList.contains('cp-podium');
        lab.insertAdjacentHTML('afterbegin', plateSVG(key, w, h, st, side, pod));
        // The number is placed from the same coordinates as its badge (one source of truth), centred on the badge face
        // and lifted half a pixel for optical balance; the narrow "1" gets a tiny nudge so its ink sits centred too.
        const num = lab.querySelector('.cp-num');
        if (num && !pod) {
          const [nx] = plNumX(w, st, side), my = (PL_TOP - 1 + h - 2) / 2;
          num.style.cssText = `left:${rd(nx)}px;right:auto;top:${rd(my - .5)}px;width:auto;translate:-50% -50%`;
          num.dataset.n = num.textContent.trim();
        }
      });
    }

    let started = false;
    /** Installs the listeners that re-solve the plaques: layout only, never a re-render. Call once at startup. */
    function start() {
      if (started) return;
      started = true;
      // Re-solve the plaques when the map width changes (rotation, desktop window resize); layout only, no re-render.
      let plW = 0, plT = 0;
      window.addEventListener('resize', () => { clearTimeout(plT); plT = setTimeout(() => {
        const m = document.querySelector('.w-mapcard .map'), w = m ? Math.round(m.getBoundingClientRect().width) : 0;
        if (w && w !== plW) { plW = w; plates(); }
      }, 180); });
      // Plates are measured from the rendered labels: re-measure once the bundled display face has loaded, so a label that
      // grew with the font never leaves its badge or number behind (left-hand plates draw the badge from the right edge).
      if (document.fonts && document.fonts.ready) {
        const remeasure = () => { if (document.querySelector('.w-mapcard .map-nodes .cp')) plates(); };
        document.fonts.ready.then(remeasure);
        document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { clearTimeout(plT); plT = setTimeout(remeasure, 60); });
      }
    }

    return { plates, start };
  }

  PODBOOK.define('features/nameplates', { PLATE_AT, dressMap, PL, badgeD, plateSVG, create });
})();
