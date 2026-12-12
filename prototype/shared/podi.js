/*
 * Podi — layered SVG mascot rig, v2 (Design Lab proposal; final artwork pending brand approval).
 * Confirmed direction: friendly teal dinosaur with yellow accents, tied to the POD brand palette
 * (teal #127370, yellow #FFC83D, navy #1E2A3B, cream #FBF8F3).
 *
 * One character asset. Accessories are independent layers in fixed slots, so unlockables never
 * duplicate the base character. Layer order (back → front):
 *   back → tail plates → tail → plates → legs → body → belly → body-acc → hand-acc → arms →
 *   head [muzzle, eyes, brows, mouth, face-acc, head-acc] → chest-acc
 *
 * Colours come from CSS custom properties (--podi-*), defaulting to the brand-derived palette.
 * Variants: 'flat' (no outline), 'iso' (form shading), 'line' (editorial outline).
 */
(function () {
  'use strict';

  const V = (name, fallback) => `var(--podi-${name}, ${fallback})`;
  const C = {
    body: V('body', '#2A9A92'), deep: V('deep', '#127370'), plate: V('plate', '#FFC83D'),
    belly: V('belly', '#FFE7A6'), muzzle: V('muzzle', '#5CB8AE'), ink: V('ink', '#1E2A3B'), eye: '#FFFFFF',
    yellow: '#FFC83D', yellowDeep: '#E0A82A', paper: '#FBFAF6', line: '#D9D4C6',
    navy: '#1E2A3B', navyDeep: '#141D2B', leather: '#B88A3E', leatherDeep: '#8F6A2E', grey: '#5A6577', teal: '#127370'
  };

  /* ---------------------------------------------------------------- accessories */
  const ACCESSORIES = {
    police: {
      group: 'head', track: 'job:police',
      head: `<path d="M40 28Q41 8 64 7t24 21Z" fill="${C.navy}"/><rect x="36.5" y="24.5" width="55" height="7.5" rx="3.75" fill="${C.navyDeep}"/><path d="M60 12.5l4-3 4 3v5.2l-4 2.6-4-2.6Z" fill="${C.yellow}"/>`
    },
    doctor: {
      group: 'garment', track: 'job:medicine',
      body: `<path d="M41 104C34 90 35 72 42 61c4-5 10-8 16-9l7 21 8-21c6 1 12 5 15 12 5 14 4 30-2 40Z" fill="${C.paper}"/><path d="M58 52l6.5 24M73 52l-6 24" stroke="${C.line}" stroke-width="1.6" fill="none"/><rect x="74" y="80" width="9" height="7" rx="2" fill="none" stroke="${C.line}" stroke-width="1.6"/>`,
      chest: `<path d="M55 60q-3 14 5 19 8 4 14-8" fill="none" stroke="${C.teal}" stroke-width="2.3" stroke-linecap="round"/><circle cx="74" cy="70" r="3.6" fill="${C.grey}"/><circle cx="74" cy="70" r="1.5" fill="#C9CEC4"/>`
    },
    waiter: {
      group: 'garment', track: 'job:waiter',
      body: `<path d="M50 79h32v21a4 4 0 0 1-4 4H54a4 4 0 0 1-4-4Z" fill="${C.paper}"/><path d="M47 79h38" stroke="${C.navy}" stroke-width="2.6" stroke-linecap="round"/><path d="M58 88h16" stroke="${C.line}" stroke-width="1.6"/>`,
      chest: `<path d="M57 64.5l7 3.5-7 3.5ZM71 64.5l-7 3.5 7 3.5Z" fill="${C.navy}"/><circle cx="64" cy="68" r="1.9" fill="${C.navy}"/>`
    },
    shop: {
      group: 'garment', track: 'everyday:shop',
      body: `<path d="M48 70h34v30a4 4 0 0 1-4 4H52a4 4 0 0 1-4-4Z" fill="${C.teal}"/><path d="M48 70l-4-9M82 70l4-9" stroke="${C.teal}" stroke-width="3" stroke-linecap="round"/><rect x="56" y="84" width="18" height="10" rx="2.5" fill="${C.yellow}"/><rect x="69" y="74" width="8" height="5" rx="1.5" fill="${C.paper}"/>`
    },
    builder: {
      group: 'head', track: 'job:construction',
      head: `<path d="M39 28Q39 7 64 6t25 22Z" fill="${C.yellow}"/><rect x="35" y="25" width="58" height="6.5" rx="3.25" fill="${C.yellowDeep}"/><rect x="61" y="7.5" width="6" height="18" rx="3" fill="${C.yellowDeep}"/>`
    },
    electrician: {
      group: 'garment', track: 'job:electrician',
      body: `<rect x="40" y="86" width="50" height="7.5" rx="3.5" fill="#3A3226"/><rect x="45" y="89" width="4.2" height="13" rx="1.6" fill="${C.yellow}"/><rect x="45.6" y="86.5" width="3" height="4" rx="1" fill="${C.grey}"/><path d="M79 89h6l-1 12h-4Z" fill="${C.grey}"/>`,
      chest: `<path d="M67.5 68.5l-6 9.5h4.5l-2.4 7.5 7.6-10.5h-4.6l2.4-6.5Z" fill="${C.yellow}"/>`
    },
    student: {
      group: 'face', track: 'school',
      face: `<g fill="none" stroke="${C.navy}" stroke-width="2"><circle cx="55.5" cy="35.5" r="7.8"/><circle cx="72.5" cy="35.5" r="7.8"/><path d="M63.3 35.3h1.4M47.7 34 41.5 31.5"/></g>`,
      hand: `<rect x="22" y="85" width="22" height="6" rx="1.6" fill="${C.yellow}"/><rect x="24" y="79" width="19" height="6" rx="1.6" fill="${C.paper}" stroke="${C.line}" stroke-width="1"/><rect x="23" y="73" width="20" height="6" rx="1.6" fill="${C.teal}"/>`
    },
    explorer: {
      group: 'garment', track: 'zero',
      back: `<rect x="25" y="57" width="23" height="35" rx="8" fill="${C.leather}"/><rect x="27.5" y="74" width="13" height="11" rx="3.4" fill="${C.leatherDeep}"/><rect x="31" y="53" width="11" height="6" rx="3" fill="${C.leatherDeep}"/>`,
      body: `<path d="M45 60q9 7 7 26" stroke="${C.leatherDeep}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`
    },
    camp: {
      group: 'head', track: 'camp',
      head: `<path d="M43 24Q44 9 64 9t21 15Z" fill="#E9D9A6"/><path d="M34.5 25.5q29.5-8 59 0 0 5-6 5H40.5q-6 0-6-5Z" fill="#D8C48A"/><path d="M44 20.5q20-4 40 0" stroke="${C.teal}" stroke-width="2.6" fill="none"/>`,
      chest: `<path d="M51 62.5h26l-13 15Z" fill="${C.yellow}"/><circle cx="64" cy="65" r="2.6" fill="${C.yellowDeep}"/>`
    },
    /* Weather gear: own slot groups, so it is added on top of a profession outfit instead of replacing it. */
    umbrella: {
      group: 'wx-hand', track: 'weather',
      over: `<path d="M90 82 87 20" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round"/><path d="M90 82q1 6-4 6" stroke="${C.navy}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
        `<path d="M54 22Q86 -12 118 22q-5.3-4-10.7 0-5.3-4-10.6 0-5.4-4-10.7 0-5.3-4-10.7 0-5.3-4-10.6 0-5.4-4-10.7 0Z" fill="${C.yellow}"/><path d="M86 3.6Q76 10 75.3 22M86 3.6q10 6.4 10.7 18.4" stroke="${C.yellowDeep}" stroke-width="1.6" fill="none"/><circle cx="86" cy="3" r="2" fill="${C.navy}"/>`
    },
    beanie: {
      group: 'head', track: 'weather',
      head: `<path d="M40.5 26Q41 8 64 7.5T87.5 26Z" fill="${C.yellow}"/><rect x="38" y="22.5" width="52" height="7.5" rx="3.75" fill="${C.teal}"/><circle cx="64" cy="6.5" r="5" fill="${C.paper}"/>`
    },
    scarf: {
      group: 'wx-neck', track: 'weather',
      neck: `<path d="M44 57.5Q64 70 85 57l-.6 6.8Q64 76 44.6 64.2Z" fill="${C.yellow}"/><path d="M50 61.6l3 2M58 64.8l2 1.6M70 65l2-1.4M78 62l2.4-1.8" stroke="${C.teal}" stroke-width="2" stroke-linecap="round"/>` +
        `<g class="p-scarf-tail"><path d="M76 63.5l4 17 6.6-2.2-4-16.6Z" fill="${C.yellowDeep}"/><path d="M78.4 73.5l5.6-1.8" stroke="${C.teal}" stroke-width="2"/></g>`
    },
    medal: {
      group: 'award', track: 'achievement',
      chest: `<path d="M57.5 60l6.5 13 6.5-13" fill="none" stroke="${C.teal}" stroke-width="4.2" stroke-linejoin="round"/><circle cx="64" cy="78" r="6.6" class="podi-medal" fill="var(--medal, ${C.yellow})" stroke="var(--medal-deep, ${C.yellowDeep})" stroke-width="2"/><path d="M64 74.6l1 2.2 2.4.2-1.8 1.6.6 2.4-2.2-1.3-2.2 1.3.6-2.4-1.8-1.6 2.4-.2Z" fill="var(--medal-deep, ${C.yellowDeep})"/>`
    }
  };

  const TIER = { gold: ['#FFC83D', '#E0A82A'], silver: ['#D8DDD8', '#A9B0AA'], bronze: ['#D69A62', '#B0773F'] };
  const MOODS = ['idle', 'happy', 'think', 'surprised', 'concerned', 'talk'];

  function resolve(list) {
    const byGroup = {};
    (list || []).forEach(k => { const a = ACCESSORIES[k]; if (a) byGroup[a.group] = k; });
    return Object.values(byGroup);
  }
  const layer = (acc, slot) => acc.map(k => ACCESSORIES[k][slot] || '').join('');

  /* ---------------------------------------------------------------- face */
  function eyes(mood) {
    if (mood === 'happy') return `<g class="p-eyes"><path d="M51 37.5q4.5-6 9 0M68 37.5q4.5-6 9 0" stroke="${C.ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>`;
    const big = mood === 'surprised';
    const pupil = { think: [1.6, -1.8], concerned: [0.2, 1.6] }[mood] || [0.9, 0.9];
    const pr = big ? 2.7 : 3.5;
    const eye = cx => `<ellipse cx="${cx}" cy="35.5" rx="${big ? 6.3 : 5.8}" ry="${big ? 7.6 : 6.6}" fill="${C.eye}"/>` +
      `<circle cx="${cx + pupil[0]}" cy="${35.5 + pupil[1]}" r="${pr}" fill="${C.ink}"/><circle cx="${cx + pupil[0] + 1.2}" cy="${35.5 + pupil[1] - 1.3}" r="1.15" fill="${C.eye}"/>`;
    return `<g class="p-eyes">${eye(55.5)}${eye(72.5)}</g>`;
  }
  function brows(mood) {
    const d = {
      idle: 'M50.5 26.5q5-2.6 10 0M67.5 26.5q5-2.6 10 0',
      talk: 'M50.5 26q5-2.8 10 0M67.5 26q5-2.8 10 0',
      happy: 'M50.5 25q5-3.6 10 0M67.5 25q5-3.6 10 0',
      think: 'M50.5 27h10M67.5 24q5-3.6 10-.5',
      surprised: 'M50.5 23.5q5-3.8 10 0M67.5 23.5q5-3.8 10 0',
      concerned: 'M51 26.5l9.5-3M68 23.5l9.5 3'
    }[mood] || '';
    return `<path class="p-brows" d="${d}" stroke="${C.ink}" stroke-width="2.3" fill="none" stroke-linecap="round"/>`;
  }
  function mouth(mood) {
    switch (mood) {
      case 'happy': return `<path d="M60.5 50.5q7.5 9 15 0Z" fill="${C.ink}"/><path d="M63.5 54.6q4.5 2.4 9 0" stroke="#E86F6F" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      case 'think': return `<path d="M64.5 53.5q3.5 1.2 7-.8" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case 'surprised': return `<ellipse cx="68" cy="53.5" rx="2.6" ry="3.3" fill="${C.ink}"/>`;
      case 'concerned': return `<path d="M63 55q5-3.6 10 0" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case 'talk': return `<ellipse class="p-mouth-talk" cx="68" cy="52.6" rx="4.2" ry="3.1" fill="${C.ink}"/>`;
      default: return `<path d="M62.5 51.5q5.5 4.6 11 0" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
  }

  /* ---------------------------------------------------------------- clay (Soft 3D experiment)
   * Same silhouette and layers; dimension comes from shared gradient overlays (no SVG filters, so it
   * stays cheap on phones) and a minimal face: solid oval eyes with one catch-light, no brows. */
  let clayId = 0;
  const clayDefs = id => `<defs><radialGradient id="${id}s" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#1E2A3B" stop-opacity="0"/><stop offset="1" stop-color="#1E2A3B" stop-opacity=".3"/></radialGradient>` +
    `<radialGradient id="${id}c"><stop offset="0" stop-color="#1E2A3B" stop-opacity=".3"/><stop offset="1" stop-color="#1E2A3B" stop-opacity="0"/></radialGradient></defs>`;
  function clayEyes(mood) {
    if (mood === 'happy') return `<g class="p-eyes"><path d="M51.5 37q4-5 8 0M68.5 37q4-5 8 0" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`;
    const big = mood === 'surprised', dy = mood === 'think' ? -1.5 : mood === 'concerned' ? 1.2 : 0, dx = mood === 'think' ? 1.4 : 0;
    const eye = cx => `<ellipse cx="${cx + dx}" cy="${36 + dy}" rx="${big ? 4 : 3.4}" ry="${big ? 5.2 : 4.5}" fill="${C.ink}"/><circle cx="${cx + dx + 1.2}" cy="${34.4 + dy}" r="1.25" fill="#fff"/>`;
    return `<g class="p-eyes">${eye(55.5)}${eye(72.5)}</g>`;
  }
  function clayMouth(mood) {
    if (mood === 'happy') return `<path d="M63 51.5q5 5.4 10 0Z" fill="${C.ink}"/>`;
    if (mood === 'surprised') return `<ellipse cx="68" cy="53" rx="2" ry="2.5" fill="${C.ink}"/>`;
    if (mood === 'talk') return `<ellipse class="p-mouth-talk" cx="68" cy="52.6" rx="3.2" ry="2.4" fill="${C.ink}"/>`;
    if (mood === 'concerned') return `<path d="M64.5 54.5q3.5-2.4 7 0" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return `<path d="M64.5 52q3.5 3 7 0" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }

  /* ---------------------------------------------------------------- shared geometry */
  const BODY = `<path class="p-o p-body" d="M42 104c-8-12-8-32 0-44 6-8 14-10 22-10 10 0 20 4 24 14 6 14 4 30-2 40Z" fill="${C.body}"/>`;
  const BELLY = `<ellipse class="p-belly" cx="65" cy="85" rx="14.5" ry="16" fill="${C.belly}"/>`;
  const HEAD = `<circle class="p-o" cx="64" cy="40" r="25" fill="${C.body}"/>`;
  const MUZZLE = `<ellipse class="p-muzzle" cx="68" cy="49.5" rx="14" ry="9.5" fill="${C.muzzle}"/>`;
  const NOSE = `<circle cx="70.5" cy="46.2" r="1.1" fill="${C.deep}"/><circle cx="75.5" cy="45.8" r="1.1" fill="${C.deep}"/>`;
  const TAIL = `<path class="p-o p-tail" d="M41 93C27 97 12 93 7 80c10 5 21 4 33-2Z" fill="${C.body}"/>`;
  const TAIL_PLATES = `<g fill="${C.plate}"><circle cx="28" cy="80.6" r="3.6"/><circle cx="18" cy="81.6" r="3"/></g>`;
  const PLATES = [[53.6, 15.6, 6.6], [43.6, 24.6, 6.3], [39, 36.6, 5.9], [39.6, 62, 5.4], [37.4, 77, 4.8]];
  const PLATES_SVG = `<g class="p-plates" fill="${C.plate}">${PLATES.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  const leg = (side, rx) => `<rect class="p-leg-${side}" x="${side === 'l' ? 46 : 67}" y="96" width="15" height="14" rx="${rx}" fill="${C.deep}"/>`;
  const ARM_L = `<rect class="p-o" x="34.5" y="65" width="9" height="19" rx="4.5" fill="${C.body}" transform="rotate(24 39 67)"/>`;
  const ARM_R = `<rect class="p-o" x="84.5" y="63" width="9" height="19" rx="4.5" fill="${C.body}" transform="rotate(-24 89 65)"/>`;

  /* ---------------------------------------------------------------- plush (Soft 3D v2)
   * Pre-rendered layers: every body part and accessory is a small WebP baked once from the shapes in
   * this file by shared/plush/build.html (height-map lighting, velvet rim, fibre fuzz, masked AO).
   * The rig groups, classes and pivots are unchanged, so every animation still works. Only the face
   * stays live vector: minimal glossy bead eyes, a stitched mouth and soft blush, so moods stay instant. */
  const SCRIPT = document.currentScript && document.currentScript.src;
  const PLUSH_BASE = (SCRIPT ? SCRIPT.replace(/[^/]*$/, '') : 'shared/') + 'plush/';
  const FULL = [0, -14, 120, 134];
  const SCARF_TAIL_BOX = [75, 61, 13, 21];
  const splitScarf = m => { const i = m.indexOf('<g class="p-scarf-tail">'); return i < 0 ? [m, ''] : [m.slice(0, i), m.slice(i + 24, m.lastIndexOf('</g>'))]; };
  const tierFill = (m, t) => m.replace(/var\(--medal, [^)]*\)/g, TIER[t][0]).replace(/var\(--medal-deep, [^)]*\)/g, TIER[t][1]);
  /** Sprite definitions: consumed by the build page (to bake) and by render() (names and boxes). */
  function plushDefs() {
    const body = BODY.replace('-2 40Z', '-2 40q-22 7-44 0Z') + BELLY, defs = [];
    const add = (name, src, opts, ao, box) => defs.push({ name: 'podi-' + name, kind: 'colour', box: box || FULL, scale: 3, src, opts, ao });
    add('tail', TAIL_PLATES + TAIL, { depth: 5, lift: 7 });
    add('plates', PLATES_SVG, { depth: 2.6, lift: 5, fuzz: .2, spec: .2 });
    add('leg-l', leg('l', 7), { depth: 3.6, lift: 5 }, [{ recv: leg('r', 7), dx: 1.4, dy: 0, blur: 1.6, op: .3 }]);
    add('leg-r', leg('r', 7), { depth: 3.6, lift: 5 });
    const trunk = BODY.replace('-2 40Z', '-2 40q-22 7-44 0Z');
    add('body', trunk, { depth: 10, lift: 11, amb: .3 }, [{ recv: leg('l', 7) + leg('r', 7) + TAIL, dy: 3.5, blur: 2.6, op: .42 }]);
    add('belly', BELLY, { depth: 6, lift: 3.4, amb: .36, rim: .22, fuzz: .25 }, [{ recv: trunk, dx: .6, dy: 1.4, blur: 1.4, op: .22 }]);
    add('arm-l', ARM_L, { depth: 2.8, lift: 5 }, [{ recv: body, dx: 1.5, dy: 2, blur: 1.8, op: .32 }]);
    add('arm-r', ARM_R, { depth: 2.8, lift: 5 }, [{ recv: body, dx: 1.5, dy: 2, blur: 1.8, op: .32 }]);
    add('head', HEAD, { depth: 10, lift: 12, amb: .3 }, [{ recv: body + PLATES_SVG, dy: 4, blur: 3, op: .45 }]);
    add('muzzle', MUZZLE + NOSE, { depth: 5, lift: 7, rim: .2 }, [{ recv: HEAD, self: MUZZLE, dx: .8, dy: 1.8, blur: 1.6, op: .3 }]);
    Object.keys(ACCESSORIES).forEach(k => {
      const a = ACCESSORIES[k];
      ['back', 'body', 'hand', 'face', 'head', 'neck', 'chest', 'over'].forEach(slot => {
        if (!a[slot]) return;
        let m = a[slot];
        const recv = { head: HEAD, face: HEAD + MUZZLE, body: body, hand: body, neck: body + HEAD, chest: body, over: HEAD + body }[slot] || '';
        const ao = recv ? [{ recv, dx: slot === 'over' ? 4 : 1, dy: slot === 'over' ? 9 : 2, blur: slot === 'over' ? 4 : 1.8, op: slot === 'over' ? .22 : .35 }] : null;
        const o = { depth: slot === 'face' ? 1 : 2.4, lift: 5, fuzz: .22, rimR: .7 };
        if (k === 'scarf') {
          const [main, tail] = splitScarf(m);
          add(`${k}-${slot}`, main, o, ao);
          add(`${k}-tail`, tail, o, null, SCARF_TAIL_BOX);
        } else if (k === 'medal') {
          Object.keys(TIER).forEach(t => add(`${k}-${slot}-${t}`, tierFill(m, t), o, ao));
        } else add(`${k}-${slot}`, m, o, ao);
      });
    });
    return defs;
  }
  const img = (name, box = FULL) => `<image href="${PLUSH_BASE}${name}.webp" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" preserveAspectRatio="none"/>`;
  const plushLayer = (acc, slot, tier) => acc.map(k => {
    if (!ACCESSORIES[k][slot]) return '';
    if (k === 'scarf') return img(`podi-scarf-${slot}`) + `<g class="p-scarf-tail">${img('podi-scarf-tail', SCARF_TAIL_BOX)}</g>`;
    if (k === 'medal') return img(`podi-medal-${slot}-${TIER[tier] ? tier : 'gold'}`);
    return img(`podi-${k}-${slot}`);
  }).join('');
  let plushId = 0;
  function plushFace(mood, id) {
    const bead = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy + .9}" rx="${rx + 1.3}" ry="${ry + 1.1}" fill="url(#${id}o)"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id}e)"/><ellipse cx="${cx - rx * .3}" cy="${cy - ry * .38}" rx="${rx * .36}" ry="${ry * .3}" fill="#fff" opacity=".92"/>` +
      `<circle cx="${cx + rx * .42}" cy="${cy + ry * .42}" r="${rx * .16}" fill="#fff" opacity=".45"/>`;
    const stitch = (d, w = 2.3) => `<path d="${d}" stroke="${C.ink}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const big = mood === 'surprised', dy = mood === 'think' ? -1.6 : mood === 'concerned' ? 1.2 : 0, dx = mood === 'think' ? 1.3 : 0;
    const eyes = mood === 'happy'
      ? `<g class="p-eyes">${stitch('M52.2 37.4q3.3-4.2 6.6 0M69.2 37.4q3.3-4.2 6.6 0', 2.6)}</g>`
      : `<g class="p-eyes">${bead(55.5 + dx, 36.2 + dy, big ? 3.6 : 3, big ? 4.4 : 3.7)}${bead(72.5 + dx, 36.2 + dy, big ? 3.6 : 3, big ? 4.4 : 3.7)}</g>`;
    const mouth = {
      happy: `<path d="M63.6 51.6q4.4 5.6 8.8 0Z" fill="${C.ink}"/><path d="M65.6 54.2q2.4 1.4 4.8 0" stroke="#E98A8A" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
      surprised: `<ellipse cx="68" cy="53.4" rx="1.9" ry="2.3" fill="${C.ink}"/>`,
      talk: `<ellipse class="p-mouth-talk" cx="68" cy="52.8" rx="2.9" ry="2.2" fill="${C.ink}"/>`,
      concerned: stitch('M64.8 54.6q3.2-2.2 6.4 0', 2),
      think: stitch('M65 53.2q2.6 1 5.6-.6', 2)
    }[mood] || stitch('M64.6 52.4q3.4 2.8 6.8 0', 2);
    const blush = `<ellipse cx="47.6" cy="46.6" rx="4.6" ry="2.9" fill="url(#${id}k)"/><ellipse cx="85.2" cy="46" rx="3.6" ry="2.6" fill="url(#${id}k)"/>`;
    return blush + eyes + mouth;
  }
  const plushDefsSvg = id => `<defs>` +
    `<radialGradient id="${id}e" cx=".38" cy=".32" r=".72"><stop offset="0" stop-color="#4B5A70"/><stop offset=".45" stop-color="#1E2A3B"/><stop offset="1" stop-color="#0B1119"/></radialGradient>` +
    `<radialGradient id="${id}o"><stop offset=".55" stop-color="#0B3B39" stop-opacity=".34"/><stop offset="1" stop-color="#0B3B39" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}k"><stop offset="0" stop-color="#F28B82" stop-opacity=".5"/><stop offset="1" stop-color="#F28B82" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}c"><stop offset="0" stop-color="#1E2A3B" stop-opacity=".42"/><stop offset=".55" stop-color="#1E2A3B" stop-opacity=".16"/><stop offset="1" stop-color="#1E2A3B" stop-opacity="0"/></radialGradient></defs>`;

  /* ---------------------------------------------------------------- book (Living Picture-Book)
   * Opt-in two-tone flat: every volume is a shade fill with a lit copy offset toward the top-left
   * light and clipped to the silhouette, so the shadow side reads as one crisp flat tone (no
   * gradients, no filters, no outlines). Same groups, classes and pivots as 'flat', so every
   * animation hook still works. `view: 'back'` draws Podi from behind (head turned a little to the
   * right, spine plates, tail towards the viewer) for over-the-shoulder shots. */
  let bookId = 0;
  const BK = {
    lit: C.body, shade: V('shade', '#1D8079'), belly: C.belly, bellyS: V('belly-shade', '#F4CF7C'),
    muzzle: C.muzzle, muzzleS: V('muzzle-shade', '#45A398'), plate: C.plate, plateS: V('plate-shade', '#E8A923'), blush: '#F0877C'
  };
  const BODY_D = 'M42 104c-8-12-8-32 0-44 6-8 14-10 22-10 10 0 20 4 24 14 6 14 4 30-2 40Z';
  const TAIL_D = 'M41 93C27 97 12 93 7 80c10 5 21 4 33-2Z';
  const two = (id, shape, lit, dx, dy) => `<g clip-path="url(#${id})"><g transform="translate(${dx} ${dy})">${shape.replace(/fill="[^"]*"/, `fill="${lit}"`)}</g></g>`;
  const plates2 = list => `<g class="p-plates">${list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${BK.plateS}"/><circle cx="${x - r * .2}" cy="${y - r * .24}" r="${r * .8}" fill="${BK.plate}"/>`).join('')}</g>`;
  function bookFront(acc, mood, id) {
    const body = `<path d="${BODY_D}" fill="${BK.shade}"/>`, head = `<circle cx="64" cy="40" r="25" fill="${BK.shade}"/>`;
    const belly = `<ellipse cx="65" cy="85" rx="14.5" ry="16" fill="${BK.bellyS}"/>`, muzzle = `<ellipse cx="68" cy="49.5" rx="14" ry="9.5" fill="${BK.muzzleS}"/>`;
    const tail = `<path d="${TAIL_D}" fill="${BK.shade}"/>`;
    return `<defs><clipPath id="${id}b"><path d="${BODY_D}"/></clipPath><clipPath id="${id}h"><circle cx="64" cy="40" r="25"/></clipPath>` +
      `<clipPath id="${id}y"><ellipse cx="65" cy="85" rx="14.5" ry="16"/></clipPath><clipPath id="${id}m"><ellipse cx="68" cy="49.5" rx="14" ry="9.5"/></clipPath><clipPath id="${id}t"><path d="${TAIL_D}"/></clipPath></defs>` +
      `<ellipse class="p-ground" cx="62" cy="110.5" rx="28" ry="4.6" fill="#1E2A3B" opacity=".13"/>` +
      `<g class="p-all">` + layer(acc, 'back') + tail + two(`${id}t`, tail, BK.lit, -1, -3.4) + TAIL_PLATES +
      plates2(PLATES) +
      `<g class="p-legs" fill="${C.deep}">${leg('l', 6)}${leg('r', 6)}</g>` +
      `<g class="p-breathe">` + body + two(`${id}b`, body, BK.lit, -6, -3) + belly + two(`${id}y`, belly, BK.belly, -2.6, -3) +
      layer(acc, 'body') + layer(acc, 'hand') +
      `<g class="p-arm-l">${ARM_L}</g><g class="p-arm-r">${ARM_R.replace(C.body, BK.shade)}</g>` +
      `<g class="p-head">` + head + two(`${id}h`, head, BK.lit, -4.5, -4.5) + muzzle + two(`${id}m`, muzzle, BK.muzzle, -1.6, -2.2) + NOSE +
      `<ellipse cx="47.6" cy="46.4" rx="4.4" ry="2.7" fill="${BK.blush}" opacity=".42"/><ellipse cx="84.6" cy="45.6" rx="3.2" ry="2.4" fill="${BK.blush}" opacity=".34"/>` +
      clayEyes(mood) + clayMouth(mood) + layer(acc, 'face') + layer(acc, 'head') + `</g>` +
      layer(acc, 'neck') + layer(acc, 'chest') + `</g>` + layer(acc, 'over') + `</g>`;
  }
  function bookBack(acc, id) {
    const BD = 'M41 104c-7-14-7-31 1-43 6-8 14-11 22-11s16 3 22 11c8 12 8 29 1 43Z';
    const TB = 'M52 97C42 106 26 111 9 107c13-3 26-9 36-17Z';
    const body = `<path d="${BD}" fill="${BK.shade}"/>`, head = `<circle cx="63" cy="40" r="25" fill="${BK.shade}"/>`, tail = `<path d="${TB}" fill="${BK.shade}"/>`;
    const pack = ACCESSORIES.explorer && acc.includes('explorer') ? `<g transform="translate(27.5 6)">${ACCESSORIES.explorer.back}</g>` : '';
    return `<defs><clipPath id="${id}b"><path d="${BD}"/></clipPath><clipPath id="${id}h"><circle cx="63" cy="40" r="25"/></clipPath><clipPath id="${id}t"><path d="${TB}"/></clipPath></defs>` +
      `<ellipse class="p-ground" cx="60" cy="110.5" rx="30" ry="4.8" fill="#1E2A3B" opacity=".13"/>` +
      `<g class="p-all">` +
      `<g class="p-arm-l">${ARM_L}</g><g class="p-arm-r">${ARM_R.replace(C.body, BK.shade)}</g>` +
      `<g class="p-legs" fill="${C.deep}"><rect class="p-leg-l" x="45" y="97" width="15" height="13" rx="6"/><rect class="p-leg-r" x="68" y="97" width="15" height="13" rx="6"/></g>` +
      `<g class="p-breathe">` + body + two(`${id}b`, body, BK.lit, -6, -2) +
      tail + two(`${id}t`, tail, BK.lit, -1.5, -3) + `<g fill="${BK.plate}"><circle cx="30" cy="103" r="3.4"/><circle cx="19" cy="106" r="2.8"/></g>` +
      `<g class="p-head"><ellipse cx="84" cy="49" rx="10" ry="8" fill="${BK.muzzleS}"/>` + head + two(`${id}h`, head, BK.lit, -5, -4) +
      `<ellipse cx="85.6" cy="45" rx="3" ry="2.2" fill="${BK.blush}" opacity=".3"/>` + plates2([[63, 15, 6.2], [63, 27.5, 5.6]]) + layer(acc, 'head') + `</g>` +
      plates2([[64, 62, 5.6], [64, 75.5, 5.2], [64, 88.5, 4.6]]) + pack +
      layer(acc, 'neck') + `</g>` + layer(acc, 'over') + `</g>`;
  }

  /**
   * @param {object} o
   * @param {'idle'|'happy'|'think'|'surprised'|'concerned'|'talk'} [o.mood]
   * @param {string[]} [o.acc] accessory keys
   * @param {'idle'|'wave'|'walk'|'celebrate'|'nod'|'point'|'tilt'|'talk'|'still'} [o.anim]
   * @param {'flat'|'iso'|'line'|'clay'|'plush'} [o.variant]
   * @param {'gold'|'silver'|'bronze'} [o.medalTier]
   * @param {number} [o.size]
   * @param {string} [o.label] accessible name; omitted → decorative
   */
  function render(o = {}) {
    const acc = resolve(o.acc), variant = o.variant || 'flat', size = o.size || 96;
    const mood = MOODS.includes(o.mood) ? o.mood : (o.anim === 'talk' ? 'talk' : 'idle');
    const tier = TIER[o.medalTier] ? `style="--medal:${TIER[o.medalTier][0]};--medal-deep:${TIER[o.medalTier][1]}"` : '';
    const a11y = o.label ? `role="img" aria-label="${String(o.label).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}"` : 'aria-hidden="true"';
    const open = `<svg class="podi podi--${variant} podi-anim-${o.anim || 'idle'} podi-mood-${mood} ${o.cls || ''}" viewBox="0 0 120 120" width="${size}" height="${size}" ${a11y} ${tier} focusable="false" data-acc="${acc.join(' ')}">`;
    if (variant === 'book') {
      const id = `pb${++bookId}`, back = o.view === 'back';
      return open.replace('class="podi ', `class="podi${back ? ' podi-back' : ''} `) + (back ? bookBack(acc, id) : bookFront(acc, mood, id)) + `</svg>`;
    }
    if (variant === 'plush') {
      const id = `pp${++plushId}`, L = (slot) => plushLayer(acc, slot, o.medalTier);
      return open + plushDefsSvg(id) +
        `<ellipse cx="63" cy="111" rx="33" ry="6.5" fill="url(#${id}c)"/><ellipse cx="64" cy="110" rx="21" ry="3.4" fill="url(#${id}c)"/>` +
        `<g class="p-all">` + L('back') + img('podi-tail') + `<g class="p-plates">${img('podi-plates')}</g>` +
        `<g class="p-legs"><g class="p-leg-r">${img('podi-leg-r')}</g><g class="p-leg-l">${img('podi-leg-l')}</g></g>` +
        `<g class="p-breathe">` + img('podi-body') + img('podi-belly') + L('body') + L('hand') +
        `<g class="p-arm-l">${img('podi-arm-l')}</g><g class="p-arm-r">${img('podi-arm-r')}</g>` +
        `<g class="p-head">${img('podi-head')}${img('podi-muzzle')}${plushFace(mood, id)}${L('face')}${L('head')}</g>` +
        L('neck') + L('chest') + `</g>` + L('over') + `</g></svg>`;
    }
    const shade = variant === 'iso'
      ? `<path class="p-shade" d="M80 56c9 9 12 30 6 48h-8c6-16 6-34 2-48Z"/>` : '';
    const headShade = variant === 'iso' ? `<path class="p-shade" d="M81 21a25 25 0 0 1-5 42c8-12 9-28 5-42Z"/>` : '';
    const clay = variant === 'clay', cid = clay ? `pc${++clayId}` : '', S = `url(#${cid}s)`;
    const ov = (tag) => (clay ? tag.replace(/fill="[^"]*"/, `fill="${S}"`).replace(/class="[^"]*"/, 'class="p-clay"') : '');
    return open +
      (clay ? clayDefs(cid) + `<ellipse cx="62" cy="110" rx="30" ry="6" fill="url(#${cid}c)"/>` : '') +
      `<g class="p-all">` +
      layer(acc, 'back') +
      TAIL_PLATES +
      TAIL + ov(TAIL) +
      PLATES_SVG +
      (clay ? `<g fill="${S}">${PLATES.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>` : '') +
      `<g class="p-legs" fill="${C.deep}">${leg('l', clay ? 7 : 6)}${leg('r', clay ? 7 : 6)}</g>` +
      `<g class="p-breathe">` +
      BODY + ov(BODY) + BELLY + ov(BELLY) +
      shade + layer(acc, 'body') + layer(acc, 'hand') +
      `<g class="p-arm-l">${ARM_L}</g>` +
      `<g class="p-arm-r">${ARM_R}</g>` +
      `<g class="p-head">${HEAD}${ov(HEAD)}${headShade}` +
      MUZZLE + ov(MUZZLE) +
      NOSE +
      (clay ? clayEyes(mood) + clayMouth(mood) : eyes(mood) + brows(mood) + mouth(mood)) + layer(acc, 'face') + layer(acc, 'head') + `</g>` +
      layer(acc, 'neck') + layer(acc, 'chest') +
      `</g>` + layer(acc, 'over') + `</g></svg>`;
  }

  window.PODI = {
    render,
    MOODS,
    ACCESSORIES: Object.keys(ACCESSORIES),
    info: k => ACCESSORIES[k] && { group: ACCESSORIES[k].group, track: ACCESSORIES[k].track },
    plushDefs
  };
})();
