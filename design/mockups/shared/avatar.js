/*
 * POD learner avatar — layered SVG rig (Design Lab proposal; final character art pending approval).
 * The learner's avatar is the main character on the map; Podi travels alongside as companion.
 *
 * One rig, independent layers in fixed slots (back → front):
 *   shadow → hair-back → backpack → legs/bottom → shoes → arm-l → torso/top → extra (scarf, pin) →
 *   arm-r → neck → head [ears, face, eyewear] → hair-front → hat
 * All option values are whitelisted keys; colours come only from the palettes below, so no
 * user-supplied value is ever written into SVG markup.
 */
(function () {
  'use strict';

  const SKIN = ['#F3D2B5', '#E7B892', '#C98F6B', '#B27A55', '#8A5A3C', '#5E3B28'];
  const HAIR_C = ['#2A211C', '#5C4330', '#8E4A2B', '#D9B26A', '#A8A69A', '#127370'];
  const TOP_C = ['#127370', '#FFC83D', '#1E2A3B', '#E2725B', '#8E7CC3', '#F4EFE6', '#4F8A5E'];
  const BOTTOM_C = ['#1E2A3B', '#3F6E9E', '#B59B6A', '#3B3F46', '#127370', '#8E4A2B'];
  const HAIR = ['short', 'curly', 'long', 'bun', 'braids', 'buzz'];
  const TOPS = ['tee', 'hoodie', 'jacket'];
  const BOTTOMS = ['trousers', 'shorts', 'skirt'];
  const HATS = ['none', 'cap', 'headphones', 'strawhat', 'bandana'];
  const EYES = ['none', 'glasses', 'shades'];
  const EXTRAS = ['none', 'backpack', 'scarf', 'starpin'];
  /** Cosmetics that are earned through map surprises rather than available from the start. */
  const UNLOCKABLE = { strawhat: 'hat', bandana: 'hat', starpin: 'extra' };

  const DEFAULT = { skin: 2, hair: 'short', hairC: 1, top: 'hoodie', topC: 0, bottom: 'trousers', bottomC: 0, hat: 'none', eyes: 'none', extra: 'backpack' };

  const pick = (list, v, d) => (list.includes(v) ? v : d);
  const idx = (list, v, d) => (Number.isInteger(v) && v >= 0 && v < list.length ? v : d);
  function clean(c = {}) {
    return {
      skin: idx(SKIN, c.skin, DEFAULT.skin), hair: pick(HAIR, c.hair, DEFAULT.hair), hairC: idx(HAIR_C, c.hairC, DEFAULT.hairC),
      top: pick(TOPS, c.top, DEFAULT.top), topC: idx(TOP_C, c.topC, DEFAULT.topC),
      bottom: pick(BOTTOMS, c.bottom, DEFAULT.bottom), bottomC: idx(BOTTOM_C, c.bottomC, DEFAULT.bottomC),
      hat: pick(HATS, c.hat, 'none'), eyes: pick(EYES, c.eyes, 'none'), extra: pick(EXTRAS, c.extra, 'none')
    };
  }
  const shade = (hex, k = -0.16) => {
    const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + (k < 0 ? v * k : (255 - v) * k))));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
  };
  const INK = '#1E2A3B', TEAL = '#127370', YEL = '#FFC83D', YEL_D = '#E0A82A', CREAM = '#FBF8F3';

  /* ------------------------------------------------------------ hair */
  function hairBack(st, c) {
    if (st === 'long') return `<path d="M17 27Q16 10 32 10T47 27V49Q47 52 44 52H20Q17 52 17 49Z" fill="${c}"/>`;
    if (st === 'bun') return `<circle cx="32" cy="9.5" r="6.2" fill="${c}"/>`;
    if (st === 'braids') return `<g fill="${c}">${[33, 39, 45, 51].map(y => `<ellipse cx="17.2" cy="${y}" rx="3.1" ry="3.6"/><ellipse cx="46.8" cy="${y}" rx="3.1" ry="3.6"/>`).join('')}</g><g fill="${YEL}"><rect x="15" y="54" width="4.4" height="2.6" rx="1.3"/><rect x="44.6" y="54" width="4.4" height="2.6" rx="1.3"/></g>`;
    return '';
  }
  function hairFront(st, c) {
    switch (st) {
      case 'curly': return `<g fill="${c}">${[[19, 22, 5], [22, 15.5, 5.4], [28, 11.5, 5.6], [35, 11, 5.6], [41.5, 14, 5.4], [45.4, 20.5, 5], [25, 18, 4.2], [38.5, 17.5, 4.4], [31.5, 16.5, 4.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
      case 'long': return `<path d="M17.6 28Q17 11 32 11T46.4 28Q44 19 36 17.5Q30 22 18.6 26.6Z" fill="${c}"/>`;
      case 'bun': return `<path d="M18 26Q18.4 13 32 13T46 26Q41 18.8 32 18.8T18 26Z" fill="${c}"/>`;
      case 'braids': return `<path d="M17.6 28Q17.4 12 32 12T46.4 28Q43 19.5 32 19.5Q31 16.5 28 16.6Q21.5 18 17.6 28Z" fill="${c}"/>`;
      case 'buzz': return `<path d="M18.6 23.5Q19.4 12.4 32 12.4T45.4 23.5Q40.5 17.6 32 17.6T18.6 23.5Z" fill="${c}" opacity=".88"/>`;
      default: return `<path d="M17.8 27Q16.6 11 32 11.2Q46.2 11.4 46.2 25.6Q43.8 19.4 36 18.2Q27 17.6 22.4 21.6Q19.6 24 17.8 27Z" fill="${c}"/>`;
    }
  }

  /* ------------------------------------------------------------ hat, eyewear, extras */
  function hat(k) {
    switch (k) {
      case 'cap': return `<path d="M18 21.5Q18.4 8.6 32 8.6T46 21.5Z" fill="${TEAL}"/><path d="M15.5 21.2Q32 17.6 48.5 21.2Q49 24.2 46 24.2H18Q15 24.2 15.5 21.2Z" fill="${shade(TEAL)}"/><circle cx="32" cy="9.4" r="1.6" fill="${YEL}"/><path d="M26 12.4Q30 10.6 34 11.2" stroke="${YEL}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
      case 'headphones': return `<path d="M17.4 27Q17 8.6 32 8.6T46.6 27" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="13.4" y="22.4" width="7" height="11" rx="3.2" fill="${TEAL}"/><rect x="43.6" y="22.4" width="7" height="11" rx="3.2" fill="${TEAL}"/><rect x="15.6" y="25" width="2.6" height="5.8" rx="1.3" fill="${YEL}"/><rect x="45.8" y="25" width="2.6" height="5.8" rx="1.3" fill="${YEL}"/>`;
      case 'strawhat': return `<ellipse cx="32" cy="18.6" rx="23" ry="5.4" fill="#E9C873"/><path d="M21 18.6Q21 6.6 32 6.6T43 18.6Z" fill="#F0D58E"/><path d="M21.2 15.4Q32 18.2 42.8 15.4V18.4Q32 21 21.2 18.4Z" fill="${TEAL}"/><path d="M12 19.4Q32 23.4 52 19.4" stroke="#D2AE55" stroke-width="1.1" fill="none"/>`;
      case 'bandana': return `<path d="M18.4 20.4Q32 14 45.6 20.4L45.2 24.6Q32 19.6 18.8 24.6Z" fill="${TEAL}"/><circle cx="26" cy="20.6" r=".95" fill="${YEL}"/><circle cx="32" cy="19.2" r=".95" fill="${YEL}"/><circle cx="38" cy="20.6" r=".95" fill="${YEL}"/><path d="M45 21.6l5.6-2.4-1.4 4.4 2.4 3.6-6.4-2.4Z" fill="${shade(TEAL)}"/>`;
      default: return '';
    }
  }
  function eyewear(k) {
    if (k === 'glasses') return `<g fill="none" stroke="${INK}" stroke-width="1.4"><circle cx="26.4" cy="28.4" r="4.3"/><circle cx="37.6" cy="28.4" r="4.3"/><path d="M30.7 28.2h2.6M22.1 27.6 18.6 26.4M41.9 27.6l3.5-1.2"/></g>`;
    if (k === 'shades') return `<g fill="${INK}"><rect x="21.6" y="25.4" width="9.4" height="6" rx="2.8"/><rect x="33" y="25.4" width="9.4" height="6" rx="2.8"/><rect x="30.4" y="26.6" width="3.2" height="1.4"/></g><path d="M23.4 27.2h3" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`;
    return '';
  }
  function extraBack(k) {
    return k === 'backpack' ? `<rect x="15" y="44" width="34" height="22" rx="7" fill="${YEL_D}"/><rect x="18" y="41.6" width="28" height="7" rx="3.5" fill="${YEL}"/>` : '';
  }
  function extraFront(k, topC) {
    if (k === 'backpack') return `<path d="M22.6 45.4l2.6 18M41.4 45.4l-2.6 18" stroke="${YEL}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (k === 'scarf') return `<path d="M22.4 43.4Q32 49.4 41.6 43.4L41 47.8Q32 52.6 23 47.8Z" fill="${YEL}"/><path d="M36 48.6l1.2 10.2 4 -1-1.4-10.4Z" fill="${YEL_D}"/>`;
    if (k === 'starpin') return `<path d="M37.4 50.2l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4Z" fill="${YEL}" stroke="${topC === YEL ? INK : YEL_D}" stroke-width=".7" stroke-linejoin="round"/>`;
    return '';
  }

  /* ------------------------------------------------------------ clothing */
  function top(st, c) {
    const d = shade(c), torso = `<path d="M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z" fill="${c}"/>`;
    if (st === 'hoodie') return `<path d="M23.6 43.6Q32 49.6 40.4 43.6L39 41.4H25Z" fill="${d}"/>` + torso +
      `<path d="M25 59.6h14v4.6Q39 66 37.4 66H26.6Q25 66 25 64.2Z" fill="${d}"/><path d="M29.4 46.8v5.6M34.6 46.8v5.6" stroke="${c === '#F4EFE6' ? INK : CREAM}" stroke-width="1.1" stroke-linecap="round"/>`;
    if (st === 'jacket') return torso + `<path d="M28.6 42.6h6.8L34 67h-4Z" fill="${CREAM}"/><path d="M32 46v21" stroke="${d}" stroke-width="1"/><path d="M28 42.6l2.6 7.4-3.4 1.6ZM36 42.6l-2.6 7.4 3.4 1.6Z" fill="${d}"/>`;
    return torso + `<path d="M27.6 42.6Q32 46.6 36.4 42.6" stroke="${d}" stroke-width="1.4" fill="none"/>`;
  }
  function bottom(st, c, skin) {
    const d = shade(c);
    if (st === 'skirt') return `<rect class="av-leg-l" x="25" y="66" width="6" height="19" rx="3" fill="${skin}"/><rect class="av-leg-r" x="33" y="66" width="6" height="19" rx="3" fill="${skin}"/><path d="M21.4 64H42.6L45.6 75.4Q46 77 44.4 77H19.6Q18 77 18.4 75.4Z" fill="${c}"/><path d="M26 66.4 25 76M32 66.4V76M38 66.4l1 9.6" stroke="${d}" stroke-width="1"/>`;
    if (st === 'shorts') return `<g class="av-leg-l"><rect x="24.6" y="64" width="7" height="22" rx="3.4" fill="${skin}"/><rect x="23.6" y="64" width="8.6" height="11" rx="3" fill="${c}"/></g><g class="av-leg-r"><rect x="32.4" y="64" width="7" height="22" rx="3.4" fill="${skin}"/><rect x="31.8" y="64" width="8.6" height="11" rx="3" fill="${c}"/></g>`;
    return `<rect class="av-leg-l" x="24.4" y="63" width="7.4" height="23" rx="3.6" fill="${c}"/><rect class="av-leg-r" x="32.2" y="63" width="7.4" height="23" rx="3.6" fill="${d}"/>`;
  }

  /* ------------------------------------------------------------ weather gear
   * Added on top of the learner's look; never replaces a chosen hat or extra:
   *   rain / storm → umbrella + open raincoat + rain boots; snow → beanie (only if no hat), scarf, mittens;
   *   wind → scarf with a fluttering tail. Sunny, cloudy and fog need no gear. */
  let clayN = 0, bookN = 0;
  const GEAR = { rain: 'rain', storm: 'rain', snow: 'snow', wind: 'wind' };
  const umbrella = () => `<g class="av-umbrella"><path d="M45.8 63 46.4 6" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="M22 7Q46.4 -17 70.8 7q-4.9-3.4-9.8 0-4.9-3.4-9.7 0-4.9-3.4-9.8 0-4.9-3.4-9.7 0-4.9-3.4-9.8 0Z" fill="${TEAL}"/>` +
    `<path d="M46.4 -5Q38 0 36.6 7M46.4 -5q8.4 5 9.8 12" stroke="${shade(TEAL)}" stroke-width="1.2" fill="none"/><circle cx="46.4" cy="-5.6" r="1.4" fill="${YEL}"/></g>`;
  const beanie = () => `<path d="M18.2 22.4Q18.6 9.6 32 9.6T45.8 22.4Z" fill="${YEL}"/><rect x="16.8" y="19.6" width="30.4" height="5.4" rx="2.7" fill="${TEAL}"/><circle cx="32" cy="8.8" r="3" fill="${CREAM}"/>`;
  const scarf = (flutter) => `<path d="M22.4 43.4Q32 49.4 41.6 43.4L41 47.8Q32 52.6 23 47.8Z" fill="${YEL}"/><path d="M26 46.6l1.6.9M31.4 48.4h1.6M37 47.4l1.6-.8" stroke="${TEAL}" stroke-width="1.2" stroke-linecap="round"/>` +
    `<g class="${flutter ? 'av-scarf-tail' : ''}"><path d="M37 48.4${flutter ? 'l9.6 3.2 1.6-3.8-10-2.4Z' : 'l1.2 10.2 4-1-1.4-10.4Z'}" fill="${YEL_D}"/></g>`;
  const raincoat = () => `<path d="M20.4 51Q20.4 42.8 28 42.2h1.4L27.6 67.4H23Q20.4 67.4 20.4 64.6Z" fill="${YEL}"/><path d="M43.6 51Q43.6 42.8 36 42.2h-1.4l1.8 25.2H41q2.6 0 2.6-2.8Z" fill="${YEL}"/><path d="M27.6 67.4 29.4 42.2M36.4 67.4 34.6 42.2" stroke="${YEL_D}" stroke-width=".9"/>`;

  /** Back view hair: covers most of the head; style-specific shapes on top. */
  function hairBackView(st, c) {
    const cover = `<path d="M17.6 26Q17.6 11 32 11T46.4 26V30Q46.4 37.4 39.6 39.4H24.4Q17.6 37.4 17.6 30Z" fill="${c}"${st === 'buzz' ? ' opacity=".8"' : ''}/>`;
    if (st === 'curly') return cover + `<g fill="${c}">${[[19, 22, 5], [22.5, 15, 5.4], [29, 11.6, 5.6], [36, 11.6, 5.6], [42, 15, 5.4], [45.4, 22, 5], [20, 30, 4.6], [44, 30, 4.6], [26, 35, 4.4], [38, 35, 4.4], [32, 36, 4.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
    if (st === 'long') return `<path d="M17 27Q16 10 32 10T47 27V50Q47 53 44 53H20Q17 53 17 50Z" fill="${c}"/>`;
    if (st === 'bun') return cover + `<circle cx="32" cy="10" r="6.2" fill="${c}"/>`;
    if (st === 'braids') return cover + hairBack('braids', c);
    return cover;
  }
  function hatBack(k) {
    if (k === 'cap') return `<path d="M18 21.5Q18.4 8.6 32 8.6T46 21.5Z" fill="${TEAL}"/><path d="M27 21.4h10v2.6H27Z" fill="${shade(TEAL)}"/>`;
    if (k === 'bandana') return `<path d="M18.4 20.4Q32 14 45.6 20.4L45.2 24.6Q32 19.6 18.8 24.6Z" fill="${TEAL}"/><path d="M29 22l3 2.6 3-2.6-.6 6.4-2.4-2-2.4 2Z" fill="${shade(TEAL)}"/>`;
    return hat(k);
  }

  /* ------------------------------------------------------------ plush (Soft 3D v2)
   * Colours stay live vector (every customisation keeps working). On top of each part sits a pre-baked,
   * colour-neutral lighting overlay (white light, navy shade, velvet rim, fibre fuzz, masked AO) baked
   * by shared/plush/build.html from the same shapes. Boxes match each part, so rig pivots do not move. */
  const SCRIPT = document.currentScript && document.currentScript.src;
  const PLUSH_BASE = (SCRIPT ? SCRIPT.replace(/[^/]*$/, '') : 'shared/') + 'plush/';
  const HEAD_C = '<circle cx="32" cy="26" r="14.4"/>', EARS = '<circle cx="17.8" cy="28.4" r="3"/><circle cx="46.2" cy="28.4" r="3"/>';
  const TORSO_P = '<path d="M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z"/>';
  const armShape = x => `<rect x="${x}" y="44.6" width="6" height="18" rx="3"/><circle cx="${x + 3}" cy="63.4" r="3.2"/>`;
  const PB = {
    head: [12, 9, 40, 40], hairF: [10, 2, 44, 40], hairB: [10, 0, 44, 60], hairV: [10, 0, 44, 58], torso: [18, 40, 28, 32],
    'arm-l': [15.2, 44.6, 6.4, 22], 'arm-r': [42.4, 44.6, 6.4, 22], 'leg-t-l': [24.4, 63, 7.4, 23], 'leg-t-r': [32.2, 63, 7.4, 23],
    'leg-s-l': [25, 66, 6, 19], 'leg-s-r': [33, 66, 6, 19], skirt: [17, 63, 30, 15], 'shoe-l': [22.6, 83.4, 10, 5.2], 'shoe-r': [31.4, 83.4, 10, 5.2],
    hat: [8, 3, 48, 27], pack: [13, 40, 38, 28], packV: [19, 43, 26, 24], scarf: [21, 42, 22, 12], umbrella: [21, -8, 51, 16]
  };
  const pimg = (name, box) => `<image href="${PLUSH_BASE}av-${name}.webp" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" preserveAspectRatio="none"/>`;
  function plushDefs() {
    const defs = [], X = '#888';
    const add = (name, box, src, opts, ao) => defs.push({ name: 'av-' + name, kind: 'shade', box, scale: 5, src, opts: Object.assign({ depth: 2.6, lift: 4.2, fuzzF: 2.4, edge: 0, amb: .46, neutral: .5, kLight: 2.8, fuzz: .22 }, opts), ao });
    const aoHead = [{ recv: HEAD_C, dy: 1.3, blur: .9, op: .32 }];
    add('head', PB.head, EARS + HEAD_C, { depth: 5, lift: 7 }, [{ recv: TORSO_P + '<rect x="29" y="37.4" width="6" height="6.4"/>', dy: 2.4, blur: 1.6, op: .38 }]);
    HAIR.forEach(st => {
      add('hairF-' + st, PB.hairF, hairFront(st, X), { depth: 2.2, lift: 4 }, aoHead);
      add('hairV-' + st, PB.hairV, hairBackView(st, X), { depth: 3.2, lift: 5 });
      if (hairBack(st, X)) add('hairB-' + st, PB.hairB, hairBack(st, X), { depth: 3, lift: 5 });
    });
    add('torso', PB.torso, TORSO_P, { depth: 4.2, lift: 6 }, [{ recv: '<rect x="24.4" y="63" width="15.2" height="23" rx="3.6"/>', dy: 2, blur: 1.4, op: .35 }]);
    add('arm-l', PB['arm-l'], armShape(15.4), { depth: 1.8, lift: 4 });
    add('arm-r', PB['arm-r'], armShape(42.6), { depth: 1.8, lift: 4 });
    add('leg-t-l', PB['leg-t-l'], '<rect x="24.4" y="63" width="7.4" height="23" rx="3.6"/>', { depth: 2, lift: 4 });
    add('leg-t-r', PB['leg-t-r'], '<rect x="32.2" y="63" width="7.4" height="23" rx="3.6"/>', { depth: 2, lift: 4 });
    add('leg-s-l', PB['leg-s-l'], '<rect x="25" y="66" width="6" height="19" rx="3"/>', { depth: 1.7, lift: 4 });
    add('leg-s-r', PB['leg-s-r'], '<rect x="33" y="66" width="6" height="19" rx="3"/>', { depth: 1.7, lift: 4 });
    add('skirt', PB.skirt, '<path d="M21.4 64H42.6L45.6 75.4Q46 77 44.4 77H19.6Q18 77 18.4 75.4Z"/>', { depth: 2.6, lift: 4.5 });
    add('shoe-l', PB['shoe-l'], '<rect x="22.6" y="83.4" width="10" height="5.2" rx="2.6"/>', { depth: 1.4, lift: 3.4 });
    add('shoe-r', PB['shoe-r'], '<rect x="31.4" y="83.4" width="10" height="5.2" rx="2.6"/>', { depth: 1.4, lift: 3.4 });
    HATS.filter(k => k !== 'none').forEach(k => {
      add('hat-' + k, PB.hat, hat(k), { depth: 2, lift: 4 }, aoHead);
      if (hatBack(k) !== hat(k)) add('hatV-' + k, PB.hat, hatBack(k), { depth: 2, lift: 4 });
    });
    add('beanie', PB.hat, beanie(), { depth: 2.4, lift: 4.4 }, aoHead);
    add('pack', PB.pack, extraBack('backpack'), { depth: 3, lift: 5 });
    add('packV', PB.packV, '<rect x="20.6" y="45" width="22.8" height="20" rx="6"/>', { depth: 3.4, lift: 5.4 }, [{ recv: TORSO_P, dy: 1.6, blur: 1.2, op: .3 }]);
    add('scarf', PB.scarf, '<path d="M22.4 43.4Q32 49.4 41.6 43.4L41 47.8Q32 52.6 23 47.8Z"/>', { depth: 1.4, lift: 3.4 }, [{ recv: TORSO_P, dy: 1.4, blur: .9, op: .3 }]);
    add('umbrella', PB.umbrella, '<path d="M22 7Q46.4 -17 70.8 7q-4.9-3.4-9.8 0-4.9-3.4-9.7 0-4.9-3.4-9.8 0-4.9-3.4-9.7 0-4.9-3.4-9.8 0Z"/>', { depth: 3, lift: 5 });
    return defs;
  }

  /**
   * @param {object} cfg  avatar config (whitelisted by clean())
   * @param {object} o    { anim: 'idle'|'walk'|'wave'|'still', size, bust, label, cls,
   *                        view: 'front'|'back', weather: condition key (adds gear) }
   */
  function render(cfg, o = {}) {
    const c = clean(cfg), skin = SKIN[c.skin], skinD = shade(skin, -0.12), hc = HAIR_C[c.hairC], tc = TOP_C[c.topC], bc = BOTTOM_C[c.bottomC];
    const size = o.size || 72, anim = o.anim || 'idle', back = o.view === 'back', gear = o.bust ? null : GEAR[o.weather] || null;
    // Soft 3D (clay) experiment: same layers, plus gradient shading overlays (no filters) and soft contact shadow.
    const clay = o.style === 'clay', plush = o.style === 'plush', cid = clay || plush ? `ac${++clayN}` : '', SPH = `url(#${cid}s)`;
    const O = (name, key) => (plush ? pimg(name, PB[key || name]) : '');
    // Living Picture-Book (opt-in): two-tone flat. One crisp shade tone on the side away from the
    // top-left light, clipped to the head and torso silhouettes; works over every colour option.
    const book = o.style === 'book', bid = book ? `ab${++bookN}` : '';
    const bookTorso = book ? `<path clip-path="url(#${bid}t)" d="M35.4 38H50V70H35.4ZM18 61.6H50V70H18Z" fill="#1E2A3B" opacity=".17"/>` : '';
    const bookHead = book ? `<path clip-path="url(#${bid}h)" fill-rule="evenodd" d="M0 0H64V60H0ZM44.4 23A15.4 15.4 0 1 0 13.6 23A15.4 15.4 0 1 0 44.4 23Z" fill="#1E2A3B" opacity=".15"/>` : '';
    const TORSO = 'M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z';
    const shadeBody = clay ? `<path d="${TORSO}" fill="${SPH}"/>` : '';
    const shadeHead = clay ? `<circle cx="32" cy="26" r="14.4" fill="${SPH}"/>` : '';
    const shadeLegs = clay ? `<rect x="24.4" y="63" width="15.2" height="23" rx="5" fill="${SPH}" opacity=".7"/>` : '';
    const vb = o.bust ? '8 4 48 48' : '0 0 64 96';
    const a11y = o.label ? `role="img" aria-label="${String(o.label).replace(/[&<>"']/g, '')}"` : 'aria-hidden="true"';
    const sleeveC = gear === 'rain' ? YEL : c.top === 'tee' ? tc : shade(tc, -0.06), handC = gear === 'snow' ? TEAL : skin;
    const arm = (side) => {
      const x = side === 'l' ? 15.4 : 42.6, tee = c.top === 'tee' && gear !== 'rain';
      return `<g class="av-arm-${side}"><rect x="${x}" y="44.6" width="6" height="${tee ? 8 : 18}" rx="3" fill="${sleeveC}"/>` +
        (tee ? `<rect x="${x + 0.4}" y="50" width="5.2" height="12.4" rx="2.6" fill="${skin}"/>` : '') +
        `<circle cx="${x + 3}" cy="63.4" r="3.2" fill="${handC}"/>${O('arm-' + side)}</g>`;
    };
    const shoeC = gear === 'rain' ? YEL_D : gear === 'snow' ? '#8E4A2B' : INK;
    let legs = `<g class="av-legs">${bottom(c.bottom, bc, skin)}<rect class="av-shoe-l" x="22.6" y="83.4" width="10" height="5.2" rx="2.6" fill="${shoeC}"/><rect class="av-shoe-r" x="31.4" y="83.4" width="10" height="5.2" rx="2.6" fill="${shoeC}"/></g>`;
    if (plush) {
      // Wrap each animated leg / shoe with its overlay so both move together.
      const lk = c.bottom === 'skirt' ? 'leg-s-' : 'leg-t-';
      legs = legs.replace(/<g class="av-leg-(l|r)">(.*?)<\/g>/g, (m, sd, inner) => `<g class="av-leg-${sd}">${inner}${O(lk + sd)}</g>`)
        .replace(/<rect class="av-leg-(l|r)"([^>]*)\/>/g, (m, sd, rest) => `<g class="av-leg-${sd}"><rect${rest}/>${O(lk + sd)}</g>`)
        .replace(/<rect class="av-shoe-(l|r)"([^>]*)\/>/g, (m, sd, rest) => `<g class="av-shoe-${sd}"><rect${rest}/>${O('shoe-' + sd)}</g>`);
      if (c.bottom === 'skirt') legs = legs.replace(/(<path d="M21\.4 64H42\.6[^>]*\/>)/, `$1${O('skirt')}`);
    }
    const neck = `<rect x="29" y="37.4" width="6" height="6.4" rx="2.4" fill="${skinD}"/>`;
    const ears = `<circle cx="17.8" cy="28.4" r="3" fill="${skinD}"/><circle cx="46.2" cy="28.4" r="3" fill="${skinD}"/>`;
    const headGear = gear === 'snow' && c.hat === 'none' ? beanie() : '';
    const neckGear = (gear === 'snow' || gear === 'wind') && c.extra !== 'scarf' ? scarf(gear === 'wind') : '';
    let inner;
    if (back) {
      const torso = `<path d="M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z" fill="${gear === 'rain' ? YEL : tc}"/>` +
        (c.top === 'hoodie' && gear !== 'rain' ? `<path d="M23 44Q32 39.6 41 44Q41 52.4 32 53.4Q23 52.4 23 44Z" fill="${shade(tc)}"/>` : '') +
        (gear === 'rain' ? `<path d="M23 44Q32 39.6 41 44Q41 52.4 32 53.4Q23 52.4 23 44Z" fill="${YEL_D}"/>` : '');
      const pack = c.extra === 'backpack' ? `<rect x="20.6" y="45" width="22.8" height="20" rx="6" fill="${YEL_D}"/><rect x="23.4" y="47.4" width="17.2" height="7" rx="3" fill="${YEL}"/><rect x="26" y="57.6" width="12" height="5" rx="2" fill="${shade(YEL_D)}"/>` : '';
      inner = legs + `<g class="av-body">${arm('l')}${arm('r')}${torso}${O('torso')}${bookTorso}${pack}${pack ? O('packV') : ''}${neckGear}${neckGear ? O('scarf') : ''}${neck}` +
        `<g class="av-head">${ears}<circle cx="32" cy="26" r="14.4" fill="${skin}"/>${O('head')}${hairBackView(c.hair, hc)}${clay ? hairBackView(c.hair, SPH) : ''}${O('hairV-' + c.hair, 'hairV')}` +
        `${hatBack(c.hat)}${c.hat !== 'none' ? O((hatBack(c.hat) !== hat(c.hat) ? 'hatV-' : 'hat-') + c.hat, 'hat') : ''}${headGear}${headGear ? O('beanie', 'hat') : ''}${bookHead}</g></g>`;
    } else {
      const hb = hairBack(c.hair, hc);
      inner = hb + (hb ? O('hairB-' + c.hair, 'hairB') : '') + extraBack(c.extra) + (c.extra === 'backpack' ? O('pack') : '') + legs + shadeLegs +
        `<g class="av-body">${arm('l')}${top(c.top, tc)}${shadeBody}${gear === 'rain' ? raincoat() : ''}${bookTorso}${O('torso')}${extraFront(c.extra, tc)}${c.extra === 'scarf' ? O('scarf') : ''}${neckGear}${neckGear ? O('scarf') : ''}${arm('r')}` + neck +
        `<g class="av-head">${ears}<circle cx="32" cy="26" r="14.4" fill="${skin}"/>${shadeHead}${O('head')}` +
        (plush ? `<g class="av-eyes">${[26.4, 37.6].map(x => `<ellipse cx="${x}" cy="28.8" rx="2.05" ry="2.5" fill="url(#${cid}e)"/><ellipse cx="${x - .6}" cy="27.9" rx=".75" ry=".65" fill="#fff" opacity=".92"/>`).join('')}</g>` : clay ? `<g class="av-eyes"><ellipse cx="26.4" cy="28.6" rx="2.2" ry="2.8" fill="${INK}"/><ellipse cx="37.6" cy="28.6" rx="2.2" ry="2.8" fill="${INK}"/><circle cx="27.1" cy="27.6" r=".8" fill="#fff"/><circle cx="38.3" cy="27.6" r=".8" fill="#fff"/></g>`
          : `<g class="av-eyes"><ellipse cx="26.4" cy="28.4" rx="1.9" ry="2.3" fill="${INK}"/><ellipse cx="37.6" cy="28.4" rx="1.9" ry="2.3" fill="${INK}"/><circle cx="27" cy="27.6" r=".65" fill="#fff"/><circle cx="38.2" cy="27.6" r=".65" fill="#fff"/></g>`) +
        (plush ? `<ellipse cx="22.6" cy="33" rx="3" ry="1.9" fill="url(#${cid}k)"/><ellipse cx="41.4" cy="33" rx="3" ry="1.9" fill="url(#${cid}k)"/><path d="M29.8 33.6Q32 35.4 34.2 33.6" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`
          : `<circle cx="23.2" cy="32.6" r="2.3" fill="#E2725B" opacity=".22"/><circle cx="40.8" cy="32.6" r="2.3" fill="#E2725B" opacity=".22"/>` +
        `<path d="M29 33.4Q32 36 35 33.4" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`) +
        eyewear(c.eyes) + hairFront(c.hair, hc) + (clay ? hairFront(c.hair, SPH) : '') + O('hairF-' + c.hair, 'hairF') +
        hat(c.hat) + (c.hat !== 'none' ? O('hat-' + c.hat, 'hat') : '') + headGear + (headGear ? O('beanie', 'hat') : '') + bookHead + `</g></g>`;
    }
    return `<svg class="avatar avatar-anim-${anim}${o.bust ? ' avatar-bust' : ''}${back ? ' avatar-back' : ''} ${o.cls || ''}" viewBox="${vb}" width="${size}" height="${o.bust ? size : Math.round(size * 1.5)}" ${a11y} focusable="false">` +
      (clay ? `<defs><radialGradient id="${cid}s" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#1E2A3B" stop-opacity="0"/><stop offset="1" stop-color="#1E2A3B" stop-opacity=".28"/></radialGradient>` +
        `<radialGradient id="${cid}c"><stop offset="0" stop-color="#1E2A3B" stop-opacity=".3"/><stop offset="1" stop-color="#1E2A3B" stop-opacity="0"/></radialGradient></defs>` : '') +
      (plush ? `<defs><radialGradient id="${cid}e" cx=".38" cy=".32" r=".72"><stop offset="0" stop-color="#4B5A70"/><stop offset=".45" stop-color="#1E2A3B"/><stop offset="1" stop-color="#0B1119"/></radialGradient>` +
        `<radialGradient id="${cid}k"><stop offset="0" stop-color="#F08A7E" stop-opacity=".5"/><stop offset="1" stop-color="#F08A7E" stop-opacity="0"/></radialGradient>` +
        `<radialGradient id="${cid}c"><stop offset="0" stop-color="#1E2A3B" stop-opacity=".4"/><stop offset=".55" stop-color="#1E2A3B" stop-opacity=".14"/><stop offset="1" stop-color="#1E2A3B" stop-opacity="0"/></radialGradient></defs>` : '') +
      (book ? `<defs><clipPath id="${bid}h"><circle cx="32" cy="26" r="14.4"/><path d="M17.6 26Q17.6 11 32 11T46.4 26V39H17.6Z"/></clipPath><clipPath id="${bid}t"><path d="${TORSO}"/></clipPath></defs>` : '') +
      (o.bust ? '' : `<ellipse class="av-shadow" cx="32" cy="91" rx="${clay || plush ? 17 : 14}" ry="${clay || plush ? 4.4 : 3.4}" fill="${clay || plush ? `url(#${cid}c)` : 'rgba(30,42,59,.18)'}"/>`) +
      `<g class="av-all">${inner}</g>${gear === 'rain' ? (plush ? umbrella().replace(/<\/g>$/, O('umbrella') + '</g>') : umbrella()) : ''}</svg>`;
  }

  window.AVATAR = {
    render, clean, DEFAULT, UNLOCKABLE, GEAR, plushDefs,
    OPTIONS: { skin: SKIN, hairC: HAIR_C, topC: TOP_C, bottomC: BOTTOM_C, hair: HAIR, top: TOPS, bottom: BOTTOMS, hat: HATS, eyes: EYES, extra: EXTRAS }
  };
})();
