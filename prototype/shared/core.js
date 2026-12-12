/*
 * POD Design Lab — shared prototype core.
 * Disposable design experiment. Synthetic data only. Not production code.
 * Concepts register a visual adapter via POD.register({...}); this file owns
 * data, RO/HU copy, state, the map/checkpoint component shell, the lesson flow,
 * the bridge-streak, goal ring, and the generic character renderer.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ copy */
  const STR = {
    hu: {
      tagline: 'Híd két nyelv között',
      learn: 'Tanulás', practice: 'Gyakorlás', talk: 'Podi', opps: 'Lehetőségek', profile: 'Profil',
      talkTitle: 'Beszélgess Podival', talkDesc: 'Előre megírt párbeszédek a boltban, az orvosnál, a rendőrséggel és az étteremben. Válassz választ vagy írj románul.', talkBtn: 'Beszélgetés indítása', talkLabel: 'Beszélgetés Podival',
      navLabel: 'Fő navigáció',
      greeting: 'Szia, Bence!',
      level: '1. szint · Kezdő', levelShort: '1. szint', levelName: 'Kezdő',
      lessonsOf: '{0} / {1} lecke kész',
      lessonsLbl: 'Leckék',
      xpTotal: '{0} XP összesen', xp: 'XP',
      goal: 'Napi cél', goalVal: '{0} / {1} XP', goalDone: 'Napi cél teljesítve',
      streakTitle: 'Hídépítés', streakDays: '{0} napos híd',
      streakHint: 'Minden nap, amikor tanulsz, egy új palló kerül a hídra.',
      plankMissing: 'A mai palló még hiányzik.', plankPlaced: 'A mai palló a helyén van.',
      days: 'H,K,Sze,Cs,P,Szo,V',
      podiHome: 'Ma a színek jönnek. Nagyjából három perc.',
      podiNext: 'Szép munka. Következik: {0}.',
      podiAllDone: 'Minden lecke kész ezen a szakaszon.',
      todayLesson: 'Mai lecke', mapTitle: 'Utad a táborig', listLabel: 'Leckék a térképen',
      jump: 'Ugrás a mai leckéhez',
      done: 'Teljesítve', current: 'Következő', locked: 'Zárolva',
      lessonN: '{0}. lecke', podiumShort: 'Szint', podiumName: 'Szintfelmérő',
      podiumDesc: 'A szintfelmérő dobogója három fokból áll: bronz, ezüst és arany. A fokot a saját eredményed határozza meg, nem mások helyezése.',
      tiers: 'Fokozatok', tierBronze: 'Bronz', tierSilver: 'Ezüst', tierGold: 'Arany',
      tierTitle: '{0} fokozat',
      lockedHint: 'Az előző lecke befejezése után nyílik meg.',
      newWords: 'Új szavak', minutes: '{0} perc', reward: '+{0} XP',
      presenter: 'Ana · tanár',
      start: 'Lecke indítása', replay: 'Újra', startTest: 'Felmérő indítása',
      close: 'Bezárás',
      askChoice: 'Hogy mondod románul?', askType: 'Írd le románul!',
      sayChoice: 'Válaszd ki a helyes szót.', sayType: 'Most írd be. Az ékezeteket lent találod.',
      check: 'Ellenőrzés', next: 'Tovább', finish: 'Befejezés',
      correct: 'Helyes.', retry: 'Nem egészen – próbáld újra.',
      reveal: 'A helyes válasz: {0}', diacritic: 'Elfogadva. Ékezettel: {0}',
      typePh: 'Írd ide…', diaLabel: 'Román ékezetes betűk',
      doneTitle: 'Lecke kész', firstTry: 'Elsőre helyes',
      plankNew: 'Új palló került a hídra', toMap: 'Vissza a térképhez',
      synthetic: 'Design-kísérlet · szintetikus adatok',
      village: 'Falu', fields: 'Mezők', river: 'Folyó', bridge: 'A híd', town: 'Város', camp: 'Tábor 2027', forest: 'Erdő',
      markerLabel: 'Itt tartasz',
      reviewTitle: 'Ismétlésre vár', reviewDesc: 'Négy szó a korábbi leckékből.', reviewBtn: 'Ismétlés indítása',
      endlessTitle: 'Végtelen gyakorlás', endlessDesc: 'Folyamatosan új feladatok a már tanult szavakból.', soon: 'Hamarosan',
      campTitle: 'Kétnyelvű nyári tábor', campDesc: 'Az aktív tanulók 2027 nyarán kétnyelvű táborban vehetnek részt. A részvétel feltételei még egyeztetés alatt állnak.',
      pending: 'Feltételek egyeztetés alatt',
      meetTitle: 'Találkozók a POD csapatával', meetDesc: 'Kéthavonta élő beszélgetés oktatókkal és korábbi táborozókkal.',
      settings: 'Beállítások', langLabel: 'A felület nyelve',
      calm: 'Nyugodt mód', calmDesc: 'Kevesebb mozgás és ünneplés.',
      conceptToast: 'Koncepció – nem része ennek a kísérletnek.',
      learner: 'Tanuló',
      podiName: 'Podi, a POD kabalája',
      wardrobeTitle: 'Podi kiegészítői',
      wardrobeDesc: 'Egy karakter, cserélhető rétegek – pályához, szakmához vagy eredményhez igazítva.',
      artPending: 'Végleges grafika: márkajóváhagyásra vár',
      acc_none: 'Alap', acc_police: 'Rendőrsapka', acc_doctor: 'Orvosi köpeny', acc_waiter: 'Pincérkötény', acc_shop: 'Bolti kötény',
      acc_builder: 'Védősisak', acc_electrician: 'Szerszámöv', acc_student: 'Szemüveg és könyvek',
      acc_explorer: 'Felfedező hátizsák', acc_camp: 'Tábori szett', acc_medal: 'Érem'
    },
    ro: {
      tagline: 'Un pod între două limbi',
      learn: 'Învățare', practice: 'Exersare', talk: 'Podi', opps: 'Oportunități', profile: 'Profil',
      talkTitle: 'Vorbește cu Podi', talkDesc: 'Dialoguri scrise dinainte: la magazin, la doctor, cu poliția și la restaurant. Alege un răspuns sau scrie în română.', talkBtn: 'Începe conversația', talkLabel: 'Conversație cu Podi',
      navLabel: 'Navigare principală',
      greeting: 'Salut, Bence!',
      level: 'Nivelul 1 · Începător', levelShort: 'Nivelul 1', levelName: 'Începător',
      lessonsOf: '{0} din {1} lecții gata',
      lessonsLbl: 'Lecții',
      xpTotal: '{0} XP în total', xp: 'XP',
      goal: 'Obiectivul zilei', goalVal: '{0} / {1} XP', goalDone: 'Obiectivul zilei, atins',
      streakTitle: 'Construim podul', streakDays: 'Pod de {0} zile',
      streakHint: 'Fiecare zi în care înveți pune o scândură nouă pe pod.',
      plankMissing: 'Scândura de azi lipsește încă.', plankPlaced: 'Scândura de azi e la locul ei.',
      days: 'L,Ma,Mi,J,V,S,D',
      podiHome: 'Azi urmează culorile. Cam trei minute.',
      podiNext: 'Bravo. Urmează: {0}.',
      podiAllDone: 'Toate lecțiile din această etapă sunt gata.',
      todayLesson: 'Lecția de azi', mapTitle: 'Drumul tău spre tabără', listLabel: 'Lecțiile de pe hartă',
      jump: 'Mergi la lecția de azi',
      done: 'Finalizată', current: 'Urmează', locked: 'Blocată',
      lessonN: 'Lecția {0}', podiumShort: 'Nivel', podiumName: 'Testul de nivel',
      podiumDesc: 'Podiumul testului are trei trepte: bronz, argint și aur. Treapta depinde de propriul rezultat, nu de locul altora.',
      tiers: 'Trepte', tierBronze: 'Bronz', tierSilver: 'Argint', tierGold: 'Aur',
      tierTitle: 'Treapta de {0}',
      lockedHint: 'Se deblochează după lecția anterioară.',
      newWords: 'Cuvinte noi', minutes: '{0} min', reward: '+{0} XP',
      presenter: 'Ana · profesoară',
      start: 'Începe lecția', replay: 'Reia', startTest: 'Începe testul',
      close: 'Închide',
      askChoice: 'Cum se spune în română?', askType: 'Scrie în română!',
      sayChoice: 'Alege cuvântul corect.', sayType: 'Acum scrie-l. Diacriticele sunt mai jos.',
      check: 'Verifică', next: 'Mai departe', finish: 'Finalizează',
      correct: 'Corect.', retry: 'Nu chiar – mai încearcă.',
      reveal: 'Răspunsul corect: {0}', diacritic: 'Acceptat. Cu diacritice: {0}',
      typePh: 'Scrie aici…', diaLabel: 'Diacritice românești',
      doneTitle: 'Lecție gata', firstTry: 'Corect din prima',
      plankNew: 'O scândură nouă pe pod', toMap: 'Înapoi la hartă',
      synthetic: 'Experiment de design · date sintetice',
      village: 'Sat', fields: 'Câmpuri', river: 'Râu', bridge: 'Podul', town: 'Oraș', camp: 'Tabăra 2027', forest: 'Pădure',
      markerLabel: 'Aici ești',
      reviewTitle: 'De repetat', reviewDesc: 'Patru cuvinte din lecțiile anterioare.', reviewBtn: 'Începe repetarea',
      endlessTitle: 'Exersare continuă', endlessDesc: 'Exerciții noi, mereu, din cuvintele deja învățate.', soon: 'În curând',
      campTitle: 'Tabăra bilingvă de vară', campDesc: 'Cursanții activi pot participa în vara lui 2027 la o tabără bilingvă. Condițiile de participare sunt încă în discuție.',
      pending: 'Condiții în curs de stabilire',
      meetTitle: 'Întâlniri cu echipa POD', meetDesc: 'La fiecare două luni, discuții live cu profesori și foști participanți.',
      settings: 'Setări', langLabel: 'Limba interfeței',
      calm: 'Mod calm', calmDesc: 'Mai puțină mișcare și mai puține celebrări.',
      conceptToast: 'Concept – nu face parte din acest experiment.',
      learner: 'Cursant',
      podiName: 'Podi, mascota POD',
      wardrobeTitle: 'Accesoriile lui Podi',
      wardrobeDesc: 'Un singur personaj, straturi interschimbabile – după traseu, meserie sau realizare.',
      artPending: 'Grafica finală: în așteptarea aprobării de brand',
      acc_none: 'Implicit', acc_police: 'Șapcă de poliție', acc_doctor: 'Halat medical', acc_waiter: 'Șorț de ospătar', acc_shop: 'Șorț de vânzător',
      acc_builder: 'Cască de protecție', acc_electrician: 'Centură de scule', acc_student: 'Ochelari și cărți',
      acc_explorer: 'Rucsac de explorator', acc_camp: 'Ținută de tabără', acc_medal: 'Medalie'
    }
  };

  /* ------------------------------------------------------------------ data (synthetic, from reference Annex B) */
  const LESSONS = [
    { id: 'l1', n: 1, ro: 'Saluturile', hu: 'Köszönések', min: 3, words: [['bună ziua', 'jó napot'], ['la revedere', 'viszontlátásra'], ['mulțumesc', 'köszönöm'], ['te rog', 'kérlek']] },
    { id: 'l2', n: 2, ro: 'Numerele', hu: 'Számok', min: 3, words: [['doi', 'kettő'], ['trei', 'három'], ['patru', 'négy'], ['cinci', 'öt']] },
    { id: 'l3', n: 3, ro: 'Familia', hu: 'Család', min: 3, words: [['mamă', 'anya'], ['tată', 'apa'], ['frate', 'testvér'], ['bunic', 'nagyapa']] },
    { id: 'l4', n: 4, ro: 'Culorile', hu: 'Színek', min: 3, words: [['roșu', 'piros'], ['verde', 'zöld'], ['albastru', 'kék'], ['galben', 'sárga']],
      swatch: { 'roșu': '#B3412F', verde: '#3E7550', albastru: '#3F6E9E', galben: '#FFC83D' } },
    { id: 'l5', n: 5, ro: 'Obiectele', hu: 'Tárgyak', min: 3, words: [['carte', 'könyv'], ['scaun', 'szék'], ['telefon', 'telefon'], ['pix', 'toll']] },
    { id: 'l6', n: 6, ro: 'Mâncarea', hu: 'Ételek', min: 3, words: [['pâine', 'kenyér'], ['apă', 'víz'], ['măr', 'alma'], ['lapte', 'tej']] },
    { id: 'p1', n: 7, kind: 'podium', ro: 'Testul de nivel', hu: 'Szintfelmérő', min: 6 },
    { id: 'l7', n: 7, ro: 'Animalele', hu: 'Állatok', min: 3, words: [['câine', 'kutya'], ['pisică', 'macska'], ['cal', 'ló'], ['pasăre', 'madár']] },
    { id: 'l8', n: 8, ro: 'Casa', hu: 'A ház', min: 3, words: [['casă', 'ház'], ['cameră', 'szoba'], ['ușă', 'ajtó'], ['fereastră', 'ablak']] }
  ];
  const LESSON_COUNT = LESSONS.filter(l => !l.kind).length;

  /* ------------------------------------------------------------------ state */
  const q = new URLSearchParams(location.search);
  const S = {
    lang: q.get('lang') === 'ro' ? 'ro' : 'hu',
    tab: 'learn',
    status: {},
    xp: 340, today: 0, goal: 30, streak: 4,
    week: [1, 1, 1, 1, 0, 0, 0], todayIdx: 4,
    tier: null, calm: q.has('calm'), outfit: 'none',
    overlay: null, lesson: null,
    markerFrom: null, scrolled: false, lastFocus: null
  };
  LESSONS.forEach((l, i) => { S.status[l.id] = i < 3 ? 'done' : i === 3 ? 'current' : 'locked'; });

  /* Motion. By default the device's reduced-motion request always wins (unchanged for every concept).
   * A concept may opt in to `motionOverride: { key }`: the device request still sets the default, but the
   * learner can choose "animations on" (stored under `key`). That choice sets html.pod-motion, which the
   * reduced-motion CSS blocks and every reduced() check honour. */
  const deviceReduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionOn = () => !!(C && C.motionOverride) && S.motion === 'on';
  const reduced = () => S.calm || (deviceReduce() && !motionOn());
  function setMotion(v) {
    S.motion = v === 'on' ? 'on' : 'auto';
    try { localStorage.setItem(C.motionOverride.key, S.motion); } catch (e) { /* private mode */ }
    document.documentElement.classList.toggle('pod-motion', motionOn());
  }

  /* ------------------------------------------------------------------ helpers */
  function t(key, ...a) {
    const s = STR[S.lang][key] ?? STR.hu[key] ?? key;
    return String(s).replace(/\{(\d)\}/g, (_, i) => a[+i]);
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const name = l => l[S.lang];
  const other = l => l[S.lang === 'hu' ? 'ro' : 'hu'];
  const byId = id => LESSONS.find(l => l.id === id);
  const stateLabel = st => t(st);
  const currentIdx = () => { const i = LESSONS.findIndex(l => S.status[l.id] === 'current'); return i < 0 ? LESSONS.length - 1 : i; };
  const doneCount = () => LESSONS.filter(l => !l.kind && S.status[l.id] === 'done').length;
  const $ = (s, r = document) => r.querySelector(s);

  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const rd = n => Math.round(n * 10) / 10;

  /** Catmull-Rom spline through points -> cubic Bézier path. */
  function smooth(p) {
    if (p.length < 2) return '';
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += ` C${rd(p1[0] + (p2[0] - p0[0]) / 6)} ${rd(p1[1] + (p2[1] - p0[1]) / 6)} ${rd(p2[0] - (p3[0] - p1[0]) / 6)} ${rd(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
    }
    return d;
  }
  function distSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
    return Math.hypot(px - (a[0] + k * dx), py - (a[1] + k * dy));
  }
  function distPoly(px, py, pts) { let m = Infinity; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, distSeg(px, py, pts[i], pts[i + 1])); return m; }
  /** Deterministic scatter of decoration points with an acceptance test. */
  function scatter(seed, n, w, h, ok, minGap = 18) {
    const r = rng(seed), out = [];
    for (let k = 0; k < n * 40 && out.length < n; k++) {
      const x = r() * w, y = r() * h, s = r();
      if (!ok(x, y, s)) continue;
      if (out.some(o => Math.hypot(o.x - x, o.y - y) < minGap)) continue;
      out.push({ x: rd(x), y: rd(y), s });
    }
    return out;
  }

  /* ------------------------------------------------------------------ icons (24px grid, 2px stroke) */
  const I = {
    learn: '<path d="M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 18h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16"/>',
    practice: '<path d="M4.5 12a7.5 7.5 0 0 1 13.2-4.9L20 9.5M20 4.5v5h-5M19.5 12a7.5 7.5 0 0 1-13.2 4.9L4 14.5M4 19.5v-5h5"/>',
    opps: '<path d="M3 20h18M12 4 4.5 20M12 4l7.5 16M9.5 20 12 14l2.5 6"/>',
    profile: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0"/>',
    talk: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
    bridge: '<path d="M2 10h20M4.5 10v9M19.5 10v9M8 19a4 4 0 0 1 8 0M4.5 10a7.5 5 0 0 1 15 0"/>',
    xp: '<path d="M12 3.5 14 9l5.5.4-4.2 3.6 1.3 5.5L12 15.6l-4.6 2.9 1.3-5.5L4.5 9.4 10 9Z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    clock: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2"/>',
    target: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>'
  };
  const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;

  /* ------------------------------------------------------------------ characters */
  let uid = 0;
  /** Mature, stylised, faceless-by-default geometric figure. */
  function person(p, o = {}) {
    const { skin, hair, hairStyle = 'short', top, shade, bottom, accent, shoe = '#1E2A3B' } = p;
    const wave = o.pose === 'wave';
    const vb = o.bust ? '12 4 56 64' : '0 0 80 170';
    const hairBack = hairStyle === 'bob' ? `<path d="M27.5 30Q27.5 15.5 40 15.5T52.5 30V45Q52.5 48 49.5 48H30.5Q27.5 48 27.5 45Z" fill="${hair}"/>` : '';
    const hairFront = {
      short: `<path d="M28.6 31Q27.6 16.4 40 16Q52.6 16.4 51.6 31Q48 23.6 40 23.6T28.6 31Z" fill="${hair}"/>`,
      bun: `<circle cx="40" cy="14.5" r="6.4" fill="${hair}"/><path d="M28.6 31.5Q28.2 18 40 18T51.4 31.5Q46.5 24.5 40 24.5T28.6 31.5Z" fill="${hair}"/>`,
      bob: `<path d="M28.4 32Q29 18.4 40 18.4T51.6 32Q44 25.6 33.6 27.6Z" fill="${hair}"/>`
    }[hairStyle] || '';
    const face = o.face ? `<circle cx="35.8" cy="33.5" r="1.25" fill="${shoe}"/><circle cx="44.2" cy="33.5" r="1.25" fill="${shoe}"/>` : '';
    const arm = (x, rot, cls = '') => `<g class="${cls}"><g transform="rotate(${rot} ${x + 4.5} 60)"><rect x="${x}" y="57" width="9" height="46" rx="4.5" fill="${shade}"/><circle cx="${x + 4.5}" cy="104.5" r="4.4" fill="${skin}"/></g></g>`;
    const legs = o.bust ? '' : `<rect x="27" y="116" width="11" height="44" rx="5" fill="${bottom}"/><rect x="42" y="116" width="11" height="44" rx="5" fill="${bottom}"/><rect x="25" y="157" width="14" height="7" rx="3.5" fill="${shoe}"/><rect x="41" y="157" width="14" height="7" rx="3.5" fill="${shoe}"/>`;
    const label = o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"';
    uid++;
    return `<svg class="person ${o.cls || ''}" viewBox="${vb}" ${label} focusable="false">${hairBack}${legs}` +
      arm(15.5, 7) + arm(55.5, wave ? -150 : -7, wave ? 'pp-wave' : '') +
      `<path d="M23 70Q23 56 36 54H44Q57 56 57 70V118Q57 121 54 121H26Q23 121 23 118Z" fill="${top}"/>` +
      `<rect x="36" y="42" width="8" height="13" rx="3" fill="${skin}"/>` +
      (accent ? `<path d="M34.5 54 40 63.5 45.5 54Z" fill="${accent}"/>` : '') +
      `<ellipse cx="40" cy="32" rx="11.5" ry="13" fill="${skin}"/>${hairFront}${face}</svg>`;
  }

  /* ------------------------------------------------------------------ streak bridge + goal ring */
  function bridge(variant = 'flat', animate = false) {
    const days = t('days').split(','), w = 30, gap = 4, x0 = 27;
    const planks = S.week.map((on, i) => {
      const x = x0 + i * (w + gap), today = i === S.todayIdx;
      return `<g class="plank${on ? ' on' : ''}${today ? ' today' : ''}${animate && today ? ' plank-new' : ''}" style="--i:${i}">` +
        (variant === 'iso' ? `<path class="plank-side" d="M${x} 47h${w}l-3 5h-${w - 6}z"/>` : '') +
        `<rect class="plank-top" x="${x}" y="34" width="${w}" height="13" rx="${variant === 'line' ? 1.5 : 3.5}"/>` +
        `<text class="plank-day" x="${x + w / 2}" y="70" text-anchor="middle">${days[i]}</text></g>`;
    }).join('');
    return `<svg class="bridge bridge-${variant}" viewBox="0 0 292 76" role="img" aria-label="${esc(t('streakDays', S.streak))}">` +
      `<path class="bridge-arch" d="M20 30Q146 -6 272 30" fill="none"/>` +
      `<path class="bridge-hangers" d="${S.week.map((_, i) => { const x = x0 + i * (w + gap) + w / 2; return `M${rd(x)} ${rd(Math.max(8, 30 - (1 - Math.pow((x - 146) / 126, 2)) * 18))}V34`; }).join('')}" fill="none"/>` +
      `<path class="bridge-water" d="M4 74q18-4 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0" fill="none"/>` +
      `<rect class="bridge-tower" x="12" y="20" width="11" height="38" rx="3"/><rect class="bridge-tower" x="269" y="20" width="11" height="38" rx="3"/>` +
      planks + `</svg>`;
  }
  function ring(size = 64) {
    const pct = Math.min(1, S.today / S.goal), c = 2 * Math.PI * 26;
    return `<svg class="ring" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${esc(t('goal') + ': ' + t('goalVal', Math.min(S.today, S.goal), S.goal))}">` +
      `<circle class="ring-track" cx="32" cy="32" r="26" fill="none"/>` +
      `<circle class="ring-val" cx="32" cy="32" r="26" fill="none" stroke-dasharray="${rd(c)}" stroke-dashoffset="${rd(c * (1 - pct))}" transform="rotate(-90 32 32)"/>` +
      `<text class="ring-txt" x="32" y="36.5" text-anchor="middle">${Math.round(pct * 100)}%</text></svg>`;
  }

  /* ------------------------------------------------------------------ concept adapter */
  let C = null;

  /** Shared Podi rig; concepts only choose a rendering variant and CSS colours. */
  function podi(o = {}) {
    if (!window.PODI) return '';
    // Optional concept hook: automatic outfit (age group, profession, activity) when no manual outfit is chosen.
    const auto = S.outfit === 'none' && C.outfitFor ? C.outfitFor(S) : null;
    const base = o.acc || (S.outfit !== 'none' ? [S.outfit] : auto || []);
    // Optional concept hook: contextual extras (e.g. weather gear) layered on top of the current outfit.
    const extra = !o.acc && C.podiExtras ? C.podiExtras(base) : [];
    return window.PODI.render(Object.assign({ variant: C.podiVariant || 'flat' }, o, {
      acc: (o.medal ? base.concat('medal') : base).concat(extra), medalTier: o.medal || o.medalTier
    }));
  }

  function mapHTML() {
    const { w, h } = C.mapSize, nodes = C.nodes, cur = currentIdx();
    const mIdx = S.markerFrom ?? cur, mp = nodes[mIdx];
    const items = LESSONS.map((l, i) => {
      const p = nodes[i], st = S.status[l.id], flip = p[0] > w * 0.5;
      const tier = l.kind && S.tier ? ` tier-${S.tier}` : '';
      return `<li class="cp-li" style="left:${rd(p[0] / w * 100)}%;top:${rd(p[1] / h * 100)}%">` +
        `<button type="button" class="cp cp-${st}${l.kind ? ' cp-podium' : ''}${flip ? ' cp-flip' : ''}${tier}" id="node-${l.id}" data-action="open" data-id="${l.id}"${st === 'current' ? ' aria-current="step"' : ''}>` +
        `<span class="cp-art" aria-hidden="true">${C.checkpoint(l, st)}</span>` +
        `<span class="cp-label"><span class="cp-num">${l.kind ? t('podiumShort') : String(l.n).padStart(2, '0')}</span><span class="cp-name">${esc(name(l))}</span>` +
        `<span class="cp-state">${st === 'locked' ? icon('lock') : st === 'done' ? icon('check') : ''}${stateLabel(st)}</span></span></button></li>`;
    }).join('');
    return `<div class="map" style="aspect-ratio:${w}/${h}">` +
      `<svg class="map-art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${C.mapArt()}</svg>` +
      (C.mapLayers ? C.mapLayers(P) : '') +
      `<ol class="map-nodes" aria-label="${esc(t('listLabel'))}">${items}</ol>` +
      `<div class="pod-marker" style="left:${rd(mp[0] / w * 100)}%;top:${rd(mp[1] / h * 100)}%" title="${esc(t('markerLabel'))}" aria-hidden="true">${C.marker ? C.marker(P) : `<span class="marker-shadow"></span>${podi({ size: 60, medal: S.tier })}`}</div>` +
      (C.mapExtras ? C.mapExtras(P) : '') +
      `</div>`;
  }

  /* ------------------------------------------------------------------ shared parts given to concept renderers */
  const P = {
    t, S, esc, icon, LESSONS, LESSON_COUNT, smooth, distPoly, scatter, rng, name, other,
    person: (who, o) => person(C.people[who], o),
    podi: o => podi(o),
    map: mapHTML,
    bridge: (variant, animate) => bridge(variant, animate),
    ring,
    currentLesson: () => LESSONS[currentIdx()],
    currentIdx, doneCount,
    progressPct: () => Math.round(doneCount() / LESSON_COUNT * 100),
    podiLine: () => {
      if (S.status.l4 === 'current') return t('podiHome');
      const c = LESSONS.find(l => S.status[l.id] === 'current');
      return c ? t('podiNext', name(c)) : t('podiAllDone');
    },
    langToggle: (cls = '') => `<div class="seg ${cls}" role="group" aria-label="${esc(t('langLabel'))}">` +
      ['hu', 'ro'].map(l => `<button type="button" data-action="lang" data-v="${l}" aria-pressed="${S.lang === l}" lang="${l}">${l.toUpperCase()}</button>`).join('') + `</div>`,
    xpChip: () => `<span class="chip chip-xp">${icon('xp')}<b>${S.xp}</b><span class="chip-unit">XP</span><span class="sr-only">${esc(t('xpTotal', S.xp))}</span></span>`,
    streakChip: () => `<span class="chip chip-streak">${icon('bridge')}<b>${S.streak}</b><span class="sr-only">${esc(t('streakDays', S.streak))}</span></span>`,
    nav: (cls = '') => ['learn', 'practice', 'talk', 'opps', 'profile'].map(k => k === 'talk'
      ? `<button type="button" class="nav-item nav-talk ${cls}" data-action="talk" aria-haspopup="dialog" aria-label="${esc(t('talkLabel'))}">${icon(k)}<span>${t(k)}</span></button>`
      : `<button type="button" class="nav-item ${cls}${S.tab === k ? ' is-on' : ''}" data-action="tab" data-v="${k}"${S.tab === k ? ' aria-current="page"' : ''}>${icon(k)}<span>${t(k)}</span></button>`).join(''),
    talkCard: (cls = '') => `<section class="panel talk-card ${cls}"><div class="talk-card-art">${podi({ anim: 'talk', mood: 'talk', size: 88 })}</div><div><p class="panel-kicker">${t('talk')}</p><h2 class="panel-h2">${t('talkTitle')}</h2><p class="panel-text">${t('talkDesc')}</p>` +
      `<button type="button" class="btn btn-primary" data-action="talk">${icon('talk')}${t('talkBtn')}</button></div></section>`,
    logo: (kind = 'full', h = 40) => kind === 'icon'
      ? `<img class="brand-icon" src="${BRAND}pod_logo_icon.svg" alt="POD" width="${h}" height="${h}" data-fallback="POD">`
      : `<img class="brand-logo" src="${BRAND}pod_logo.png" alt="POD — Program pentru Oportunități și Dezvoltare" height="${h}" style="height:${h}px" data-fallback="POD">`,
    rerender: () => { render(); if (S.overlay) renderOverlay(); },
    reduced, deviceReduce, motionOn,
    toast: m => toast(m),
    openOverlay: (o, focusId) => { S.lastFocus = focusId || null; S.overlay = o; renderOverlay(); },
    closeOverlay: () => closeOverlay(),
    jumpBtn: (cls = '') => `<button type="button" class="jump ${cls}" data-action="jump">${icon('down')}<span>${t('jump')}</span></button>`,
    tabBody
  };

  function tabBody() {
    if (S.tab === 'practice') {
      const words = [['mamă', 'anya'], ['trei', 'három'], ['mulțumesc', 'köszönöm'], ['frate', 'testvér']];
      return `<section class="panel"><p class="panel-kicker">${t('practice')}</p><h1 class="panel-title">${t('reviewTitle')}</h1><p class="panel-text">${t('reviewDesc')}</p>` +
        `<ul class="word-chips">${words.map(w => `<li><span lang="ro">${w[0]}</span><span lang="hu">${w[1]}</span></li>`).join('')}</ul>` +
        `<button type="button" class="btn btn-primary" data-action="concept">${t('reviewBtn')}</button></section>` + P.talkCard() +
        `<section class="panel panel-muted"><h2 class="panel-h2">${t('endlessTitle')}</h2><p class="panel-text">${t('endlessDesc')}</p><span class="badge">${t('soon')}</span></section>`;
    }
    if (S.tab === 'opps') {
      return `<section class="panel panel-hero"><div class="people-row">${P.person('ilona')}${P.person('ana', { pose: 'wave' })}<span class="people-podi">${podi({ acc: ['camp'], anim: 'wave', size: 104 })}</span>${P.person('bence')}</div>` +
        `<p class="panel-kicker">2027</p><h1 class="panel-title">${t('campTitle')}</h1><p class="panel-text">${t('campDesc')}</p><span class="badge">${t('pending')}</span></section>` +
        `<section class="panel"><h2 class="panel-h2">${t('meetTitle')}</h2><p class="panel-text">${t('meetDesc')}</p></section>`;
    }
    if (S.tab === 'profile') {
      return `<section class="panel profile-head"><div class="profile-avatar">${C.profileAvatar ? C.profileAvatar(P) : P.person('bence', { bust: true })}</div><div><p class="panel-kicker">${t('learner')}</p><h1 class="panel-title">${esc(C.learnerName ? C.learnerName() : 'Bence')}</h1><p class="panel-text">${t('level')}</p></div></section>` +
        `<section class="panel"><dl class="stat-grid"><div><dt>XP</dt><dd>${S.xp}</dd></div><div><dt>${t('streakTitle')}</dt><dd>${S.streak}</dd></div><div><dt>${t('lessonsLbl')}</dt><dd>${doneCount()}/${LESSON_COUNT}</dd></div></dl></section>` +
        `<section class="panel"><h2 class="panel-h2">${t('settings')}</h2>` +
        `<div class="setting-row"><span>${t('langLabel')}</span>${P.langToggle()}</div>` +
        `<div class="setting-row"><span><b>${t('calm')}</b><small>${t('calmDesc')}</small></span><button type="button" class="switch" role="switch" aria-checked="${C && C.motionOverride ? reduced() : S.calm}" data-action="calm"><span class="sr-only">${t('calm')}</span></button></div></section>` +
        wardrobeHTML();
    }
    return '';
  }

  function wardrobeHTML() {
    const opts = ['none', 'explorer', 'student', 'police', 'doctor', 'waiter', 'builder', 'electrician', 'camp'];
    return `<section class="panel wardrobe"><div class="wardrobe-stage">${podi({ anim: 'wave', size: 148, medal: S.tier, label: t('podiName') })}</div>` +
      `<div class="wardrobe-copy"><h2 class="panel-h2">${t('wardrobeTitle')}</h2><p class="panel-text">${t('wardrobeDesc')}</p>` +
      `<ul class="acc-grid">${opts.map(k => `<li><button type="button" class="acc-btn" data-action="outfit" data-v="${k}" aria-pressed="${S.outfit === k}">` +
        `<span class="acc-thumb">${podi({ acc: k === 'none' ? [] : [k], anim: 'still', size: 52 })}</span><span>${t('acc_' + k)}</span></button></li>`).join('')}</ul>` +
      `<p class="art-note">${t('artPending')}</p></div></section>`;
  }

  /* ------------------------------------------------------------------ lesson engine */
  const hasDia = w => /[ăâîșțşţ]/i.test(w);
  const fixCedilla = s => s.replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț');
  const norm = s => fixCedilla(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const choiceQ = (w, pool, r) => ({ type: 'choice', prompt: w[1], answer: w[0], options: shuffle([w[0], ...shuffle(pool.filter(x => x !== w), r).slice(0, 2).map(x => x[0])], r) });
  const typeQ = w => ({ type: 'type', prompt: w[1], answer: w[0] });

  function makeQuestions(les) {
    const r = rng(les.n * 97 + (les.kind ? 7 : 13));
    if (les.kind === 'podium') {
      const pool = LESSONS.filter(l => !l.kind && l.n <= 6).flatMap(l => l.words.map(w => ({ w, from: l })));
      const picks = shuffle(pool, r).slice(0, 5);
      const typed = picks.findIndex(p => hasDia(p.w[0]));
      return picks.map((p, i) => i === (typed < 0 ? 4 : typed) ? typeQ(p.w) : choiceQ(p.w, p.from.words, r));
    }
    const typed = les.words.find(w => hasDia(w[0])) || les.words[3];
    const rest = les.words.filter(w => w !== typed);
    return [choiceQ(rest[0], les.words, r), choiceQ(rest[1], les.words, r), typeQ(typed)];
  }

  function sheetHTML(id) {
    const l = byId(id), st = S.status[id], pod = !!l.kind;
    const kicker = (pod ? t('podiumName') : t('lessonN', l.n)) + ' · ' + stateLabel(st);
    const body = pod
      ? `<p class="sheet-text">${t('podiumDesc')}</p><p class="sheet-sub-h">${t('tiers')}</p><ul class="tier-row">${['Bronze', 'Silver', 'Gold'].map(k => `<li class="tier tier-${k.toLowerCase()}${S.tier === k.toLowerCase() ? ' is-earned' : ''}"><span class="tier-dot" aria-hidden="true"></span>${t('tier' + k)}</li>`).join('')}</ul>`
      : `<p class="sheet-sub-h">${t('newWords')}</p><ul class="word-list">${l.words.map(w => `<li><span class="w-ro" lang="ro">${w[0]}</span><span class="w-hu" lang="hu">${w[1]}</span></li>`).join('')}</ul>`;
    const gain = st === 'done' ? 5 : pod ? 50 : 30;
    const meta = `<ul class="sheet-meta"><li>${icon('clock')}${t('minutes', l.min)}</li><li>${icon('xp')}${t('reward', gain)}</li>` +
      (pod ? '' : `<li class="sheet-presenter"><span class="mini-person">${P.person('ana', { bust: true })}</span>${t('presenter')}</li>`) + `</ul>`;
    const action = st === 'locked'
      ? `<p class="sheet-lock">${icon('lock')}${t('lockedHint')}</p><button type="button" class="btn btn-primary btn-block" disabled>${pod ? t('startTest') : t('start')}</button>`
      : `<button type="button" class="btn btn-primary btn-block" data-action="start" data-id="${id}">${st === 'done' ? t('replay') : pod ? t('startTest') : t('start')}${icon('arrow')}</button>`;
    return `<div class="pod-backdrop" data-action="close"></div>` +
      `<section class="pod-sheet sheet-${st}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">` +
      `<div class="sheet-grip" aria-hidden="true"></div>` +
      `<header class="sheet-head"><div class="sheet-art cp cp-${st}${pod ? ' cp-podium' : ''}${pod && S.tier ? ' tier-' + S.tier : ''}" aria-hidden="true"><span class="cp-art">${C.checkpoint(l, st)}</span></div>` +
      `<div class="sheet-titles"><p class="sheet-kicker">${kicker}</p><h2 id="sheet-title" tabindex="-1">${esc(name(l))}</h2><p class="sheet-other" lang="${S.lang === 'hu' ? 'ro' : 'hu'}">${esc(other(l))}</p></div>` +
      `<button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${icon('x')}</button></header>` +
      `<div class="sheet-body">${body}${meta}</div><footer class="sheet-foot">${action}</footer></section>`;
  }

  function lessonHTML() {
    const L = S.lesson, qn = L.qs[L.i], n = L.qs.length, fb = L.fb, inFb = L.phase === 'feedback';
    let ui;
    if (qn.type === 'choice') {
      ui = `<div class="q-opts" role="group" aria-labelledby="lesson-title">` + qn.options.map((o, k) => {
        const cls = inFb && o === qn.answer ? ' is-correct' : (o === L.wrong ? ' is-wrong' : '') + (o === L.pick ? ' is-picked' : '');
        return `<button type="button" class="opt${cls}" data-action="pick" data-v="${esc(o)}" aria-pressed="${o === L.pick}"${inFb ? ' disabled' : ''} lang="ro"><span class="opt-key" aria-hidden="true">${k + 1}</span><span class="opt-txt">${esc(o)}</span><span class="opt-mark" aria-hidden="true">${inFb && o === qn.answer ? icon('check') : o === L.wrong ? icon('x') : ''}</span></button>`;
      }).join('') + `</div>`;
    } else {
      const st = inFb ? (L.ok ? ' is-correct' : ' is-wrong') : (L.wrong != null ? ' is-wrong' : '');
      ui = `<label class="type-field${st}"><span class="sr-only">${t('typePh')}</span><input id="type-in" class="type-in" lang="ro" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${esc(L.typed)}" placeholder="${t('typePh')}"${inFb ? ' readonly' : ''}></label>` +
        `<div class="dia" role="group" aria-label="${t('diaLabel')}">${'ăâîșț'.split('').map(c => `<button type="button" class="dia-key" data-action="dia" data-c="${c}"${inFb ? ' disabled' : ''} lang="ro">${c}</button>`).join('')}</div>`;
    }
    const les = byId(L.id), sw = les.swatch && inFb && L.ok ? `<span class="q-swatch" style="background:${les.swatch[qn.answer]}" aria-hidden="true"></span>` : '';
    const canCheck = qn.type === 'choice' ? !!L.pick : true;
    return `<section class="pod-lesson" role="dialog" aria-modal="true" aria-labelledby="lesson-title">` +
      `<header class="lesson-top"><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${icon('x')}</button>` +
      `<div class="lesson-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${L.i + (inFb ? 1 : 0)}" aria-label="${esc(name(les))}"><i style="width:${(L.i + (inFb ? 1 : 0)) / n * 100}%"></i></div>` +
      `<span class="lesson-count">${L.i + 1}/${n}</span></header>` +
      `<div class="lesson-body"><div class="lesson-presenter"><span class="presenter-fig">${P.person('ana', { bust: true })}</span><p class="presenter-bubble">${qn.type === 'choice' ? t('sayChoice') : t('sayType')}</p></div>` +
      `<h2 id="lesson-title" class="q-ask" tabindex="-1">${qn.type === 'choice' ? t('askChoice') : t('askType')}</h2>` +
      `<p class="q-prompt"><span class="q-tag">HU</span><span class="q-word" lang="hu">${esc(qn.prompt)}</span>${sw}</p>${ui}` +
      `<div class="q-feedback${fb ? ' fb-' + fb.k : ''}" role="status" aria-live="polite">${fb ? (fb.k === 'retry' || fb.k === 'reveal' ? icon(fb.k === 'retry' ? 'x' : 'arrow') : icon('check')) + `<span>${esc(fb.text)}</span>` : ''}</div></div>` +
      `<footer class="lesson-foot"><button type="button" class="btn btn-primary btn-block" data-action="${inFb ? 'next' : 'check'}"${!inFb && !canCheck ? ' disabled' : ''}>${inFb ? (L.i === n - 1 ? t('finish') : t('next')) : t('check')}</button></footer></section>`;
  }

  function doneHTML() {
    const L = S.lesson, R = L.result, les = byId(L.id);
    const title = R.tier ? t('tierTitle', t('tier' + R.tier[0].toUpperCase() + R.tier.slice(1)).toLowerCase()) : t('doneTitle');
    return `<section class="pod-lesson pod-done${R.tier ? ' tier-' + R.tier : ''}" role="dialog" aria-modal="true" aria-labelledby="done-title">` +
      `<div class="done-body"><div class="done-podi">${podi({ mood: 'happy', anim: 'celebrate', size: 132, medal: R.tier })}</div>` +
      `<p class="done-kicker">${esc(name(les))}</p><h2 id="done-title" class="done-title" tabindex="-1">${esc(title)}</h2><p class="done-sub">${esc(P.podiLine())}</p>` +
      `<dl class="done-stats"><div><dt>XP</dt><dd><span class="count-up" data-to="${R.gain}">+${R.gain}</span></dd></div>` +
      `<div><dt>${t('firstTry')}</dt><dd>${L.first}/${L.qs.length}</dd></div>` +
      `<div><dt>${t('goal')}</dt><dd>${ring(46)}</dd></div></dl>` +
      `<div class="done-bridge"><p>${R.plank ? t('plankNew') : t('plankPlaced')} · <b>${t('streakDays', S.streak)}</b></p>${bridge(C.bridgeVariant || 'flat', R.plank)}</div></div>` +
      `<footer class="lesson-foot"><button type="button" class="btn btn-primary btn-block" data-action="tomap">${t('toMap')}</button></footer></section>`;
  }

  /* ------------------------------------------------------------------ rendering */
  let app, host, toastEl;
  // Official brand files (supplied, never redrawn). Concepts live one folder deeper than the lab root.
  const BRAND = document.documentElement.dataset.brand || '../../assets/brand/';
  document.addEventListener('error', e => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.dataset.fallback) {
      const s = document.createElement('span'); s.className = 'brand-fallback'; s.textContent = img.dataset.fallback; img.replaceWith(s);
    }
  }, true);
  function render() {
    document.documentElement.lang = S.lang;
    document.body.classList.toggle('is-calm', S.calm);
    app.innerHTML = C.render(P);
    if (S.tab === 'learn') {
      const marker = $('.pod-marker');
      if (S.markerFrom != null && marker && !S.overlay && C.walk) {
        const from = S.markerFrom; S.markerFrom = null;
        C.walk(marker, from, currentIdx(), reduced());
        const node = $('.cp-current');
        if (node) setTimeout(() => node.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }), 80);
      } else if (S.markerFrom != null && marker && !S.overlay) {
        const p = C.nodes[currentIdx()], { w, h } = C.mapSize;
        S.markerFrom = null;
        marker.getBoundingClientRect();
        requestAnimationFrame(() => {
          marker.classList.add('is-moving');
          marker.addEventListener('transitionend', () => marker.classList.remove('is-moving'), { once: true });
          setTimeout(() => marker.classList.remove('is-moving'), 1200);
          marker.style.left = rd(p[0] / w * 100) + '%';
          marker.style.top = rd(p[1] / h * 100) + '%';
        });
        const node = $('.cp-current');
        if (node) setTimeout(() => node.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }), 80);
      } else if (!S.scrolled && !q.has('noscroll')) {
        S.scrolled = true;
        const node = $('.cp-current');
        if (node) requestAnimationFrame(() => scrollToNode(node, false));
      }
    }
    if (C.afterRender) C.afterRender(P);
  }
  function scrollToNode(node, smoothScroll) {
    const sc = node.closest('[data-scroll]');
    const behavior = smoothScroll && !reduced() ? 'smooth' : 'auto';
    if (sc && sc.scrollHeight > sc.clientHeight + 1) {
      const r = node.getBoundingClientRect(), sr = sc.getBoundingClientRect();
      sc.scrollTo({ top: sc.scrollTop + r.top - sr.top - sr.height / 2 + r.height / 2, behavior });
    } else {
      const r = node.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top - innerHeight / 2 + r.height / 2, behavior });
    }
  }

  function renderOverlay(focusSel) {
    const o = S.overlay;
    document.documentElement.classList.toggle('pod-locked', !!o);
    if (!o) { host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    if (o.type === 'talk') return renderTalk(o);
    if (window.PODTALK) PODTALK.unmount();
    // Optional concept-owned overlays (same focus trap, Escape and scroll lock as core overlays).
    if (C.overlays && C.overlays[o.type]) {
      host.innerHTML = C.overlays[o.type](P, o); host.dataset.kind = o.type;
      if (!o.shown) { o.shown = true; host.querySelectorAll('.pod-backdrop, .pod-sheet, .pod-lesson').forEach(n => n.classList.add('is-enter')); }
      const f = focusSel ? $(focusSel, host) : $('[tabindex="-1"]', host);
      if (f) f.focus({ preventScroll: true });
      return;
    }
    host.innerHTML = o.type === 'sheet' ? sheetHTML(o.id) : (S.lesson.done ? doneHTML() : lessonHTML());
    host.dataset.kind = o.type;
    // Entrance motion only when a screen first appears, never on in-place re-renders.
    if (!o.shown) { o.shown = true; host.querySelectorAll('.pod-backdrop, .pod-sheet, .pod-lesson').forEach(n => n.classList.add('is-enter')); }
    const f = focusSel ? $(focusSel, host) : $('[tabindex="-1"]', host);
    if (f) f.focus({ preventScroll: true });
  }

  /* Talk with Podi: the shared module owns its state; the concept only hosts it full-screen. */
  function renderTalk(o) {
    host.dataset.kind = 'talk';
    let rootEl = $('#talk-root', host);
    if (!rootEl) {
      host.innerHTML = `<div class="pod-talk" role="dialog" aria-modal="true" aria-label="${esc(t('talkLabel'))}"><div id="talk-root" class="pod-talk-root"></div></div>`;
      rootEl = $('#talk-root', host);
      if (!o.shown) { o.shown = true; $('.pod-talk', host).classList.add('is-enter'); }
      PODTALK.mount(rootEl, Object.assign({ lang: S.lang, calm: reduced(), variant: C.podiVariant || 'flat', closeAction: true, onLang: l => setLang(l) }, C.talkOptions ? C.talkOptions(S) : {}));
    } else PODTALK.update({ lang: S.lang, calm: reduced() });
  }

  function countUp() {
    const el = $('.count-up', host); if (!el || reduced()) return;
    const to = +el.dataset.to, t0 = performance.now(), d = 700;
    const step = now => { const k = Math.min(1, (now - t0) / d); el.textContent = '+' + Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toast.h); toast.h = setTimeout(() => toastEl.classList.remove('is-on'), 2400);
  }

  /* ------------------------------------------------------------------ actions */
  function setLang(l, notify = true) {
    if (l !== 'hu' && l !== 'ro') return;
    const inp = $('#type-in'); if (inp && S.lesson) S.lesson.typed = inp.value;
    S.lang = l; render(); if (S.overlay) renderOverlay();
    if (notify && parent !== window) parent.postMessage({ pod: 'lang', lang: l }, '*');
  }

  function check() {
    const L = S.lesson, qn = L.qs[L.i];
    let ok, dia = false;
    if (qn.type === 'choice') { if (!L.pick) return; ok = L.pick === qn.answer; }
    else {
      const v = ($('#type-in') || {}).value || ''; L.typed = v;
      if (!v.trim()) { $('#type-in').focus(); return; }
      ok = norm(v) === norm(qn.answer);
      dia = ok && fixCedilla(v.trim().toLowerCase()) !== qn.answer;
    }
    if (ok) {
      if (L.att === 1) L.first++;
      L.phase = 'feedback'; L.ok = true; L.wrong = null;
      L.fb = { k: dia ? 'dia' : 'ok', text: dia ? t('diacritic', qn.answer) : t('correct') };
      renderOverlay('.lesson-foot .btn');
    } else if (L.att < 2) {
      L.att++; L.wrong = qn.type === 'choice' ? L.pick : ''; L.pick = null;
      L.fb = { k: 'retry', text: t('retry') };
      renderOverlay(qn.type === 'choice' ? '.opt:not(.is-wrong)' : '#type-in');
    } else {
      L.phase = 'feedback'; L.ok = false; L.wrong = qn.type === 'choice' ? L.pick : '';
      L.fb = { k: 'reveal', text: t('reveal', qn.answer) };
      renderOverlay('.lesson-foot .btn');
    }
  }

  function next() {
    const L = S.lesson; L.i++;
    Object.assign(L, { att: 1, pick: null, typed: '', phase: 'answer', fb: null, wrong: null, ok: false });
    if (L.i >= L.qs.length) return complete();
    renderOverlay();
  }

  function complete() {
    const L = S.lesson, les = byId(L.id), was = S.status[les.id], idx = LESSONS.indexOf(les);
    const gain = was === 'done' ? 5 : les.kind ? 50 : 30;
    let tier = null;
    if (les.kind) { tier = L.first >= 5 ? 'gold' : L.first >= 4 ? 'silver' : 'bronze'; S.tier = tier; }
    if (was === 'current') {
      S.status[les.id] = 'done';
      const nx = LESSONS[idx + 1]; if (nx && S.status[nx.id] === 'locked') S.status[nx.id] = 'current';
      S.markerFrom = idx;
    }
    S.xp += gain; S.today += gain;
    let plank = false;
    if (!S.week[S.todayIdx]) { S.week[S.todayIdx] = 1; S.streak++; plank = true; }
    L.done = true; L.result = { gain, plank, tier };
    S.overlay.shown = false;
    renderOverlay(); countUp();
  }

  function closeOverlay() {
    const wasLessonDone = S.lesson && S.lesson.done;
    if (S.overlay && S.overlay.type === 'talk' && window.PODTALK) PODTALK.unmount();
    S.overlay = null; S.lesson = null; renderOverlay();
    if (wasLessonDone) render();
    if (S.lastFocus === 'talk') { const b = $('[data-action="talk"]'); if (b) b.focus({ preventScroll: true }); return; }
    if (C.afterClose) C.afterClose(P);
    const back = S.lastFocus && document.getElementById(S.lastFocus);
    if (back) back.focus({ preventScroll: true });
  }

  const actions = {
    open(el) { S.lastFocus = el.id || null; S.overlay = { type: 'sheet', id: el.dataset.id }; renderOverlay(); },
    close: closeOverlay,
    start(el) {
      const les = byId(el.dataset.id); if (S.status[les.id] === 'locked') return;
      S.lesson = { id: les.id, qs: makeQuestions(les), i: 0, att: 1, pick: null, typed: '', phase: 'answer', fb: null, wrong: null, first: 0, done: false };
      S.overlay = { type: 'lesson' }; renderOverlay();
    },
    pick(el) {
      const L = S.lesson; if (!L || L.phase !== 'answer') return;
      L.pick = el.dataset.v; if (L.fb && L.fb.k === 'retry') L.fb = null;
      renderOverlay(`.opt[data-v="${CSS.escape(L.pick)}"]`);
    },
    dia(el) {
      const inp = $('#type-in'); if (!inp || inp.readOnly) return;
      const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
      inp.value = inp.value.slice(0, s) + el.dataset.c + inp.value.slice(e);
      S.lesson.typed = inp.value; inp.focus(); inp.setSelectionRange(s + 1, s + 1);
    },
    check, next,
    tomap() { closeOverlay(); },
    lang(el) { setLang(el.dataset.v); },
    tab(el) {
      S.tab = el.dataset.v; S.scrolled = false; render();
      window.scrollTo(0, 0); const sc = $('[data-scroll]'); if (sc && S.tab !== 'learn') sc.scrollTop = 0;
      const main = $('main'); if (main) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
    },
    jump() { const n = $('.cp-current'); if (n) { scrollToNode(n, true); n.focus({ preventScroll: true }); } },
    calm() {
      if (C.motionOverride) {
        // The switch shows the effective state; turning it off while the device asks for less motion is the learner's explicit "animations on".
        if (reduced()) { S.calm = false; if (deviceReduce()) setMotion('on'); } else S.calm = true;
      } else S.calm = !S.calm;
      render(); if (S.overlay) renderOverlay();
      toast(t('calm') + ': ' + ((C.motionOverride ? reduced() : S.calm) ? 'ON' : 'OFF'));
    },
    motionon() { if (!C.motionOverride) return; S.calm = false; setMotion('on'); render(); if (S.overlay) renderOverlay(); toast(t('calm') + ': OFF'); },
    outfit(el) { S.outfit = el.dataset.v; render(); const b = $(`.acc-btn[data-v="${el.dataset.v}"]`); if (b) b.focus({ preventScroll: true }); },
    concept() { toast(t('conceptToast')); },
    talk() {
      if (!window.PODTALK) { toast(t('conceptToast')); return; }
      S.lastFocus = 'talk'; S.overlay = { type: 'talk' }; renderOverlay();
    }
  };

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.action] || (C.actions && C.actions[el.dataset.action]);
    if (fn) { e.preventDefault(); fn(el, P); }
  }

  function onKey(e) {
    if (!S.overlay) return;
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
    if (e.key === 'Tab') {
      const f = [...host.querySelectorAll('button:not([disabled]), input, [tabindex="0"]')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    const L = S.lesson;
    if (!L || L.done) return;
    if (e.key === 'Enter' && e.target.id === 'type-in') { e.preventDefault(); L.phase === 'feedback' ? next() : check(); return; }
    const qn = L.qs[L.i];
    if (qn.type === 'choice' && L.phase === 'answer' && /^[1-3]$/.test(e.key)) {
      const o = qn.options[+e.key - 1]; if (o) { L.pick = o; renderOverlay(`.opt[data-v="${CSS.escape(o)}"]`); }
    }
  }

  /* ------------------------------------------------------------------ boot */
  function register(concept) {
    C = concept;
    if (concept.motionOverride) {
      try { S.motion = localStorage.getItem(concept.motionOverride.key) === 'on' ? 'on' : 'auto'; } catch (e) { S.motion = 'auto'; }
      document.documentElement.classList.toggle('pod-motion', motionOn());
    }
    // Optional concept copy extends (never replaces) the shared HU/RO strings.
    if (concept.strings) ['hu', 'ro'].forEach(l => Object.assign(STR[l], concept.strings[l] || {}));
    const boot = () => {
      app = document.getElementById('app');
      host = document.createElement('div'); host.id = 'pod-overlay'; host.hidden = true; document.body.appendChild(host);
      toastEl = document.createElement('div'); toastEl.className = 'pod-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl);
      document.addEventListener('click', onClick);
      document.addEventListener('keydown', onKey);
      document.addEventListener('input', e => { if (e.target.id === 'type-in' && S.lesson) S.lesson.typed = e.target.value; });
      window.addEventListener('message', e => {
        const d = e.data || {};
        if (d.pod === 'lang') setLang(d.lang, false);
        if (d.pod === 'reset') location.reload();
        if (d.pod === 'calm') { S.calm = !!d.calm; render(); if (S.overlay) renderOverlay(); }
      });
      render();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  }

  window.POD = { register, icon, t: (...a) => t(...a), state: S };
})();
