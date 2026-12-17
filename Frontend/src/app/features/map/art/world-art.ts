/* The world cards' illustrations (the prototype's ui/world-select.js worldArt()). */

export type WorldId = 'ro0' | 'school' | 'job';

export function worldArt(id: WorldId): string {
  if (id === 'ro0')
    return (
      `<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false"><rect width="320" height="132" fill="#E4EBC2"/>` +
      `<path d="M0 70C60 56 110 64 160 70S260 82 320 64V100C260 112 200 100 160 98S60 92 0 104Z" fill="#9CC4B8"/><path class="w-flow" d="M10 86c30-6 50 4 80 0s50-6 80 0 50 4 80 0" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" style="--sp:7s"/>` +
      `<rect x="136" y="58" width="48" height="50" rx="5" fill="#D7B57A"/><path d="M140 62v42M180 62v42" stroke="#127370" stroke-width="3"/>` +
      (
        [
          [30, 30],
          [70, 18],
          [262, 24],
          [292, 46],
          [44, 118],
          [280, 118],
        ] as const
      )
        .map(
          ([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="${12 - (i % 2) * 3}" fill="${i % 2 ? '#4F8A5E' : '#3E7550'}"/>`,
        )
        .join('') +
      `<rect x="214" y="16" width="26" height="20" rx="3" fill="#127370"/><rect x="227" y="16" width="13" height="20" rx="3" fill="#0E5755"/><rect x="90" y="112" width="26" height="18" rx="3" fill="#E9C873"/></svg>`
    );
  if (id === 'school')
    return (
      `<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false"><rect width="320" height="132" fill="#1E2A3B"/>` +
      `<rect x="24" y="20" width="170" height="92" rx="8" fill="#127370"/><rect x="24" y="20" width="170" height="92" rx="8" fill="none" stroke="#B88A3E" stroke-width="5"/>` +
      `<text x="44" y="62" font-family="system-ui,sans-serif" font-size="26" font-weight="700" fill="#FBF8F3" opacity=".9">ă â î ș ț</text><path d="M44 80h110M44 94h70" stroke="#FBF8F3" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>` +
      `<g transform="translate(216 46)"><rect width="18" height="66" rx="2" fill="#FFC83D"/><rect x="20" y="10" width="16" height="56" rx="2" fill="#E2725B"/><rect x="38" y="4" width="20" height="62" rx="2" fill="#FBF8F3"/><rect x="60" y="16" width="16" height="50" rx="2" fill="#8E7CC3"/></g></svg>`
    );
  return (
    `<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false"><rect width="320" height="132" fill="#FFC83D"/>` +
    `<path d="M0 104H320V132H0Z" fill="#E0A82A"/><rect x="26" y="40" width="96" height="64" rx="4" fill="#FBF8F3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${26 + i * 16} 34h16l-2 12h-12Z" fill="${i % 2 ? '#FBF8F3' : '#127370'}"/>`).join('')}` +
    `<rect x="40" y="58" width="28" height="46" rx="2" fill="#1E2A3B"/><rect x="78" y="58" width="32" height="22" rx="2" fill="#9CC4B8"/>` +
    `<g transform="translate(176 30)"><path d="M0 70V8h10v62M10 14h80" stroke="#1E2A3B" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M70 14v26" stroke="#1E2A3B" stroke-width="2"/><rect x="60" y="40" width="22" height="14" rx="2" fill="#127370"/></g></svg>`
  );
}
