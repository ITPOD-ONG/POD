/*
 * The chapter teaching page's own drawings (the Phase 8 prototype's features/chapter-page.js): its outline icons and
 * the small picture-book scene that stands in for an illustration, a video poster or a word's picture until the
 * approved one arrives. Flat, decorative, original to POD.
 */

const sv = (d: string, cls = ''): string =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

/** The page's outline icons: a video's play mark, full screen, the transcript's lines, the objectives' target. */
export const CHAPTER_IC = {
  play: sv('<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>'),
  full: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  text: sv('<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>'),
  goal: sv(
    '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01"/>',
  ),
} as const;

/** A small picture-book scene: the frame an illustration will fill (meadow, hills, sun, a tree), drawn flat. */
export function sceneArt(kind?: 'word'): string {
  const tree =
    kind === 'word'
      ? ''
      : '<circle cx="74" cy="31" r="7" fill="#5CAA3E"/><rect x="73" y="36" width="2.4" height="8" rx="1" fill="#8A5A2B"/>';
  return (
    `<svg class="ch-scene" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">` +
    `<rect width="100" height="60" fill="#E8F1D8"/><circle cx="24" cy="18" r="8" fill="#FFD45F"/><circle cx="24" cy="18" r="12" fill="#FFC83D" opacity=".18"/>` +
    `<path d="M0 44c18-12 34-12 52-4s32 6 48-4v24H0Z" fill="#A9D98B"/><path d="M0 50c22-6 44-4 64 0s28 2 36-2v12H0Z" fill="#86C76A"/>${tree}</svg>`
  );
}
