/*
 * POD Design Lab — "Talk with Podi" (experimental, deterministic, scripted).
 * No AI, no microphone, no speech synthesis, no network. All copy is synthetic demo content and
 * needs native-speaker review before any real use.
 *
 * API: window.PODTALK.mount(rootEl, { lang, calm, variant, closeAction })
 *      window.PODTALK.update({ lang, calm })      — re-render in place (state persists)
 *      window.PODTALK.unmount()
 * Security: every string is escaped before entering markup; user input is only ever rendered via esc();
 * no inline handlers — one delegated click/keydown/input listener per mounted root ([data-t] attributes).
 */
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* **bold** markers → <b>, applied only AFTER escaping (script text is trusted, but escaping first keeps it safe anyway). */
  const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const strip = s => String(s || '').toLowerCase().replace(/[şș]/g, 's').replace(/[ţț]/g, 't').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const keep = s => String(s || '').toLowerCase().replace(/ş/g, 'ș').replace(/ţ/g, 'ț').normalize('NFC').replace(/[^a-z0-9ăâîșț ]+/g, ' ').replace(/\s+/g, ' ').trim();

  /* ------------------------------------------------------------------ UI strings */
  const UI = {
    hu: {
      title: 'Beszélgess Podival', kicker: 'Kísérleti · előre megírt párbeszéd',
      lede: 'Gyakorold a románt hétköznapi és szakmai helyzetekben. Podi a beszélgetőtársad: válassz választ, vagy írj románul.',
      who: 'Kinek szóljon?', scen: 'Válassz helyzetet', huHelp: 'Magyar magyarázat', huHelpDesc: 'Fordítás és nyelvtan Podi mondatai alatt.',
      start: 'Kezdjük', send: 'Küldés', hint: 'Segítség', next: 'Tovább', typing: 'Podi ír…', placeholder: 'Írj románul…',
      ages: { kid: ['Gyerek', '7–12 év · játékos'], teen: ['Tini', '13–18 év · közvetlen'], adult: ['Felnőtt', 'munka, ügyintézés · udvarias'] },
      register: { tu: 'tegezés (tu)', dv: 'magázás (dumneavoastră)' }, podiIs: 'Podi', youAre: 'Te', ageOnly: 'Tiniknek és felnőtteknek',
      done: 'Szép beszélgetés volt!', doneSub: 'Előre megírt demó – a pontok szintetikusak.', learned: 'Új szavak és szerkezetek', firstTry: 'elsőre helyes',
      again: 'Újra', other: 'Másik helyzet', close: 'Bezárás', back: 'Vissza', progress: 'Haladás', diaKeys: 'Román ékezetes betűk',
      wordsSoFar: 'Eddig tanult szavak', scripted: 'Nincs MI, mikrofon vagy hangszolgáltatás – determinisztikus forgatókönyv.', vocab: 'Szókártyák', grammar: 'Nyelvtan', tap: 'Válassz egy választ', artPending: 'Podi grafika: javaslat, jóváhagyásra vár'
    },
    ro: {
      title: 'Vorbește cu Podi', kicker: 'Experimental · dialog scris dinainte',
      lede: 'Exersează româna în situații de zi cu zi și de la locul de muncă. Podi îți este partener de dialog: alege un răspuns sau scrie în română.',
      who: 'Pentru cine?', scen: 'Alege o situație', huHelp: 'Explicații în maghiară', huHelpDesc: 'Traducere și gramatică sub replicile lui Podi.',
      start: 'Începem', send: 'Trimite', hint: 'Ajutor', next: 'Continuă', typing: 'Podi scrie…', placeholder: 'Scrie în română…',
      ages: { kid: ['Copii', '7–12 ani · jucăuș'], teen: ['Adolescenți', '13–18 ani · direct'], adult: ['Adulți', 'muncă, formalități · politicos'] },
      register: { tu: 'pe „tu”', dv: 'cu „dumneavoastră”' }, podiIs: 'Podi', youAre: 'Tu', ageOnly: 'Pentru adolescenți și adulți',
      done: 'Frumoasă conversație!', doneSub: 'Demo scris dinainte – punctele sunt sintetice.', learned: 'Cuvinte și structuri noi', firstTry: 'corecte din prima',
      again: 'Din nou', other: 'Altă situație', close: 'Închide', back: 'Înapoi', progress: 'Progres', diaKeys: 'Litere românești cu diacritice',
      wordsSoFar: 'Cuvinte învățate până acum', scripted: 'Fără AI, microfon sau servicii vocale – scenariu determinist.', vocab: 'Cuvinte', grammar: 'Gramatică', tap: 'Alege un răspuns', artPending: 'Grafica Podi: propunere, în așteptarea aprobării'
    }
  };

  /* ------------------------------------------------------------------ icons (24×24, stroke) */
  const IC = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', send: '<path d="M4 12h14M13 6l6 6-6 6"/>',
    hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    talk: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
    shop: '<path d="M4 9h16l-1.4 10.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8Z"/><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9"/>',
    doctor: '<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M9 6V4.5h6V6M12 10v6M9 13h6"/>',
    police: '<path d="M12 3 5 6v5.5c0 4.3 2.9 8 7 9.5 4.1-1.5 7-5.2 7-9.5V6Z"/><path d="m12 8.5 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4Z"/>',
    restaurant: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1.5-3 4-3 7h3"/>',
    apple: '<path d="M12 7.5c-1.6-1-5-1.4-6.4 1.4-1.6 3.2.4 8.6 3 10.6 1.2.9 2.2.5 3.4.1 1.2.4 2.2.8 3.4-.1 2.6-2 4.6-7.4 3-10.6C17 6.1 13.6 6.5 12 7.5Z"/><path d="M12 7.5c0-2 .8-3.4 2.4-4"/>',
    bread: '<path d="M5 11a4 4 0 0 1 3-7h8a4 4 0 0 1 3 7v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19Z"/><path d="M9.5 9.5v6M14.5 9.5v6"/>',
    milk: '<path d="M8.5 3h7M9 3v3l-2 3.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9.5L15 6V3"/><path d="M7 13h10"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.6 0-2.7.8-2.7 2s1.1 1.7 2.7 2 2.8.8 2.8 2-1.2 2-2.8 2c-1.1 0-2.1-.4-2.6-1.3M12 6.5V8M12 16v1.5"/>',
    receipt: '<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21Z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
    thanks: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    head: '<circle cx="12" cy="10" r="6.5"/><path d="M8 20c.6-1.6 2.1-3 4-3s3.4 1.4 4 3"/><path d="M15.5 5.5 18 3M18.5 8.5 21 8"/>',
    belly: '<path d="M8 3v3c-2.4 1.4-3.5 4-3.5 7A7.5 7.5 0 0 0 12 20.5 7.5 7.5 0 0 0 19.5 13c0-3-1.1-5.6-3.5-7V3"/><circle cx="12" cy="13.5" r="1.2"/>',
    throat: '<path d="M8 3v5c0 2 1 3 1 5v8M16 3v5c0 2-1 3-1 5v8"/><path d="M10.5 11.5h3"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4M8 13.5h2.5M13.5 13.5H16M8 17h2.5"/>',
    tea: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H15.5M9 3.5c-.8 1 .8 2-.2 3M12.5 3.5c-.8 1 .8 2-.2 3"/>',
    pill: '<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="m9.7 8.7 4.6 6.6"/>',
    rest: '<path d="M3 18V7M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5"/><circle cx="7" cy="11" r="1.8"/>',
    id: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.8 15.5c.5-1.3 1.6-2 2.7-2s2.2.7 2.7 2M14 10h4M14 13.5h3"/>',
    license: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M6.5 14.5h7l-1-2.6h-5Z"/><circle cx="8" cy="15.4" r=".6"/><circle cx="12" cy="15.4" r=".6"/><path d="M15.5 9.5h3M15.5 12.5h2"/>',
    docs: '<path d="M8 3h7l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M15 3v4h4M9.5 11.5h6M9.5 15h6"/>',
    road: '<path d="M9 3 5 21M15 3l4 18M12 4v2.5M12 10v3M12 16.5v3"/>',
    ok: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.6 2.6 5-5.4"/>',
    belt: '<path d="M5 4l14 16"/><rect x="9.3" y="9.6" width="5.4" height="4.8" rx="1" transform="rotate(41 12 12)"/>',
    table: '<path d="M3.5 9h17M6 9v11M18 9v11M8.5 13.5h7"/><path d="M8 9V6.5A2.5 2.5 0 0 1 10.5 4h3A2.5 2.5 0 0 1 16 6.5V9"/>',
    menu: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 11h7M8.5 14.5h4.5"/>',
    water: '<path d="M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0C18 10.1 12 3.5 12 3.5Z"/><path d="M9.2 14.6a2.9 2.9 0 0 0 2.4 2.6"/>',
    juice: '<path d="M7 7h10l-1.4 13H8.4Z"/><path d="M12 7 14 2.8M7.5 11.5h9"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    people: '<circle cx="9" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M3.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5M14.7 14.6c2.6-.4 4.9 1.2 5.6 4.4"/>'
  };
  const ic = (k, cls = '') => `<svg class="t-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[k] || ''}</svg>`;

  /* ------------------------------------------------------------------ scripted content
   * Text fields may be a string or { tu, dv } (register variants). Podi speaks Romanian; `hu` is the
   * optional Hungarian explanation. Card kinds: vocab (icon words) and grammar (HU ↔ RO rows).
   */
  const S = (ro, hu, o = {}) => Object.assign({ t: 'say', ro, hu }, o);
  const CH = (opts, o = {}) => Object.assign({ t: 'choice', opts }, o);
  const TY = (o) => Object.assign({ t: 'type' }, o);
  const opt = (ro, hu, ok, whyRo, whyHu) => ({ ro, hu, ok, why: { ro: whyRo, hu: whyHu } });
  const V = (...items) => ({ kind: 'vocab', items: items.map(([ro, hu, icon]) => ({ ro, hu, icon })) });
  const G = (title, rows, note) => ({ kind: 'grammar', title, rows: rows.map(([hu, ro, hi]) => ({ hu, ro, hi })), note });

  const SCEN = {
    shop: {
      ages: ['kid', 'teen', 'adult'], acc: 'shop', icon: 'shop', reg: { kid: 'tu', teen: 'tu', adult: 'dv' },
      name: { hu: 'A boltban', ro: 'La magazin' }, desc: { hu: 'Kérj udvariasan: aș vrea, un / o.', ro: 'Cere politicos: aș vrea, un / o.' },
      role: { hu: ['eladó', 'vásárló'], ro: ['vânzător', 'cumpărător'] },
      learn: [['aș vrea', 'szeretnék'], ['un măr', 'egy alma'], ['o pâine', 'egy kenyér'], ['La revedere!', 'Viszontlátásra!']],
      steps: [
        S({ tu: 'Bună! Bine ai venit la magazin. Azi eu sunt vânzătorul.', dv: 'Bună ziua! Bine ați venit. Astăzi eu sunt vânzătorul.' },
          { tu: 'Szia! Üdv a boltban. Ma én vagyok az eladó.', dv: 'Jó napot! Üdvözlöm. Ma én vagyok az eladó.' },
          { anim: 'wave', card: V(['un măr', 'egy alma', 'apple'], ['o pâine', 'egy kenyér', 'bread'], ['lapte', 'tej', 'milk']) }),
        S({ tu: 'Ce **dorești**?', dv: 'Ce **doriți**?' }, { tu: 'Mit szeretnél?', dv: 'Mit szeretne?' }, { mood: 'happy' }),
        CH([
          opt('Aș vrea un măr, vă rog.', 'Kérnék egy almát, legyen szíves.', true, '„**Aș vrea**” este forma politicoasă.', 'Az „aș vrea” (szeretnék) az udvarias forma.'),
          opt('Dă-mi un măr.', 'Adj egy almát.', false, 'Se înțelege, dar sună prea direct. Încearcă forma politicoasă.', 'Érthető, de túl nyers. Próbáld az udvarias formát.'),
          opt('Eu măr.', 'Én alma.', false, 'Lipsește verbul: avem nevoie de „**aș vrea**”.', 'Hiányzik az ige: az „aș vrea” kell.')
        ]),
        S('„**Aș vrea**” înseamnă „szeretnék”. E mai politicos decât „vreau”.', 'Az „aș vrea” jelentése: szeretnék. Udvariasabb, mint a „vreau” (akarok).',
          { anim: 'point', card: G({ hu: 'Udvarias kérés', ro: 'Cerere politicoasă' }, [[['Szeretnék', 'egy almát.'], ['Aș vrea', 'un măr.'], 0]], { hu: 'A román feltételes mód (aș) tompítja a kérést.', ro: 'Condiționalul (aș) face cererea mai blândă.' }) }),
        S('Și pâinea e proaspătă azi. Atenție: **un** măr, dar **o** pâine.', 'A kenyér is friss ma. Figyelem: un măr, de o pâine.',
          { mood: 'think', anim: 'tilt', card: G({ hu: 'un / o = egy', ro: 'un / o = egy' }, [[['egy', 'alma'], ['un', 'măr'], 0], [['egy', 'kenyér'], ['o', 'pâine'], 0]], { hu: 'A magyarban egyetlen „egy” van; a románban a nemtől függ: un (hímnem), o (nőnem).', ro: 'În maghiară există un singur „egy”; în română depinde de gen: un (masculin), o (feminin).' }) }),
        TY({
          ask: { ro: { tu: 'Scrie că vrei și o pâine. Începe cu „Aș vrea…”', dv: 'Scrieți că doriți și o pâine. Începeți cu „Aș vrea…”' }, hu: { tu: 'Írd le, hogy egy kenyeret is kérsz. Kezdd így: „Aș vrea…”', dv: 'Írja le, hogy egy kenyeret is kér. Kezdje így: „Aș vrea…”' } },
          accept: [['aș vrea', 'o pâine']], model: 'Aș vrea și o pâine, vă rog.',
          hint: { ro: '„Pâine” este feminin, deci: **o pâine**.', hu: 'A „pâine” nőnemű, ezért: o pâine.' }
        }),
        S('Poftim: un măr și o pâine. Face șase lei.', 'Tessék: egy alma és egy kenyér. Hat lej lesz.',
          { mood: 'happy', card: V(['lei', 'lej', 'coin'], ['bonul', 'a blokk', 'receipt'], ['mulțumesc', 'köszönöm', 'thanks']) }),
        CH([
          opt('Mulțumesc! La revedere!', 'Köszönöm! Viszontlátásra!', true, 'Politicos și clar. Așa pleci dintr-un magazin.', 'Udvarias és világos. Így köszönsz el egy boltban.'),
          opt('Pa!', 'Szia!', false, '„Pa” e pentru prieteni. Cu vânzătorul: „**La revedere**”.', 'A „pa” a barátoknak szól. Az eladónak: „La revedere”.'),
          opt('Noapte bună!', 'Jó éjszakát!', false, '„Noapte bună” se spune seara, la culcare.', 'A „noapte bună” lefekvéskor hangzik el.')
        ]),
        S({ tu: 'La revedere! Te mai aștept.', dv: 'La revedere! Vă mai așteptăm.' }, { tu: 'Viszontlátásra! Várlak máskor is.', dv: 'Viszontlátásra! Várjuk máskor is.' }, { anim: 'wave', mood: 'happy' })
      ]
    },
    doctor: {
      ages: ['kid', 'teen', 'adult'], acc: 'doctor', icon: 'doctor', reg: { kid: 'tu', teen: 'tu', adult: 'dv' },
      name: { hu: 'Az orvosnál', ro: 'La doctor' }, desc: { hu: 'Mondd el, mi fáj: mă doare + névelő.', ro: 'Spune ce te doare: mă doare + articol.' },
      role: { hu: ['orvos', 'beteg'], ro: ['doctor', 'pacient'] },
      learn: [['mă doare', 'fáj'], ['capul', 'a fej'], ['burta', 'a has'], ['de ieri', 'tegnap óta']],
      steps: [
        S({ tu: 'Bună! Eu sunt doctorul Podi. Ce te **doare**?', dv: 'Bună ziua! Sunt doctorul Podi. Ce vă **doare**?' },
          { tu: 'Szia! Podi doktor vagyok. Mi fáj?', dv: 'Jó napot! Podi doktor vagyok. Mi fáj Önnek?' },
          { anim: 'wave', card: V(['capul', 'a fej', 'head'], ['burta', 'a has', 'belly'], ['gâtul', 'a torok', 'throat']) }),
        CH([
          opt('Mă doare capul.', 'Fáj a fejem.', true, 'Exact: „**mă doare**” + partea corpului.', 'Pontosan: „mă doare” + a testrész.'),
          opt('Eu doare cap.', 'Én fáj fej.', false, 'Aproape. Spunem „**mă doare**” — durerea „mă” doare pe mine.', 'Majdnem. Úgy mondjuk: „mă doare” – a fájdalom engem (mă) fáj.'),
          opt('Am cap.', 'Van fejem.', false, 'Asta înseamnă „van fejem”. Avem nevoie de „mă doare”.', 'Ez azt jelenti: „van fejem”. A „mă doare” kell.')
        ]),
        S('În română, partea corpului primește articolul la final: cap → **capul**.', 'A románban a testrész a szó végén kap névelőt: cap → capul (a fej).',
          { anim: 'point', card: G({ hu: 'Fáj a…', ro: 'Mă doare…' }, [[['Fáj', 'a fejem.'], ['Mă doare', 'capul.'], 1], [['Fáj', 'a hasam.'], ['Mă doare', 'burta.'], 1]], { hu: 'A határozott névelő a szó végére kerül: burtă → burta.', ro: 'Articolul hotărât stă la final: burtă → burta.' }) }),
        S({ tu: 'De când te doare?', dv: 'De când vă doare?' }, { tu: 'Mióta fáj?', dv: 'Mióta fáj?' },
          { mood: 'think', anim: 'tilt', card: V(['azi', 'ma', 'calendar'], ['de ieri', 'tegnap óta', 'calendar'], ['de două zile', 'két napja', 'clock']) }),
        CH([
          opt('De ieri.', 'Tegnap óta.', true, 'Foarte clar: „de ieri” = tegnap óta.', 'Nagyon világos: „de ieri” = tegnap óta.'),
          opt('Mâine.', 'Holnap.', false, '„Mâine” înseamnă „holnap” — e în viitor.', 'A „mâine” jelentése: holnap – az a jövő.'),
          opt('Două.', 'Kettő.', false, 'Două ce? Spune „**de două zile**”.', 'Kettő mi? Mondd: „de două zile” (két napja).')
        ]),
        TY({
          ask: { ro: { tu: 'Scrie că te doare burta.', dv: 'Scrieți că vă doare burta.' }, hu: { tu: 'Írd le, hogy fáj a hasad.', dv: 'Írja le, hogy fáj a hasa.' } },
          accept: [['mă doare', 'burta']], model: 'Mă doare burta.',
          hint: { ro: 'Începe cu „**Mă doare**…” și pune articolul: burta.', hu: 'Kezdd így: „Mă doare…”, és tedd ki a névelőt: burta.' }
        }),
        S({ tu: 'Nu e grav. Bei un ceai cald și te odihnești.', dv: 'Nu e grav. Beți un ceai cald și vă odihniți.' }, { tu: 'Nem súlyos. Igyál meleg teát, és pihenj.', dv: 'Nem súlyos. Igyon meleg teát, és pihenjen.' },
          { mood: 'happy', card: V(['un ceai', 'egy tea', 'tea'], ['o pastilă', 'egy tabletta', 'pill'], ['odihnă', 'pihenés', 'rest']) }),
        S('Ai observat? Doctorul spune „**te** doare” unui copil și „**vă** doare” unui adult.', 'Észrevetted? Az orvos gyereknek azt mondja: „te doare” (tegez), felnőttnek: „vă doare” (magáz).',
          { anim: 'point', card: G({ hu: 'Tegezés és magázás', ro: 'Tu și dumneavoastră' }, [[['Fáj', 'neked?'], ['Te', 'doare?'], 0], [['Fáj', 'Önnek?'], ['Vă', 'doare?'], 0]], { hu: 'te = neked (tegezés) · vă = Önnek (magázás)', ro: 'te = pentru „tu” · vă = pentru „dumneavoastră”' }) }),
        S('Însănătoșire grabnică!', 'Jobbulást!', { anim: 'wave', mood: 'happy' })
      ]
    },
    police: {
      ages: ['teen', 'adult'], acc: 'police', icon: 'police', reg: { teen: 'dv', adult: 'dv' },
      name: { hu: 'Rendőri ellenőrzés', ro: 'Control de poliție' }, desc: { hu: 'Iratok és magázás: mergi / mergeți.', ro: 'Acte și politețe: mergi / mergeți.' },
      role: { hu: ['rendőr', 'állampolgár'], ro: ['agent de poliție', 'cetățean'] },
      learn: [['actele', 'az iratok'], ['poftiți', 'tessék'], ['merg la…', '…megyek'], ['Drum bun!', 'Jó utat!']],
      steps: [
        S('Bună ziua! Poliția. **Actele**, vă rog.', 'Jó napot! Rendőrség. Az iratokat kérem.',
          { anim: 'nod', card: V(['buletinul', 'a személyi', 'id'], ['permisul', 'a jogosítvány', 'license'], ['actele', 'az iratok', 'docs']) }),
        CH([
          opt('Poftiți.', 'Tessék.', true, '„**Poftiți**” se spune când dai ceva cuiva.', 'A „poftiți” = tessék, amikor átadsz valamit.'),
          opt('Mulțumesc.', 'Köszönöm.', false, '„Mulțumesc” = köszönöm. Când dai ceva, spui „**poftiți**”.', 'A „mulțumesc” = köszönöm. Átadáskor: „poftiți”.'),
          opt('Nu știu.', 'Nem tudom.', false, 'Agentul cere documentele. Le dați și spuneți „poftiți”.', 'A rendőr az iratokat kéri. Adja át őket, és mondja: „poftiți”.')
        ]),
        S('Cu poliția vorbim mereu politicos, cu „dumneavoastră”. Forma de politețe se termină adesea în **-ți**.', 'A rendőrséggel mindig magázódunk. Az udvarias igealak gyakran -ți-re végződik.',
          { anim: 'point', card: G({ hu: 'Tegezés és magázás', ro: 'Tu și dumneavoastră' }, [[['Hová', 'mész?'], ['Unde', 'mergi?'], 1], [['Hová', 'megy?'], ['Unde', 'mergeți?'], 1]], { hu: 'mergi = te mész · mergeți = Ön megy', ro: 'mergi = pentru „tu” · mergeți = pentru „dumneavoastră”' }) }),
        S('Unde **mergeți**?', 'Hová megy?', { mood: 'think', card: V(['la serviciu', 'munkába', 'docs'], ['la școală', 'iskolába', 'calendar'], ['acasă', 'haza', 'road']) }),
        TY({
          ask: { ro: 'Răspundeți: mergeți la serviciu sau la școală.', hu: 'Válaszoljon: munkába vagy iskolába megy.' },
          accept: [['merg', 'la serviciu'], ['merg', 'la școală'], ['merg', 'la muncă'], ['merg', 'acasă']], model: 'Merg la serviciu.',
          hint: { ro: 'Începeți cu „**Merg la**…” (eu merg = én megyek).', hu: 'Kezdje így: „Merg la…” (eu merg = én megyek).' }
        }),
        S('Totul este în regulă. Purtați centura. **Drum bun!**', 'Minden rendben. Kösse be magát. Jó utat!',
          { mood: 'happy', card: V(['în regulă', 'rendben', 'ok'], ['centura', 'a biztonsági öv', 'belt'], ['drum bun', 'jó utat', 'road']) }),
        CH([
          opt('Mulțumesc, la revedere!', 'Köszönöm, viszontlátásra!', true, 'Perfect: politicos și calm.', 'Tökéletes: udvarias és nyugodt.'),
          opt('Ce vrei?', 'Mit akarsz?', false, 'Prea direct și pe „tu”. Cu un agent: „dumneavoastră”.', 'Túl nyers és tegező. Rendőrrel magázódunk.'),
          opt('Salut!', 'Szia!', false, '„Salut” e informal. Spuneți „**La revedere**”.', 'A „salut” közvetlen. Mondja: „La revedere”.')
        ]),
        S('O zi bună!', 'Szép napot!', { anim: 'nod', mood: 'happy' })
      ]
    },
    restaurant: {
      ages: ['teen', 'adult'], acc: 'waiter', icon: 'restaurant', reg: { teen: 'dv', adult: 'dv' },
      name: { hu: 'Az étteremben', ro: 'La restaurant' }, desc: { hu: 'Asztal, rendelés, számla: o masă, un ceai.', ro: 'Masă, comandă, notă: o masă, un ceai.' },
      role: { hu: ['pincér', 'vendég'], ro: ['ospătar', 'client'] },
      learn: [['o masă', 'egy asztal'], ['meniul', 'az étlap'], ['o apă', 'egy víz'], ['nota', 'a számla']],
      steps: [
        S('Bună seara! Bine ați venit. Aveți **rezervare**?', 'Jó estét! Üdvözlöm. Van foglalása?',
          { anim: 'wave', card: V(['o masă', 'egy asztal', 'table'], ['meniul', 'az étlap', 'menu'], ['nota', 'a számla', 'receipt']) }),
        CH([
          opt('Nu, o masă pentru doi, vă rog.', 'Nincs, egy asztalt két főre, legyen szíves.', true, 'Perfect! „Masă” e feminin, deci „**o** masă”.', 'Tökéletes! A „masă” nőnemű, ezért: „o masă”.'),
          opt('Un masă pentru doi.', 'Egy asztal kettő.', false, 'Aproape! „Masă” e feminin: **o** masă.', 'Majdnem! A „masă” nőnemű: o masă.'),
          opt('Da, mâncare.', 'Igen, étel.', false, 'Răspunsul nu se potrivește. Spuneți pentru câte persoane.', 'A válasz nem illik ide. Mondja meg, hány főre.')
        ]),
        S('Poftiți meniul. Ce doriți să **beți**?', 'Tessék az étlap. Mit szeretne inni?',
          { mood: 'happy', card: V(['o apă', 'egy víz', 'water'], ['un ceai', 'egy tea', 'tea'], ['un suc', 'egy gyümölcslé', 'juice']) }),
        S('Atenție la gen: **un** ceai, dar **o** apă.', 'Figyeljen a nemre: un ceai, de o apă.',
          { mood: 'think', anim: 'point', card: G({ hu: 'un / o = egy', ro: 'un / o = egy' }, [[['egy', 'tea'], ['un', 'ceai'], 0], [['egy', 'víz'], ['o', 'apă'], 0]], { hu: 'A főnév neme dönti el: un (hímnem/semleges), o (nőnem).', ro: 'Genul substantivului decide: un (masculin/neutru), o (feminin).' }) }),
        TY({
          ask: { ro: 'Comandați o apă. Folosiți „Aș vrea…”.', hu: 'Rendeljen egy vizet. Használja: „Aș vrea…”.' },
          accept: [['aș vrea', 'o apă']], model: 'Aș vrea o apă, vă rog.',
          hint: { ro: '„Apă” e feminin: **o apă**.', hu: 'Az „apă” nőnemű: o apă.' }
        }),
        S('Imediat. **Poftă bună!**', 'Azonnal. Jó étvágyat!', { mood: 'happy', anim: 'nod' }),
        CH([
          opt('Nota, vă rog.', 'A számlát kérem.', true, 'Exact: așa ceri să plătești.', 'Pontosan: így kéri a számlát.'),
          opt('Meniul, vă rog.', 'Az étlapot kérem.', false, 'Meniul e lista cu mâncăruri. Pentru plată: „**nota**”.', 'Az étlap az ételek listája. Fizetéshez: „nota”.'),
          opt('Poftă bună!', 'Jó étvágyat!', false, '„Poftă bună” se spune înainte de masă.', 'A „poftă bună” evés előtt hangzik el.')
        ]),
        S('Mulțumim și vă mai așteptăm!', 'Köszönjük, várjuk vissza!', { anim: 'wave', mood: 'happy' })
      ]
    }
  };
  const ORDER = ['shop', 'doctor', 'police', 'restaurant'];

  const PRAISE = {
    kid: [['Bravo!', 'Ügyes!'], ['Super!', 'Szuper!'], ['Ai reușit!', 'Sikerült!']],
    teen: [['Exact!', 'Pontosan!'], ['Bine zis!', 'Jól mondtad!'], ['Tare!', 'Ez az!']],
    adult: [['Foarte bine.', 'Nagyon jó.'], ['Corect.', 'Helyes.'], ['Excelent.', 'Kiváló.']]
  };
  const NOT_YET = { kid: ['Hmm, aproape!', 'Hmm, majdnem!'], teen: ['Nu chiar.', 'Nem egészen.'], adult: ['Nu tocmai.', 'Nem egészen.'] };
  const AGE_ACC = { kid: ['explorer'], teen: ['student'], adult: [] };

  /* ------------------------------------------------------------------ state (persists across mounts) */
  const T = {
    lang: 'hu', calm: false, variant: 'flat', closeAction: false,
    screen: 'setup', age: 'adult', scen: 'shop', hu: false, huTouched: false,
    step: 0, log: [], seq: 0, seen: 0, wait: null, tries: 0, wrong: [], typed: '', first: 0, answered: 0,
    mood: 'idle', anim: 'wave', busy: false, run: 0, learned: []
  };
  let root = null;

  const L = () => UI[T.lang];
  const sc = () => SCEN[T.scen];
  const reg = () => sc().reg[T.age] || 'dv';
  const pickReg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? (x[reg()] != null ? x[reg()] : x.dv) : x;
  const wait = ms => new Promise(r => setTimeout(r, T.calm ? 0 : ms));
  // html.pod-motion = the learner explicitly chose animations on despite a device reduced-motion request (see core.js).
  const reduced = () => T.calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('pod-motion'));

  /* ------------------------------------------------------------------ Podi */
  function podiSVG(o) {
    if (!window.PODI) return '';
    return window.PODI.render(Object.assign({ variant: T.variant }, o));
  }

  /* ------------------------------------------------------------------ views */
  function header(sub) {
    const left = T.screen === 'setup'
      ? (T.closeAction ? `<button type="button" class="t-icon-btn" data-action="close" aria-label="${esc(L().close)}">${ic('x')}</button>` : '')
      : `<button type="button" class="t-icon-btn" data-t="setup" aria-label="${esc(L().back)}">${ic('back')}</button>`;
    const right = T.screen === 'setup' ? langSeg() :
      `${langSeg()}${T.closeAction ? `<button type="button" class="t-icon-btn" data-action="close" aria-label="${esc(L().close)}">${ic('x')}</button>` : ''}`;
    return `<header class="t-head">${left}<div class="t-head-title"><b id="t-title" tabindex="-1">${esc(L().title)}</b>${sub ? `<span>${sub}</span>` : ''}</div><div class="t-head-end">${right}</div></header>`;
  }
  const langSeg = () => `<div class="seg t-lang" role="group" aria-label="HU / RO">${['hu', 'ro'].map(l => `<button type="button" data-t="lang" data-v="${l}" aria-pressed="${T.lang === l}" lang="${l}">${l.toUpperCase()}</button>`).join('')}</div>`;
  const switchHTML = () => `<button type="button" class="switch" role="switch" aria-checked="${T.hu}" data-t="hu"><span class="sr-only">${esc(L().huHelp)}</span></button>`;

  function setupView() {
    const u = L();
    const ages = ['kid', 'teen', 'adult'].map(a => `<button type="button" class="t-age${T.age === a ? ' is-on' : ''}" data-t="age" data-v="${a}" aria-pressed="${T.age === a}">` +
      `<span class="t-age-art">${podiSVG({ acc: AGE_ACC[a], mood: a === 'kid' ? 'happy' : 'idle', anim: 'still', size: 64 })}</span><b>${esc(u.ages[a][0])}</b><small>${esc(u.ages[a][1])}</small></button>`).join('');
    const scen = ORDER.map(k => {
      const s = SCEN[k], ok = s.ages.includes(T.age), on = T.scen === k && ok;
      const r = s.reg[T.age] || 'dv';
      return `<button type="button" class="t-scen${on ? ' is-on' : ''}" data-t="scen" data-v="${k}" aria-pressed="${on}"${ok ? '' : ' disabled'}>` +
        `<span class="t-scen-art">${podiSVG({ acc: [s.acc], anim: 'still', size: 56 })}</span>` +
        `<span class="t-scen-body"><b lang="${T.lang}">${esc(s.name[T.lang])}</b><small>${esc(s.desc[T.lang])}</small>` +
        `<span class="t-tags">${ok ? `<span class="t-tag">${ic(s.icon)}${esc(s.role[T.lang][0])} ↔ ${esc(s.role[T.lang][1])}</span><span class="t-tag t-tag-reg">${esc(u.register[r])}</span>` : `<span class="t-tag">${esc(u.ageOnly)}</span>`}</span></span></button>`;
    }).join('');
    return header('') +
      `<div class="t-setup"><section class="t-hero"><div class="t-hero-podi">${podiSVG({ anim: 'wave', mood: 'happy', size: 132, label: 'Podi' })}</div>` +
      `<div class="t-hero-text"><p class="t-kicker">${esc(u.kicker)}</p><h1>${esc(u.title)}</h1><p class="t-lede">${esc(u.lede)}</p><p class="t-note">${ic('ok')}${esc(u.scripted)}</p></div></section>` +
      `<section class="t-block" aria-labelledby="t-who"><h2 id="t-who">${esc(u.who)}</h2><div class="t-ages">${ages}</div></section>` +
      `<section class="t-block" aria-labelledby="t-sc"><h2 id="t-sc">${esc(u.scen)}</h2><div class="t-scens">${scen}</div></section>` +
      `<section class="t-block t-setting"><span><b>${esc(u.huHelp)}</b><small>${esc(u.huHelpDesc)}</small></span>${switchHTML()}</section>` +
      `<div class="t-start"><button type="button" class="btn btn-primary btn-block" data-t="start">${esc(u.start)} · ${esc(sc().name[T.lang])}</button></div></div>`;
  }

  function cardHTML(c) {
    if (c.kind === 'vocab') {
      return `<div class="t-card t-vocab" role="group" aria-label="${esc(L().vocab)}">${c.items.map(w =>
        `<div class="t-word"><span class="t-word-ic">${ic(w.icon)}</span><b lang="ro">${esc(w.ro)}</b>${T.hu ? `<small lang="hu">${esc(w.hu)}</small>` : ''}</div>`).join('')}</div>`;
    }
    return `<div class="t-card t-gram" role="group" aria-label="${esc(L().grammar)}"><p class="t-gram-title">${ic('hint')}${esc(c.title[T.lang])}</p>` +
      c.rows.map(r => `<div class="t-pair">` +
        `<div class="t-row" lang="hu"><em>HU</em>${r.hu.map((w, i) => `<span class="t-chip${i === r.hi ? ' is-hl-hu' : ''}">${esc(w)}</span>`).join('')}</div>` +
        `<div class="t-row" lang="ro"><em>RO</em>${r.ro.map((w, i) => `<span class="t-chip${i === r.hi ? ' is-hl' : ''}">${esc(w)}</span>`).join('')}</div></div>`).join('') +
      `<p class="t-gram-note" lang="${T.hu ? 'hu' : 'ro'}">${esc(c.note[T.hu ? 'hu' : 'ro'])}</p></div>`;
  }

  function msgHTML(m) {
    const fresh = m.id > T.seen ? ' is-new' : '';
    if (m.who === 'me') return `<li class="t-msg t-me${m.ok === false ? ' is-wrong' : m.ok ? ' is-ok' : ''}${fresh}"><p lang="ro">${esc(m.text)}</p></li>`;
    if (m.who === 'card') return `<li class="t-msg t-cardmsg${fresh}">${cardHTML(m.card)}</li>`;
    const cls = m.kind ? ' k-' + m.kind : '';
    return `<li class="t-msg t-podi${cls}${fresh}"><p lang="ro">${rich(m.ro)}</p>${T.hu && m.hu ? `<small lang="hu">${esc(m.hu)}</small>` : ''}</li>`;
  }

  function dockHTML() {
    const u = L(), w = T.wait;
    if (T.busy || !w) return `<div class="t-dock"><p class="t-typing" aria-hidden="true"><i></i><i></i><i></i><span>${esc(u.typing)}</span></p></div>`;
    if (w.t === 'choice') {
      return `<div class="t-dock"><p class="t-dock-label">${esc(u.tap)}</p><div class="t-opts">${w.opts.map((o, i) => {
        const bad = T.wrong.includes(i);
        return `<button type="button" class="t-opt${bad ? ' is-wrong' : ''}" data-t="pick" data-v="${i}"${bad ? ' disabled aria-disabled="true"' : ''}><span class="t-key" aria-hidden="true">${i + 1}</span><span><b lang="ro">${esc(o.ro)}</b>${T.hu ? `<small lang="hu">${esc(o.hu)}</small>` : ''}</span></button>`;
      }).join('')}</div></div>`;
    }
    if (w.t === 'type') {
      return `<div class="t-dock"><div class="t-type"><label class="sr-only" for="t-in">${esc(u.placeholder)}</label>` +
        `<input id="t-in" class="t-in" type="text" lang="ro" autocomplete="off" autocapitalize="sentences" spellcheck="false" maxlength="80" placeholder="${esc(u.placeholder)}" value="${esc(T.typed)}">` +
        `<button type="button" class="btn btn-primary t-send" data-t="send" aria-label="${esc(u.send)}">${ic('send')}<span>${esc(u.send)}</span></button></div>` +
        `<div class="t-type-tools"><div class="dia-keys" role="group" aria-label="${esc(u.diaKeys)}">${['ă', 'â', 'î', 'ș', 'ț'].map(c => `<button type="button" data-t="dia" data-c="${c}" lang="ro">${c}</button>`).join('')}</div>` +
        `<button type="button" class="t-hint" data-t="hint">${ic('hint')}${esc(u.hint)}</button></div></div>`;
    }
    if (w.t === 'next') return `<div class="t-dock"><button type="button" class="btn btn-primary btn-block" data-t="next">${esc(u.next)}</button></div>`;
    return '';
  }

  function stageHTML() {
    const s = sc(), u = L();
    const words = T.learned.length ? `<div class="t-sofar"><p>${esc(u.wordsSoFar)}</p><ul>${T.learned.map(w => `<li lang="ro">${esc(w)}</li>`).join('')}</ul></div>` : '';
    return `<aside class="t-stage" aria-label="Podi"><div class="t-stage-podi">${podiSVG({ acc: [s.acc], mood: T.mood, anim: T.anim, size: 168, label: `Podi · ${s.role[T.lang][0]}` })}<span class="t-plinth" aria-hidden="true"></span></div>` +
      `<div class="t-stage-info"><p class="t-roles"><span><em>${esc(u.podiIs)}</em>${esc(s.role[T.lang][0])}</span><span><em>${esc(u.youAre)}</em>${esc(s.role[T.lang][1])}</span></p>` +
      `<p class="t-reg">${esc(u.register[reg()])}</p><label class="t-help">${switchHTML()}<span>${esc(u.huHelp)}</span></label>${words}</div></aside>`;
  }

  function chatView() {
    const s = sc(), u = L(), total = s.steps.length, pct = Math.round(Math.min(T.step, total) / total * 100);
    return header(`${esc(s.name[T.lang])}`) +
      `<div class="t-progress" role="progressbar" aria-label="${esc(u.progress)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>` +
      `<div class="t-chat">${stageHTML()}<div class="t-convo">` +
      `<ol class="t-log" aria-live="polite" aria-relevant="additions">${T.log.map(msgHTML).join('')}</ol>${dockHTML()}</div></div>`;
  }

  function doneView() {
    const s = sc(), u = L(), xp = 20 + T.first * 10;
    return header(esc(s.name[T.lang])) +
      `<div class="t-done"><div class="t-done-podi">${podiSVG({ acc: [s.acc, 'medal'], medalTier: T.first >= T.answered ? 'gold' : T.first >= T.answered - 1 ? 'silver' : 'bronze', mood: 'happy', anim: 'celebrate', size: 150, label: 'Podi' })}</div>` +
      `<h1 id="t-done-title" tabindex="-1">${esc(u.done)}</h1><p class="t-lede">${esc(u.doneSub)}</p>` +
      `<dl class="t-stats"><div><dt>XP</dt><dd>+${xp}</dd></div><div><dt>${esc(u.firstTry)}</dt><dd>${T.first}/${T.answered}</dd></div></dl>` +
      `<section class="t-learned"><h2>${esc(u.learned)}</h2><ul>${s.learn.map(([ro, hu]) => `<li><b lang="ro">${esc(ro)}</b><span lang="hu">${esc(hu)}</span></li>`).join('')}</ul></section>` +
      `<div class="t-done-actions"><button type="button" class="btn btn-primary" data-t="start">${esc(u.again)}</button><button type="button" class="btn btn-ghost" data-t="setup">${esc(u.other)}</button>` +
      `${T.closeAction ? `<button type="button" class="btn btn-ghost" data-action="close">${esc(u.close)}</button>` : ''}</div></div>`;
  }

  /* ------------------------------------------------------------------ render */
  function render(focus) {
    if (!root) return;
    const scroller = root.querySelector('.t-log');
    const atEnd = !scroller || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 40;
    // keep keyboard focus on the "same" control across in-place re-renders
    const ae = document.activeElement;
    if (!focus && ae && root.contains(ae)) focus = ae.id ? '#' + ae.id : ae.dataset.t ? `[data-t="${ae.dataset.t}"]${ae.dataset.v != null ? `[data-v="${ae.dataset.v}"]` : ''}` : null;
    root.lang = T.lang;
    root.className = `pod-talk-root t-screen-${T.screen}${T.calm ? ' is-calm' : ''}`;
    root.innerHTML = T.screen === 'setup' ? setupView() : T.screen === 'done' ? doneView() : chatView();
    T.seen = T.seq;
    const log = root.querySelector('.t-log');
    if (log && atEnd) log.scrollTop = log.scrollHeight;
    const f = focus && root.querySelector(focus);
    if (f) f.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ engine */
  function push(m) {
    m.id = ++T.seq; T.log.push(m);
    // vocabulary cards feed the "learned so far" list on the stage
    if (m.who === 'card' && m.card.kind === 'vocab') m.card.items.forEach(w => { if (!T.learned.includes(w.ro)) T.learned.push(w.ro); });
  }

  async function podiSays(ro, hu, o = {}, id) {
    T.busy = true; T.mood = 'talk'; T.anim = 'talk'; render();
    await wait(o.quick ? 260 : 520); if (id !== T.run) return false;
    push({ who: 'podi', ro, hu, kind: o.kind });
    if (o.card) push({ who: 'card', card: o.card });
    T.mood = 'talk'; T.anim = 'talk'; render();
    await wait(780); if (id !== T.run) return false;
    T.mood = o.mood || 'idle'; T.anim = o.anim || 'idle'; T.busy = false;
    return true;
  }

  async function play(id) {
    const steps = sc().steps;
    while (T.step < steps.length) {
      if (id !== T.run) return;
      const st = steps[T.step];
      if (st.t === 'say') {
        const ok = await podiSays(pickReg(st.ro), pickReg(st.hu), { card: st.card, mood: st.mood, anim: st.anim }, id);
        if (!ok) return;
        T.step++; render(); continue;
      }
      if (st.t === 'type') {
        const ok = await podiSays(pickReg(st.ask.ro), pickReg(st.ask.hu), { mood: 'idle', anim: 'point', quick: true }, id);
        if (!ok) return;
      }
      T.wait = st; T.tries = 0; T.wrong = []; T.typed = '';
      render(st.t === 'type' ? '#t-in' : '.t-opt:not([disabled])');
      return; // resumes on user action
    }
    finish();
  }

  function finish() {
    T.screen = 'done'; T.wait = null; T.busy = false;
    render('#t-done-title');
  }

  const praise = () => PRAISE[T.age][T.step % 3];

  async function answerChoice(i) {
    const st = T.wait; if (!st || st.t !== 'choice' || T.busy) return;
    const o = st.opts[i]; if (!o || T.wrong.includes(i)) return;
    const id = T.run;
    push({ who: 'me', text: o.ro, ok: o.ok });
    if (o.ok) {
      if (!T.wrong.length) T.first++;
      T.answered++; T.wait = null;
      const p = praise();
      const ok = await podiSays(`${p[0]} ${o.why.ro}`, `${p[1]} ${o.why.hu}`, { mood: 'happy', anim: T.wrong.length ? 'nod' : 'celebrate', kind: 'ok', quick: true }, id);
      if (!ok) return;
      T.step++; play(id);
    } else {
      T.wrong.push(i);
      const n = NOT_YET[T.age];
      const ok = await podiSays(`${n[0]} ${o.why.ro}`, `${n[1]} ${o.why.hu}`, { mood: 'concerned', anim: 'tilt', kind: 'retry', quick: true }, id);
      if (!ok) return;
      render('.t-opt:not([disabled])');
    }
  }

  function matches(st, v) {
    const group = st.accept.find(g => g.every(p => strip(v).includes(strip(p))));
    const exact = !!group && group.every(p => keep(v).includes(keep(p)));
    return { lenient: !!group, exact, group };
  }

  async function answerType() {
    const st = T.wait; if (!st || st.t !== 'type' || T.busy) return;
    const inp = root && root.querySelector('#t-in'); const v = (inp ? inp.value : T.typed).trim();
    if (!v) { if (inp) inp.focus(); return; }
    const id = T.run, r = matches(st, v);
    T.tries++; T.typed = '';
    push({ who: 'me', text: v, ok: r.lenient });
    if (r.lenient) {
      if (T.tries === 1) T.first++;
      T.answered++; T.wait = null;
      const p = praise();
      let ok = await podiSays(`${p[0]} ${pickReg({ tu: 'Te-am înțeles perfect.', dv: 'V-am înțeles perfect.' })}`, `${p[1]} ${pickReg({ tu: 'Tökéletesen értettelek.', dv: 'Tökéletesen értettem.' })}`, { mood: 'happy', anim: 'celebrate', kind: 'ok', quick: true }, id);
      if (!ok) return;
      if (!r.exact) {
        const spelled = r.group.map(w => `„**${w}**”`).join(', ');
        ok = await podiSays(`Un mic detaliu: cu diacritice se scrie ${spelled}.`, `Egy apróság: ékezetekkel így írjuk: ${r.group.map(w => `„${w}”`).join(', ')}.`, { mood: 'idle', anim: 'point', kind: 'note', quick: true }, id);
        if (!ok) return;
      }
      T.step++; play(id);
    } else if (T.tries < 2) {
      const n = NOT_YET[T.age];
      const ok = await podiSays(`${n[0]} ${pickReg(st.hint.ro)}`, `${n[1]} ${pickReg(st.hint.hu)}`, { mood: 'think', anim: 'point', kind: 'retry', quick: true }, id);
      if (!ok) return;
      render('#t-in');
    } else {
      T.answered++; T.wait = null;
      const ok = await podiSays(`Nu-i nimic! Uite cum se spune: **${st.model}**`, `Semmi baj! Így mondjuk: ${st.model}`, { mood: 'idle', anim: 'nod', kind: 'model', quick: true }, id);
      if (!ok) return;
      T.wait = { t: 'next' }; render('[data-t="next"]');
    }
  }

  async function giveHint() {
    const st = T.wait; if (!st || st.t !== 'type' || T.busy) return;
    const inp = root && root.querySelector('#t-in'); if (inp) T.typed = inp.value;
    const ok = await podiSays(pickReg(st.hint.ro), pickReg(st.hint.hu), { mood: 'think', anim: 'point', kind: 'hint', quick: true }, T.run);
    if (ok) render('#t-in');
  }

  function start() {
    const s = sc(); if (!s.ages.includes(T.age)) T.scen = ORDER.find(k => SCEN[k].ages.includes(T.age));
    T.run++; T.screen = 'chat'; T.step = 0; T.log = []; T.seq = 0; T.seen = 0; T.wait = null; T.busy = false;
    T.tries = 0; T.wrong = []; T.typed = ''; T.first = 0; T.answered = 0; T.mood = 'idle'; T.anim = 'idle';
    T.learned = [];
    render('#t-title');
    play(T.run);
  }

  /* ------------------------------------------------------------------ events */
  const actions = {
    lang(el) { T.lang = el.dataset.v === 'ro' ? 'ro' : 'hu'; render(`[data-t="lang"][data-v="${T.lang}"]`); if (opts.onLang) opts.onLang(T.lang); },
    age(el) {
      T.age = el.dataset.v; if (!sc().ages.includes(T.age)) T.scen = ORDER.find(k => SCEN[k].ages.includes(T.age));
      if (!T.huTouched) T.hu = T.age !== 'adult';
      render(`[data-t="age"][data-v="${T.age}"]`);
    },
    scen(el) { if (!SCEN[el.dataset.v].ages.includes(T.age)) return; T.scen = el.dataset.v; render(`[data-t="scen"][data-v="${T.scen}"]`); },
    hu() { const inp = root.querySelector('#t-in'); if (inp) T.typed = inp.value; T.hu = !T.hu; T.huTouched = true; render('[data-t="hu"]'); },
    start, setup() { T.run++; T.screen = 'setup'; T.busy = false; T.wait = null; T.anim = 'wave'; render('#t-title'); },
    pick(el) { answerChoice(+el.dataset.v); },
    send: answerType, hint: giveHint,
    next() { if (!T.wait || T.wait.t !== 'next') return; T.wait = null; T.step++; play(T.run); },
    dia(el) {
      const inp = root.querySelector('#t-in'); if (!inp) return;
      const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
      inp.value = inp.value.slice(0, s) + el.dataset.c + inp.value.slice(e); T.typed = inp.value;
      inp.focus(); inp.setSelectionRange(s + 1, s + 1);
    }
  };
  let opts = {};
  function onClick(e) {
    const el = e.target.closest('[data-t]'); if (!el || !root.contains(el) || el.disabled) return;
    const fn = actions[el.dataset.t]; if (fn) { e.preventDefault(); fn(el); }
  }
  function onKey(e) {
    if (e.target.id === 't-in') { if (e.key === 'Enter') { e.preventDefault(); answerType(); } return; }
    if (T.wait && T.wait.t === 'choice' && /^[1-3]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const i = +e.key - 1; if (T.wait.opts[i] && !T.wrong.includes(i)) { e.preventDefault(); answerChoice(i); }
    }
  }
  function onInput(e) { if (e.target.id === 't-in') T.typed = e.target.value; }

  function mount(el, o = {}) {
    if (root && root !== el) unmount();
    opts = o; root = el;
    if (o.lang) T.lang = o.lang === 'ro' ? 'ro' : 'hu';
    T.calm = !!o.calm; T.variant = o.variant || 'flat'; T.closeAction = !!o.closeAction;
    if (o.age && !T.huTouched && T.screen === 'setup') { T.age = o.age; T.hu = o.age !== 'adult'; }
    root.addEventListener('click', onClick); root.addEventListener('keydown', onKey); root.addEventListener('input', onInput);
    // A scripted pause may have been interrupted by an unmount: resume deterministically.
    if (T.screen === 'chat' && T.busy) { T.busy = false; T.run++; render(); play(T.run); return; }
    render(o.focus || '#t-title');
  }
  function unmount() {
    if (!root) return;
    const inp = root.querySelector('#t-in'); if (inp) T.typed = inp.value;
    root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.removeEventListener('input', onInput);
    root = null;
  }
  function update(o = {}) {
    if (root) { const inp = root.querySelector('#t-in'); if (inp) T.typed = inp.value; }
    if (o.lang) T.lang = o.lang === 'ro' ? 'ro' : 'hu';
    if (o.calm != null) T.calm = !!o.calm;
    render();
  }

  window.PODTALK = { mount, unmount, update, state: T, icon: ic };
})();
