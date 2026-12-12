/*
 * POD Design Lab · Opus prototype · the avatar studio overlay: the learner's look (skin, hair), clothes, extras (hats,
 * glasses and items, some unlocked by discovered treasures) and the "about me" choices (age group, job) that decide
 * which outfit Podi wears. A live preview of the avatar and Podi sits above the options.
 * Moved verbatim from book.js in Phase 7 (Batch D). New are only this wrapper, its comments and the
 * `const P = core();` lines.
 *
 *   create({ core, W, outfitReason, timeNow }) → { AV, group, tryOn, studioHTML }
 *     core            () => the shared core handle (null before the first render)
 *     W               world state: avatar, name, style, owned unlockables, studio tab, age group, job
 *     outfitReason    why Podi wears an outfit (book.js); timeNow: time of day for the stage lighting
 *     AV              AVATAR.OPTIONS (the option lists; read when created, after avatar.js has loaded)
 *     group(key, body)   one labelled option group
 *     tryOn(patch)    a bust preview of the avatar with one change applied (the surprise sheet uses it too)
 *     studioHTML()    the overlay markup (overlay type 'studio')
 *
 * Module: PODBOOK.define('features/avatar-studio', { create })
 */
(function () {
  'use strict';

  const { icon } = PODBOOK.require('ui/icons');

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, outfitReason, timeNow }) {
    const AV = AVATAR.OPTIONS;
    function optBtn(k, v, inner, labelTxt, locked) {
      const P = core();
      const on = W.avatar[k] === v;
      return `<li><button type="button" class="w-opt${locked ? ' is-locked' : ''}" data-action="av" data-k="${k}" data-v="${v}" aria-pressed="${on}"${locked ? ' aria-disabled="true"' : ''}>` +
        `<span class="w-opt-art">${inner}</span><span class="w-opt-l">${P.esc(labelTxt)}</span>${locked ? `<span class="w-opt-lock">${icon('lock')}${P.t('lockedFind')}</span>` : ''}</button></li>`;
    }
    const swatches = (k, list) => { const P = core(); return `<ul class="w-swatches">${list.map((c, i) => `<li><button type="button" class="w-sw" style="--c:${c}" data-action="av" data-k="${k}" data-v="${i}" aria-pressed="${W.avatar[k] === i}" aria-label="${P.esc(P.t('swatch', i + 1))}"></button></li>`).join('')}</ul>`; };
    const group = (key, body) => { const P = core(); return `<fieldset class="w-group"><legend>${P.t(key)}</legend>${body}</fieldset>`; };
    const tryOn = patch => AVATAR.render(Object.assign({}, W.avatar, patch), { style: W.style, bust: true, size: 52, anim: 'still' });
    const tryBody = patch => AVATAR.render(Object.assign({}, W.avatar, patch), { style: W.style, size: 34, anim: 'still' });

    function studioPanel() {
      const P = core();
      const isLocked = v => AVATAR.UNLOCKABLE[v] && !W.owned.has(v);
      switch (W.studioTab) {
        case 'clothes': return group('o_top', `<ul class="w-opts">${AV.top.map(v => optBtn('top', v, tryBody({ top: v }), P.t('v_' + v))).join('')}</ul>`) + group('o_topC', swatches('topC', AV.topC)) +
          group('o_bottom', `<ul class="w-opts">${AV.bottom.map(v => optBtn('bottom', v, tryBody({ bottom: v }), P.t('v_' + v))).join('')}</ul>`) + group('o_bottomC', swatches('bottomC', AV.bottomC));
        case 'extras': return ['hat', 'eyes', 'extra'].map(k => group('o_' + k, `<ul class="w-opts">${AV[k].map(v => optBtn(k, v, k === 'extra' ? tryBody({ extra: v }) : tryOn({ [k]: v }), P.t('v_' + v), isLocked(v))).join('')}</ul>`)).join('');
        case 'about': {
          const jobs = ['none', 'student', 'doctor', 'builder', 'electrician', 'shop', 'waiter', 'police'];
          const rule = (ctx, acc) => `<li><span class="w-rule-podi">${P.podi({ acc: [acc], anim: 'still', size: 40 })}</span><span><b>${P.t('ctx_' + ctx)}</b><small>${P.t('acc_' + acc)}</small></span></li>`;
          return group('ageLbl', `<div class="w-chooser">${['kid', 'teen', 'adult'].map(a => `<button type="button" class="w-choice" data-action="age" data-v="${a}" aria-pressed="${W.age === a}">${P.t('age_' + a)}</button>`).join('')}</div><p class="a-sub">${P.t('aboutNote')}</p>`) +
            group('jobLbl', `<div class="w-chooser w-chooser-wrap">${jobs.map(j => `<button type="button" class="w-choice" data-action="job" data-v="${j}" aria-pressed="${W.job === j}">${P.t('job_' + j)}</button>`).join('')}</div>`) +
            `<section class="w-rules"><h3>${P.t('rulesTitle')}</h3><ul>${rule('lesson', 'student')}${rule('bridge', 'builder')}${W.job !== 'none' && W.age !== 'kid' ? rule('job', W.job) : rule('explore', 'explorer')}${rule('camp', 'camp')}</ul></section>`;
        }
        default: return group('o_skin', swatches('skin', AV.skin)) + group('o_hair', `<ul class="w-opts">${AV.hair.map(v => optBtn('hair', v, tryOn({ hair: v }), P.t('v_' + v))).join('')}</ul>`) + group('o_hairC', swatches('hairC', AV.hairC));
      }
    }

    function studioHTML() {
      const P = core();
      const [acc] = P.S.outfit !== 'none' ? [P.S.outfit] : outfitReason(P.S);
      return `<section class="pod-lesson w-studio" role="dialog" aria-modal="true" aria-labelledby="studio-title">` +
        `<header class="w-studio-top"><button type="button" class="icon-btn" data-action="close" aria-label="${P.t('close')}">${P.icon('x')}</button><h2 id="studio-title" tabindex="-1">${P.t('studioTitle')}</h2>` +
        `<button type="button" class="btn btn-primary w-studio-done" data-action="close">${P.t('ready')}</button></header>` +
        `<div class="w-studio-body"><div class="w-studio-stage" data-time="${timeNow()}"><div class="w-studio-chars">` +
        `<span class="w-studio-av">${AVATAR.render(W.avatar, { style: W.style, size: 92, label: W.name })}</span><span class="w-studio-podi">${P.podi({ acc: [acc], anim: 'wave', size: 96 })}</span></div><span class="w-studio-ground" aria-hidden="true"></span>` +
        `<div class="w-studio-name"><label for="w-name">${P.t('nameLbl')}</label><input id="w-name" maxlength="16" autocomplete="off" spellcheck="false" value="${P.esc(W.name)}">` +
        `<button type="button" class="w-chipbtn" data-action="rand">${icon('shuffle')}${P.t('shuffle')}</button></div></div>` +
        `<div class="w-studio-panel"><div class="seg w-tabs" role="group" aria-label="${P.t('studioTitle')}">${['look', 'clothes', 'extras', 'about'].map(k => `<button type="button" data-action="stab" data-v="${k}" aria-pressed="${W.studioTab === k}">${P.t('tab_' + k)}</button>`).join('')}</div>` +
        `<div class="w-studio-opts">${studioPanel()}</div></div></div></section>`;
    }

    return { AV, group, tryOn, studioHTML };
  }

  PODBOOK.define('features/avatar-studio', { create });
})();
