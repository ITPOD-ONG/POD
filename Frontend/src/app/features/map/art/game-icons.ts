/*
 * The illustrated POD interface icons (the prototype's engines/game-ui.js, window.PODGUI), ported unchanged.
 *
 * One visual language for every interface icon: rounded silhouettes on a 32-unit grid, layered flat fills (base, lower
 * shade, soft top-left highlight), a darker lower edge that gives each object a little physical depth, and a contour in
 * the object's own deep tone. No gradients and no ids, so the same icon can appear any number of times on a page.
 * Original artwork for POD (Design Lab, unapproved).
 *
 *   gameIcon(name, cls)   inline <svg class="gi gi-<name> cls"> (aria-hidden; the control carries its own label)
 *   hasGameIcon(name)     whether the library draws that name
 *   C                     the material palette (also used by the map checkpoints, nameplates and chests)
 */
/* Materials: base, lower shade, highlight, lower edge, contour. Built around the brand four (teal #127370,
 * yellow #FFC83D, navy #1E2A3B, cream #FBF8F3) plus purposeful supporting shades. */
/** One material: base, lower shade, highlight, lower edge, contour. */
export type Material = { base: string; shade?: string; hi?: string; edge: string; line: string };

export const C = {
  teal: { base: '#25A194', shade: '#16827A', hi: '#A4EEDF', edge: '#0E5C56', line: '#0A423E' },
  brand: { base: '#127370', shade: '#0E5E5B', hi: '#7FD3C6', edge: '#08403C', line: '#06302D' },
  gold: { base: '#FFC83D', shade: '#F3A22C', hi: '#FFF3C2', edge: '#C77C14', line: '#76470B' },
  orange: { base: '#F7A23A', shade: '#E07F24', hi: '#FFE0A8', edge: '#A9561A', line: '#6E350E' },
  leaf: { base: '#6FC24D', shade: '#4E9F39', hi: '#D5F5AB', edge: '#357A2B', line: '#21541E' },
  cream: { base: '#FFF8EA', shade: '#EEDFC3', hi: '#FFFFFF', edge: '#CDB68B', line: '#6F5230' },
  stone: { base: '#CFC9BC', shade: '#B0A999', hi: '#F2EEE6', edge: '#8C8577', line: '#5A5549' },
  coral: { base: '#F27E62', shade: '#D95C45', hi: '#FFD6C9', edge: '#A63F2D', line: '#73281C' },
  wood: { base: '#CF8A4C', shade: '#A96836', hi: '#F6C892', edge: '#7A4620', line: '#4B2A11' },
  navy: { base: '#33465F', shade: '#1E2A3B', hi: '#9DB1CC', edge: '#121B2A', line: '#0D1420' },
  sky: { base: '#A9DDF2', shade: '#7EC3E2', hi: '#E9F8FF', edge: '#4D8DB0', line: '#2E5F7C' },
  moon: { base: '#FFE9A6', shade: '#F2C766', hi: '#FFFBE6', edge: '#B98A2A', line: '#6E5318' },
  lilac: { base: '#B9AEE6', shade: '#9789CF', hi: '#EEEAFF', edge: '#6A5BA8', line: '#463A7A' },
};

/* ------------------------------------------------------------------ construction helpers */
const LJ = 'stroke-linejoin="round" stroke-linecap="round"';
/** A solid object: its lower edge (the same silhouette dropped 1.6 units, in the edge tone), then the body with its contour. */
export const solid = (d: string, m: Material, w = 2.2, drop = 1.6): string =>
  `<path d="${d}" fill="${m.edge}" stroke="${m.line}" stroke-width="${w}" ${LJ} transform="translate(0 ${drop})"/>` +
  `<path d="${d}" fill="${m.base}" stroke="${m.line}" stroke-width="${w}" ${LJ} paint-order="stroke"/>`;
export const fill = (d: string, c: string, op?: number): string =>
  `<path d="${d}" fill="${c}"${op != null ? ` opacity="${op}"` : ''}/>`;
export const line = (d: string, c: string, w: number, op?: number): string =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${LJ}${op != null ? ` opacity="${op}"` : ''}/>`;
export const circ = (cx: number, cy: number, r: number): string =>
  `M${cx} ${cy - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`;
export const rr = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
/** A soft top-left catch-light (a short arc) and a sparkle dot — the family's single light source. */
const glint = (x: number, y: number, len = 4, c = '#fff', w = 1.6): string =>
  line(`M${x} ${y + len * 0.6}q.2-${len * 0.55} ${len * 0.7}-${len * 0.7}`, c, w, 0.9);
const r2 = (n: number): number => Math.round(n * 100) / 100;
export function gearPath(cx: number, cy: number, ro: number, ri: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      s = Math.PI / n;
    const p = (r: number, t: number) => `${r2(cx + r * Math.cos(t))} ${r2(cy + r * Math.sin(t))}`;
    d +=
      (i ? 'L' : 'M') +
      p(ri, a - s * 0.55) +
      'L' +
      p(ro, a - s * 0.32) +
      'L' +
      p(ro, a + s * 0.32) +
      'L' +
      p(ri, a + s * 0.55);
  }
  return d + 'Z';
}
const STAR = 'M16 4.4l3.4 6.9 7.6 1.1-5.5 5.3 1.3 7.5L16 21.6l-6.8 3.6 1.3-7.5L5 12.4l7.6-1.1Z';
export const starAt = (x: number, y: number, s: number): string =>
  `M${x} ${r2(y - 11.6 * s)}l${r2(3.4 * s)} ${r2(6.9 * s)} ${r2(7.6 * s)} ${r2(1.1 * s)}-${r2(5.5 * s)} ${r2(5.3 * s)} ${r2(1.3 * s)} ${r2(7.5 * s)}L${x} ${r2(y + 5.6 * s)}l-${r2(6.8 * s)} ${r2(3.6 * s)} ${r2(1.3 * s)}-${r2(7.5 * s)}L${r2(x - 11 * s)} ${r2(y - 3.6 * s)}l${r2(7.6 * s)}-${r2(1.1 * s)}Z`;
export const spark = (x: number, y: number, s: number, c: string): string =>
  fill(
    `M${x} ${r2(y - 4 * s)}q${r2(0.6 * s)} ${r2(3.4 * s)} ${r2(4 * s)} ${r2(4 * s)}q${r2(-3.4 * s)} ${r2(0.6 * s)} ${r2(-4 * s)} ${r2(4 * s)}q${r2(-0.6 * s)} ${r2(-3.4 * s)} ${r2(-4 * s)} ${r2(-4 * s)}q${r2(3.4 * s)} ${r2(-0.6 * s)} ${r2(4 * s)} ${r2(-4 * s)}Z`,
    c,
  );
const CLOUD = 'M9.2 25.2h14.6a5.4 5.4 0 0 0 .9-10.7 7.6 7.6 0 0 0-14.6-1.3 6 6 0 0 0-.9 12Z';
const cloudSmall =
  'M8.8 20.6h13.6a4.6 4.6 0 0 0 .8-9.1 6.6 6.6 0 0 0-12.7-1.1 5.1 5.1 0 0 0-1.7 10.2Z';

/* ------------------------------------------------------------------ the icons */
const I = {
  // XP: a plump honey star, lit top-left, warm shade lower right
  star: () =>
    solid(STAR, C.gold, 2.6) +
    fill(
      'M27 12.4l-5.5 5.3 1.3 7.5L16 21.6l-6.8 3.6.8-4.5c6.4 1.3 12.4-2.8 17-8.3Z',
      C.gold.shade,
    ) +
    line('M10.4 13.2c1.3-.8 2.7-1.1 4.1-.9', C.gold.hi, 1.8) +
    fill(circ(16.2, 9.6, 1.2), C.gold.hi),
  // Completion: a leaf-green badge with a cream check
  check: () =>
    solid(circ(16, 15.4, 11), C.leaf, 2.2) +
    fill(
      'M27 15.4a11 11 0 0 1-21.6 3c3.6 3.4 10.4 5.2 16.6 1.2 2.4-1.5 4-3.2 5-4.2Z',
      C.leaf.shade,
    ) +
    line('M10.6 15.6l3.8 3.9 7.3-7.6', C.leaf.edge, 4.4, 0.55) +
    line('M10.6 14.8l3.8 3.9 7.3-7.6', '#FFF8E6', 3.6) +
    glint(8.6, 10.4, 3.6, C.leaf.hi),
  // Plain check mark (inline confirmations)
  tick: () =>
    line('M7 16.8l5.6 5.6L25 9.8', C.leaf.line, 6.4) +
    line('M7 16l5.6 5.6L25 9', C.leaf.base, 4) +
    line('M8.6 16.4l3.8 3.8', C.leaf.hi, 1.4, 0.8),
  // Locked: a small honey padlock with a stone shackle
  lock: () =>
    line('M11 15v-3.4a5 5 0 0 1 10 0V15', C.stone.line, 5.4) +
    line('M11 15v-3.4a5 5 0 0 1 10 0V15', C.stone.base, 2.8) +
    solid(rr(7.4, 14, 17.2, 13.2, 3.6), C.gold, 2.2) +
    fill(
      'M24.6 20.4v3.2a3.6 3.6 0 0 1-3.6 3.6H11a3.6 3.6 0 0 1-3.6-3.6v-.8c5.4 1.2 11.6.6 17.2-2.4Z',
      C.gold.shade,
    ) +
    fill(circ(16, 19.4, 2), C.navy.shade) +
    line('M16 20.4v3.2', C.navy.shade, 2) +
    line('M10 16.6h4.4', C.gold.hi, 1.5),
  // Locked, quiet: the same padlock in stone (lower emphasis on locked content)
  lockMuted: () =>
    line('M11 15v-3.4a5 5 0 0 1 10 0V15', C.stone.line, 5) +
    line('M11 15v-3.4a5 5 0 0 1 10 0V15', C.stone.hi, 2.6) +
    solid(rr(7.4, 14, 17.2, 13.2, 3.6), C.stone, 2) +
    fill(circ(16, 19.4, 1.9), C.stone.line) +
    line('M16 20.4v3', C.stone.line, 1.9) +
    line('M10 16.6h4.4', C.stone.hi, 1.5),
  // Key: a golden key with a round bow and two teeth
  key: () =>
    solid(
      'M5.6 13.6a6 6 0 1 1 11.3 2.8l9.3 9.3-3 3-1.7-1.7-1.9 1.9-2.4-2.4 1.9-1.9-3.4-3.4A6 6 0 0 1 5.6 13.6Z',
      C.gold,
      2.2,
    ) +
    fill(circ(11.6, 13.4, 2.4), C.gold.edge) +
    fill('M22.8 27.1l3.4-1.4-1.6 1.6Z', C.gold.shade) +
    glint(7.4, 10.2, 3.4, C.gold.hi),
  // Medal: teal + coral ribbon, a gold disc with a cream star
  medal: () =>
    solid('M9.2 3.6h5.6l3.4 8.2-4.6 2.6Z', C.teal, 1.8) +
    solid('M22.8 3.6h-5.6l-3.4 8.2 4.6 2.6Z', C.coral, 1.8) +
    solid(circ(16, 19.6, 8.6), C.gold, 2.2) +
    fill('M24.6 19.6a8.6 8.6 0 0 1-16.6 3c4.4 2.6 10.6 2.2 16.4-4.2Z', C.gold.shade) +
    fill(starAt(16, 20.6, 0.42), '#FFF6D6') +
    glint(10.6, 15.4, 3, C.gold.hi),
  // Bridge plank: a warm board with two nails and a grain line
  plank: () =>
    solid(
      'M4.6 12.4l22.4-3.6a2 2 0 0 1 2.3 1.7l.9 5.6a2 2 0 0 1-1.7 2.3L6.1 22a2 2 0 0 1-2.3-1.7l-.9-5.6a2 2 0 0 1 1.7-2.3Z',
      C.wood,
      2.2,
    ) +
    fill(
      'M30.2 16.1a2 2 0 0 1-1.7 2.3L6.1 22a2 2 0 0 1-2.3-1.7l-.2-1.2c8.6-.2 17.6-1.6 26.4-4.8Z',
      C.wood.shade,
    ) +
    line('M8.4 15.6c4.6-.4 9.2-1.4 13.4-2.6', C.wood.hi, 1.2, 0.9) +
    fill(circ(7.6, 17.4, 1.2), C.navy.base) +
    fill(circ(26.2, 13.4, 1.2), C.navy.base),
  // Bridge progress: a little arched plank bridge on teal posts over a ripple
  bridge: () =>
    line(
      'M3 28c2.2-1.2 4.4-1.2 6.6 0s4.4 1.2 6.6 0 4.4-1.2 6.6 0 4.4 1.2 6.6 0',
      C.sky.shade,
      1.8,
    ) +
    line('M4.6 16.6Q16 3.6 27.4 16.6', C.brand.base, 1.9) +
    line('M10 12.2v4M16 10.4v4.4M22 12.2v4', C.brand.base, 1.6) +
    solid('M2.4 21.4Q16 7.6 29.6 21.4v3Q16 12.2 2.4 24.4Z', C.wood, 2.2) +
    line('M7.8 17.2v3.4M11.9 15.3v3.7M16 14.7v3.8M20.1 15.3v3.7M24.2 17.2v3.4', C.wood.edge, 0.9) +
    line('M5.4 19.4Q16 11 26.6 19.4', C.wood.hi, 1) +
    solid(rr(1.2, 15.2, 4.6, 11.4, 2.3), C.teal, 1.8) +
    solid(rr(26.2, 15.2, 4.6, 11.4, 2.3), C.teal, 1.8) +
    fill(circ(3.5, 15, 1.7), C.teal.hi) +
    fill(circ(28.5, 15, 1.7), C.teal.hi),
  // Progress badge: a teal shield with a gold star
  badge: () =>
    solid('M16 3.6l10.4 3.8v8.2c0 6.6-4.4 10.8-10.4 13-6-2.2-10.4-6.4-10.4-13V7.4Z', C.teal, 2.2) +
    fill(
      'M26.4 13.2v2.4c0 6.6-4.4 10.8-10.4 13-3.6-1.4-6.6-3.4-8.4-6.4 7 2 14.4-.8 18.8-9Z',
      C.teal.shade,
    ) +
    solid(starAt(16, 17.6, 0.52), C.gold, 1.6, 1) +
    glint(9, 9.4, 3.4, C.teal.hi),
  // Settings: a chunky teal gear with a cream hub
  gear: () =>
    solid(gearPath(16, 15.6, 12.6, 9.4, 8), C.teal, 2.2) +
    fill('M27.6 17.4a12 12 0 0 1-22.6 2.6c6 3.6 14.6 3.6 22.6-2.6Z', C.teal.shade) +
    solid(circ(16, 15.6, 4.6), C.cream, 2, 1.2) +
    glint(8.4, 9.6, 3.6, C.teal.hi),
  // Sound on: a teal speaker with honey sound waves
  sound: () =>
    solid(
      'M4.6 12.2h4.6l6.4-5.4a1.2 1.2 0 0 1 2 .9v16.6a1.2 1.2 0 0 1-2 .9l-6.4-5.4H4.6a1.6 1.6 0 0 1-1.6-1.6v-4.4a1.6 1.6 0 0 1 1.6-1.6Z',
      C.teal,
      2.2,
    ) +
    line('M21.4 11.6a6 6 0 0 1 0 8.8', C.gold.line, 4.2) +
    line('M21.4 11.6a6 6 0 0 1 0 8.8', C.gold.base, 2.4) +
    line('M24.8 8.2a10.6 10.6 0 0 1 0 15.6', C.gold.line, 4.2) +
    line('M24.8 8.2a10.6 10.6 0 0 1 0 15.6', C.gold.base, 2.4) +
    line('M5.2 14h3', C.teal.hi, 1.4),
  // Sound off: the speaker with a soft coral cross
  soundOff: () =>
    solid(
      'M4.6 12.2h4.6l6.4-5.4a1.2 1.2 0 0 1 2 .9v16.6a1.2 1.2 0 0 1-2 .9l-6.4-5.4H4.6a1.6 1.6 0 0 1-1.6-1.6v-4.4a1.6 1.6 0 0 1 1.6-1.6Z',
      C.stone,
      2.2,
    ) +
    line('M20.6 12.2l7.4 7.4M28 12.2l-7.4 7.4', C.coral.line, 4.6) +
    line('M20.6 12.2l7.4 7.4M28 12.2l-7.4 7.4', C.coral.base, 2.6),
  // Music: a honey double note with a teal contour
  music: () =>
    line('M11.4 22V9l14.4-3v13.4', C.gold.line, 4.4) +
    line('M11.4 22V9l14.4-3v13.4', C.gold.base, 2.4) +
    solid('M6 23.6a4 3.2 -18 1 0 8 0a4 3.2 -18 1 0-8 0Z', C.teal, 2) +
    solid('M20.4 20.8a4 3.2 -18 1 0 8 0a4 3.2 -18 1 0-8 0Z', C.teal, 2) +
    line('M12.6 10.6l11.8-2.4', C.gold.hi, 1.2),
  // Ambience: a leafy sprig in the breeze
  ambience: () =>
    line('M6 26c4-4 7-9.4 8.6-16', C.wood.line, 3.6) +
    line('M6 26c4-4 7-9.4 8.6-16', C.wood.base, 1.8) +
    solid('M14.4 10.4c4.2-5.2 10.6-5.6 13.4-4.6-.4 4.8-4.6 10-13.4 4.6Z', C.leaf, 2) +
    solid('M10.6 18.2c-1-5.4-5.4-7.8-7.8-7.8.4 4.2 3 8.4 7.8 7.8Z', C.leaf, 1.8) +
    line('M16.6 9.6c3-1.6 6.4-2.4 9.4-2.6', C.leaf.hi, 1.2) +
    line('M19.6 22.6c2.4-.4 4.4-.2 6.6.8M18 26.6c3 .2 6-.2 8.6-1.4', C.sky.edge, 1.6),
  // Effects: a honey sparkle burst
  effects: () =>
    solid(
      'M16 3.6c1 6.6 3.4 9.4 10.4 10.4-7 1-9.4 3.8-10.4 10.4-1-6.6-3.4-9.4-10.4-10.4 7-1 9.4-3.8 10.4-10.4Z',
      C.gold,
      2,
    ) +
    fill(
      'M26.4 14c-7 1-9.4 3.8-10.4 10.4-.6-3.8-1.8-6.4-3.8-8 5.2 1 9.6-.4 14.2-2.4Z',
      C.gold.shade,
    ) +
    spark(25.6, 23.6, 0.9, C.teal.base) +
    spark(6.6, 24.4, 0.6, C.coral.base),
  // Voice: a cream speech bubble with teal sound lines
  voice: () =>
    solid(
      'M5.6 6.4h20.8a2.6 2.6 0 0 1 2.6 2.6v10.6a2.6 2.6 0 0 1-2.6 2.6H14.6l-6 4.6v-4.6H5.6A2.6 2.6 0 0 1 3 19.6V9a2.6 2.6 0 0 1 2.6-2.6Z',
      C.cream,
      2.2,
    ) + line('M9 12.4h14M9 16.4h9', C.teal.base, 2.2),
  // Learning (Phase 6.1): an adventure map — folded parchment, a snowy peak, green shores, a lake, a dashed route
  // that ends in a red X, and a twinkle
  map: () =>
    solid('M3.4 8.6 11 5.8l9.6 3 7.8-2.8v19.4l-7.8 2.8-9.6-3-7.6 2.8Z', C.cream, 2.4) +
    fill('M11 5.8l9.6 3v19.4l-9.6-3Z', '#F1DDB0') +
    fill('M3.4 21.4c2.3-2.2 4.9-2.8 7.6-1.8v5.6l-7.6 2.8Z', '#86CF63') +
    fill('M20.6 23.4c2.6-1.2 5.2-1.4 7.8-.4v2.4l-7.8 2.8Z', '#86CF63') +
    fill(
      'M12.6 20.8c.4-1.8 2.6-2.6 4.6-2.2 1.8.4 2.6 1.8 1.6 3-1 1.1-3.2 1.4-4.8.9-1.2-.4-1.6-1-1.4-1.7Z',
      '#7CCDE8',
    ) +
    fill('M14.4 19.8c.8-.5 1.8-.6 2.6-.3', '#FFFFFF', 0.8) +
    fill('M4.6 17.2l3.4-5.2 3 4.6Z', '#8EA6BC') +
    fill('M6.9 13.8 8 12l1 1.6-.5.4-.5-.3-.5.4Z', '#FFFFFF') +
    `<path d="M7.4 24.2c1.8-3 4.2-3.6 6-6.2 1.8-2.6 4-2.4 6-4.6" fill="none" stroke="#E0573F" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1.9 2.1"/>` +
    line('M21.6 9.6l3.8 3.8M25.4 9.6l-3.8 3.8', '#B9412C', 3) +
    line('M21.6 9.6l3.8 3.8M25.4 9.6l-3.8 3.8', '#F26B4F', 1.8) +
    spark(26.4, 19.4, 0.7, C.gold.base) +
    line('M5.2 10.4l3.4-1.3', '#FFFFFF', 1.3),
  // Practice (Phase 6.1): an open storybook with a honey star bursting from its pages, a coral bookmark and sparkles
  book: () =>
    solid('M19 23.6v6.6l1.8-1.5 1.8 1.5v-6.6Z', C.coral, 1.6, 0.6) +
    solid(
      'M2.6 12.2c4.8-1.9 9.4-1.3 13.4 1.1 4-2.4 8.6-3 13.4-1.1l.6 13.4c-4.8-1.5-9.9-1-14 1.6-4.1-2.6-9.2-3.1-14-1.6Z',
      C.teal,
      2.4,
    ) +
    fill('M2.6 12.2c4.8-1.9 9.4-1.3 13.4 1.1v12.8c-3.8-2.1-8.5-2.6-13-1.3Z', '#FFFBF1') +
    fill('M16 13.3c4-2.4 8.6-3 13.4-1.1l.6 12.5c-4.5-1.3-9.2-.8-14 1.4Z', '#F4E4C2') +
    line(
      'M5.6 16.2c2.4-.8 4.8-.6 7.4.5M5.6 19.4c2.4-.8 4.8-.6 7.4.5M5.6 22.4c1.8-.5 3.5-.4 5.2.2',
      '#86C9BF',
      1.3,
    ) +
    line('M19.2 21.4c2.2-.8 4.4-.7 6.8.2M19.2 18.6c1.4-.4 2.8-.4 4.2 0', '#E3C98F', 1.3) +
    solid(starAt(16, 11.4, 0.56), C.gold, 1.8, 1) +
    fill('M19.6 9.2l-2.6 2.5.6 3.6-1.6-.9c1.8-1 3-3 3.6-5.2Z', C.gold.shade) +
    fill(circ(15, 7.6, 0.9), C.gold.hi) +
    spark(6.6, 6.4, 0.75, C.gold.base) +
    spark(26.4, 6, 0.6, '#7CCDE8') +
    spark(24.2, 2.6, 0.4, C.coral.base),
  // Opportunities (Phase 6.1): a wooden signpost with a coral pennant, a honey board and a mint board, on a grassy
  // tuft with a little flower
  signpost: () =>
    solid('M7.4 27.4a8.6 2.6 0 1 0 17.2 0a8.6 2.6 0 1 0-17.2 0Z', C.leaf, 1.8, 0.8) +
    fill(circ(9.6, 26.6, 1.3), '#FFFFFF') +
    fill(circ(9.6, 26.6, 0.55), C.gold.base) +
    fill(circ(22.6, 26.9, 1), '#FFB3C7') +
    solid(rr(14.3, 6.6, 3.6, 21.4, 1.6), C.wood, 2.2) +
    line('M16.9 8.6v17.6', C.wood.shade, 1.2) +
    solid('M18 2.2v6.4l7.6-1.9Z', C.coral, 1.8) +
    line('M16.1 2.4v6', C.wood.line, 2) +
    solid(
      'M7.6 9.6h15.6l4.4 3.6-4.4 3.6H7.6A1.6 1.6 0 0 1 6 15.2v-3.8a1.6 1.6 0 0 1 1.6-1.6Z',
      C.gold,
      2.2,
    ) +
    fill('M6 14.4h21.2l-3.9 2.4H7.6A1.6 1.6 0 0 1 6 15.2Z', C.gold.shade) +
    line('M8.6 11.6h11.2', C.gold.hi, 1.3) +
    solid(
      'M24.4 18.4H8.8l-4.4 3.6 4.4 3.6h15.6a1.6 1.6 0 0 0 1.6-1.6v-3.8a1.6 1.6 0 0 0-1.6-1.6Z',
      { base: '#7FD8C4', edge: '#3E9C88', line: C.teal.line },
      2.2,
    ) +
    fill('M4.4 22h21.6v1.6a1.6 1.6 0 0 1-1.6 1.6H8.8Z', '#52BBA5') +
    line('M11 20.4h11', '#E6FFF8', 1.3),
  // Profile: a cream portrait frame with a friendly silhouette (the dock shows the learner's own avatar instead)
  profile: () =>
    solid(circ(16, 15.6, 11.4), C.cream, 2.2) +
    fill(circ(16, 13.2, 4.4), C.teal.base) +
    fill('M7.8 23.6c1.6-3.8 4.6-5.6 8.2-5.6s6.6 1.8 8.2 5.6a11.4 11.4 0 0 1-16.4 0Z', C.teal.base) +
    glint(8.4, 9.6, 3.4, '#fff'),
  // Direction: a chubby two-tone arrow pointing down (rotate for other directions; light stays top-left via flips)
  arrow: () =>
    solid(
      'M13 4.6h6a1.8 1.8 0 0 1 1.8 1.8v8.2h3.6c1.5 0 2.2 1.8 1.2 2.8l-8.3 8.6a1.8 1.8 0 0 1-2.6 0l-8.3-8.6c-1-1-.3-2.8 1.2-2.8h3.6V6.4A1.8 1.8 0 0 1 13 4.6Z',
      C.teal,
      2,
    ) +
    fill(
      'M16 4.6h3a1.8 1.8 0 0 1 1.8 1.8v8.2h3.6c1.5 0 2.2 1.8 1.2 2.8l-8.3 8.6a1.8 1.8 0 0 1-1.3.6Z',
      C.teal.shade,
    ) +
    line('M13.6 7.4v6', C.teal.hi, 1.6),
  // Small forward arrow inside buttons ("start", "next")
  next: () =>
    solid(
      'M5 12.8h11.4V8.2c0-1.4 1.6-2 2.6-1.1l8.6 7.6a1.6 1.6 0 0 1 0 2.4L19 24.7c-1 .9-2.6.3-2.6-1.1v-4.6H5a1.6 1.6 0 0 1-1.6-1.6v-3a1.6 1.6 0 0 1 1.6-1.6Z',
      C.cream,
      2,
    ) +
    fill('M27.6 17.1 19 24.7c-1 .9-2.6.3-2.6-1.1V19H5c-.9 0-1.6-.7-1.6-1.6v-.6Z', C.cream.shade),
  // Reward sparkle
  sparkle: () =>
    solid(
      'M14 3.4c1 6.4 3.2 9 9.6 10-6.4 1-8.6 3.6-9.6 10-1-6.4-3.2-9-9.6-10 6.4-1 8.6-3.6 9.6-10Z',
      C.gold,
      1.8,
    ) +
    solid(
      'M24.4 18.6c.5 3 1.5 4.1 4.4 4.6-2.9.5-3.9 1.6-4.4 4.6-.5-3-1.5-4.1-4.4-4.6 2.9-.5 3.9-1.6 4.4-4.6Z',
      C.gold,
      1.4,
      1,
    ) +
    fill(circ(12.6, 11, 1), C.gold.hi),
  // Hint: a honey glass bulb on a teal base
  bulb: () =>
    solid(
      'M16 3.6a8.6 8.6 0 0 1 5.2 15.4c-.9.7-1.4 1.6-1.4 2.6v.8h-7.6v-.8c0-1-.5-1.9-1.4-2.6A8.6 8.6 0 0 1 16 3.6Z',
      C.gold,
      2.2,
    ) +
    fill(
      'M24.6 12.2a8.6 8.6 0 0 1-3.4 6.8c-.9.7-1.4 1.6-1.4 2.6v.8h-3.6c.4-4.6 6-4.4 8.4-10.2Z',
      C.gold.shade,
    ) +
    solid(rr(11.8, 22.6, 8.4, 5.6, 2), C.teal, 2, 1) +
    line('M12.6 25.4h6.8', C.teal.hi, 1.2) +
    line('M11 9.6c.8-1.8 2.2-2.8 4-3.2', C.gold.hi, 1.8),
  // Close: a coral pebble with a cream cross
  close: () =>
    solid(circ(16, 15.4, 11.4), C.coral, 2.2) +
    fill(
      'M27.4 15.4a11.4 11.4 0 0 1-22.4 3c4.2 3.4 12 4.4 18.6-.4 1.8-1.4 3-2.4 3.8-2.6Z',
      C.coral.shade,
    ) +
    line('M11.6 11l8.8 8.8M20.4 11l-8.8 8.8', C.coral.line, 5, 0.45) +
    line('M11.6 10.4l8.8 8.8M20.4 10.4l-8.8 8.8', '#FFF8EE', 3.4) +
    glint(8.6, 9.6, 3.2, C.coral.hi),
  // Play / start: a teal pebble with a cream triangle
  play: () =>
    solid(circ(16, 15.4, 11.4), C.teal, 2.2) +
    fill(
      'M27.4 15.4a11.4 11.4 0 0 1-22.4 3c4.2 3.4 12 4.4 18.6-.4 1.8-1.4 3-2.4 3.8-2.6Z',
      C.teal.shade,
    ) +
    solid('M13 9.8l9.4 5.6-9.4 5.6Z', C.cream, 1.6, 0.8),
  // Minutes: a cream clock face in a teal rim with honey hands
  clock: () =>
    solid(circ(16, 15.6, 11.6), C.teal, 2.2) +
    fill(circ(16, 15.6, 8.4), C.cream.base) +
    fill('M24.4 15.6a8.4 8.4 0 0 1-16.6 1.8c4.4 2.4 11.6 2.4 16.6-1.8Z', C.cream.shade) +
    line('M16 10v5.8l3.6 2.4', C.gold.line, 3.4) +
    line('M16 10v5.8l3.6 2.4', C.gold.base, 1.8),
  // Daily goal: a small honey pennant on a teal pole
  goal: () =>
    line('M9 27.6V5', C.teal.line, 3.8) +
    line('M9 27.6V5', C.teal.base, 2) +
    solid('M10.2 5.6h14.4l-3.6 5 3.6 5H10.2Z', C.gold, 2) +
    fill('M10.2 12.6h12.4l2 3H10.2Z', C.gold.shade) +
    solid('M4.6 27.6a4.4 1.8 0 1 0 8.8 0a4.4 1.8 0 1 0-8.8 0Z', C.leaf, 1.4, 0.6),
  // Level test: a golden trophy cup on a teal stand
  trophy: () =>
    solid('M9.4 5.4h13.2v6.6a6.6 6.6 0 0 1-13.2 0Z', C.gold, 2.2) +
    line(
      'M9.4 8.4H6.6a2.6 2.6 0 0 0 0 5.2h3.2M22.6 8.4h2.8a2.6 2.6 0 0 1 0 5.2h-3.2',
      C.gold.line,
      2.6,
    ) +
    fill('M22.6 9.6V12a6.6 6.6 0 0 1-11.8 4c5.2.8 9.6-2.2 11.8-6.4Z', C.gold.shade) +
    solid(rr(14.4, 18.4, 3.2, 4.4, 1), C.gold, 1.6, 0.5) +
    solid(rr(9.6, 22.4, 12.8, 5.4, 2), C.teal, 2, 1.2) +
    fill(starAt(16, 11.4, 0.3), '#FFF6D6') +
    line('M11.6 7.6v3', C.gold.hi, 1.4),
  // Closed treasure chest (UI size)
  chest: () =>
    solid(rr(4.6, 14.2, 22.8, 12.8, 2.6), C.wood, 2.2) +
    solid('M4.6 15.2v-2.6c0-4.4 4.6-7 11.4-7s11.4 2.6 11.4 7v2.6Z', C.orange, 2.2) +
    fill('M5.4 21.4h21.2v3a2.6 2.6 0 0 1-2.6 2.6H8a2.6 2.6 0 0 1-2.6-2.6Z', C.wood.shade) +
    solid(rr(3.6, 13.4, 24.8, 3.2, 1.4), C.gold, 1.4, 0.8) +
    solid(rr(13.4, 13, 5.2, 7, 1.8), C.gold, 1.4, 0.8) +
    fill(circ(16, 16.2, 0.9), C.navy.shade) +
    line('M7.6 9.6c1.8-1.4 4.2-2.1 6.6-2.3', C.orange.hi, 1.4),
  // Open chest with warm light (UI size)
  chestOpen: () =>
    fill('M7 13.6 4 3.6h24l-3 10Z', '#FFE9A6', 0.7) +
    solid('M5.4 13.6 3.4 5.2Q16 1.8 28.6 5.2l-2 8.4Z', C.orange, 2) +
    fill('M7.6 12.6 6 6.6Q16 4 26 6.6l-1.6 6Z', C.wood.line) +
    fill('M8.4 14h15.2l-1-1.6H9.4Z', '#FFE07A') +
    solid(rr(4.6, 14.2, 22.8, 12.8, 2.6), C.wood, 2.2) +
    fill('M5.4 21.4h21.2v3a2.6 2.6 0 0 1-2.6 2.6H8a2.6 2.6 0 0 1-2.6-2.6Z', C.wood.shade) +
    solid(rr(3.6, 13.4, 24.8, 3.2, 1.4), C.gold, 1.4, 0.8) +
    solid(rr(13.4, 15.2, 5.2, 6, 1.8), C.gold, 1.4, 0.8) +
    spark(16, 6.4, 0.7, '#FFF8DA'),
  // Map pin (current region)
  pin: () =>
    solid('M16 29s-8.4-7.6-8.4-14.2a8.4 8.4 0 0 1 16.8 0C24.4 21.4 16 29 16 29Z', C.coral, 2.2) +
    solid(circ(16, 14.6, 3.4), C.cream, 1.6, 0.8) +
    glint(10.4, 10.4, 3, C.coral.hi),
  // Discovery kinds (chest sheet badges, surprise list)
  words: () =>
    solid(
      'M7 4.6h13.4L26 10v16.4a1.6 1.6 0 0 1-1.6 1.6H7a1.6 1.6 0 0 1-1.6-1.6V6.2A1.6 1.6 0 0 1 7 4.6Z',
      C.cream,
      2.2,
    ) +
    solid('M20.4 4.6V10H26Z', C.cream, 1.6, 0) +
    line('M9.8 14h11.4M9.8 18h11.4M9.8 22h7', C.teal.base, 2),
  dialog: () =>
    solid(
      'M4.6 5h14.8a2.4 2.4 0 0 1 2.4 2.4v7.2a2.4 2.4 0 0 1-2.4 2.4H11l-4.4 3.4V17h-2a2.4 2.4 0 0 1-2.4-2.4V7.4A2.4 2.4 0 0 1 4.6 5Z',
      C.cream,
      2,
    ) +
    solid(
      'M27.4 12.6h-3.2V15a4.4 4.4 0 0 1-4.4 4.4h-5v1.2a2.4 2.4 0 0 0 2.4 2.4h3.6l4 3.2V23h2.6a2.4 2.4 0 0 0 2.4-2.4V15a2.4 2.4 0 0 0-2.4-2.4Z',
      C.teal,
      2,
    ) +
    line('M7 9.4h10M7 12.8h6.4', C.teal.base, 1.8),
  culture: () =>
    solid('M11 17.4 8 28.6l4.4-2.2 3 3.6 1.6-11.6Z', C.coral, 1.6, 0.6) +
    solid('M21 17.4l3 11.2-4.4-2.2-3 3.6-1.6-11.6Z', C.teal, 1.6, 0.6) +
    solid(circ(16, 12.4, 8.4), C.gold, 2.2) +
    fill(starAt(16, 13.4, 0.42), '#FFF6D6'),
  cosmetic: () =>
    solid(rr(5, 14, 22, 13.6, 2.4), C.coral, 2.2) +
    solid(rr(3.6, 9.8, 24.8, 5.6, 2), C.coral, 2, 1) +
    fill(rr(14, 9.8, 4, 17.8, 0.4), C.gold.base) +
    solid(
      'M16 9.8c-1.4-3.8-6.4-5.2-7.4-2.4S16 9.8 16 9.8Zm0 0c1.4-3.8 6.4-5.2 7.4-2.4S16 9.8 16 9.8Z',
      C.gold,
      1.6,
      0.6,
    ),
  shirt: () =>
    solid(
      'M11.4 5.2 4.4 9l2.4 5.6 3.2-1.4v13.6h12V13.2l3.2 1.4L27.6 9l-7-3.8a4.6 4.6 0 0 1-9.2 0Z',
      C.teal,
      2.2,
    ) +
    fill('M10 20.2h12v6.6H10Z', C.teal.shade) +
    line('M12.6 6.8a3.6 3.6 0 0 0 6.8 0', C.cream.base, 1.6),
  heart: () =>
    solid(
      'M16 27.4S4.4 20.4 4.4 12.6a6 6 0 0 1 11.6-2.4 6 6 0 0 1 11.6 2.4c0 7.8-11.6 14.8-11.6 14.8Z',
      C.coral,
      2.2,
    ) + glint(8, 9.8, 3.2, C.coral.hi),
  globe: () =>
    solid(circ(16, 15.6, 11.4), C.sky, 2.2) +
    fill(
      'M9 9.6c2.4-.4 4.6 1 4.4 3.4-.2 2.2-3 2.2-3.4 4.6-.4 2.6 1.6 4.6.4 6.6A11.4 11.4 0 0 1 9 9.6ZM19.4 6.6c2.6 1 5.6 3.6 6.8 6.8-2.6.6-4.8-.6-5.6-2.8-.6-1.6-2-2.4-1.2-4Z',
      C.leaf.base,
    ) +
    line('M4.6 15.6h22.8', C.sky.edge, 1.2, 0.6),
  // Time of day and weather (map controls)
  sun: () =>
    line(
      'M16 2.6v3.4M16 25.2v3.4M2.6 15.6H6M26 15.6h3.4M6.6 6.2l2.4 2.4M23 22.6l2.4 2.4M6.6 25l2.4-2.4M23 8.6l2.4-2.4',
      C.gold.line,
      3.6,
    ) +
    line(
      'M16 2.6v3.4M16 25.2v3.4M2.6 15.6H6M26 15.6h3.4M6.6 6.2l2.4 2.4M23 22.6l2.4 2.4M6.6 25l2.4-2.4M23 8.6l2.4-2.4',
      C.gold.base,
      1.8,
    ) +
    solid(circ(16, 15.6, 7.2), C.gold, 2.2) +
    fill('M23.2 15.6a7.2 7.2 0 0 1-13.6 3.4c4.4 1.6 9.6.2 13.6-3.4Z', C.gold.shade) +
    glint(11.6, 12.4, 2.8, C.gold.hi),
  moon: () =>
    solid(
      'M22.4 22.8A10.6 10.6 0 0 1 12.6 4.4a11.4 11.4 0 1 0 13.8 15.4 10.6 10.6 0 0 1-4 3Z',
      C.moon,
      2.2,
    ) +
    fill('M26.4 19.8a11.4 11.4 0 0 1-21.8-1.6c5.4 4.6 15.4 5.4 21.8 1.6Z', C.moon.shade) +
    fill(circ(11.4, 13, 1.6), C.moon.shade) +
    fill(circ(15.6, 20.4, 1.1), C.moon.shade) +
    spark(24.6, 7.4, 0.7, C.moon.base),
  dawn: () =>
    line('M16 3.4v4.2M8 7.4l2 2.4M24 7.4l-2 2.4', C.gold.line, 3.4) +
    line('M16 3.4v4.2M8 7.4l2 2.4M24 7.4l-2 2.4', C.gold.base, 1.6) +
    solid('M7 21.6a9 9 0 0 1 18 0Z', C.gold, 2.2) +
    solid(rr(3, 21, 26, 5.4, 2.6), C.leaf, 2, 1) +
    glint(11.4, 16.4, 2.6, C.gold.hi),
  dusk: () =>
    line('M8 7.4l2 2.4M24 7.4l-2 2.4', C.orange.line, 3.4) +
    line('M8 7.4l2 2.4M24 7.4l-2 2.4', C.orange.base, 1.6) +
    solid('M7 21.6a9 9 0 0 1 18 0Z', C.orange, 2.2) +
    solid(rr(3, 21, 26, 5.4, 2.6), C.lilac, 2, 1) +
    spark(16, 6.6, 0.8, C.orange.hi),
  cloud: () =>
    solid(CLOUD, C.cream, 2.2) +
    fill(
      'M28.4 19.6a5.4 5.4 0 0 1-4.6 5.6H9.2a6 6 0 0 1-5.8-4.4c6.4 2.4 17 1.8 25-1.2Z',
      C.sky.base,
      0.7,
    ) +
    glint(8.6, 15, 3, '#fff'),
  rain: () =>
    solid(cloudSmall, C.sky, 2.2) +
    fill(
      'M27.2 15.6a4.6 4.6 0 0 1-4.8 5H8.8a5.1 5.1 0 0 1-4.6-3.2c6.6 1.8 16 1.2 23-1.8Z',
      C.sky.shade,
    ) +
    line('M10.4 24l-1.4 3.6M16.4 24 15 27.6M22.4 24 21 27.6', C.sky.line, 3.2) +
    line('M10.4 24l-1.4 3.6M16.4 24 15 27.6M22.4 24 21 27.6', '#7FD0F0', 1.6),
  snow: () =>
    line('M16 3.6v24.8M5.2 9.8l21.6 12.4M5.2 22.2l21.6-12.4', C.sky.line, 4.2) +
    line('M16 3.6v24.8M5.2 9.8l21.6 12.4M5.2 22.2l21.6-12.4', '#E9F8FF', 2.2) +
    solid(circ(16, 16, 3.4), C.sky, 1.6, 0.6),
  wind: () =>
    line(
      'M3.6 11h14.6a3.8 3.8 0 1 0-3.8-3.8M3.6 17.6h20a3.8 3.8 0 1 1-3.8 3.8M3.6 14.4h9',
      C.teal.line,
      4.2,
    ) +
    line(
      'M3.6 11h14.6a3.8 3.8 0 1 0-3.8-3.8M3.6 17.6h20a3.8 3.8 0 1 1-3.8 3.8M3.6 14.4h9',
      '#9FE6D5',
      2.2,
    ),
  fog: () =>
    solid(cloudSmall, C.cream, 2) +
    line('M5 24h22M8.4 28h15.2', C.stone.line, 3.6) +
    line('M5 24h22M8.4 28h15.2', C.stone.hi, 1.8),
  storm: () =>
    solid(cloudSmall, C.navy, 2.2) +
    fill(
      'M27.2 15.6a4.6 4.6 0 0 1-4.8 5H8.8a5.1 5.1 0 0 1-4.6-3.2c6.6 1.8 16 1.2 23-1.8Z',
      C.navy.shade,
    ) +
    solid('M17.4 18.4 12.6 25h4l-2.4 5.4 7.4-8.2h-4.4l2.8-3.8Z', C.gold, 1.6, 0.6),
};
// aliases used by the map (shared names)
const ALIASES = {
  xp: 'star',
  speaker: 'sound',
  speakerOff: 'soundOff',
  note: 'music',
  down: 'arrow',
  x: 'close',
  learn: 'map',
  practice: 'book',
  opps: 'signpost',
  lesson: 'book',
  podium: 'trophy',
  target: 'goal',
} as const satisfies Readonly<Record<string, keyof typeof I>>;

export type GameIconName = keyof typeof I | keyof typeof ALIASES;
const isName = (name: string): name is GameIconName => name in I || name in ALIASES;
const draw = (name: GameIconName): string =>
  name in ALIASES ? I[ALIASES[name as keyof typeof ALIASES]]() : I[name as keyof typeof I]();

const cache = new Map<string, string>();
/** Whether the library draws `name`. */
export const hasGameIcon = (name: string): boolean => isName(name);
/** Every icon name (aliases included), in the prototype's order. */
export const GAME_ICON_NAMES: readonly string[] = [...Object.keys(I), ...Object.keys(ALIASES)];

/** Inline illustrated icon. Decorative by default: the button or text next to it carries the accessible name. */
export function gameIcon(name: string, cls = ''): string {
  const k: GameIconName = isName(name) ? name : 'sparkle';
  let inner = cache.get(k);
  if (inner === undefined) {
    inner = draw(k);
    cache.set(k, inner);
  }
  return `<svg class="gi gi-${k}${cls ? ' ' + cls : ''}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${inner}</svg>`;
}
