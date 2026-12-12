/*
 * POD Design Lab · Opus prototype · the world-selection screen: one card per learning world (config/world-map.js
 * WORLDS) with its illustration, Podi in the world's outfit, the learner's progress and the enter button. Worlds that
 * are not live yet show "soon".
 * Moved verbatim from book.js in Phase 7 (Batch D). New are only this wrapper, its comments and the
 * `const P = core();` line.
 *
 *   worldArt(id)                         the card illustration (pure)
 *   create({ core, W }) → { worldsScreen }   the screen markup
 *
 * Module: PODBOOK.define('ui/world-select', { worldArt, create })
 */
(function () {
  'use strict';

  const { WORLDS } = PODBOOK.require('config/world-map');
  const { icon } = PODBOOK.require('ui/icons');

  function worldArt(id) {
    if (id === 'ro0') return `<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false"><rect width="320" height="132" fill="#E4EBC2"/>` +
      `<path d="M0 70C60 56 110 64 160 70S260 82 320 64V100C260 112 200 100 160 98S60 92 0 104Z" fill="#9CC4B8"/><path class="w-flow" d="M10 86c30-6 50 4 80 0s50-6 80 0 50 4 80 0" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" style="--sp:7s"/>` +
      `<rect x="136" y="58" width="48" height="50" rx="5" fill="#D7B57A"/><path d="M140 62v42M180 62v42" stroke="#127370" stroke-width="3"/>` +
      [[30, 30], [70, 18], [262, 24], [292, 46], [44, 118], [280, 118]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${12 - i % 2 * 3}" fill="${i % 2 ? '#4F8A5E' : '#3E7550'}"/>`).join('') +
      `<rect x="214" y="16" width="26" height="20" rx="3" fill="#127370"/><rect x="227" y="16" width="13" height="20" rx="3" fill="#0E5755"/><rect x="90" y="112" width="26" height="18" rx="3" fill="#E9C873"/></svg>`;
    if (id === 'school') return `<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false"><rect width="320" height="132" fill="#1E2A3B"/>` +
      `<rect x="24" y="20" width="170" height="92" rx="8" fill="#127370"/><rect x="24" y="20" width="170" height="92" rx="8" fill="none" stroke="#B88A3E" stroke-width="5"/>` +
      `<text x="44" y="62" font-family="system-ui,sans-serif" font-size="26" font-weight="700" fill="#FBF8F3" opacity=".9">ă â î ș ț</text><path d="M44 80h110M44 94h70" stroke="#FBF8F3" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>` +
      `<g transform="translate(216 46)"><rect width="18" height="66" rx="2" fill="#FFC83D"/><rect x="20" y="10" width="16" height="56" rx="2" fill="#E2725B"/><rect x="38" y="4" width="20" height="62" rx="2" fill="#FBF8F3"/><rect x="60" y="16" width="16" height="50" rx="2" fill="#8E7CC3"/></g></svg>`;
    return `<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true" focusable="false"><rect width="320" height="132" fill="#FFC83D"/>` +
      `<path d="M0 104H320V132H0Z" fill="#E0A82A"/><rect x="26" y="40" width="96" height="64" rx="4" fill="#FBF8F3"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${26 + i * 16} 34h16l-2 12h-12Z" fill="${i % 2 ? '#FBF8F3' : '#127370'}"/>`).join('')}` +
      `<rect x="40" y="58" width="28" height="46" rx="2" fill="#1E2A3B"/><rect x="78" y="58" width="32" height="22" rx="2" fill="#9CC4B8"/>` +
      `<g transform="translate(176 30)"><path d="M0 70V8h10v62M10 14h80" stroke="#1E2A3B" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M70 14v26" stroke="#1E2A3B" stroke-width="2"/><rect x="60" y="40" width="22" height="14" rx="2" fill="#127370"/></g></svg>`;
  }

  /**
   * @param {object} deps
   * @param {() => object} deps.core  the shared core handle (null before the first render)
   * @param {object} deps.W           world state (avatar, style)
   */
  function create({ core, W }) {
    function worldsScreen() {
      const P = core();
      const done = P.doneCount();
      const card = w => `<li class="w-wcard w-wcard-${w.id}${w.live ? '' : ' is-soon'}">` +
        `<div class="w-wcard-art">${worldArt(w.id)}<span class="w-wcard-podi">${P.podi({ acc: w.id === 'school' ? ['student'] : w.id === 'job' ? ['builder'] : ['explorer'], anim: w.live ? 'wave' : 'still', size: 72 })}</span>` +
        (w.live ? `<span class="w-wcard-av">${AVATAR.render(W.avatar, { style: W.style, size: 40 })}</span>` : '') + `</div>` +
        `<div class="w-wcard-body"><div class="w-wcard-title"><span class="w-wcard-ic">${icon(w.id === 'ro0' ? 'words' : w.id === 'school' ? 'book' : 'case')}</span><h2 lang="ro">${w.name}</h2>` +
        (w.live ? `<span class="w-pill w-pill-on">${P.t('lessonsOf', done, P.LESSON_COUNT)}</span>` : `<span class="badge">${P.t('soon')}</span>`) + `</div>` +
        `<p>${P.t('w_' + w.id)}</p>` +
        (w.live ? `<button type="button" class="btn btn-primary btn-block" data-action="enter" data-v="${w.id}" id="enter-${w.id}">${done ? P.t('continueW') : P.t('enter')}${P.icon('arrow')}</button>`
          : `<button type="button" class="btn btn-block" disabled>${icon('lock')}${P.t('soon')}</button>`) + `</div></li>`;
      return `<div class="w-worlds"><header class="w-worlds-top">${P.logo('full', 44)}${P.langToggle()}</header>` +
        `<main class="w-worlds-main" id="main"><h1 class="w-worlds-h" tabindex="-1">${P.t('worldsTitle')}</h1><p class="w-worlds-sub">${P.t('worldsSub')}</p>` +
        `<ul class="w-wlist">${WORLDS.map(card).join('')}</ul><p class="a-note">${P.t('sharedNote')} · ${P.t('synthetic')}</p></main></div>`;
    }

    return { worldsScreen };
  }

  PODBOOK.define('ui/world-select', { worldArt, create });
})();
