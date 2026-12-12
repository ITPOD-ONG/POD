/*
 * POD Design Lab · Opus prototype · sound and animation settings, and the prototype's glue to the audio engine.
 * The soundscape follows the map: region (or the cinematic's region), weather, season and time of day → audio.js. The
 * settings gear in the header shows the sound state; its sheet turns sound on and off (inside the click, as browsers
 * require), mutes, sets the four channel volumes and the animation setting (Automatic · Rich · Calm, saved under
 * MOTION_KEY). Lesson sounds come from reading the lesson state just before and after each click or Enter (the
 * shared core has no answer hooks; it is never changed).
 * Moved verbatim from book.js in Phase 7 (Batch F). New are only this wrapper, its comments and the
 * `const P = core();` lines.
 *
 *   create({ core, W, AUD, sfx, actions, refocus }) → { updateScape, soundState, soundBtn, audioHTML }
 *     core       () => the shared core handle (null before the first render)
 *     W          world state: screen, life (phase, season, weather), the cinematic's region, detail level
 *     AUD        the audio engine (window.PODAUDIO) or null; sfx(id, o): play a sound effect when sound is on
 *     actions    book.js action map; create() adds motionmode, audio, audioon, audiooff, audiomute and voicetest
 *     refocus    focus restore after a re-render
 *     updateScape()   switch the soundscape to the current map situation
 *     soundState()    'on' | 'muted' | 'off'; soundBtn(id): the gear button; audioHTML(): the settings sheet
 *   Creating it subscribes to the engine (the gear follows its state) and adds four document listeners: the core's
 *   Calm switch and the map note's button (saved as the animation setting), the volume sliders, and the lesson sounds
 *   (click and Enter in the type-in answer).
 *
 * Module: PODBOOK.define('features/audio-settings', { create })
 */
(function () {
  'use strict';

  const { N, regionAt } = PODBOOK.require('config/world-map');
  const { MOTION_KEY, DETAIL_KEY } = PODBOOK.require('config/storage');
  const { icon } = PODBOOK.require('ui/icons');

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, AUD, sfx, actions, refocus }) {
    function audioRegion() {
      const P = core();
      if (W.cineRegion) return W.cineRegion;
      if (!P || W.screen !== 'world') return 'village';
      if (P.S.tab === 'opps') return 'camp';
      return regionAt(N[Math.min(P.currentIdx(), N.length - 1)][1]).id;
    }
    function updateScape() {
      if (!AUD || !W.life) return;
      const c = W.life.ctx;
      AUD.setScape(AUD.soundscape({ phase: c.phase, season: c.season, condition: c.condition, region: audioRegion() }));
    }
    const soundState = () => !AUD || !AUD.active ? 'off' : AUD.getSettings().muted ? 'muted' : 'on';
    const SOUND_LBL = { on: 'audioBtnOn', muted: 'audioBtnMuted', off: 'audioBtnOff' };
    /** Settings (Phase 6): an illustrated gear in the HUD with a small badge for the sound state; opens the sound settings. */
    const gearArt = s => PODGUI.icon('gear', 'g-gear-ic') + `<span class="g-gear-st" aria-hidden="true">${PODGUI.icon(s === 'on' ? 'sound' : 'soundOff')}</span>`;
    const soundBtn = (id = 'sound-btn') => { const P = core(); const s = soundState(); return `<button type="button" class="w-soundbtn g-gear is-${s}" data-action="audio" id="${id}" aria-label="${P.esc(P.t(SOUND_LBL[s]))}">${gearArt(s)}</button>`; };
    function syncSoundBtn() {
      const P = core();
      const s = soundState();
      document.querySelectorAll('.w-soundbtn').forEach(b => { b.className = 'w-soundbtn g-gear is-' + s; b.setAttribute('aria-label', P.t(SOUND_LBL[s])); b.innerHTML = gearArt(s); });
    }
    if (AUD) AUD.subscribe(() => { const P = core(); if (P) syncSoundBtn(); });

    /** Settings sheet (HU/RO): explicit enable, master mute, four channel volumes, ducking test, live readout. */
    function audioHTML() {
      const P = core();
      const t = P.t, on = !!(AUD && AUD.active), st = AUD ? AUD.getSettings() : { muted: false, volumes: {} };
      const sc = AUD && AUD.scape, sounds = sc ? [...Object.keys(sc.layers).filter(k => sc.layers[k] > .05), ...Object.keys(sc.events).filter(k => sc.events[k] > 0)].map(k => t('snd_' + k)).join(', ') : '';
      const vol = c => { const v = Math.round((st.volumes[c] || 0) * 100);
        const gi = window.PODGUI && PODGUI.has(c) ? PODGUI.icon(c, 'g-vol-ic') : '';
        return `<li class="w-vol${gi ? ' g-has-ic' : ''}">${gi}<label for="vol-${c}"><b>${t('ch_' + c)}</b><small>${t('chd_' + c)}</small></label>` +
          `<span class="w-volrow"><input type="range" id="vol-${c}" min="0" max="100" step="5" value="${v}" data-vol="${c}" aria-valuetext="${v}%" style="--v:${v}%"><output for="vol-${c}">${v}%</output></span>` +
          (c === 'voice' ? `<button type="button" class="w-chipbtn" data-action="voicetest"${on && !st.muted ? '' : ' disabled'} title="${P.esc(t('voiceTestDesc'))}">${icon('note')}${t('voiceTest')}</button>` : '') + `</li>`; };
      return `<div class="pod-backdrop" data-action="close"></div><section class="pod-sheet w-audiosheet" role="dialog" aria-modal="true" aria-labelledby="audio-title"><div class="sheet-grip" aria-hidden="true"></div>` +
        `<header class="sheet-head"><div class="w-spot-badge" aria-hidden="true">${icon(on && !st.muted ? 'speaker' : 'speakerOff')}</div><div class="sheet-titles"><p class="sheet-kicker">${t(on ? (st.muted ? 'audioMutedLbl' : 'audioOn') : 'audioOff')}</p>` +
        `<h2 id="audio-title" tabindex="-1">${t('settingsTitle')}</h2></div><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${P.icon('x')}</button></header>` +
        `<div class="sheet-body">${motionSetting()}<p class="sheet-text">${t('audioIntro')}</p>` +
        (on ? '' : `<button type="button" class="btn btn-primary btn-block" data-action="audioon" id="audio-on">${icon('speaker')}${t('audioEnable')}</button>`) +
        `<div class="setting-row"><span><b>${t('audioMute')}</b><small>${t('audioMuteDesc')}</small></span><button type="button" class="switch" role="switch" aria-checked="${st.muted}" data-action="audiomute" id="audio-mute"><span class="sr-only">${t('audioMute')}</span></button></div>` +
        `<ul class="w-vols">${(AUD ? AUD.CHANNELS : []).map(vol).join('')}</ul>` +
        (on && sc ? `<p class="w-audio-now" role="status">${icon('wind')}<span>${P.esc(t('audioNow', t('sc_profile', t('pr_' + sc.profile), sounds)))}</span></p>` : '') +
        `<p class="w-audio-note">${t('audioNote')}</p></div>` +
        (on ? `<footer class="sheet-foot"><button type="button" class="btn btn-block w-audio-off" data-action="audiooff" id="audio-off">${icon('speakerOff')}${t('audioDisable')}</button></footer>` : '') + `</section>`;
    }
    const rerenderAudio = id => { const P = core(); P.rerender(); refocus('#pod-overlay #' + id); };

    /* Animations: Automatic (device decides) · Rich (explicitly on, overrides the device's reduced-motion request and Lite)
     * · Calm (still). The default stays Automatic, so a device reduced-motion request is honoured until the learner says
     * otherwise. One saved value (MOTION_KEY); the core's Calm switch on the Profile tab and the map note stay in sync. */
    const motionMode = () => { const P = core(); return P.S.calm ? 'calm' : P.motionOn() ? 'rich' : 'auto'; };
    const saveMotion = v => { try { localStorage.setItem(MOTION_KEY, v); } catch (e) { /* private mode */ } };
    function motionSetting() {
      const P = core();
      const t = P.t, m = motionMode(), now = m === 'calm' ? 'motionNowCalm' : (m === 'auto' && P.deviceReduce()) ? 'motionNowDev' : 'motionNowRun';
      return `<section class="w-motionset" aria-labelledby="motion-lbl"><p class="w-motionhead">${icon('sparkle')}<b id="motion-lbl">${t('motionLbl')}</b></p>` +
        `<div class="seg w-motionseg" role="group" aria-labelledby="motion-lbl">${['auto', 'rich', 'calm'].map(v =>
          `<button type="button" data-action="motionmode" data-v="${v}" id="mo-${v}" aria-pressed="${m === v}">${t('mo_' + v)}</button>`).join('')}</div>` +
        `<p class="w-motion-now" role="status">${t(now)}</p><small class="w-motion-desc">${t('motionDesc')}</small></section>`;
    }
    Object.assign(actions, {
      motionmode(el) {
        const P = core();
        const v = el.dataset.v, S = P.S;
        if (v === 'calm') { S.calm = true; S.motion = 'auto'; saveMotion('calm'); }
        else if (v === 'rich') {
          S.calm = false; S.motion = 'on'; saveMotion('on');
          if (W.detail === 'lite') { W.detail = 'rich'; try { localStorage.setItem(DETAIL_KEY, 'rich'); } catch (e) { /* private mode */ } }
        } else { S.calm = false; S.motion = 'auto'; saveMotion('auto'); }
        document.documentElement.classList.toggle('pod-motion', P.motionOn());
        W.dirty = true; P.rerender(); refocus('#pod-overlay #mo-' + v);
        P.toast(P.t('motionLbl') + ': ' + P.t('mo_' + v));
      }
    });
    // The core's own Calm switch (Profile tab) and the map note's "animations on" button change the same state: save it.
    document.addEventListener('click', e => {
      const P = core();
      const a = e.target.closest && e.target.closest('[data-action="calm"], [data-action="motionon"]'); if (!a || !P) return;
      setTimeout(() => saveMotion(P.S.calm ? 'calm' : P.motionOn() ? 'on' : 'auto'), 0);
    }, true);
    Object.assign(actions, {
      audio(el) { const P = core(); P.openOverlay({ type: 'audio' }, el.id); },
      // activate() runs synchronously inside this click (autoplay policy); the context resumes in the same gesture.
      audioon() { const P = core(); if (!AUD) return; AUD.activate().then(() => { updateScape(); if (P.S.overlay && P.S.overlay.type === 'audio') rerenderAudio('audio-mute'); }); updateScape(); },
      audiooff() { if (!AUD) return; AUD.deactivate(); rerenderAudio('audio-on'); },
      audiomute() { if (!AUD) return; AUD.setMuted(!AUD.getSettings().muted); rerenderAudio('audio-mute'); },
      voicetest() { if (AUD) AUD.voiceTest(); }
    });
    document.addEventListener('input', e => {
      const c = e.target.dataset && e.target.dataset.vol; if (!c || !AUD) return;
      const v = +e.target.value; AUD.setVolume(c, v / 100);
      e.target.setAttribute('aria-valuetext', v + '%'); e.target.style.setProperty('--v', v + '%'); const o = e.target.parentNode.querySelector('output'); if (o) o.textContent = v + '%';
    });

    /* Interaction sounds. Capture phase so the state can be read before the core's own click handler runs. */
    const lessonSnap = () => { const P = core(); const L = P && P.S.lesson; return L ? { fb: L.fb ? L.fb.k : null, att: L.att, i: L.i, done: L.done } : null; };
    const NO_TAP = new Set(['spot', 'react', 'audioon', 'audiooff', 'audiomute', 'voicetest', 'cineplay']);
    function observe(e) {
      if (!AUD) return;
      if (AUD.optedIn && !AUD.active && !document.hidden) AUD.activate();   // returning learner: resume on the first gesture
      if (!AUD.active) return;
      const before = lessonSnap(), el = e.target.closest && e.target.closest('button, a, [role="switch"]'), action = el && el.dataset.action;
      setTimeout(() => {
        const P = core();
        const after = lessonSnap(), L = P.S.lesson;
        if (after && after.done && !(before && before.done)) { sfx('sfx.xp'); if (L.result && L.result.tier) sfx('sfx.achievement', { at: .35 }); return; }
        if (after && after.fb && (!before || before.fb !== after.fb || before.att !== after.att || before.i !== after.i)) {
          sfx(after.fb === 'retry' ? 'sfx.answer.retry' : after.fb === 'reveal' ? 'sfx.answer.reveal' : 'sfx.answer.correct'); return;
        }
        if (el && !el.disabled && !NO_TAP.has(action) && e.type === 'click') sfx('sfx.ui.tap');
      }, 0);
    }
    document.addEventListener('click', observe, true);
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'type-in') observe(e); }, true);

    return { updateScape, soundState, soundBtn, audioHTML };
  }

  PODBOOK.define('features/audio-settings', { create });
})();
