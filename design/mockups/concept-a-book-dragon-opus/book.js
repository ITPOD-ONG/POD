/*
 * POD Design Lab — Concept A · Living Picture-Book: world "Română de la 0".
 * Disposable design experiment. Synthetic data only. Not production code.
 * Forked from concept-a-evolution/evo.js (which stays untouched as the Flat / Clay / Plush comparison).
 * Same learning engine, avatar, Podi, weather, seasons and progression; new art system (two-tone
 * picture-book, region palettes, living vignettes, tappable reactions) and a new cinematic.
 *
 * Builds on the shared core (lesson engine, copy, state), the shared Podi rig and the shared
 * avatar rig. This adapter owns only the world: regions, map art, evolving environment, bridge
 * construction, surprises, day/night, avatar studio and the world-selection screen.
 * The learner's avatar is the main character; Podi is the companion.
 */
(function () {
  'use strict';

  /* ================================================================== copy (extends shared HU/RO) */
  const STR = {
    hu: {
      acc_none: 'Automatikus',
      worldKicker: 'Világ', worldsTitle: 'Válassz világot', worldsBtn: 'Világok',
      worldsSub: 'Három külön világ – ugyanaz a karakter, ugyanaz a Podi, ugyanaz a tanulási motor.',
      w_ro0: 'Általános román nyelvtanulás a nulláról: falu, mezők, folyó és város.',
      w_school: 'Iskolai tananyag és vizsgafelkészítés.',
      w_job: 'Szakmai román nyelv és munkahelyi helyzetek.',
      enter: 'Belépés a világba', continueW: 'Folytatás',
      sharedNote: 'Minden világ saját térképet és arculatot kap; az avatár, Podi és a tanulási motor közös.',
      helloName: 'Szia, {0}!', editChar: 'Karakter', editCharLong: 'Karakter szerkesztése',
      podiWears: 'Podi most: {0}',
      why_lesson: 'leckében tanulószettet visel', why_camp: 'a tábor felé tábori szettben van', why_bridge: 'segít megépíteni a hidat',
      why_job: 'a szakmádhoz öltözött', why_explore: 'veled fedezi fel a világot', why_manual: 'te választottad a profilban',
      pokePodi: 'Integess Podinak',
      journeyTitle: 'Az utad', journeyKicker: 'Régiók',
      r_village: 'Falu', r_fields: 'Mezők', r_river: 'Folyópart', r_town: 'Város', r_camp: 'Tábor 2027',
      rs_done: 'Felfedezve', rs_now: 'Itt jársz · {0}/{1}', rs_locked: 'Zárolva', rs_future: 'Hamarosan',
      ru_fields: 'A 3. lecke után nyílik', ru_river: 'A 6. lecke után nyílik', ru_town: 'A szintfelmérő teszi le az utolsó pallót', ru_camp: 'Feltételek egyeztetés alatt',
      rc_village: 'A kertek virágba borulnak, ahogy haladsz.', rc_fields: 'Forog a szélmalom, nő a gyümölcsös.',
      rc_river: 'Minden tanulási nap és minden lecke egy új palló.', rc_town: 'Kinyitnak a boltok, este kigyulladnak a lámpák.', rc_camp: 'Kétnyelvű nyári tábor.',
      bridgeTitle: 'A híd épül', planks: '{0}/{1} palló',
      bridgeHow: '{0} palló a napi sorozatodból, {1} a leckékből. Az utolsót a szintfelmérő teszi le.',
      bridgeDone: 'A híd elkészült – átkelhetsz a városba.',
      regionOpened: 'Új régió nyílt meg: {0}', bridgeComplete: 'A híd elkészült!',
      surprisesTitle: 'Meglepetések', found: '{0}/{1} megtalálva', surpHint: 'Keresd a csillogó pontokat a térkép felfedezett részein.',
      hidden: 'Rejtett meglepetés', foundLbl: 'Megtalálva: {0}', inRegion: '{0}',
      k_words: 'Bónusz szavak', k_dialog: 'Mini párbeszéd', k_culture: 'Kulturális érdekesség', k_cosmetic: 'Új kiegészítő',
      wearIt: 'Felveszem', gotIt: 'Szuper', unlocked: 'Feloldva: {0}',
      labKicker: 'Design Lab', labTitle: 'Világ-előnézet', labDesc: 'Csak a prototípusban: nézd meg, hogyan változik a világ.',
      timeLbl: 'Napszak', t_auto: 'Auto', t_dawn: 'Hajnal', t_day: 'Nappal', t_dusk: 'Alkony', t_night: 'Éjjel',
      weatherLbl: 'Időjárás', wx_sunny: 'Napos', wx_cloudy: 'Felhős', wx_rain: 'Eső', wx_snow: 'Hó', wx_wind: 'Szél', wx_fog: 'Köd', wx_storm: 'Zivatar',
      festiveLbl: 'Ünnepi díszek (tél)', fe_auto: 'Auto', fe_on: 'Be', fe_off: 'Ki',
      seasonLbl: 'Évszak', se_auto: 'Auto', se_spring: 'Tavasz', se_summer: 'Nyár', se_autumn: 'Ősz', se_winter: 'Tél',
      wxModeLbl: 'Időjárás módja', wm_auto: 'Automatikus', wm_manual: 'Kézi',
      cityLbl: 'Város – kézi választás, GPS nélkül', liveLbl: 'Élő időjárás (opcionális)',
      liveDesc: 'Később: városszintű adat, kb. 30 percenként frissítve, hiba esetén szimulált tartalékkal. Ebben a prototípusban nincs hálózati kérés.',
      src_simulated: 'Szimulált', src_live: 'Élő', src_manual: 'Kézi', src_fallback: 'Szimulált · élő nem elérhető',
      wxStatus: 'Forrás: {0}', wxAria: 'Időjárás: {0}, {1} °C. {2}', sunLine: 'Napkelte {0} · napnyugta {1} (becsült)',
      wxNever: 'Az időjárás csak hangulat: sosem akadályozza a tanulást és nem befolyásolja az XP-t.',
      gear_umbrella: 'esernyő', gear_beanie: 'sapka', gear_scarf: 'sál',
      styleLbl: 'Összehasonlítás', compareTxt: 'Ez az élő képeskönyv változat. A korábbi stílusok változatlanul elérhetők:', cmpFlat: 'Lapos (A Evolution)', cmpClay: 'Soft 3D v1', cmpPlush: 'Soft 3D v2 · plüss',
      react_mill: 'Szélmalom – koppints rá', react_bell: 'Óratorony – koppints rá', react_stork: 'Gólyafészek – koppints rá', react_ducks: 'Kacsák – koppints rájuk', react_kids: 'Labdázó gyerekek – koppints rájuk',
      cineLbl: 'Jelenet', playCine: 'Hídavató jelenet lejátszása',
      cineChapter: '2. fejezet', cineSub: 'Elkészült a híd – mind a 12 palló a helyén.',
      cineDesc: 'Te és Podi a kész híd előtt álltok. A köd felszáll, és feltűnik a város.',
      skip: 'Kihagyás', cineContinue: 'Tovább a térképre', achBridge: 'Híd kész', achTest: 'Szintfelmérő: {0}', achRegion: 'Új régió: {0}',
      stageLbl: 'Haladás', st_start: 'Kezdés', st_today: 'Ma', st_bridge: 'Híd előtt', st_town: 'Város', st_end: 'Vége',
      timeBtn: 'Napszak váltása · most: {0}',
      studioTitle: 'Karaktered', ready: 'Kész', nameLbl: 'Név', shuffle: 'Véletlen',
      tab_look: 'Külső', tab_clothes: 'Ruha', tab_extras: 'Extrák', tab_about: 'Rólam',
      o_skin: 'Bőrtónus', o_hair: 'Frizura', o_hairC: 'Hajszín', o_top: 'Felső', o_topC: 'Felső színe', o_bottom: 'Alsó', o_bottomC: 'Alsó színe',
      o_hat: 'Fejfedő', o_eyes: 'Szemüveg', o_extra: 'Extra',
      v_short: 'Rövid', v_curly: 'Göndör', v_long: 'Hosszú', v_bun: 'Konty', v_braids: 'Copfok', v_buzz: 'Nagyon rövid',
      v_tee: 'Póló', v_hoodie: 'Kapucnis', v_jacket: 'Dzseki', v_trousers: 'Nadrág', v_shorts: 'Rövidnadrág', v_skirt: 'Szoknya',
      v_none: 'Nincs', v_cap: 'Sapka', v_headphones: 'Fejhallgató', v_strawhat: 'Szalmakalap', v_bandana: 'Kendő',
      v_glasses: 'Szemüveg', v_shades: 'Napszemüveg', v_backpack: 'Hátizsák', v_scarf: 'Sál', v_starpin: 'Csillagkitűző',
      lockedFind: 'Keresd a térképen', swatch: '{0}. szín',
      ageLbl: 'Korosztály', age_kid: 'Gyerek', age_teen: 'Tinédzser', age_adult: 'Felnőtt',
      jobLbl: 'Szakma vagy cél', job_none: 'Nincs megadva', job_student: 'Tanulás', job_doctor: 'Egészségügy', job_builder: 'Építőipar',
      job_electrician: 'Villanyszerelés', job_shop: 'Kereskedelem', job_waiter: 'Vendéglátás', job_police: 'Közbiztonság',
      aboutNote: 'A korosztály a Podival folytatott beszélgetések stílusát is beállítja.',
      rulesTitle: 'Podi magától öltözik át',
      ctx_lesson: 'Lecke közben', ctx_bridge: 'Hídépítésnél', ctx_job: 'Felfedezés (szakmával)', ctx_explore: 'Felfedezés', ctx_camp: 'Lehetőségek',
      // living world (environmental simulation)
      lifeLbl: 'A világ élete', lifeMore: 'Ki mit csinál?', lifeCounts: 'Kint {0} · fedél alatt {1} · bent {2}', lifeShelter: '{0}, fedél alatt',
      lifeWhy: 'Az időjárás felülírja a napirendet: {0}.', lifeNight: 'Éjszaka van: a lakók otthon pihennek.', lifeSched: 'A lakók a napirendjüket és az évszakot követik.',
      lifeNote: 'Csak díszlet: a világ élete sosem befolyásolja a tanulást, az XP-t, a jutalmakat vagy a haladást.',
      role_baker: 'Pék', role_seller: 'Árus', role_customer: 'Vásárló', role_neighbour: 'Szomszédok', role_householder: 'Kertész', role_elder: 'Nagymama',
      role_child: 'Gyerek', role_picnicker: 'Piknikezők', role_farmer: 'Gazda', role_fisher: 'Horgász', role_builder: 'Építő', role_beekeeper: 'Méhész',
      act_in: 'otthon', act_carry: 'friss kenyeret visz', act_sell: 'árul', act_sellBusy: 'nyári piacon árul', act_pack: 'összepakol', act_setup: 'kipakol',
      act_buy: 'vásárol', act_errand: 'esernyővel siet', act_homeward: 'hazafelé tart', act_chat: 'beszélgetnek', act_stretch: 'ébredezik, kinyitja a spalettát',
      act_shovel: 'havat lapátol', act_firewood: 'tűzifát hord', act_plant: 'virágot ültet', act_water: 'locsol', act_sweep: 'leveleket söpör', act_sit: 'a padon napozik',
      act_puddle: 'tócsákban ugrál', act_snowman: 'hóembert épít', act_snowball: 'hógolyózik', act_kite: 'sárkányt ereget', act_leaves: 'avarban ugrál',
      act_ball: 'labdázik', act_play: 'játszik', act_splash: 'a szökőkútnál pancsol', act_picnic: 'piknikeznek', act_feed: 'eteti az állatokat', act_hay: 'szénát forgat',
      act_harvest: 'szüretel', act_sow: 'vet', act_rake: 'gereblyéz', act_bees: 'a kaptárakat nézi', act_honey: 'mézet pörget', act_fish: 'horgászik', act_hammer: 'kalapál',
      podi_stretch: 'Podi nyújtózkodik, és máris kész tanulni.', podi_sunny: 'Podi élvezi a napsütést, de egy leckére mindig van ideje.',
      podi_puddle: 'Podi kerülgeti a tócsákat. A lecke esőben is megy.', podi_snowplay: 'Podi a hóban játszik, de bármikor tanul veled.',
      podi_yawn: 'Podi ásít, de éjjel is szívesen tanul veled.', podi_breeze: 'Podi dacol a széllel. Jöhet egy lecke?',
      // atmospheric audio (procedural placeholders)
      audioTitle: 'Hang és zene', audioBtn: 'Hang és animációk', audioBtnOn: 'Hang és animációk · hang bekapcsolva', audioBtnOff: 'Hang és animációk · hang kikapcsolva', audioBtnMuted: 'Hang és animációk · némítva',
      audioIntro: 'A hang csak akkor indul el, ha bekapcsolod. A beállításokat ez az eszköz megjegyzi.',
      audioEnable: 'Hang bekapcsolása', audioDisable: 'Hang kikapcsolása', audioMute: 'Minden hang némítása', audioMuteDesc: 'A hangerők megmaradnak.',
      audioOn: 'Hang: be', audioOff: 'Hang: ki', audioMutedLbl: 'Némítva', audioNow: 'Most szól: {0}',
      ch_music: 'Zene', ch_ambience: 'Környezet', ch_effects: 'Hangeffektek', ch_voice: 'Oktatási hang',
      chd_music: 'Halk, nyugodt aláfestés.', chd_ambience: 'Madarak, víz, szél, eső – napszak és időjárás szerint.', chd_effects: 'Gombok, lépések, felfedezések, jutalmak.', chd_voice: 'Emberi kiejtési felvételek (később). Lejátszáskor a többi hang elhalkul.',
      audioNote: 'Minden hang eredeti, a böngészőben generált helyőrző. Román kiejtést kizárólag emberi felvételek adnak majd – mesterséges hang nincs.',
      voiceTest: 'Elhalkítás próbája (nem beszéd)', voiceTestDesc: 'Az oktatási hang helyén egy halk helyőrző szól, közben a háttér elhalkul.',
      sc_profile: '{0} · {1}', pr_day_spring: 'tavaszi nappal', pr_day_summer: 'nyári nappal', pr_day_autumn: 'őszi nappal', pr_day_winter: 'téli nappal', pr_night: 'éjszaka', pr_rain: 'eső', pr_snow: 'havazás', pr_shelter: 'vihar – fedél alatt',
      snd_birds: 'madarak', snd_rooster: 'kakas', snd_crickets: 'tücskök', snd_owl: 'bagoly', snd_bells: 'harang', snd_thunder: 'távoli dörgés', snd_leaves: 'zörgő levelek', snd_drips: 'csepegés', snd_taps: 'falusi zajok', snd_crackle: 'tábortűz',
      snd_wind: 'szél', snd_cold: 'hideg szél', snd_rain: 'eső', snd_water: 'folyó', snd_murmur: 'távoli falu', snd_fire: 'tűz'
    },
    ro: {
      acc_none: 'Automat',
      worldKicker: 'Lume', worldsTitle: 'Alege o lume', worldsBtn: 'Lumi',
      worldsSub: 'Trei lumi diferite – același personaj, același Podi, același motor de învățare.',
      w_ro0: 'Română generală de la zero: sat, câmpuri, râu și oraș.',
      w_school: 'Materie școlară și pregătire pentru examene.',
      w_job: 'Româna profesională și situații de la locul de muncă.',
      enter: 'Intră în lume', continueW: 'Continuă',
      sharedNote: 'Fiecare lume va avea harta și identitatea ei; avatarul, Podi și motorul de învățare sunt comune.',
      helloName: 'Salut, {0}!', editChar: 'Personaj', editCharLong: 'Editează personajul',
      podiWears: 'Podi acum: {0}',
      why_lesson: 'în lecție poartă ținuta de elev', why_camp: 'spre tabără poartă ținuta de tabără', why_bridge: 'ajută la construirea podului',
      why_job: 's-a îmbrăcat pentru meseria ta', why_explore: 'explorează lumea cu tine', why_manual: 'ales de tine în profil',
      pokePodi: 'Fă-i cu mâna lui Podi',
      journeyTitle: 'Drumul tău', journeyKicker: 'Regiuni',
      r_village: 'Sat', r_fields: 'Câmpuri', r_river: 'Malul râului', r_town: 'Oraș', r_camp: 'Tabăra 2027',
      rs_done: 'Explorat', rs_now: 'Ești aici · {0}/{1}', rs_locked: 'Blocat', rs_future: 'În curând',
      ru_fields: 'Se deschide după lecția 3', ru_river: 'Se deschide după lecția 6', ru_town: 'Testul de nivel pune ultima scândură', ru_camp: 'Condiții în curs de stabilire',
      rc_village: 'Grădinile înfloresc pe măsură ce avansezi.', rc_fields: 'Moara se învârte, livada crește.',
      rc_river: 'Fiecare zi de învățat și fiecare lecție aduc o scândură.', rc_town: 'Magazinele se deschid, seara se aprind felinarele.', rc_camp: 'Tabăra bilingvă de vară.',
      bridgeTitle: 'Podul se construiește', planks: '{0}/{1} scânduri',
      bridgeHow: '{0} scânduri din seria zilnică, {1} din lecții. Ultima o pune testul de nivel.',
      bridgeDone: 'Podul e gata – poți trece în oraș.',
      regionOpened: 'Regiune nouă: {0}', bridgeComplete: 'Podul e gata!',
      surprisesTitle: 'Surprize', found: '{0}/{1} găsite', surpHint: 'Caută punctele care strălucesc în zonele explorate ale hărții.',
      hidden: 'Surpriză ascunsă', foundLbl: 'Găsit: {0}', inRegion: '{0}',
      k_words: 'Cuvinte bonus', k_dialog: 'Mini-dialog', k_culture: 'Curiozitate culturală', k_cosmetic: 'Accesoriu nou',
      wearIt: 'Îl port', gotIt: 'Super', unlocked: 'Deblocat: {0}',
      labKicker: 'Design Lab', labTitle: 'Previzualizare lume', labDesc: 'Doar în prototip: vezi cum se schimbă lumea.',
      timeLbl: 'Momentul zilei', t_auto: 'Auto', t_dawn: 'Zori', t_day: 'Zi', t_dusk: 'Amurg', t_night: 'Noapte',
      weatherLbl: 'Vremea', wx_sunny: 'Însorit', wx_cloudy: 'Înnorat', wx_rain: 'Ploaie', wx_snow: 'Ninsoare', wx_wind: 'Vânt', wx_fog: 'Ceață', wx_storm: 'Furtună',
      festiveLbl: 'Decor de sărbători (iarna)', fe_auto: 'Auto', fe_on: 'Pornit', fe_off: 'Oprit',
      seasonLbl: 'Anotimp', se_auto: 'Auto', se_spring: 'Primăvară', se_summer: 'Vară', se_autumn: 'Toamnă', se_winter: 'Iarnă',
      wxModeLbl: 'Modul vremii', wm_auto: 'Automat', wm_manual: 'Manual',
      cityLbl: 'Oraș – ales manual, fără GPS', liveLbl: 'Vreme live (opțional)',
      liveDesc: 'Mai târziu: date la nivel de oraș, actualizate cam la 30 de minute, cu rezervă simulată la erori. În acest prototip nu există cereri în rețea.',
      src_simulated: 'Simulat', src_live: 'Live', src_manual: 'Manual', src_fallback: 'Simulat · live indisponibil',
      wxStatus: 'Sursa: {0}', wxAria: 'Vremea: {0}, {1} °C. {2}', sunLine: 'Răsărit {0} · apus {1} (estimat)',
      wxNever: 'Vremea e doar atmosferă: nu blochează niciodată învățarea și nu influențează XP-ul.',
      gear_umbrella: 'umbrelă', gear_beanie: 'căciulă', gear_scarf: 'fular',
      styleLbl: 'Comparație', compareTxt: 'Aceasta este varianta carte ilustrată vie. Stilurile anterioare rămân disponibile, neschimbate:', cmpFlat: 'Plat (A Evolution)', cmpClay: 'Soft 3D v1', cmpPlush: 'Soft 3D v2 · pluș',
      react_mill: 'Moara de vânt – atinge', react_bell: 'Turnul cu ceas – atinge', react_stork: 'Cuibul de barză – atinge', react_ducks: 'Rațele – atinge', react_kids: 'Copiii cu mingea – atinge',
      cineLbl: 'Scenă', playCine: 'Redă scena podului',
      cineChapter: 'Capitolul 2', cineSub: 'Podul e gata – toate cele 12 scânduri sunt la locul lor.',
      cineDesc: 'Tu și Podi stați în fața podului terminat. Ceața se ridică și apare orașul.',
      skip: 'Sari peste', cineContinue: 'Înapoi la hartă', achBridge: 'Pod terminat', achTest: 'Test de nivel: {0}', achRegion: 'Regiune nouă: {0}',
      stageLbl: 'Progres', st_start: 'Început', st_today: 'Azi', st_bridge: 'Înainte de pod', st_town: 'Oraș', st_end: 'Final',
      timeBtn: 'Schimbă momentul zilei · acum: {0}',
      studioTitle: 'Personajul tău', ready: 'Gata', nameLbl: 'Nume', shuffle: 'Aleator',
      tab_look: 'Aspect', tab_clothes: 'Haine', tab_extras: 'Extra', tab_about: 'Despre mine',
      o_skin: 'Ten', o_hair: 'Coafură', o_hairC: 'Culoarea părului', o_top: 'Sus', o_topC: 'Culoare sus', o_bottom: 'Jos', o_bottomC: 'Culoare jos',
      o_hat: 'Pe cap', o_eyes: 'Ochelari', o_extra: 'Extra',
      v_short: 'Scurt', v_curly: 'Creț', v_long: 'Lung', v_bun: 'Coc', v_braids: 'Codițe', v_buzz: 'Foarte scurt',
      v_tee: 'Tricou', v_hoodie: 'Hanorac', v_jacket: 'Geacă', v_trousers: 'Pantaloni', v_shorts: 'Pantaloni scurți', v_skirt: 'Fustă',
      v_none: 'Nimic', v_cap: 'Șapcă', v_headphones: 'Căști', v_strawhat: 'Pălărie de paie', v_bandana: 'Bandană',
      v_glasses: 'Ochelari', v_shades: 'Ochelari de soare', v_backpack: 'Rucsac', v_scarf: 'Fular', v_starpin: 'Insignă-stea',
      lockedFind: 'Găsește-l pe hartă', swatch: 'Culoarea {0}',
      ageLbl: 'Grupa de vârstă', age_kid: 'Copil', age_teen: 'Adolescent', age_adult: 'Adult',
      jobLbl: 'Meserie sau scop', job_none: 'Nespecificat', job_student: 'Studiu', job_doctor: 'Sănătate', job_builder: 'Construcții',
      job_electrician: 'Electricitate', job_shop: 'Comerț', job_waiter: 'Ospitalitate', job_police: 'Ordine publică',
      aboutNote: 'Grupa de vârstă setează și stilul conversațiilor cu Podi.',
      rulesTitle: 'Podi se schimbă singur',
      ctx_lesson: 'În lecție', ctx_bridge: 'La construcția podului', ctx_job: 'Explorare (cu meserie)', ctx_explore: 'Explorare', ctx_camp: 'Oportunități',
      lifeLbl: 'Viața lumii', lifeMore: 'Cine ce face?', lifeCounts: 'Afară {0} · la adăpost {1} · înăuntru {2}', lifeShelter: '{0}, la adăpost',
      lifeWhy: 'Vremea are prioritate față de program: {0}.', lifeNight: 'E noapte: locuitorii se odihnesc acasă.', lifeSched: 'Locuitorii își urmează programul și anotimpul.',
      lifeNote: 'Doar decor: viața lumii nu influențează niciodată învățarea, XP-ul, recompensele sau progresul.',
      role_baker: 'Brutar', role_seller: 'Vânzătoare', role_customer: 'Client', role_neighbour: 'Vecini', role_householder: 'Grădinăreasă', role_elder: 'Bunica',
      role_child: 'Copil', role_picnicker: 'La picnic', role_farmer: 'Fermier', role_fisher: 'Pescar', role_builder: 'Constructor', role_beekeeper: 'Apicultor',
      act_in: 'acasă', act_carry: 'duce pâine caldă', act_sell: 'vinde', act_sellBusy: 'vinde la piața de vară', act_pack: 'strânge taraba', act_setup: 'deschide taraba',
      act_buy: 'cumpără', act_errand: 'se grăbește cu umbrela', act_homeward: 'merge spre casă', act_chat: 'stau la povești', act_stretch: 'se trezește și deschide obloanele',
      act_shovel: 'curăță zăpada', act_firewood: 'cară lemne de foc', act_plant: 'plantează flori', act_water: 'udă florile', act_sweep: 'mătură frunzele', act_sit: 'stă la soare pe bancă',
      act_puddle: 'sare prin bălți', act_snowman: 'face un om de zăpadă', act_snowball: 'se bate cu zăpadă', act_kite: 'înalță zmeul', act_leaves: 'sare prin frunze',
      act_ball: 'se joacă cu mingea', act_play: 'se joacă', act_splash: 'se bălăcește la fântână', act_picnic: 'fac picnic', act_feed: 'hrănește animalele', act_hay: 'întoarce fânul',
      act_harvest: 'culege recolta', act_sow: 'seamănă', act_rake: 'greblează', act_bees: 'verifică stupii', act_honey: 'scoate mierea', act_fish: 'pescuiește', act_hammer: 'bate cuie',
      podi_stretch: 'Podi se întinde și e gata de învățat.', podi_sunny: 'Podi se bucură de soare, dar are mereu timp pentru o lecție.',
      podi_puddle: 'Podi ocolește bălțile. Lecția merge și pe ploaie.', podi_snowplay: 'Podi se joacă în zăpadă, dar învață cu tine oricând.',
      podi_yawn: 'Podi cască, dar învață cu plăcere cu tine și noaptea.', podi_breeze: 'Podi ține piept vântului. Facem o lecție?',
      audioTitle: 'Sunet și muzică', audioBtn: 'Sunet și animații', audioBtnOn: 'Sunet și animații · sunet pornit', audioBtnOff: 'Sunet și animații · sunet oprit', audioBtnMuted: 'Sunet și animații · fără sunet',
      audioIntro: 'Sunetul pornește doar după ce îl activezi tu. Setările sunt memorate pe acest dispozitiv.',
      audioEnable: 'Pornește sunetul', audioDisable: 'Oprește sunetul', audioMute: 'Fără sunet', audioMuteDesc: 'Volumele rămân salvate.',
      audioOn: 'Sunet: pornit', audioOff: 'Sunet: oprit', audioMutedLbl: 'Fără sunet', audioNow: 'Acum se aude: {0}',
      ch_music: 'Muzică', ch_ambience: 'Ambianță', ch_effects: 'Efecte sonore', ch_voice: 'Voce educațională',
      chd_music: 'Fundal muzical discret și liniștit.', chd_ambience: 'Păsări, apă, vânt, ploaie – după momentul zilei și vreme.', chd_effects: 'Butoane, pași, descoperiri, recompense.', chd_voice: 'Înregistrări de pronunție cu vorbitori reali (mai târziu). Restul sunetelor se reduc în timpul redării.',
      audioNote: 'Toate sunetele sunt originale, generate în browser, ca înlocuitori temporari. Pronunția românească va veni doar din înregistrări umane – fără voce artificială.',
      voiceTest: 'Test de atenuare (fără vorbire)', voiceTestDesc: 'În locul vocii educaționale se aude un ton discret, iar fundalul se reduce.',
      sc_profile: '{0} · {1}', pr_day_spring: 'zi de primăvară', pr_day_summer: 'zi de vară', pr_day_autumn: 'zi de toamnă', pr_day_winter: 'zi de iarnă', pr_night: 'noapte', pr_rain: 'ploaie', pr_snow: 'ninsoare', pr_shelter: 'furtună – la adăpost',
      snd_birds: 'păsări', snd_rooster: 'cocoș', snd_crickets: 'greieri', snd_owl: 'bufniță', snd_bells: 'clopot', snd_thunder: 'tunet îndepărtat', snd_leaves: 'frunze foșnind', snd_drips: 'picături', snd_taps: 'zgomote de sat', snd_crackle: 'foc de tabără',
      snd_wind: 'vânt', snd_cold: 'vânt rece', snd_rain: 'ploaie', snd_water: 'râul', snd_murmur: 'satul în depărtare', snd_fire: 'foc'
    }
  };

  /* ================================================================== world model */
  /** Three worlds share one architecture; only "Română de la 0" is built in this experiment. */
  /* Plus (Phase 4.1) strings: new inhabitants, activities, reactions, the quality setting and Podi's encouragement. */
  Object.assign(STR.hu, {
    role_gardener: 'Veteményes gazda', role_dogwalker: 'Kutyasétáltató', role_milkman: 'Tejes', role_shepherd: 'Pásztor', role_carrier: 'Béres',
    role_cyclist: 'Biciklis', role_lamplighter: 'Lámpagyújtogató', role_cafe: 'Kávézó vendégei', role_sledder: 'Szánkózó gyerekek', role_rower: 'Csónakázó',
    role_meadow: 'Réten játszó gyerek', role_caretaker: 'Gondnok', role_shopper: 'Piaci vásárló', role_sitter: 'Padon üldögélő',
    act_walkDog: 'kutyát sétáltat', act_deliver: 'kihordja a tejet', act_herd: 'legelteti a nyájat', act_herdHome: 'hazatereli a nyájat', act_carrySeedlings: 'palántát visz',
    act_carryVeg: 'zöldséget hord', act_carryHarvest: 'tököt hord', act_cycle: 'biciklizik', act_lightLamps: 'meggyújtja a lámpákat', act_cafe: 'kávéznak',
    act_sled: 'szánkóznak', act_row: 'evez', act_chase: 'lepkét kerget', act_weed: 'gyomlál', act_harvestVeg: 'zöldséget szed',
    react_dog: 'Kutya – koppints rá', react_cat: 'Macska – koppints rá', react_birds: 'Verebek – koppints rájuk', react_cow: 'Tehenek – koppints rájuk',
    react_rabbit: 'Nyulak – koppints rájuk', react_fish: 'Ugráló halak – koppints', react_bloom: 'Virágágyás – koppints rá', react_lamp: 'Utcai lámpa – koppints rá',
    react_wave: 'Kertész – integess neki',
    detailLbl: 'Részletesség', dt_rich: 'Gazdag', dt_lite: 'Könnyített', detailDesc: 'Könnyített: kevesebb díszlet és mozgás gyengébb készülékeken.',
    podiCheer: 'Podi: Semmi baj, próbáld újra – menni fog!'
  });
  Object.assign(STR.ro, {
    role_gardener: 'Grădinarul', role_dogwalker: 'Stăpânul câinelui', role_milkman: 'Lăptarul', role_shepherd: 'Ciobanul', role_carrier: 'Ajutor la fermă',
    role_cyclist: 'Biciclistul', role_lamplighter: 'Lampagiul', role_cafe: 'Clienții cafenelei', role_sledder: 'Copiii cu sania', role_rower: 'Barcagiul',
    role_meadow: 'Copil în poiană', role_caretaker: 'Îngrijitorul', role_shopper: 'Cumpărătoare', role_sitter: 'Bătrânul de pe bancă',
    act_walkDog: 'plimbă câinele', act_deliver: 'duce laptele', act_herd: 'paște oile', act_herdHome: 'mână oile acasă', act_carrySeedlings: 'duce răsaduri',
    act_carryVeg: 'cară legume', act_carryHarvest: 'cară dovleci', act_cycle: 'merge cu bicicleta', act_lightLamps: 'aprinde felinarele', act_cafe: 'beau o cafea',
    act_sled: 'se dau cu sania', act_row: 'vâslește', act_chase: 'aleargă după fluturi', act_weed: 'plivește', act_harvestVeg: 'culege legume',
    react_dog: 'Câinele – atinge', react_cat: 'Pisica – atinge', react_birds: 'Vrăbiile – atinge', react_cow: 'Vacile – atinge',
    react_rabbit: 'Iepurii – atinge', react_fish: 'Peștii care sar – atinge', react_bloom: 'Straturile de flori – atinge', react_lamp: 'Felinarul – atinge',
    react_wave: 'Grădinarul – fă-i cu mâna',
    detailLbl: 'Nivel de detaliu', dt_rich: 'Bogat', dt_lite: 'Simplificat', detailDesc: 'Simplificat: mai puțin decor și mai puțină mișcare pe dispozitive mai slabe.',
    podiCheer: 'Podi: Nu-i nimic, mai încearcă – o să reușești!'
  });

  /* Dragon variant strings: Podi's growth stages, evolution moments and Design Lab previews. */
  Object.assign(STR.hu, {
    ds_0: 'Tojás', ds_1: 'Kukucskáló', ds_2: 'Totyogó tojás', ds_3: 'Sárkányfióka', ds_4: 'Ifjú sárkány', ds_5: 'Szárnyas sárkány',
    evoKicker: 'Podi fejlődik',
    evoT1: 'Megreped a tojás!', evoL1: 'Podi kidugta a fejét – most lát téged először!',
    evoT2: 'Kibújtak a lábak!', evoL2: 'Podi tojásostul totyog. Még egy kis tanulás, és kikel!',
    evoT3: 'Podi kikelt!', evoL3: 'Mostantól a saját lábán lépked melletted.',
    evoT4: 'Podi megnőtt!', evoL4: 'Magabiztosan lépked melletted – a szárnyai is bontakoznak.',
    evoT5: 'Kinőttek a szárnyai!', evoL5: 'Pattanj fel: mostantól Podi repít a következő leckékhez.',
    evoTrack: 'Podi növekedése', evoNext: 'Következő növekedés: {0} lecke múlva', evoNext1: 'Következő növekedés: a következő lecke után',
    evoFinal: 'Podi teljesen kifejlődött – együtt repültök tovább.', evoGo: 'Tovább',
    motionNote: 'A készüléked kevesebb mozgást kér, ezért az animációk most állnak.', motionBtn: 'Animációk bekapcsolása',
    growLine: 'Podi: {0}', growNext: 'még {0} lecke a következő növekedésig', growNext1: 'a következő lecke után nő', growFinal: 'teljesen kifejlődött',
    dLabLbl: 'Podi fejlődése', dLabStage: 'Szakasz', dLabPlay: 'Átalakulás', dLabMove: 'Mozgás újra', dLabDesc: 'Előnézet: az átalakulás és a mozgás nem változtat a haladáson.'
  });
  Object.assign(STR.ro, {
    ds_0: 'Oul', ds_1: 'Puiul curios', ds_2: 'Oul cu picioare', ds_3: 'Pui de dragon', ds_4: 'Dragon tânăr', ds_5: 'Dragon înaripat',
    evoKicker: 'Podi crește',
    evoT1: 'Oul a crăpat!', evoL1: 'Podi a scos capul – te vede pentru prima dată!',
    evoT2: 'Au apărut picioarele!', evoL2: 'Podi pășește cu tot cu ou. Încă puțin și iese din ou!',
    evoT3: 'Podi a ieșit din ou!', evoL3: 'De acum merge pe propriile picioare, lângă tine.',
    evoT4: 'Podi a crescut!', evoL4: 'Pășește încrezător lângă tine – aripile încep să-i crească.',
    evoT5: 'I-au crescut aripile!', evoL5: 'Urcă! De acum Podi te duce în zbor la lecțiile următoare.',
    evoTrack: 'Creșterea lui Podi', evoNext: 'Următoarea creștere: peste {0} lecții', evoNext1: 'Următoarea creștere: după lecția următoare',
    evoFinal: 'Podi a crescut pe deplin – zburați mai departe împreună.', evoGo: 'Continuă',
    motionNote: 'Dispozitivul tău cere mai puțină mișcare, așa că animațiile sunt oprite acum.', motionBtn: 'Pornește animațiile',
    growLine: 'Podi: {0}', growNext: 'încă {0} lecții până crește', growNext1: 'crește după lecția următoare', growFinal: 'a crescut pe deplin',
    dLabLbl: 'Evoluția lui Podi', dLabStage: 'Etapă', dLabPlay: 'Transformare', dLabMove: 'Reia mișcarea', dLabDesc: 'Previzualizare: transformarea și mișcarea nu schimbă progresul.'
  });
  // Animation setting (gear sheet): Automatic follows the device, Rich animates even when the device asks for less motion,
  // Calm keeps the map still. Saved on this device.
  Object.assign(STR.hu, {
    motionLbl: 'Animációk', mo_auto: 'Automatikus', mo_rich: 'Gazdag', mo_calm: 'Nyugodt',
    motionDesc: 'Az Automatikus a készülék beállítását követi. A Gazdag akkor is mozgatja a térképet, ha a készülék kevesebb mozgást kér. A Nyugodt mindent megállít.',
    motionNowRun: 'Most: a térkép él és mozog.', motionNowDev: 'Most: a térkép áll, mert a készülék kevesebb mozgást kér.', motionNowCalm: 'Most: nyugodt mód, a térkép áll.',
    motionNoteHint: 'Később a fogaskerék alatt is átállíthatod.', settingsTitle: 'Hang és animációk'
  });
  Object.assign(STR.ro, {
    motionLbl: 'Animații', mo_auto: 'Automat', mo_rich: 'Bogat', mo_calm: 'Calm',
    motionDesc: 'Automat urmează setarea dispozitivului. Bogat animă harta chiar dacă dispozitivul cere mai puțină mișcare. Calm oprește totul.',
    motionNowRun: 'Acum: harta este vie și se mișcă.', motionNowDev: 'Acum: harta stă pe loc, pentru că dispozitivul cere mai puțină mișcare.', motionNowCalm: 'Acum: mod calm, harta stă pe loc.',
    motionNoteHint: 'Poți schimba oricând de la rotița de setări.', settingsTitle: 'Sunet și animații'
  });

  const WORLDS = [
    { id: 'ro0', name: 'Română de la 0', live: true },
    { id: 'school', name: 'Școală', live: false },
    { id: 'job', name: 'Job', live: false }
  ];

  const MW = 400, MH = 1400;
  const N = [[112, 1290], [280, 1192], [300, 1060], [150, 968], [92, 846], [256, 744], [168, 612], [286, 368], [126, 262]];
  const ROUTE = [[56, 1396], ...N.slice(0, 7), [200, 566], [200, 444], N[7], N[8], [232, 168]];
  const RIDX = [1, 2, 3, 4, 5, 6, 7, 10, 11];
  const REGIONS = [
    { id: 'village', y0: 1040, y1: 1400, nodes: [0, 1, 2] },
    { id: 'fields', y0: 660, y1: 1040, nodes: [3, 4, 5] },
    { id: 'river', y0: 440, y1: 660, nodes: [6] },
    { id: 'town', y0: 200, y1: 440, nodes: [7, 8] },
    { id: 'camp', y0: 0, y1: 200, nodes: [], future: true }
  ];
  const regionAt = y => REGIONS.find(r => y >= r.y0 && y < r.y1) || REGIONS[0];
  const PLANKS = 12;

  /* Landmarks (map coordinates). */
  const V_HOUSES = [[34, 1338, 0], [74, 1362, 6], [318, 1318, -5], [356, 1346, 3], [330, 1384, 0], [212, 1396, 2]];
  const T_HOUSES = [[36, 420, 4, 1], [82, 434, -3, 0], [28, 370, 0, 0], [350, 424, 2, 1], [380, 394, -6, 0], [372, 330, 0, 1]];
  const WELL = [200, 1328], BAKERY = [340, 1262], MILL = [338, 812], HIVES = [40, 918], CROW = [326, 904], BOAT = [322, 512], SIGN = [62, 596];
  const TOWER = [44, 300], FOUNTAIN = [346, 232], STALLS = [358, 286];
  const FIELDS = [[8, 1076, 118, 150, -4, '#E2EAC0'], [236, 1238, 156, 112, 3, '#D6E4A6'], [186, 862, 196, 104, -3, '#E8E3CB'], [0, 690, 150, 116, 4, '#D6E4A6'], [262, 598, 138, 112, -2, '#E2EAC0'], [180, 1110, 70, 60, 6, '#C9DB86'], [236, 120, 160, 110, 2, '#E8E3CB'], [0, 40, 150, 120, -4, '#D6E4A6']];
  const LAMPS = [[224, 424], [262, 398], [238, 336], [178, 304], [150, 246], [96, 1316], [254, 1236], [180, 1300]];

  /** Discoverable surprises: bonus vocabulary, dialogues, culture facts and cosmetics. */
  const SPOTS = [
    { id: 'bakery', at: BAKERY, btn: [362, 1226], kind: 'words', title: { hu: 'A pékségben', ro: 'La brutărie' }, words: [['brutărie', 'pékség'], ['covrig', 'perec'], ['cozonac', 'kalács']] },
    { id: 'well', at: WELL, btn: [256, 1312], kind: 'culture', title: { hu: 'Köszönés napszak szerint', ro: 'Salutul după momentul zilei' },
      body: { hu: 'Reggel: bună dimineața. Napközben: bună ziua. Este: bună seara. A „noapte bună” elköszönéskor, lefekvés előtt hangzik el.', ro: 'Dimineața: bună dimineața. Ziua: bună ziua. Seara: bună seara. „Noapte bună” se spune la despărțire, înainte de culcare.' } },
    { id: 'hives', at: HIVES, btn: [64, 950], kind: 'words', title: { hu: 'A méhesnél', ro: 'La stupină' }, words: [['albină', 'méh'], ['miere', 'méz'], ['floare', 'virág']] },
    { id: 'crow', at: CROW, btn: [360, 884], kind: 'cosmetic', item: ['hat', 'strawhat'], title: { hu: 'Szalmakalap', ro: 'Pălărie de paie' },
      body: { hu: 'A madárijesztő kölcsönadta a kalapját. Mostantól a karaktered is viselheti.', ro: 'Sperietoarea ți-a împrumutat pălăria. De acum o poate purta și personajul tău.' } },
    { id: 'boat', at: BOAT, btn: [296, 546], wet: true, kind: 'dialog', title: { hu: 'A horgásznál', ro: 'La pescar' },
      lines: [['Bună ziua! Ce faceți aici?', 'Jó napot! Mit csinál itt?'], ['Pescuiesc. E liniște la râu.', 'Horgászom. Csend van a folyónál.'], ['Mult noroc!', 'Sok szerencsét!']] },
    { id: 'sign', at: SIGN, btn: [30, 606], kind: 'cosmetic', item: ['hat', 'bandana'], title: { hu: 'A „pod” szó', ro: 'Cuvântul „pod”' },
      body: { hu: 'Románul a „pod” hidat jelent. A POD név így két dolgot mond: egy programot és egy hidat két nyelv között. Az építők neked adták a kendőjüket.', ro: 'În maghiară, podul se numește „híd”. Numele POD spune deci două lucruri: un program și un pod între două limbi. Constructorii ți-au dat bandana lor.' } },
    { id: 'fountain', at: FOUNTAIN, btn: [372, 200], kind: 'cosmetic', item: ['extra', 'starpin'], title: { hu: 'Csillagkitűző', ro: 'Insigna-stea' },
      body: { hu: 'Valaki egy csillagot hagyott a szökőkút peremén. Mostantól a tiéd.', ro: 'Cineva a lăsat o stea pe marginea fântânii. De acum e a ta.' } },
    { id: 'market', at: STALLS, btn: [316, 266], kind: 'culture', title: { hu: 'Mărțișor', ro: 'Mărțișorul' },
      body: { hu: 'Március 1-jén Romániában mărțișort ajándékoznak: piros-fehér zsinórra kötött kis díszt, amely a tavasz érkezését köszönti.', ro: 'Pe 1 martie, în România se oferă mărțișoare: mici obiecte legate cu șnur roșu-alb, care vestesc venirea primăverii.' } }
  ];

  /* ================================================================== state */
  const q = new URLSearchParams(location.search);
  const W = {
    screen: q.get('world') === 'ro0' ? 'world' : 'worlds',
    name: 'Bence', avatar: AVATAR.clean(AVATAR.DEFAULT), age: 'teen', job: 'none',
    time: ['dawn', 'day', 'dusk', 'night'].includes(q.get('time')) ? q.get('time') : 'auto',
    style: 'book',
    wx: null, cine: null, cineTok: 0, walkEndsAt: 0, suppressCine: false,
    stage: 'today', found: new Set(), owned: new Set(), studioTab: 'look', poke: 0,
    festive: ['on', 'off'].includes(q.get('festive')) ? q.get('festive') : 'auto',
    prev: null, fresh: { planks: [], opened: [], grown: [], burst: null }, walkTok: 0
  };
  let P = null;

  /* Calm mode, or the device's reduced-motion request unless the learner turned animations back on (core.js motionOverride). */
  const reduced = () => P.reduced();
  const TIMES = ['dawn', 'day', 'dusk', 'night'];
  /* Weather: replaceable providers behind one service. Simulated only in this prototype (no network). */
  const WX = PODWEATHER.createWeatherService({ onChange: () => { if (P && W.screen === 'world') P.rerender(); } });
  if (PODWEATHER.CONDITIONS.includes(q.get('wx'))) WX.setCondition(q.get('wx'));
  if (PODWEATHER.SEASONS.includes(q.get('season'))) WX.setSeason(q.get('season'));
  WX.refresh();
  /** Auto time of day follows the (simulated) local sunrise / sunset of the chosen city. */
  const timeNow = () => (W.time !== 'auto' ? W.time : WX.current().phase);
  /** Weather gear key for characters: winter cold counts as snow gear even under a grey sky. */
  const gearCond = () => {
    const w = W.wx || WX.current();
    return w.season === 'winter' && w.tempC <= 3 && !['rain', 'storm'].includes(w.condition) ? 'snow' : w.condition;
  };
  function podiGear(base) {
    if (P && P.S.overlay && P.S.overlay.type === 'lesson') return [];
    const g = gearCond(), hasHead = base.some(k => (PODI.info(k) || {}).group === 'head');
    if (g === 'rain' || g === 'storm') return ['umbrella'];
    if (g === 'snow') return (hasHead ? [] : ['beanie']).concat('scarf');
    if (g === 'wind') return ['scarf'];
    return [];
  }

  function regionInfo(r) {
    if (r.future) return { st: 'future', done: 0, total: 0, stage: 0 };
    const ls = r.nodes.map(i => P.S.status[P.LESSONS[i].id]);
    const done = ls.filter(x => x === 'done').length, open = ls.some(x => x !== 'locked');
    const st = done === ls.length ? 'done' : open ? 'now' : 'locked';
    return { st, done, total: ls.length, stage: st === 'locked' ? 0 : st === 'done' ? 3 : done > 0 ? 2 : 1 };
  }
  const isOpen = id => { const i = regionInfo(REGIONS.find(r => r.id === id)); return i.st === 'now' || i.st === 'done'; };

  /** Bridge: one plank per streak day and per finished lesson (max 11); the level test lays the keystone. */
  function bridgeCount() {
    const S = P.S, lessons = P.doneCount(), test = S.status.p1 === 'done' ? 1 : 0;
    const base = Math.min(PLANKS - 1, S.streak + lessons);
    const daily = Math.min(S.streak, base);
    return { built: base + test, daily, lessons: base - daily, test };
  }

  /** Podi's automatic outfit: activity first, then profession / age group. */
  function outfitReason(S) {
    if (S.overlay && S.overlay.type === 'lesson') return ['student', 'lesson'];
    if (S.tab === 'opps') return ['camp', 'camp'];
    const cur = regionAt(N[P.currentIdx()][1]);
    if (cur.id === 'river' && bridgeCount().built < PLANKS) return ['builder', 'bridge'];
    if (W.job !== 'none' && W.age !== 'kid') return [W.job, 'job'];
    return ['explorer', 'explore'];
  }

  /* ================================================================== icons (24px grid, 2px stroke) */
  const IC = {
    speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    speakerOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
    dawn: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 6.5 12 4l2.5 2.5M4.6 12.6l1.4 1M19.4 12.6l-1.4 1"/>',
    dusk: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 5.5 12 8l2.5-2.5M4.6 12.6l1.4 1M19.4 12.6l-1.4 1"/>',
    sparkle: '<path d="M12 3.5c.6 4.2 2.4 6 6.5 6.5-4.1.6-5.9 2.4-6.5 6.5-.6-4.1-2.4-5.9-6.5-6.5 4.1-.5 5.9-2.3 6.5-6.5ZM18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    globe: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.5 9h17M3.5 15h17M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9Z"/>',
    chev: '<path d="m7 10 5 5 5-5"/>',
    shirt: '<path d="M8.5 4 4 6.5l1.8 4L8 9.6V20h8V9.6l2.2.9 1.8-4L15.5 4a3.5 3.5 0 0 1-7 0Z"/>',
    user: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0"/>',
    shuffle: '<path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.2 3.3-2.8M13.2 9.8C14 8.2 15 7 16.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>',
    words: '<path d="M5 4.5h10.5L19 8v11.5H5ZM15 4.5V8h4M8.5 11.5h7M8.5 15h5"/>',
    dialog: '<path d="M3.5 6A2.5 2.5 0 0 1 6 3.5h8A2.5 2.5 0 0 1 16.5 6v4.5A2.5 2.5 0 0 1 14 13H9l-3.5 3v-3.2A2.5 2.5 0 0 1 3.5 10.5ZM19 9.5a2 2 0 0 1 1.5 2v4.3a2 2 0 0 1-2 2v2.7l-3-2.7h-3.2a2 2 0 0 1-1.8-1.2"/>',
    culture: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.5v.5"/>',
    cosmetic: '<path d="M4 12h16v8.5H4ZM3 8h18v4H3ZM12 8v12.5M12 8C10.5 4 6.5 4 7.5 6.5S12 8 12 8Zm0 0c1.5-4 5.5-4 4.5-1.5S12 8 12 8Z"/>',
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13Z"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5ZM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5Z"/>',
    case: '<path d="M3.5 8h17v11.5h-17ZM8.5 8V5.5h7V8M3.5 13h17M11 12v2.5h2V12"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6-1.2A4.6 4.6 0 0 0 7 18.5Z"/>',
    rain: '<path d="M7 14.5h10a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6-1A4.2 4.2 0 0 0 7 14.5ZM8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
    fog: '<path d="M4 8h16M3 12h18M5 16h14M7 20h10"/>',
    storm: '<path d="M7 13.5h10a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6-1A4.2 4.2 0 0 0 7 13.5ZM12.5 13.5 10 18h4l-2.5 4"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
    note: '<path d="M9 18.5V6l10-2v12.5M9 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 16.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/>',
    zz: '<path d="M4 11h5l-5 6h5M13 4h6l-6 7h6"/>'
  };
  /* Phase 6: interface icons come from the illustrated POD library (game-ui.js); the outline set above remains only for
   * the few names it does not draw (chevron, shuffle, case, sleep). */
  const GI = { speaker: 'sound', speakerOff: 'soundOff', sun: 'sun', moon: 'moon', dawn: 'dawn', dusk: 'dusk', sparkle: 'sparkle', check: 'check',
    globe: 'globe', shirt: 'shirt', user: 'profile', words: 'words', dialog: 'dialog', culture: 'culture', cosmetic: 'cosmetic', lock: 'lockMuted',
    book: 'book', arrow: 'next', x: 'close', cloud: 'cloud', rain: 'rain', snow: 'snow', wind: 'wind', fog: 'fog', storm: 'storm', pin: 'pin', heart: 'heart', note: 'music' };
  const icon = (k, cls = '') => window.PODGUI && GI[k] ? PODGUI.icon(GI[k], ('ic ' + cls).trim())
    : `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const TIME_IC = { dawn: 'dawn', day: 'sun', dusk: 'dusk', night: 'moon' };
  const wxIcon = w => (w.condition === 'sunny' && timeNow() === 'night' ? 'moon' : WX_IC[w.condition]);
  const WX_IC = { sunny: 'sun', cloudy: 'cloud', rain: 'rain', snow: 'snow', wind: 'wind', fog: 'fog', storm: 'storm' };

  /* ================================================================== Living Picture-Book art system
   * Art bible (see ART_BIBLE.md): flat two-tone shapes (one lit tone + one shade tone, no outlines,
   * no gradients), one light from the top-left, rounded geometry, a 3/4 "picture-book" view so
   * buildings show a front wall and a roof, and everything is depth-sorted by its ground line.
   * Every region has its own palette; the official POD colours stay the accents. */
  /* Opus art direction: the same two-tone language, but a rich storybook palette derived from the four brand colours
   * (deep emerald → forest → sage → mint; honey → amber → copper → terracotta; lavender and frost blue for shade). */
  const K = {
    ink: '#1E2A3B', cream: '#FBF8F3', teal: '#127370', tealS: '#0B4F4A', tealL: '#2A9A8F', yel: '#FFC83D', yelS: '#E5A325',
    wall: '#FCF2DE', wallS: '#E6CCA2', terra: '#D9623F', terraS: '#AE472C', ochre: '#F0B447', ochreS: '#C98A27',
    wood: '#B97F47', woodS: '#7A5030', stone: '#DDD2BD', stoneS: '#B5A58A', water: '#56B2B8', waterS: '#3A8E9C', waterL: '#A4E0D8',
    leaf: '#4E9A57', leafS: '#2E7346', grey: '#DAD4C6', greyS: '#BBB19C', coral: '#E2603F', lilac: '#9C8CC9'
  };
  /** Region palettes: ground, ground shade (tufts, field edges) and the roof set used there. */
  const RP = {
    village: { g: '#D2E29E', gs: '#A9C86F', roofs: [[K.terra, K.terraS], [K.ochre, K.ochreS], [K.tealL, K.tealS]] },
    fields: { g: '#DCE59C', gs: '#B4C966', roofs: [[K.terra, K.terraS]] },
    river: { g: '#C2DFA0', gs: '#93C178', roofs: [[K.tealL, K.tealS]] },
    town: { g: '#EADDB6', gs: '#CDBA88', roofs: [[K.tealL, K.tealS], [K.yel, K.yelS], [K.coral, K.terraS]] },
    camp: { g: '#D9D9B6', gs: '#B9B98F', roofs: [[K.yel, K.yelS]] }
  };
  const rd = n => Math.round(n * 10) / 10;
  /** Snow on the ground: falling snow, or a cold winter (rain or a mild spell melts it) — matches life.js snowCover. */
  const snowy = () => !!W.wx && (W.wx.condition === 'snow' || (W.wx.season === 'winter' && !['rain', 'storm'].includes(W.wx.condition) && !(W.wx.tempC > 4)));
  /** Seasonal ground palettes [ground, ground shade] per region; summer keeps the base RP palette. */
  const SEASON_G = {
    // Snow: bright, warm-white snow with frost-blue / lavender shade (never a grey wash over the map).
    // Opus: the base snow sits a step cooler (frost-lavender) so pure-white drifts, snow loads and sunlit crests read.
    snow: { village: ['#E8EDF9', '#BBC6EB'], fields: ['#E6EBF8', '#B8C4EA'], river: ['#E4EBF8', '#B3C2E6'], town: ['#EBEDF7', '#C1C7E8'], camp: ['#E5E8F6', '#BCC2E4'] },
    // Winter without snow cover: frosted sage and straw.
    winter: { village: ['#CFD3AE', '#AEB58A'], fields: ['#D6D2A8', '#B5AF82'], river: ['#BFCDAA', '#9CB08A'], town: ['#E1D7BC', '#C3B592'], camp: ['#D3D0B4', '#B4B091'] },
    spring: { village: ['#CDE89C', '#9DD06E'], fields: ['#C6E590', '#97C960'], river: ['#B9E1A0', '#88C677'], town: ['#E6E3B8', '#C8CF92'], camp: ['#CFE0AE', '#ADC68A'] },
    autumn: { village: ['#E6CF8C', '#C9A55C'], fields: ['#E9C97E', '#C79B4E'], river: ['#D2CE8E', '#AFA866'], town: ['#ECD5A6', '#CFAE73'], camp: ['#DDC99C', '#BFA272'] }
  };
  const groundC = (id, k) => { const g = SEASON_G[snowy() ? 'snow' : W.wx && W.wx.season]; return g && g[id] ? g[id][k] : RP[id][k ? 'gs' : 'g']; };
  const shadowAt = (x, y, w, h = 4) => `<ellipse cx="${rd(x + w * .18)}" cy="${rd(y + 1.2)}" rx="${rd(w * .62)}" ry="${h}" fill="${K.ink}" opacity=".12"/>`;

  /** 3/4 building, two-tone: front wall + front roof plane catch the light; side wall + gable are shade.
   *  (x, y) = middle of the front wall's ground line. */
  /** Snow lying on a top edge, and a small snow cap (Opus): white with a frost-lavender underside; only while snow
   *  covers the land, so the same props read as snowed-on in winter and stay clean otherwise. */
  const snowOn = (x0, y0, x1, y1, w = 1.8) => (snowy() ? `<path d="M${rd(x0)} ${rd(y0 + w * .42)}L${rd(x1)} ${rd(y1 + w * .42)}" stroke="#C3CCEC" stroke-width="${rd(w)}" stroke-linecap="round"/>` +
    `<path d="M${rd(x0)} ${rd(y0)}L${rd(x1)} ${rd(y1)}" stroke="#FDFEFF" stroke-width="${rd(w)}" stroke-linecap="round"/>` : '');
  const snowCap = (cx, cy, rx, ry) => (snowy() ? `<ellipse cx="${rd(cx + .3)}" cy="${rd(cy + ry * .5)}" rx="${rd(rx)}" ry="${rd(ry)}" fill="#C3CCEC"/><ellipse cx="${rd(cx)}" cy="${rd(cy)}" rx="${rd(rx)}" ry="${rd(ry)}" fill="#FDFEFF"/>` : '');
  function bld(x, y, o = {}) {
    const w = o.w || 24, h = o.h || 12, D = o.d || 12, r = o.r || 9, bx = D * .55, by = -D * .5;
    const x0 = x - w / 2, x1 = x + w / 2, yt = y - h, snow = snowy() && !o.noSnow;
    const [wl, ws] = o.wall || [K.wall, K.wallS];
    const [rl, rs] = o.roof || [K.terra, K.terraS];
    const RL = [x0 + bx / 2 - 1.5, yt + by / 2 - r], RR = [x1 + bx / 2, yt + by / 2 - r];
    const p = a => a.map(v => rd(v)).join(' ');
    let s = `<path d="M${p([x0, y])}H${rd(x1)}L${p([x1 + bx, y + by])}l7 4H${rd(x0 + 6)}Z" fill="${K.ink}" opacity=".1"/>` +
      `<path d="M${p([x1, y])}L${p([x1 + bx, y + by])}V${rd(yt + by)}L${p([x1, yt])}Z" fill="${ws}"/>` +
      `<path d="M${p([x1, yt])}L${p([x1 + bx, yt + by])}L${p(RR)}Z" fill="${ws}"/>` +
      `<rect x="${rd(x0)}" y="${rd(yt)}" width="${w}" height="${h}" fill="${wl}"/>`;
    if (o.chimney) s += `<rect x="${rd(x1 - 7)}" y="${rd(RR[1] - 3)}" width="4" height="${rd(r * .7 + 3)}" fill="${K.stoneS}"/><rect x="${rd(x1 - 7)}" y="${rd(RR[1] - 3)}" width="2" height="${rd(r * .7 + 3)}" fill="${K.stone}"/>`;
    s += `<path d="M${p([x0 - 2, yt + 1.5])}H${rd(x1 + 2)}L${p([RR[0] + 1, RR[1]])}H${rd(RL[0])}Z" fill="${rl}"/>` +
      `<path d="M${p([x0 - 2, yt + 1.5])}H${rd(x1 + 2)}v-1.8H${rd(x0 - 2)}Z" fill="${rs}"/>` +
      `<path d="M${p([x1 + 2, yt + 1.5])}L${p([RR[0] + 1, RR[1]])}L${p([x1 + bx + 1.6, yt + by + 1.6])}" fill="none" stroke="${snow ? '#E4EAF2' : rs}" stroke-width="2.2" stroke-linejoin="round"/>`;
    if (snow) {
      // Snow cap: covers the roof plane down to just above the eave, soft scalloped lower edge, a little overhang, icicles, a drift by the wall.
      const t = 3.2 / (yt + 1.5 - RR[1]), yl = yt - 1.7, xl = x0 - 2 + (RL[0] - (x0 - 2)) * t, xr = x1 + 2 + (RR[0] + 1 - (x1 + 2)) * t, n = Math.max(3, Math.round((xr - xl) / 6)), st = (xr - xl) / n;
      let edge = ''; for (let k = n - 1; k >= 0; k--) edge += `Q${rd(xl + st * (k + .5))} ${rd(yl + (k % 2 ? 3.4 : 2.4))} ${rd(xl + st * k)} ${rd(yl)}`;
      s += `<path d="M${rd(RL[0] - .8)} ${rd(RR[1] - 1.2)}H${rd(RR[0] + 1.8)}L${rd(xr + .6)} ${rd(yl)}${edge}Z" fill="#FCFCFA"/>` +
        `<path d="M${rd(RL[0] + 1)} ${rd(RR[1] + .6)}H${rd(RR[0] - 2)}" stroke="#DCE4EF" stroke-width="1.2" stroke-linecap="round"/>` +
        `<path d="M${p([x1 + 2, yt - .4])}L${p([RR[0] + 1.6, RR[1] - 1])}" stroke="#FCFCFA" stroke-width="2.6" stroke-linecap="round"/>` +
        // Opus: a thick snow slab overhanging the eave (frost-lavender underside), icicles hanging from it, a capped chimney.
        `<path d="M${rd(x0 - 3)} ${rd(yt + 1.4)}H${rd(x1 + 3)}" stroke="#C3CCEC" stroke-width="2.4" stroke-linecap="round"/><path d="M${rd(x0 - 3.2)} ${rd(yt + .2)}H${rd(x1 + 3.2)}" stroke="#FDFEFF" stroke-width="2.8" stroke-linecap="round"/>` +
        Array.from({ length: Math.max(2, Math.round(w / 6)) }, (_, k) => { const ix = x0 + 1.5 + k * (w - 3) / Math.max(1, Math.round(w / 6) - 1); return `<path d="M${rd(ix - .8)} ${rd(yt + 2.2)}l.8 ${k % 2 ? 3.8 : 2.4}.8-${k % 2 ? 3.8 : 2.4}Z" fill="#DFF0F6"/>`; }).join('') +
        (o.chimney ? snowCap(x1 - 5, RR[1] - 3.3, 2.9, 1.05) : '') +
        `<path d="M${rd(x0 - 3)} ${rd(y + .8)}q${rd(w * .3)}-3.4 ${rd(w * .55)}-.6q${rd(w * .3)}-2.6 ${rd(w * .5 + 3)} .8Z" fill="#FCFCFA"/>`;
    }
    if (o.door !== false) s += `<path d="M${rd(x + (o.doorX || 0) - 2.6)} ${y}v-5.4a2.6 2.6 0 0 1 5.2 0V${y}Z" fill="${o.doorC || K.woodS}"/>`;
    const nw = o.win == null ? 2 : o.win;
    for (let i = 0; i < nw; i++) {
      const wx = nw === 1 ? x + (o.doorX ? -o.doorX : 6) - 2 : x0 + (i ? w * .72 : w * .14);
      s += `<rect class="w-win" x="${rd(wx)}" y="${rd(yt + h * .26)}" width="4.2" height="4.2" rx=".8"/>` +
        (o.boxes ? `<rect x="${rd(wx - .6)}" y="${rd(yt + h * .26 + 4.4)}" width="5.4" height="1.6" fill="${K.leafS}"/><circle cx="${rd(wx + 1)}" cy="${rd(yt + h * .26 + 4.4)}" r=".9" fill="${K.coral}"/><circle cx="${rd(wx + 3.4)}" cy="${rd(yt + h * .26 + 4.4)}" r=".9" fill="${K.yel}"/>` : '');
    }
    if (o.chimney && o.smoke !== false) s += `<g class="w-smoke">${[0, 1, 2].map(i => `<circle cx="${rd(x1 - 5)}" cy="${rd(RR[1] - 5)}" r="${2.4 + i * .8}" fill="#fff" style="--d:${-i * 1.3}s"/>`).join('')}</g>`;
    return s + (o.extra || '');
  }
  const roofFor = (reg, k, open = true) => (open ? RP[reg].roofs[k % RP[reg].roofs.length] : [K.grey, K.greyS]);

  /* ---- townsfolk rig: about three heads tall, two-tone, one swinging arm for gestures ---- */
  const SKINS = ['#F1CFB1', '#E2B38E', '#C98F6B', '#A8714F', '#7E5137'];
  const TOPS = [[K.teal, K.tealS], [K.yel, K.yelS], [K.coral, K.terraS], [K.lilac, '#7D6EAD'], ['#F4EDE0', '#DCCFB8'], ['#6FA36A', '#4F8452'], ['#5B87B5', '#466C95']];
  /**
   * @param {number} x @param {number} y feet on the ground
   * @param {object} o skin, top [lit, shade], hat ('cap'|'kerchief'|'brim'|'chef'|'hair'), hair colour, s (scale),
   *   flip, act (space-separated: 'wave'|'work'|'idle'|'hop'|'talk'|'give'|'fish'|'walk'|'sweep'|'stretch'|'kite'),
   *   kid, apron, hold (svg in hand), d (anim delay), id,
   *   gear ('umbrella'|'raincoat'|'warm'|'scarf'), umb (umbrella colour), bend (degrees, static lean), sit
   */
  function folk(x, y, o = {}) {
    const s = (o.s || 1) * (o.kid ? .78 : 1), sk = SKINS[o.skin || 0], hair = o.hair || '#4A3628', gear = o.gear || 'none';
    const coat = gear === 'raincoat' && !o.apron;
    const [tl, ts] = coat ? [K.yel, K.yelS] : o.top || TOPS[0];
    if (coat && o.hat !== 'chef') o = Object.assign({}, o, { hat: 'hood' });
    if (gear === 'warm' && (!o.hat || o.hat === 'hair')) o = Object.assign({}, o, { hat: 'beanie' });
    const [sc, scS] = o.scarf || [K.coral, K.terraS];
    const scarf = gear === 'warm' || gear === 'scarf' ? `<path d="M-2.8 -12.9h5.6v1.9h-5.6Z" fill="${sc}"/><path d="M1.2 -11.4h1.7v4.2h-1.7Z" fill="${scS}"/>` : '';
    const umbrella = gear === 'umbrella' ? `<g class="f-umb"><path d="M4.2 -7V-24.6" stroke="${K.ink}" stroke-width=".7"/><path d="M-4.6 -23.4Q4.2 -33 13 -23.4q-2.2-1.2-4.4 0-2.2-1.2-4.4 0-2.2-1.2-4.4 0-2.2-1.2-4.4 0Z" fill="${o.umb || K.teal}"/>` +
      `<path d="M4.2 -30.6Q10 -29.4 13 -23.4q-2.2-1.2-4.4 0Z" fill="${K.ink}" opacity=".16"/></g>` : '';
    const head = o.hat === 'hood' ? `<path d="M-4.4 -14.6q-.6-6.2 4.4-6.4 5 .2 4.4 6.4l-1.1-.3q.3-4.2-3.3-4.3-3.6.1-3.3 4.3Z" fill="${K.yel}"/><path d="M2.2 -20.4q2.6 1.4 2.2 5.8l-1.1-.3q.2-3.2-1.1-4.4Z" fill="${K.yelS}"/>`
      : o.hat === 'beanie' ? `<path d="M-3.9 -16.4q0-4.6 3.9-4.6t3.9 4.6Z" fill="${o.hatC || K.teal}"/><rect x="-4.1" y="-17.2" width="8.2" height="1.7" rx=".8" fill="${o.hatC ? K.ink : K.tealS}" opacity="${o.hatC ? .25 : 1}"/><circle cx="0" cy="-21.3" r="1.2" fill="${K.cream}"/>`
      : o.hat === 'kerchief' ? `<path d="M-3.9 -15.8q0-4.6 3.9-4.6t3.9 4.6l1 1.6h-9.8Z" fill="${o.hatC || K.coral}"/>`
      : o.hat === 'brim' ? `<path d="M-5.4 -17.2h10.8l-.8 1.2h-9.2Z" fill="${o.hatC || K.ochreS}"/><path d="M-3 -17.2q0-3.2 3-3.2t3 3.2Z" fill="${o.hatC || K.ochre}"/>`
      : o.hat === 'chef' ? `<path d="M-3.2 -17.6h6.4v-2.6q1.6-.2 1.6-1.8 0-2.2-2.4-2-1-1.6-3.2-.4-2.4-.6-2.6 1.6-.4 1.8 1.2 2.6Z" fill="#fff"/><path d="M1.4 -17.6h1.8v-2.6q1.6-.2 1.6-1.8 0-2.2-2.4-2Z" fill="#E6E1D6"/>`
      : o.hat === 'cap' ? `<path d="M-3.6 -17q0-3.6 3.6-3.6t3.6 3.6Z" fill="${o.hatC || K.teal}"/><path d="M2.4 -17.6h3.8v1.2h-3.8Z" fill="${o.hatC ? o.hatC : K.tealS}"/>`
      : `<path d="M-3.7 -15.6q-.4-4.6 3.7-4.8 4.1.2 3.7 4.8-1.2-2.6-3.7-2.6t-3.7 2.6Z" fill="${hair}"/>` + (o.bun ? `<circle cx="0" cy="-20.4" r="1.7" fill="${hair}"/>` : '');
    const legs = o.sit ? `<rect x="-2.4" y="-5" width="6.2" height="2.2" rx="1.1" fill="${o.dress ? tl : o.legs || K.ink}"/><rect x="2.2" y="-3.6" width="2" height="3.6" rx="1" fill="${o.dress ? sk : o.legs || '#2C3A50'}"/>`
      : o.dress ? `<rect x="-2.2" y="-3.4" width="1.6" height="3.4" rx=".8" fill="${sk}"/><rect x=".6" y="-3.4" width="1.6" height="3.4" rx=".8" fill="${sk}"/>`
      : `<rect x="-2.4" y="-5" width="2.1" height="5" rx="1" fill="${o.legs || K.ink}"/><rect x=".3" y="-5" width="2.1" height="5" rx="1" fill="${o.legs || '#2C3A50'}"/>`;
    const body = o.dress ? `<path d="M-2.6 -11.6Q0 -12.6 2.6 -11.6L4.4 -3.4H-4.4Z" fill="${tl}"/><path d="M1 -11.9Q2.2 -11.9 2.6 -11.6L4.4 -3.4H2.2Z" fill="${ts}"/>`
      : `<path d="M-3.4 -4.6V-9.6Q-3.4 -12.2 0 -12.2T3.4 -9.6V-4.6Z" fill="${tl}"/><path d="M1.2 -12.1Q3.4 -11.8 3.4 -9.6V-4.6H1.6Z" fill="${ts}"/>`;
    const apron = o.apron ? `<path d="M-2.2 -9.6h4.4v${o.dress ? 6.6 : 5.6}q-2.2 .8-4.4 0Z" fill="${o.apron}"/>` : '';
    const arm = `<g class="f-arm"><rect x="2.4" y="-11.6" width="2" height="5.6" rx="1" fill="${ts}"/><circle cx="3.4" cy="-5.8" r="1.1" fill="${sk}"/>${o.hold || ''}</g>`;
    const acts = (o.act || 'idle').split(' ').map(a => 'f-' + a).join(' ');
    return `<g class="f ${acts}${o.cls ? ' ' + o.cls : ''}" transform="translate(${rd(x)} ${rd(y)}) scale(${o.flip ? -s : s} ${s})" style="--d:${o.d || 0}s"${o.id ? ` id="${o.id}"` : ''}>` +
      `<ellipse cx=".6" cy=".2" rx="4.6" ry="1.3" fill="${K.ink}" opacity=".15"/>${o.bend ? `<g transform="rotate(${o.bend})">` : ''}<g class="f-body">${legs}<rect x="-4.4" y="-11.6" width="2" height="5.6" rx="1" fill="${tl}"/>${body}${apron}${scarf}${arm}${o.extra || ''}` +
      `<rect x="-1" y="-13.4" width="2" height="2" fill="${sk}"/><circle cx="0" cy="-16" r="3.7" fill="${sk}"/><path d="M1.6 -19.3a3.7 3.7 0 0 1 0 6.6 4.4 4.4 0 0 0 0-6.6Z" fill="${K.ink}" opacity=".1"/>` +
      `<circle cx="1.5" cy="-16.2" r=".55" fill="${K.ink}"/><circle cx="-1.1" cy="-16.2" r=".55" fill="${K.ink}"/>${head}${umbrella}</g>${o.bend ? '</g>' : ''}</g>`;
  }
  /* ---- animals ---- */
  const hen = (x, y, d, flip) => `<g class="a-hen" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" style="--d:${d}s"><ellipse cx=".4" cy=".2" rx="3.4" ry="1" fill="${K.ink}" opacity=".14"/>` +
    `<g class="a-peck"><path d="M-3.4 -3.4q0-3.4 3.4-3.6 1.6 0 2.4 1.4l1.4-.2-.6 1.2q.4 2.4-2.6 3.4h-2.4q-1.6-.2-1.6-2.2Z" fill="#FBF8F3"/><path d="M-3.4 -3.4q.6 1.8 3 2.2-1.8 1-3 0Z" fill="#E4DDD0"/>` +
    `<path d="M1.6 -7.4l.8-1 .7 1 .8-.6v1.2Z" fill="${K.coral}"/><circle cx="2.6" cy="-5.8" r=".45" fill="${K.ink}"/></g><path d="M-.6 -1v1M.8 -1v1" stroke="${K.ochreS}" stroke-width=".7"/></g>`;
  const sheep = (x, y, d, flip) => `<g class="a-sheep" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" style="--d:${d}s"><ellipse cx=".5" cy=".3" rx="6.4" ry="1.4" fill="${K.ink}" opacity=".14"/>` +
    `<path d="M-3.6 -2.4v2.4M-1 -2.4v2.4M2 -2.4v2.4M4 -2.4v2.4" stroke="${K.ink}" stroke-width="1.2" stroke-linecap="round"/>` +
    `<path d="M-5.6 -4.6a2.6 2.6 0 0 1 2.4-3.4 2.8 2.8 0 0 1 4.6-.6 2.6 2.6 0 0 1 3.8 1.6 2.4 2.4 0 0 1-.6 4.4H-3.4a2.2 2.2 0 0 1-2.2-2Z" fill="#FBF8F3"/>` +
    `<path d="M1.4 -2.6h2.8a2.4 2.4 0 0 0 .6-4.4 2.6 2.6 0 0 1-1.2 2.8Q2.6 -3.6 1.4 -2.6Z" fill="#E3DCCD"/><g class="a-graze"><ellipse cx="6.2" cy="-4.4" rx="1.9" ry="1.5" fill="#3B3F46"/><circle cx="6.8" cy="-4.8" r=".35" fill="#fff"/></g></g>`;
  const stork = (x, y, cls = '', flip) => `<g class="a-stork ${cls}" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)">` +
    `<path d="M-.8 0v-5M.8 0v-5" stroke="${K.coral}" stroke-width=".8"/><path d="M-4 -8q0-3.6 4-3.6 3 0 3.4 2.6L4.6 -6q-2 2-5.6 1.4-3-.4-3-3.4Z" fill="#FBF8F3"/>` +
    `<path d="M-4 -8q1.6 2.8 6 3.2L4.6 -6q-2 2-5.6 1.4-3-.4-3-3.4Z" fill="${K.ink}"/><g class="a-head"><path d="M1.8 -11q.4-3 1.8-4.4" stroke="#FBF8F3" stroke-width="1.6" stroke-linecap="round" fill="none"/>` +
    `<circle cx="3.8" cy="-15.6" r="1.4" fill="#FBF8F3"/><path d="M4.8 -15.8l3.6 1.2-3.6.2Z" fill="${K.coral}"/></g></g>`;
  const duck = (x, y, d, c = K.teal) => `<g class="w-duck" style="--d:${d}s"><g class="a-bob"><path d="M${x - 5} ${y}q0-3.6 4.6-3.6h1.6q1.2-3.6 3.6-2.8 1.8.8 1 3l2-.2-2 1.4q.4 2.2-3.4 2.2Z" fill="#FBF8F3"/>` +
    `<path d="M${x - 5} ${y}q3 .6 7.4 .4 3.4 0 3.4-1.2-1 1.6-4.4 1.6H${x - 3}Z" fill="#E2DCCD"/><circle cx="${x + 2.2}" cy="${y - 5.6}" r="1.9" fill="${c}"/><path d="M${x + 3.6} ${y - 5.2}l2 .4-2 .6Z" fill="${K.yel}"/></g></g>`;

  /* ---- landmarks: each one says what it is for ---- */
  /** Bakery: bread on the counter and oven smoke while open (dawn and day); a closed shutter otherwise. */
  function bakery(open = true) {
    const [x, y] = BAKERY;
    const pretzel = `<g transform="translate(${x - 15} ${y - 4})"><path d="M0 -6v4" stroke="${K.woodS}" stroke-width="1"/><circle cx="0" cy="1.6" r="3.6" fill="none" stroke="${K.ochreS}" stroke-width="1.8"/><path d="M-2.4 .8 2.4 3.6M2.4 .8-2.4 3.6" stroke="${K.ochreS}" stroke-width="1.4"/></g>`;
    const awn = `<path d="M${x - 11} ${y - 3}h16l-1.4 4h-13.2Z" fill="${K.cream}"/>` + [0, 1, 2, 3].map(i => `<path d="M${x - 11 + i * 4} ${y - 3}h2l-.3 4h-2Z" fill="${K.coral}"/>`).join('') +
      `<rect x="${x - 10}" y="${y + 6}" width="12" height="2.4" rx="1" fill="${K.woodS}"/>` +
      (open ? `<ellipse cx="${x - 7}" cy="${y + 5.8}" rx="2.2" ry="1.4" fill="${K.ochreS}"/><ellipse cx="${x - 2.6}" cy="${y + 5.8}" rx="2.2" ry="1.4" fill="${K.ochre}"/>`
        : `<rect class="l-shutter" x="${x - 10.4}" y="${y + 1.2}" width="12.8" height="5" rx=".8" fill="${K.wood}"/><path d="M${x - 6} ${y + 1.2}v5M${x - 1.8} ${y + 1.2}v5" stroke="${K.woodS}" stroke-width=".6"/>`);
    return bld(x + 4, y + 10, { w: 30, h: 15, d: 14, r: 10, roof: [K.ochre, K.ochreS], chimney: true, smoke: open, win: 1, doorX: 7, boxes: true, extra: awn }) + pretzel;
  }
  /** Sweep well (cumpănă / gémeskút): proposed shared Romanian–Hungarian plains motif. */
  function well() {
    const [x, y] = WELL;
    return `<ellipse cx="${x + 2}" cy="${y + 4}" rx="11" ry="3.4" fill="${K.ink}" opacity=".12"/>` +
      `<rect x="${x - 7}" y="${y - 5}" width="14" height="8" fill="${K.stone}"/><rect x="${x + 2}" y="${y - 5}" width="5" height="8" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 5}" rx="7" ry="2.2" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 5}" rx="5" ry="1.4" fill="${snowy() ? '#BFD8E4' : '#5C8EA6'}"/>` +
      (snowy() ? `<path d="M${x - 7} ${y - 4.6}a7 2.2 0 0 1 14 0" stroke="#C3CCEC" stroke-width="1.6" fill="none"/><path d="M${x - 7} ${y - 5.3}a7 2.2 0 0 1 14 0" stroke="#FDFEFF" stroke-width="1.7" fill="none"/>` : '') +
      `<path d="M${x + 12} ${y + 3}V${y - 22}" stroke="${K.woodS}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x + 11} ${y - 22}l1-4 1 4" fill="${K.woodS}"/>` +
      `<g class="w-sweep" style="transform-origin:${x + 12}px ${y - 22}px"><path d="M${x - 6} ${y - 27}L${x + 30} ${y - 19}" stroke="${K.wood}" stroke-width="1.8" stroke-linecap="round"/>${snowOn(x - 5, y - 28.2, x + 29, y - 20.6, 1.3)}` +
      `<rect x="${x + 27}" y="${y - 21}" width="5" height="4" rx="1" fill="${K.stoneS}"/>${snowCap(x + 29.5, y - 21.3, 2.8, .9)}<path d="M${x - 6} ${y - 27}V${y - 9}" stroke="${K.woodS}" stroke-width=".8"/><path d="M${x - 8} ${y - 10}h4l-.6 3h-2.8Z" fill="${K.woodS}"/></g>`;
  }
  function mill(open) {
    const [x, y] = MILL;
    const sails = [0, 90, 180, 270].map(a => `<g transform="rotate(${a} ${x} ${y - 22})"><path d="M${x} ${y - 22}V${y - 46}" stroke="${K.woodS}" stroke-width="1.6"/><path d="M${x + .8} ${y - 25}h5.4v-19h-5.4Z" fill="${K.cream}"/><path d="M${x + 3.6} ${y - 25}h2.6v-19h-2.6Z" fill="#E6DECD"/></g>`).join('');
    return `<path d="M${x - 9} ${y + 2}h26l-6 4h-18Z" fill="${K.ink}" opacity=".1"/>` +
      `<path d="M${x - 9} ${y + 2}L${x - 6} ${y - 22}H${x + 6}L${x + 9} ${y + 2}Z" fill="${K.wall}"/><path d="M${x + 1.5} ${y + 2}L${x + 1} ${y - 22}H${x + 6}L${x + 9} ${y + 2}Z" fill="${K.wallS}"/>` +
      `<path d="M${x - 8} ${y - 21}Q${x} ${y - 34} ${x + 8} ${y - 21}Z" fill="${snowy() ? '#FBFBF8' : K.terra}"/><path d="M${x + 1} ${y - 30}Q${x + 6} ${y - 28} ${x + 8} ${y - 21}H${x + 1}Z" fill="${snowy() ? '#D9E2E6' : K.terraS}"/>` +
      `<path d="M${x - 2.4} ${y + 2}v-6a2.4 2.4 0 0 1 4.8 0v6Z" fill="${K.woodS}"/><rect class="w-win" x="${x - 2}" y="${y - 15}" width="4" height="4" rx="2"/>` +
      `<g class="w-blades${open ? '' : ' is-still'}" style="transform-origin:${x}px ${y - 22}px">${sails}<circle cx="${x}" cy="${y - 22}" r="2.4" fill="${K.ink}"/></g>`;
  }
  function hives(active = true) {
    const [x, y] = HIVES;
    const hive = (dx, dy) => `<g><rect x="${x + dx - 5}" y="${y + dy - 1}" width="10" height="2" fill="${K.woodS}"/><rect x="${x + dx - 4.5}" y="${y + dy - 9}" width="9" height="8" rx="1.4" fill="${K.yel}"/>` +
      `<rect x="${x + dx + 1.5}" y="${y + dy - 9}" width="3" height="8" fill="${K.yelS}"/><path d="M${x + dx - 5.4} ${y + dy - 9}h10.8l-1.4-2.4h-8Z" fill="${K.coral}"/><rect x="${x + dx - 1.4}" y="${y + dy - 3.6}" width="2.8" height="1.4" rx=".7" fill="${K.ink}"/>${snowCap(x + dx, y + dy - 11.5, 5.4, 1.5)}</g>`;
    return `<ellipse cx="${x + 10}" cy="${y + 10}" rx="17" ry="3.4" fill="${K.ink}" opacity=".1"/>` + hive(0, 2) + hive(15, 6) + hive(5, 14) +
      `<g class="w-bees"${active ? '' : ' display="none"'}>${[0, 1, 2].map(i => `<circle cx="${x + 8}" cy="${y - 4}" r="1.1" fill="${K.ink}" style="--d:${-i * .7}s"/>`).join('')}</g>`;
  }
  function crow() {
    const [x, y] = CROW;
    return `<ellipse cx="${x + 3}" cy="${y + 3}" rx="8" ry="2" fill="${K.ink}" opacity=".12"/><path d="M${x} ${y + 3}V${y - 22}" stroke="${K.woodS}" stroke-width="2"/>` +
      `<g class="w-scare" style="transform-origin:${x}px ${y + 2}px"><path d="M${x - 11} ${y - 15}h22" stroke="${K.wood}" stroke-width="1.8" stroke-linecap="round"/>` +
      `<path d="M${x - 6} ${y - 16}h12l1.6 11h-15.2Z" fill="${K.lilac}"/><path d="M${x + 1.6} ${y - 16}h4.4l1.6 11h-6Z" fill="#7D6EAD"/><path d="M${x - 3} ${y - 9}h3v3h-3Z" fill="${K.yel}"/>` +
      `<circle cx="${x}" cy="${y - 20}" r="4" fill="${K.ochre}"/><path d="M${x - 7} ${y - 21}h14l-1 1.4h-12Z" fill="${K.ochreS}"/><path d="M${x - 4} ${y - 21}q0-4.6 4-4.6t4 4.6Z" fill="${K.ochre}"/><path d="M${x - 4} ${y - 22.4}h8" stroke="${K.coral}" stroke-width="1.2"/>` +
      `<path d="M${x - 11} ${y - 15}l-2 2M${x + 11} ${y - 15}l2 2" stroke="${K.ochre}" stroke-width="1.4" stroke-linecap="round"/>` +
      snowOn(x - 10.4, y - 16.1, x + 10.4, y - 16.1, 1.2) + snowOn(x - 6.4, y - 21.4, x + 6.4, y - 21.4, 1.1) + snowCap(x, y - 25.2, 3.1, 1) + `</g>`;
  }
  /** Fisher's boat: the boat is always moored; the fisher sits in it only when the simulation sends them out. */
  function boat(open, gear = 'none') {
    const [x, y] = BOAT;
    const fisher = open ? folk(x - 2, y - 1, { skin: 1, top: TOPS[5], hat: 'brim', hatC: K.ochreS, act: 'fish', s: .9, gear: gear === 'umbrella' ? 'raincoat' : gear, hold: `<path d="M3.4 -6 13 -20" stroke="${K.woodS}" stroke-width=".7"/><path class="f-line" d="M13 -20 18 -4" stroke="#fff" stroke-width=".5" opacity=".85"/>` }) : '';
    return `<g class="w-boat"><ellipse cx="${x + 1}" cy="${y + 2.2}" rx="16" ry="2.6" fill="${K.waterS}"/>${fisher}` +
      `<path d="M${x - 15} ${y - 3}h30l-4 5.4h-22Z" fill="${K.wood}"/><path d="M${x + 4} ${y - 3}h11l-4 5.4h-7Z" fill="${K.woodS}"/><path d="M${x - 15} ${y - 3}h30" stroke="${K.woodS}" stroke-width="1"/></g>` +
      (open ? `<circle class="w-ripple" cx="${x + 18}" cy="${y + 1}" r="3" fill="none" stroke="#fff" stroke-width=".8" style="--d:-.4s"/>` : '');
  }
  function sign() {
    const [x, y] = SIGN;
    return `<ellipse cx="${x + 2}" cy="${y + 4}" rx="9" ry="2" fill="${K.ink}" opacity=".12"/><rect x="${x - 1.2}" y="${y - 14}" width="2.4" height="18" fill="${K.woodS}"/>` +
      `<path d="M${x - 14} ${y - 18}h24l4 4.6-4 4.6h-24Z" fill="${K.wood}"/><path d="M${x - 14} ${y - 13.4}h28l-4 4.6h-24Z" fill="${K.woodS}"/>` +
      `<path d="M${x - 9} ${y - 14.8}l3-3 1.6 1.6-3 3Z" fill="${K.cream}"/><path d="M${x - 3} ${y - 15.4}h8" stroke="${K.cream}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<g fill="${K.wood}"><rect x="${x + 8}" y="${y - 1}" width="14" height="2.4" rx="1"/><rect x="${x + 9}" y="${y + 1.4}" width="14" height="2.4" rx="1" fill="${K.woodS}"/></g>` +
      snowOn(x - 13.4, y - 18.7, x + 9.6, y - 18.7, 1.8) + snowOn(x + 8.8, y - 1.5, x + 21.4, y - 1.5, 1.3);
  }
  /** Clock tower with a tall shingled spire and glazed-tile pattern (proposal: Transylvanian town motif). */
  function tower(open, at = TOWER) {
    const [x, y] = at, c = open ? [K.teal, K.tealS] : [K.grey, K.greyS], wl = open ? [K.wall, K.wallS] : [K.grey, K.greyS];
    const tiles = open ? [0, 1, 2].map(i => `<path d="M${x - 4 + i * 3} ${y - 44 + i * 5}l1.6 2-1.6 2-1.6-2Z" fill="${K.yel}"/>`).join('') : '';
    return `<path d="M${x - 9} ${y + 2}h18l9 5H${x - 2}Z" fill="${K.ink}" opacity=".1"/>` +
      `<rect x="${x - 9}" y="${y - 30}" width="18" height="32" fill="${wl[0]}"/><path d="M${x + 9} ${y + 2}l5-3V${y - 33}l-5 3Z" fill="${wl[1]}"/>` +
      `<path d="M${x - 11} ${y - 29}L${x} ${y - 64}L${x + 11} ${y - 29}Z" fill="${snowy() ? '#FBFBF8' : c[0]}"/><path d="M${x} ${y - 64}L${x + 11} ${y - 29}l5-3Z" fill="${snowy() ? '#D9E2E6' : c[1]}"/>${snowy() ? '' : tiles}` +
      `<g class="w-bell" style="transform-origin:${x}px ${y - 19}px"><circle cx="${x}" cy="${y - 19}" r="5" fill="${K.cream}"/><path d="M${x} ${y - 19}v-3.4M${x} ${y - 19}l2.4 1.4" stroke="${K.ink}" stroke-width="1" stroke-linecap="round"/></g>` +
      `<path d="M${x - 3} ${y + 2}v-6a3 3 0 0 1 6 0v6Z" fill="${K.woodS}"/><path d="M${x} ${y - 64}v-6" stroke="${K.ink}" stroke-width="1.2"/>` +
      (open ? `<path class="w-flag" d="M${x} ${y - 70}l8 2.6-8 2.6Z" fill="${K.yel}"/>` : '');
  }
  function fountain(open) {
    const [x, y] = FOUNTAIN;
    return `<ellipse cx="${x + 2}" cy="${y + 5}" rx="20" ry="6" fill="${K.ink}" opacity=".1"/><ellipse cx="${x}" cy="${y}" rx="19" ry="7" fill="${K.stone}"/>` +
      `<path d="M${x - 19} ${y}v3a19 7 0 0 0 38 0v-3a19 7 0 0 1-38 0Z" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - .6}" rx="15.6" ry="5.4" fill="${open ? (snowy() ? '#BFD8E4' : K.water) : K.greyS}"/>` +
      (snowy() ? `<ellipse cx="${x}" cy="${y - .2}" rx="17.4" ry="6.3" fill="none" stroke="#FDFEFF" stroke-width="1.7"/>` : '') +
      (open ? `<path d="M${x - 15} ${y - .6}a15.6 5.4 0 0 1 31.2 0 15.6 4.2 0 0 0-31.2 0Z" fill="${K.waterL}"/>` +
        [0, 1].map(i => `<ellipse class="w-ripple" cx="${x}" cy="${y - .6}" rx="10" ry="3.4" fill="none" stroke="#fff" stroke-width=".9" style="--d:${-i * 1.4}s"/>`).join('') : '') +
      `<rect x="${x - 1.6}" y="${y - 12}" width="3.2" height="11" fill="${K.stone}"/><rect x="${x}" y="${y - 12}" width="1.6" height="11" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 12}" rx="5" ry="1.8" fill="${K.stoneS}"/>` +
      (open ? `<g class="w-jet"><path d="M${x} ${y - 13}q-5-7-9 1M${x} ${y - 13}q5-7 9 1" stroke="${K.waterL}" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>` : '');
  }
  /** Market stalls. Goods are out only while the seller trades; packed away under a cloth otherwise.
   *  The second stall changes with the season (flowers, summer melons, autumn pumpkins, winter apples). */
  function stalls(open, trading = true, busy = false, season = 'summer') {
    const [x, y] = STALLS, show = open && trading;
    const stall = (dx, dy, c, cs, goods) => {
      const X = x + dx, Y = y + dy;
      return `<g><rect x="${X - 10}" y="${Y - 6}" width="20" height="6" fill="${K.wood}"/><rect x="${X + 4}" y="${Y - 6}" width="6" height="6" fill="${K.woodS}"/>` +
        (show ? goods(X, Y) : open ? `<path d="M${X - 10} ${Y - 6}h20v-1.6q-10-2.6-20 0Z" fill="${K.cream}"/><path d="M${X + 4} ${Y - 7.2}q3-.6 6 0v1.2h-6Z" fill="#E6DECD"/>` : '') +
        `<path d="M${X - 9} ${Y - 6}V${Y - 16}M${X + 9} ${Y - 6}V${Y - 16}" stroke="${K.woodS}" stroke-width="1.2"/>` +
        `<path d="M${X - 12} ${Y - 15}h24l-2-5h-20Z" fill="${open ? c : K.grey}"/>` + (open ? [0, 2, 4].map(i => `<path d="M${X - 12 + i * 4.8} ${Y - 15}h4.8l-.4-5h-4Z" fill="${K.cream}"/>`).join('') : '') +
        `<path d="M${X - 12} ${Y - 15}h24v1.6h-24Z" fill="${open ? cs : K.greyS}"/>${snowOn(X - 9.6, Y - 20.4, X + 9.6, Y - 20.4, 2.2)}</g>`;
    };
    const veg = (X, Y) => [[-6, K.coral], [-2.6, K.coral], [1, '#6FA36A'], [4.4, K.yel]].map(([dx, c]) => `<circle cx="${X + dx}" cy="${Y - 7}" r="1.8" fill="${c}"/>`).join('');
    const flowers = (X, Y) => [[-5, K.lilac], [-1, K.coral], [3, K.yel], [6, '#fff']].map(([dx, c]) => `<path d="M${X + dx} ${Y - 6}v-3" stroke="${K.leafS}" stroke-width=".8"/><circle cx="${X + dx}" cy="${Y - 9.6}" r="1.6" fill="${c}"/>`).join('');
    const round = list => (X, Y) => list.map(([dx, r, c, cs]) => `<circle cx="${X + dx}" cy="${Y - 6 - r * .7}" r="${r}" fill="${c}"/><path d="M${X + dx} ${Y - 6 - r * 1.7}a${r} ${r} 0 0 1 0 ${r * 2}" fill="${cs}"/>`).join('');
    const second = { summer: round([[-5, 2.4, '#6FA36A', '#4F8452'], [0, 2.4, '#6FA36A', '#4F8452'], [5, 2, K.coral, K.terraS]]),
      autumn: round([[-5, 2.4, '#E8863A', '#C76B28'], [1, 2.8, '#E8863A', '#C76B28'], [6, 1.8, K.ochre, K.ochreS]]),
      winter: round([[-5, 1.6, K.coral, K.terraS], [-1.6, 1.6, '#C9473A', '#A8382E'], [1.8, 1.6, K.coral, K.terraS], [5.4, 1.6, K.ochreS, K.woodS]]) }[season] || flowers;
    const crate = busy && show ? `<rect x="${x + 22}" y="${y + 6}" width="9" height="5" rx=".8" fill="${K.wood}"/><rect x="${x + 22}" y="${y + 6}" width="9" height="1.4" fill="${K.woodS}"/>` +
      `<circle cx="${x + 24.4}" cy="${y + 5.4}" r="1.4" fill="${K.yel}"/><circle cx="${x + 27.6}" cy="${y + 5.2}" r="1.4" fill="${K.coral}"/>` : '';
    return `<ellipse cx="${x + 4}" cy="${y + 8}" rx="24" ry="4" fill="${K.ink}" opacity=".1"/>` + stall(-12, 0, K.coral, K.terraS, veg) + stall(12, 8, K.teal, K.tealS, second) + crate;
  }
  /** Carved wooden gate: proposed shared motif (Maramureș gates / Székely gates), shown as a welcome arch. */
  const GATE = [56, 1394];
  function gate() {
    const [x, y] = GATE, rope = i => `<circle cx="${x - 17}" cy="${y - 4 - i * 4}" r="1" fill="${K.woodS}"/><circle cx="${x + 17}" cy="${y - 4 - i * 4}" r="1" fill="${K.wood}"/>`;
    return `<path d="M${x - 20} ${y + 1}h44l5 3h-44Z" fill="${K.ink}" opacity=".1"/>` +
      `<rect x="${x - 20}" y="${y - 26}" width="6" height="27" fill="${K.wood}"/><rect x="${x - 16}" y="${y - 26}" width="2" height="27" fill="${K.woodS}"/>` +
      `<rect x="${x + 14}" y="${y - 26}" width="6" height="27" fill="${K.wood}"/><rect x="${x + 18}" y="${y - 26}" width="2" height="27" fill="${K.woodS}"/>` +
      [0, 1, 2, 3].map(rope).join('') +
      `<rect x="${x - 20}" y="${y - 29}" width="40" height="4" fill="${K.woodS}"/><circle cx="${x}" cy="${y - 27}" r="3" fill="${K.yel}"/><circle cx="${x}" cy="${y - 27}" r="1.2" fill="${K.yelS}"/>` +
      `<path d="M${x - 24} ${y - 28}L${x} ${y - 38}L${x + 24} ${y - 28}Z" fill="${snowy() ? '#FBFBF8' : K.woodS}"/><path d="M${x} ${y - 38}L${x + 24} ${y - 28}h-8Z" fill="${snowy() ? '#D9E2E6' : '#6E4F28'}"/>`;
  }
  const HAY = [[30, 742], [66, 772], [112, 738]];
  const haystack = ([x, y]) => `<ellipse cx="${x + 3}" cy="${y + 1}" rx="10" ry="2.4" fill="${K.ink}" opacity=".12"/>` +
    `<path d="M${x - 9} ${y}Q${x - 8} ${y - 18} ${x} ${y - 21}Q${x + 8} ${y - 18} ${x + 9} ${y}Z" fill="${snowy() ? '#FBFBF8' : K.ochre}"/><path d="M${x} ${y - 21}Q${x + 8} ${y - 18} ${x + 9} ${y}H${x + 2}Q${x + 3} ${y - 12} ${x} ${y - 21}Z" fill="${snowy() ? '#D9E2E6' : K.ochreS}"/>` +
    `<path d="M${x} ${y - 21}v-5" stroke="${K.woodS}" stroke-width="1.2"/>`;
  const NEST = [150, 1352];
  function nest(st) {
    const [x, y] = NEST;
    return `<path d="M${x} ${y + 2}V${y - 26}" stroke="${K.woodS}" stroke-width="2.2"/><ellipse cx="${x + 2}" cy="${y + 3}" rx="5" ry="1.4" fill="${K.ink}" opacity=".12"/>` +
      `<path d="M${x - 8} ${y - 26}h16l-2 4h-12Z" fill="${K.wood}"/><path d="M${x - 7} ${y - 25}l3 2M${x - 2} ${y - 26}l3 3M${x + 3} ${y - 26}l3 2" stroke="${K.woodS}" stroke-width=".8"/>` +
      (st >= 1 && W.life.amb.storkNest ? '' : snowOn(x - 7.4, y - 26.5, x + 7.4, y - 26.5, 1.8)) +
      (st >= 1 && W.life.amb.storkNest ? `<g class="w-react-t" id="r-stork">${stork(x - 1, y - 25, 'a-clatter')}</g>` : '');
  }
  const POPLARS = [[22, 470], [114, 468], [290, 470], [372, 472], [18, 590], [300, 586], [352, 590], [386, 580]];
  const poplar = ([x, y], i) => `<g class="w-sway" style="--d:${-i * .7}s"><ellipse cx="${x + 3}" cy="${y + 1}" rx="6" ry="1.6" fill="${K.ink}" opacity=".12"/><rect x="${x - .8}" y="${y - 5}" width="1.6" height="5" fill="${K.woodS}"/>` +
    `<ellipse class="tA" cx="${x}" cy="${y - 17}" rx="5" ry="14"/><path class="tB" d="M${x - 5} ${y - 17}a5 14 0 0 1 5-14 4 13 0 0 0-1.6 25Q${x - 5} ${y - 9} ${x - 5} ${y - 17}Z"/>` +
    (snowy() ? `<path d="M${x - 3.4} ${y - 8}q-2.4-9 .6-19.6M${x + .6} ${y - 30}q2.6 1.4 3.4 5" stroke="#FDFEFF" stroke-width="1.9" fill="none" stroke-linecap="round" opacity=".92"/><path d="M${x - 5} ${y + .6}q5-3 10 0Z" fill="#FDFEFF"/>` : '') + `</g>`;
  const lamp = ([x, y]) => `<g><path d="M${x} ${y}v-12" stroke="${K.ink}" stroke-width="1.4"/><path d="M${x - 2.4} ${y - 12}h4.8l-1 -3h-2.8Z" fill="${K.ink}"/><rect class="w-lamp" x="${x - 1.6}" y="${y - 11.6}" width="3.2" height="2.6" rx=".6"/>${snowCap(x, y - 15.3, 1.9, .8)}</g>`;

  /** Top-down bridge across the river: 12 two-tone planks from the south bank. */
  function bridgeMap(b) {
    const fresh = W.fresh.planks;
    let s = `<rect x="181" y="442" width="38" height="128" rx="4" fill="${K.ink}" opacity=".1" transform="translate(4 4)"/>` +
      `<path d="M181 446V566M219 446V566" stroke="${K.woodS}" stroke-width="2" stroke-dasharray="2 6" opacity=".55"/>`;
    for (let i = 0; i < PLANKS; i++) {
      const y = 558 - i * 10.2, on = i < b.built, key = i === PLANKS - 1;
      s += on ? `<g class="w-plank${fresh.includes(i) ? ' is-new' : ''}" style="--d:${fresh.indexOf(i) * .14}s"><rect x="182" y="${y}" width="36" height="8.6" rx="1.6" fill="${key ? K.yelS : K.woodS}"/><rect x="182" y="${y}" width="36" height="6.4" rx="1.6" fill="${key ? K.yel : i % 2 ? '#CCA26A' : K.wood}"/></g>`
        : `<rect x="182.5" y="${y + .5}" width="35" height="7.6" rx="2" fill="none" stroke="#E7DDBE" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    }
    const top = 558 - (b.built - 1) * 10.2;
    if (b.built > 0) s += `<path d="M184 566V${top}M216 566V${top}" stroke="${K.teal}" stroke-width="2.6" stroke-linecap="round"/>` +
      [0, 3, 6, 9, 11].filter(i => i < b.built).map(i => `<circle cx="184" cy="${562 - i * 10.2}" r="2.2" fill="${K.tealS}"/><circle cx="216" cy="${562 - i * 10.2}" r="2.2" fill="${K.tealS}"/>`).join('');
    if (b.built < PLANKS) {
      const y = 558 - b.built * 10.2;
      s += `<g><rect x="224" y="${y - 2}" width="12" height="12" rx="2" fill="${K.yelS}"/><g class="w-jib" style="transform-origin:230px ${y + 4}px"><rect x="196" y="${y + 2}" width="40" height="4" rx="2" fill="${K.yel}"/><rect x="201" y="${y + .5}" width="14" height="7" rx="1.5" fill="${K.wood}" opacity=".9"/></g><circle cx="230" cy="${y + 4}" r="2.4" fill="${K.ink}"/></g>`;
    }
    return s;
  }

  let TREES = null;
  function trees() {
    if (TREES) return TREES;
    const marks = [WELL, BAKERY, MILL, HIVES, CROW, SIGN, TOWER, FOUNTAIN, STALLS, GATE, NEST, ...HAY, ...V_HOUSES, ...T_HOUSES, ...LAMPS, ...POPLARS, ...FOLK_AT];
    const ok = (x, y) => !(y > 458 && y < 600) && P.distPoly(x, y, ROUTE) > 30 && N.every(n => Math.hypot(n[0] - x, n[1] - y) > 60) &&
      Math.hypot(x - 232, y - 96) > 78 && marks.every(m => Math.hypot(m[0] - x, m[1] - y) > 28) && !(x > 172 && x < 228 && y > 1300) && !(x > 190 && x < 290 && y > 870 && y < 930) && plusClear(x, y);
    TREES = P.scatter(11, 70, MW, MH, ok, 20);
    return TREES;
  }
  const GROW = [.5, .72, .88, 1];
  /** Round two-tone tree in 3/4 view: shade canopy + lit canopy towards the light, trunk, cast shadow.
   *  Returns [groundY, svg] so it can be depth-sorted with the buildings. */
  function treeArt(p, i, R) {
    const reg = regionAt(p.y), ri = R[reg.id], g = reg.future ? .9 : GROW[ri.stage];
    const growing = W.fresh.grown.includes(reg.id), g0 = growing && W.prevStages ? GROW[W.prevStages[reg.id] || 0] : g;
    const r = 6 + p.s * 6, light = p.s > .78, cy = p.y - r - 3;
    const A = W.life && W.life.amb, wrap = inner => `<g class="w-tree${growing ? ' is-growing' : ''}" style="--g:${g};--g0:${g0}">${inner}</g>`;
    // Evergreens keep the winter map alive: under snow three of every four trees are snow-laden pines (and taller).
    if (snowy() ? i % 4 !== 3 : i % 4 === 0) return wrap(X.conifer(p.x, p.y, rd((.7 + p.s * .55) * (snowy() ? 1.18 : 1)), i));
    if (A && A.bareTrees) return wrap(X.bareTree(p.x, p.y, r));
    const blos = A && A.blossom && i % 3 !== 1 ? X.blossom(p.x, cy, r, i) : '';
    const fruit = reg.id === 'fields' && ri.stage >= 2 && i % 3 === 0 && W.wx.season !== 'winter' && !snowy()
      ? [[-.3, -.2], [.25, .1], [-.05, .35]].map(([dx, dy]) => `<circle cx="${rd(p.x + dx * r)}" cy="${rd(cy + dy * r)}" r="1.3" fill="${K.coral}"/>`).join('') : '';
    return `<g class="w-tree${growing ? ' is-growing' : ''}" style="--g:${g};--g0:${g0}"><ellipse cx="${rd(p.x + 3)}" cy="${rd(p.y + .5)}" rx="${rd(r * .85)}" ry="${rd(r * .28)}" fill="${K.ink}" opacity=".12"/>` +
      `<rect x="${rd(p.x - 1.2)}" y="${rd(p.y - 5)}" width="2.4" height="5" fill="${K.woodS}"/><g class="w-sway" style="--d:${-(i * 0.37 % 4).toFixed(2)}s">` +
      `<circle class="${light ? 'tC' : 'tA'}" cx="${p.x}" cy="${rd(cy)}" r="${rd(r)}"/><circle class="${light ? 'tD' : 'tB'}" cx="${rd(p.x - r * .2)}" cy="${rd(cy - r * .22)}" r="${rd(r * .7)}"/>${fruit}${blos}</g></g>`;
  }

  const FLOWER_C = ['#FFC83D', '#E2725B', '#FBF8F3', '#9C8CC9'];
  function flowers(R) {
    let s = '';
    REGIONS.forEach((reg, ri) => {
      const info = R[reg.id]; if (info.stage < 2) return;
      const n = info.stage === 3 ? 16 : 7, fresh = W.fresh.grown.includes(reg.id);
      const pts = P.scatter(200 + ri, n, MW, reg.y1 - reg.y0, (x, y) => {
        const Y = y + reg.y0; return !(Y > 458 && Y < 600) && P.distPoly(x, Y, ROUTE) > 22 && N.every(m => Math.hypot(m[0] - x, m[1] - Y) > 52);
      }, 24);
      pts.forEach((p, k) => {
        const c = FLOWER_C[k % 4], y = p.y + reg.y0;
        s += `<g class="w-flower${fresh ? ' is-blooming' : ''}" style="--d:${(k * .06).toFixed(2)}s"><path d="M${p.x} ${rd(y + 3)}v-3" stroke="${K.leafS}" stroke-width=".9"/>` +
          [[-2.2, 0], [2.2, 0], [0, -2]].map(([dx, dy]) => `<circle cx="${rd(p.x + dx)}" cy="${rd(y + dy - 1)}" r="1.9" fill="${c}"/>`).join('') + `<circle cx="${p.x}" cy="${rd(y - 1.2)}" r=".9" fill="${K.yelS}"/></g>`;
      });
    });
    return s;
  }

  /** Fog over regions that are not open yet: picture-book cloud flats (lit puffs over a pale shade band). */
  const FOG_AT = { village: [12, 1290], fields: [12, 966], river: [12, 448], town: [250, 204], camp: [12, 150] };   // Opus: fields pill lifted clear of the FALU/SAT ribbon
  /** Locked-region veil (Phase 4.2). One continuous cloud layer instead of one rectangle per region: the cloud art is
   *  painted opaque once and its density (future .62, locked .8) is blended through a single vertical gradient mask, so
   *  stacked regions no longer show hard horizontal seams or doubled opacity. Only the lower edge keeps the scalloped
   *  cloud bank. A region that has just opened still clears on its own (w-fog is-clearing), exactly as before. */
  function fog(R) {
    const dens = st => (st === 'future' ? .5 : .62);   // Opus: enchanted mist, the land stays faintly visible
    const lockPill = reg => {
      const tx = P.esc(P.t('r_' + reg.id).toUpperCase()), lw = tx.length * 7.4 + 40, [lx, ly] = FOG_AT[reg.id];
      return `<g class="w-locktag" transform="translate(${lx} ${ly})"><rect x=".8" y="2.2" width="${lw}" height="24" rx="12" fill="#0E1622" opacity=".25"/><rect width="${lw}" height="24" rx="12" fill="#243349"/><rect x="1.6" y="1.6" width="${lw - 3.2}" height="20.8" rx="10.4" fill="none" stroke="#E9B949" stroke-opacity=".7" stroke-width=".8"/>` +
        `<circle cx="17.5" cy="12" r="8.4" fill="#E9B949"/><path d="M15 11.6v-1.7a2.5 2.5 0 0 1 5 0v1.7M14.1 11.6h6.8v5h-6.8Z" stroke="#243349" stroke-width="1.4" fill="none" stroke-linejoin="round"/>` +
        `<text x="31" y="16.2" font-family="system-ui,Segoe UI,sans-serif" font-size="10" font-weight="800" letter-spacing="1.2" fill="#F7EBD0">${tx}</text></g>`;
    };
    // Opus veil: one soft mist with NO per-region density steps and NO straight or scalloped edge. Its mask is a long,
    // smooth fade (denser far away, lighter towards the open land) plus irregular soft billows of different sizes and
    // heights straddling the margin, so the mist ends in a cloudy, organic fringe. Inside, seeded drifting puffs give
    // it depth; in snow the mist is a cool lilac so it still reads over white land.
    const mistC = snowy() ? '#CDD2EC' : '#EBECF5';
    const veil = (id, y0, y1, d0, d1, fadeIn) => {
      const H = y1 - y0, fb = y1 + 34, off = y => rd(Math.min(1, Math.max(0, (y - (y0 - 10)) / (fb - y0 + 10))));
      const stops = (fadeIn ? [[y0 - 10, 0], [y0 + 70, d0]] : [[y0 - 10, d0]]).concat([[y1 - 150, d1], [y1 - 40, d1 * .55], [fb, 0]]);
      const billows = Array.from({ length: 8 }, (_, i) => {
        const bx = rd(-18 + i * 57 + ((i * 31) % 3 - 1) * 9), by = rd(y1 - 30 + ((i * 37) % 5 - 2) * 11);
        return `<ellipse cx="${bx}" cy="${by}" rx="${46 + (i * 29) % 36}" ry="${26 + (i * 17) % 22}" fill="url(#${id}b)"/>`;
      }).join('');
      const puffs = P.scatter(300 + y0, Math.max(4, Math.round(H / 70)), MW, Math.max(20, H - 40), () => true, 60).map((p, i) =>
        `<ellipse class="w-mistpuff" style="--d:${(-i * 2.3 % 11).toFixed(1)}s" cx="${p.x}" cy="${rd(p.y + y0 + 10)}" rx="${62 + (i * 37) % 48}" ry="${26 + (i * 23) % 20}" fill="url(#w-mistp)"/>`).join('');
      return `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${y0 - 10}" x2="0" y2="${fb}">${stops.map(([y, d]) => `<stop offset="${off(y)}" stop-color="#fff" stop-opacity="${rd(d)}"/>`).join('')}</linearGradient>` +
        `<radialGradient id="${id}b">${gStops([[0, '#FFFFFF', d1 * .9], [.6, '#FFFFFF', d1 * .42], [1, '#FFFFFF', 0]])}</radialGradient>` +
        `<mask id="${id}" maskUnits="userSpaceOnUse" x="-40" y="${y0 - 20}" width="${MW + 80}" height="${fb - y0 + 80}"><rect x="-40" y="${y0 - 20}" width="${MW + 80}" height="${fb - y0 + 80}" fill="url(#${id}g)"/>${billows}</mask></defs>` +
        `<g mask="url(#${id})"><rect x="-40" y="${y0 - 20}" width="${MW + 80}" height="${fb - y0 + 80}" fill="${mistC}"/>${puffs}</g>`;
    };
    let s = `<defs><radialGradient id="w-mistp">${gStops([[0, '#FFFFFF', .7], [1, '#FFFFFF', 0]])}</radialGradient></defs>`;
    const still = REGIONS.filter(reg => ['locked', 'future'].includes(R[reg.id].st) && !W.fresh.opened.includes(reg.id)).sort((a, b) => a.y0 - b.y0);
    if (still.length) {
      const top = still[0].y0, bot = still[still.length - 1].y1;
      s += `<g class="w-fog w-fog-veil">${veil('w-fogm', top, bot, .68, .54, top > 0)}</g>${still.map(lockPill).join('')}`;
    }
    REGIONS.filter(reg => W.fresh.opened.includes(reg.id)).forEach(reg => {
      const d = dens(R[reg.id].st);
      s += `<g class="w-fog is-clearing">${veil('w-fogc' + reg.id, reg.y0, reg.y1, d, d, true)}${lockPill(reg)}</g>`;
    });
    return s;
  }

  const PUDDLES = [[90, 1300, 9], [236, 1222, 7], [292, 1110, 8], [214, 1004, 6], [118, 900, 8], [204, 790, 7], [206, 650, 6], [246, 402, 7], [196, 300, 8],
    [176, 1262, 6], [150, 822, 5], [228, 700, 6], [120, 1376, 5]];
  // River droplets: small expanding rings on the water while it rains (varied timing, never in sync).
  const RIVER_DROPS = [[40, 506], [128, 520], [176, 498], [236, 540], [272, 512], [330, 530], [372, 500], [92, 540], [20, 488], [70, 522], [150, 540], [214, 508], [300, 496], [352, 546], [390, 520], [254, 528]];
  // Opus: puddles carry a sky reflection and two staggered ripple rings each, so rain reads on the ground at a glance.
  const puddles = () => (W.wx && (W.wx.condition === 'rain' || W.wx.condition === 'storm') ? PUDDLES.map(([x, y, r], i) =>
    `<ellipse cx="${x}" cy="${rd(y + .6)}" rx="${r + 5}" ry="${rd(r * .62)}" fill="#7E9CB0" opacity=".55"/><ellipse cx="${x}" cy="${y}" rx="${r + 4}" ry="${rd(r * .55)}" fill="#A9C3D2"/><ellipse cx="${rd(x - r * .35)}" cy="${rd(y - r * .16)}" rx="${rd(r * .5)}" ry="${rd(r * .13)}" fill="#fff" opacity=".55"/>` +
    [0, 1].map(j => `<ellipse class="w-ripple" cx="${x}" cy="${y}" rx="${r}" ry="${rd(r * .45)}" fill="none" stroke="#fff" stroke-width="1" style="--d:${rd((-i * 1.37 - j * 1.1) % 3.4)}s;--t:${(2.2 + (i % 3) * .5).toFixed(1)}s"/>`).join('')).join('') +
    RIVER_DROPS.map(([x, y], i) => `<ellipse class="w-ripple is-drop" cx="${x}" cy="${y}" rx="4.6" ry="1.6" fill="none" stroke="#EAF3F6" stroke-width=".8" style="--d:${rd((-i * .83) % 2.9)}s;--t:${(1.6 + (i % 4) * .4).toFixed(2)}s"/>`).join('') : '');
  /** Region name on a small painted ribbon. */
  const label = (x, y, txt, anchor = 'middle') => {
    const t = P.esc(txt.toUpperCase()), w = t.length * 7.6 + 18, x0 = anchor === 'start' ? x - 9 : anchor === 'end' ? x - w + 9 : x - w / 2;
    return `<g class="w-ribbon"><path d="M${rd(x0 - 5)} ${y - 9}h5v14h-5l3-7Z" fill="${K.tealS}"/><path d="M${rd(x0 + w + 5)} ${y - 9}h-5v14h5l-3-7Z" fill="${K.tealS}"/>` +
      `<rect x="${rd(x0)}" y="${y - 12}" width="${rd(w)}" height="16" rx="3" fill="${K.teal}"/><rect x="${rd(x0)}" y="${y + 1}" width="${rd(w)}" height="3" rx="1.5" fill="${K.tealS}"/>` +
      `<text x="${rd(x0 + w / 2)}" y="${y}" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="9.5" font-weight="800" letter-spacing="1.4" fill="${K.cream}">${t}</text></g>`;
  };

  /* ---- living world: inhabitants resolved by the environmental simulation (life.js) ----
   * Each slot is one inhabitant with a role, a region, the region stage it appears from (1 open · 2 growing ·
   * 3 complete), an outdoor spot and, where practical, a door. PODLIFE.resolve() decides deterministically
   * whether they are outside, sheltering or indoors and what they are doing. Changes between renders are
   * animated as walking in or out of the door (no pathfinding: one short straight move, then a fade). */
  const LIFE = [
    { id: 'baker', role: 'baker', region: 'village', min: 1, at: [320, 1286], shelter: [333, 1275], door: [351, 1272], home: 'b-bakery', holds: { sell: 'tray', carry: 'tray' },
      look: { skin: 0, top: TOPS[4], hat: 'chef', apron: '#fff' } },
    { id: 'garden', role: 'householder', region: 'village', min: 1, at: [14, 1366], door: [34, 1348], home: 'h-v0', d: -.4,
      look: { skin: 3, top: TOPS[5], hat: 'kerchief', hatC: K.yel, dress: true }, umb: K.coral },
    { id: 'kidA', role: 'child', variant: 'a', region: 'village', min: 2, at: [176, 1356], door: [212, 1406], home: 'h-v5', group: 'kids',
      look: { kid: true, skin: 2, top: TOPS[1] } },
    { id: 'kidB', role: 'child', variant: 'b', region: 'village', min: 2, at: [232, 1352], door: [212, 1406], home: 'h-v5', group: 'kids', flip: true, d: -.45,
      look: { kid: true, skin: 4, top: TOPS[3], bun: true, dress: true } },
    { id: 'yard', role: 'farmer', variant: 'yard', region: 'village', min: 2, at: [290, 1364], door: [318, 1328], home: 'h-v2', flip: true, d: -.7,
      look: { skin: 1, top: TOPS[6], hat: 'brim', hatC: K.ochreS } },
    { id: 'elder', role: 'elder', region: 'village', min: 3, at: [374, 1370], door: [356, 1356], home: 'h-v3', d: -1,
      look: { skin: 1, top: TOPS[2], hat: 'kerchief', hatC: K.teal, dress: true } },
    { id: 'bees', role: 'farmer', variant: 'bees', region: 'fields', min: 1, at: [74, 934], label: 'role_beekeeper', d: -.6,
      look: { skin: 3, top: TOPS[4], hat: 'brim', hatC: '#fff' } },
    { id: 'picnic', role: 'picnicker', region: 'fields', min: 2, at: [52, 1006], special: 'picnic' },
    { id: 'field', role: 'farmer', variant: 'field', region: 'fields', min: 3, at: [130, 790], door: [338, 814],
      look: { skin: 2, top: TOPS[6], hat: 'brim' } },
    { id: 'fisher', role: 'fisher', region: 'river', min: 1, at: BOAT, special: 'boat' },
    { id: 'buildA', role: 'builder', variant: 'a', region: 'river', min: 1, at: [240, 594], away: [-12, 10], look: { skin: 1, top: TOPS[1], hat: 'cap', hatC: K.yel } },
    { id: 'buildB', role: 'builder', variant: 'b', region: 'river', min: 1, at: [258, 590], away: [10, 10], flip: true, d: -.3, look: { skin: 3, top: TOPS[0], hat: 'cap', hatC: K.yel } },
    { id: 'seller', role: 'seller', region: 'town', min: 1, at: [366, 298], door: [372, 340], home: 'h-t5', flip: true, d: -.2, holds: { sell: 'veg' },
      look: { skin: 2, top: TOPS[5], hat: 'kerchief', hatC: K.yel, apron: K.cream, dress: true } },
    { id: 'customer', role: 'customer', region: 'town', min: 1, at: [332, 304], door: [380, 404], umb: K.yel, look: { skin: 0, top: TOPS[3] } },
    { id: 'nbA', role: 'neighbour', region: 'town', min: 2, at: [312, 256], door: [372, 340], group: 'nb', look: { skin: 4, top: TOPS[0] } },
    { id: 'nbB', role: 'neighbour', region: 'town', min: 2, at: [324, 258], door: [372, 340], group: 'nb', label: null, flip: true, d: -.9, umb: K.coral, look: { skin: 1, top: TOPS[2], bun: true } },
    { id: 'kidT', role: 'child', variant: 'town', region: 'town', min: 3, at: [380, 252], door: [372, 340], flip: true, d: -.3, look: { kid: true, skin: 3, top: TOPS[1] } }
  ];
  const FOLK_AT = [[320, 1286], [176, 1356], [232, 1352], [374, 1370], [74, 934], [232, 902], [130, 790], [240, 594], [44, 548], [332, 302], [312, 256], [378, 252],
    [14, 1366], [290, 1364], [52, 1006], [204, 1378]];

  /** Small props held in the hand (local folk coordinates; the hand is at 3.4,-5.8). */
  const HOLD = {
    tray: `<rect x="1" y="-7.4" width="7" height="1.4" rx=".6" fill="${K.woodS}"/><circle cx="3" cy="-8.2" r="1.2" fill="${K.ochre}"/><circle cx="5.8" cy="-8.2" r="1.2" fill="${K.ochreS}"/>`,
    box: `<rect x="2" y="-6.4" width="3.4" height="3.6" rx=".8" fill="${K.ochre}"/>`,
    veg: `<circle cx="4.6" cy="-6.2" r="1.5" fill="${K.coral}"/><path d="M4.6 -7.6l.6-1" stroke="${K.leafS}" stroke-width=".6"/>`,
    crate: `<rect x="1.4" y="-7.6" width="6.4" height="4" rx=".6" fill="${K.wood}"/><rect x="1.4" y="-7.6" width="6.4" height="1.2" fill="${K.woodS}"/><circle cx="3.4" cy="-8.1" r="1" fill="${K.coral}"/><circle cx="5.9" cy="-8.1" r="1" fill="#6FA36A"/>`,
    broom: `<path d="M3.4 -9 9.6 .4" stroke="${K.woodS}" stroke-width=".8"/><path d="M7.8 -.6l3.8-1.3 1.2 2.3-3.8 1.1Z" fill="${K.ochreS}"/>`,
    shovel: `<path d="M3.4 -9 9.2 -.6" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.2 -1.4l2.6-1.6 1.6 2.6-2.6 1.4Z" fill="#8A96A6"/><circle cx="11.8" cy=".2" r="1.1" fill="#fff"/>`,
    rake: `<path d="M3.4 -6 10 2" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.4 1.4l3.6 1.2" stroke="${K.ink}" stroke-width=".8"/>`,
    fork: `<path d="M3.4 -9 10 1" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.6 .4l2.6 1.8M9.4 -.6l2.6 1.8" stroke="${K.ink}" stroke-width=".6"/><ellipse cx="12" cy="1.4" rx="3" ry="1.2" fill="${K.ochre}"/>`,
    basket: `<path d="M1 -6.6h6.4l-1 3.6h-4.4Z" fill="${K.wood}"/><path d="M1.6 -6.6q2.6-3.4 5.2 0" stroke="${K.woodS}" stroke-width=".6" fill="none"/><circle cx="3" cy="-7" r="1.1" fill="${K.coral}"/><circle cx="5.2" cy="-7.2" r="1.1" fill="${K.coral}"/>`,
    logs: `<rect x=".6" y="-7.6" width="7.4" height="1.8" rx=".9" fill="${K.wood}"/><rect x="1.2" y="-6" width="7.4" height="1.8" rx=".9" fill="${K.woodS}"/>`,
    can: `<path d="M1.8 -7h4v3.6h-4Z" fill="${K.teal}"/><path d="M5.8 -6.4l3-2" stroke="${K.teal}" stroke-width=".8"/><g class="f-drops"><circle cx="9.4" cy="-6.6" r=".5" fill="${K.water}"/><circle cx="10" cy="-4.8" r=".5" fill="${K.water}"/><circle cx="9.2" cy="-3" r=".5" fill="${K.water}"/></g>`,
    pot: `<path d="M3 -5.6h3l-.5 2h-2Z" fill="${K.terra}"/><path d="M4.5 -5.6v-2" stroke="${K.leafS}" stroke-width=".7"/><circle cx="4.5" cy="-8" r="1" fill="${K.coral}"/>`,
    grain: `<g class="f-grain"><circle cx="5" cy="-4" r=".5" fill="${K.ochreS}"/><circle cx="6" cy="-2.6" r=".5" fill="${K.ochreS}"/><circle cx="4.6" cy="-1.4" r=".5" fill="${K.ochreS}"/></g>`,
    snowball: `<circle cx="4.2" cy="-6.4" r="1.4" fill="#fff"/>`,
    lantern: `<path d="M3.4 -5v1.2" stroke="${K.ink}" stroke-width=".5"/><rect class="w-lamp" x="2.2" y="-3.9" width="2.4" height="3" rx=".6"/>`,
    hammer: `<path d="M3.4 -6 6.6 -1.8" stroke="${K.woodS}" stroke-width=".8"/><rect x="5.4" y="-3" width="3" height="1.4" rx=".4" fill="${K.ink}" transform="rotate(-36 6.9 -2.3)"/>`,
    plank: `<rect x="-2" y="-9.4" width="16" height="2.4" rx="1" fill="${K.wood}"/>`,
    jar: `<rect x="2.4" y="-7" width="2.6" height="3" rx=".6" fill="${K.yel}"/><rect x="2.4" y="-7.5" width="2.6" height=".9" fill="${K.coral}"/>`
  };
  /** Kite: a prop held at the hand but drawn outside the swinging arm. */
  const KITE = `<path d="M3.4 -6 15 -28" stroke="#fff" stroke-width=".35"/><g class="f-kite"><path d="M15 -32l3.2 4-3.2 4-3.2-4Z" fill="${K.coral}"/><path d="M15 -32l3.2 4H15Z" fill="${K.yel}"/><path d="M15 -24q-1 2 0 3t0 3" stroke="${K.ink}" stroke-width=".4" fill="none"/></g>`;
  /** Activity → pose: act classes (CSS loops), hand prop, static lean, sitting. */
  const POSE = {
    carry: { act: 'work', hold: 'tray' }, sell: { act: 'give', hold: 'box' }, sellBusy: { act: 'give', hold: 'crate' }, pack: { act: 'work', hold: 'crate', bend: 10 },
    setup: { act: 'work', hold: 'crate' }, buy: { act: 'give', hold: 'box' }, errand: { act: 'walk', hold: 'basket' }, homeward: { act: 'walk', hold: 'lantern' },
    chat: { act: 'talk' }, stretch: { act: 'stretch' }, shovel: { act: 'work', hold: 'shovel', bend: 14 }, firewood: { act: 'walk', hold: 'logs' },
    plant: { act: 'work', hold: 'pot', bend: 18 }, water: { act: 'idle', hold: 'can' }, sweep: { act: 'sweep', hold: 'broom' }, sit: { act: 'wave', sit: true },
    puddle: { act: 'hop' }, snowman: { act: 'work', hold: 'snowball' }, snowball: { act: 'give', hold: 'snowball' }, kite: { act: 'idle', prop: KITE },
    leaves: { act: 'hop' }, ball: { act: 'hop' }, play: { act: 'hop' }, splash: { act: 'hop' }, feed: { act: 'work', hold: 'grain' }, hay: { act: 'work', hold: 'fork' },
    harvest: { act: 'work', hold: 'basket', bend: 12 }, sow: { act: 'work', hold: 'grain' }, rake: { act: 'work', hold: 'rake' }, bees: { act: 'work' },
    honey: { act: 'give', hold: 'jar' }, hammer: { act: 'work', hold: 'hammer', bend: 16 }
  };

  /* ================================================================== PLUS · Phase 4.1 living world expansion
   * Living Picture-Book Plus only. Art: plus-art.js (PODPLUS) · rules: life-plus.js · motion: plus.css.
   * Decorative only: nothing here reads or writes lessons, XP, rewards, streaks or progression. Every new
   * element is flat SVG with transform/opacity loops: bounded, paused off-screen, still in calm/reduced motion. */
  const X = window.PODPLUS;
  X.init({ K, rd, folk, bld, sheep, snowy, P: () => P });
  Object.assign(HOLD, X.HOLD());
  Object.assign(POSE, {
    walkDog: { act: 'walk', hold: 'leash' }, deliver: { act: 'walk' }, herd: { act: 'walk', hold: 'crook' }, herdHome: { act: 'walk', hold: 'crook' },
    carrySeedlings: { act: 'walk', hold: 'seedTray' }, carryVeg: { act: 'walk', hold: 'vegCrate' }, carryHarvest: { act: 'walk', hold: 'pumpkinB' },
    lightLamps: { act: 'idle', hold: 'pole' }, chase: { act: 'hop', hold: 'net' }, weed: { act: 'work', hold: 'hoe', bend: 16 }, harvestVeg: { act: 'work', hold: 'basket', bend: 14 }
  });
  LIFE[0].holds.carry = 'breadBasket';            // the baker's dawn round: a basket of fresh loaves
  /** 14 more inhabitants (31 in all). Never all outside at once: each follows its own context rule (life-plus.js). */
  LIFE.push(
    { id: 'veg', role: 'gardener', region: 'village', min: 1, at: [44, 1262], door: [34, 1348], home: 'h-v0', d: -.3, look: { skin: 2, top: TOPS[2], hat: 'brim', hatC: K.ochre, id: 'r-wave' } },
    { id: 'dogw', role: 'dogwalker', region: 'village', min: 2, at: [190, 1282], door: [74, 1372], home: 'h-v1', stroll: [50, -12, 18], pet: true, umb: K.teal, look: { skin: 4, top: TOPS[6], hat: 'cap', hatC: K.tealS } },
    { id: 'milk', role: 'milkman', region: 'village', min: 1, at: [240, 1304], door: [212, 1406], home: 'h-v5', flip: true, look: { skin: 1, top: TOPS[4], hat: 'cap', hatC: '#5B87B5' } },
    { id: 'meadow', role: 'meadow', region: 'village', min: 2, at: [190, 1076], door: [318, 1328], home: 'h-v2', d: -.5, look: { kid: true, skin: 1, top: TOPS[2], bun: true, dress: true } },
    { id: 'sled', role: 'sledder', region: 'village', min: 2, at: [206, 1068], special: 'sled' },
    { id: 'shep', role: 'shepherd', region: 'fields', min: 2, at: [278, 916], away: [14, 8], flip: true, stroll: [-16, -4, 22], look: { skin: 3, top: TOPS[4], hat: 'brim', hatC: '#6E4F28' } },
    { id: 'carry', role: 'carrier', region: 'fields', min: 2, at: [304, 846], door: [338, 814], stroll: [26, -4, 15], d: -.2, look: { skin: 0, top: TOPS[5], hat: 'cap', hatC: K.coral } },
    { id: 'row', role: 'rower', region: 'river', min: 2, at: [246, 538], special: 'row' },
    { id: 'cyc', role: 'cyclist', region: 'town', min: 2, at: [174, 384], special: 'cyc' },
    { id: 'lamp', role: 'lamplighter', region: 'town', min: 1, at: [190, 318], door: [130, 352], flip: true, look: { skin: 4, top: TOPS[0], hat: 'cap', hatC: K.ink } },
    { id: 'cafe', role: 'cafe', region: 'town', min: 2, at: [258, 302], special: 'cafe' },
    { id: 'care', role: 'caretaker', region: 'town', min: 1, at: [160, 422], door: [130, 352], d: -.8, look: { skin: 2, top: TOPS[6], hat: 'cap', hatC: K.yelS } },
    { id: 'shop', role: 'shopper', region: 'town', min: 2, at: [296, 318], door: [380, 404], umb: K.teal, flip: true, d: -.6, look: { skin: 3, top: TOPS[1], hat: 'kerchief', hatC: K.coral, dress: true } },
    { id: 'sit', role: 'sitter', region: 'town', min: 3, at: [226, 284], door: [130, 352], d: -1.4, look: { skin: 0, top: TOPS[6], hat: 'brim', hatC: K.ink } }
  );
  const LIFE_BY = Object.fromEntries(LIFE.map(s => [s.id, s]));
  /** Spots kept clear of trees so the new scenes read (trees() rejects candidates near these). */
  const PLUS_MARKS = [[44, 1262], [190, 1282], [240, 1304], [190, 1076], [278, 916], [304, 846], [190, 318], [160, 422], [296, 318], [226, 284], [258, 302], [174, 384], [214, 380],
    [334, 1184], [58, 1346], [40, 1310], [284, 1392], [346, 1000], [372, 1046], [140, 574], [110, 590], [84, 324], [206, 258], [258, 332], [296, 288], [356, 822]];
  const PLUS_RECTS = [[6, 1232, 70, 1278], [192, 806, 306, 864], [140, 828, 196, 892], [96, 294, 176, 356], [318, 1092, 400, 1190], [300, 842, 386, 866], [168, 1050, 238, 1090]];
  const plusClear = (x, y) => PLUS_MARKS.every(m => Math.hypot(m[0] - x, m[1] - y) > 24) && !PLUS_RECTS.some(([a, b, c, d]) => x > a - 6 && x < c + 6 && y > b - 4 && y < d + 14);
  /** Quality setting (Design Lab): rich (default) or lite: fewer decorative extras and loops for weaker devices. */
  const DETAIL_KEY = 'pod.design-lab.book-dragon.detail';
  const MOTION_KEY = 'pod.book-dragon.motion';   // 'auto' | 'on' (Rich) | 'calm' — core.js reads 'on'; this file restores 'calm'
  W.detail = (() => { try { return localStorage.getItem(DETAIL_KEY) === 'lite' ? 'lite' : 'rich'; } catch (e) { return 'rich'; } })();
  const rich = () => W.detail !== 'lite';
  Object.assign(IC, {
    leaf: '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14Z"/><path d="M5 19 13 11"/>',
    flower: '<circle cx="12" cy="8.5" r="2"/><path d="M12 6.5c-1-2.6 2-4.2 2.6-1.6M12 6.5c1-2.6-2-4.2-2.6-1.6M14 8.5c2.6-.6 3.4 2.8.6 3M10 8.5c-2.6-.6-3.4 2.8-.6 3M12 10.5V21M12 17c-2.6 0-4.4-1.4-4.4-3.4M12 18.5c2.6 0 4.4-1.4 4.4-3.4"/>'
  });

  const STROLL = new Set(['walkDog', 'herd', 'herdHome', 'carrySeedlings', 'carryVeg', 'carryHarvest']);
  /** A continuous to-and-fro stroll: the outer group travels, the inner one turns round at each end. */
  function plusStroll(slot, r, svg) {
    if (!slot.stroll || r.place !== 'out' || !STROLL.has(r.act)) return svg;
    const [dx, dy, dur] = slot.stroll;
    return `<g class="p-stroll" style="--sx:${dx}px;--sy:${dy}px;--sd:${dur}s;--d:${slot.d || 0}s"><g class="p-face">${svg}</g></g>`;
  }
  const dogOut = () => { const r = W.life.res.dogw; return isVisible(r) && (r.act === 'walkDog' || r.act === 'homeward'); };
  /** Props that belong to a new activity (the dog on its lead, the milk cart, the butterfly being chased…). */
  function plusExtras(slot, r, [x, y]) {
    if (slot.pet && r.act === 'walkDog') return `<g id="r-dog" class="w-react-t">${X.dog(x + 7.4, y + 1, 'walk')}</g>`;
    if (slot.pet && r.act === 'homeward') { const left = homeVec(slot, slot.at)[0] < 0; return `<g id="r-dog" class="w-react-t">${X.dog(x + (left ? -8 : 8), y + 1, 'walk', left)}</g>`; }
    if (r.act === 'deliver') return X.milkCart(x - 14, y);
    if (r.act === 'chase') return X.butterfly(x + 14, y - 19, K.yel, slot.d || 0);
    if (r.act === 'sweep' && slot.id === 'care' && W.wx.season !== 'autumn') return `<ellipse cx="${x + 12}" cy="${y + 1}" rx="4" ry="1" fill="#E6DCC3" opacity=".9"/>`;
    return '';
  }
  const CAT = { window: [337.4, 1389.6, .55, 'sleep', 1394.6], sun: [296, 1346, .8, 'sleep', 1346.5], porch: [296, 1346, .8, 'sit', 1346.5], prowl: [272, 1395, .8, 'prowl', 1399.8] };
  const CAT_AT = { window: [338, 1382], sun: [296, 1338], porch: [296, 1338], prowl: [272, 1386] };
  const orbit = (cx, cy, r, d) => `<g transform="translate(${cx} ${cy})"><g class="a-orbit" style="--d:${d}s">` +
    [0, 1, 2].map(i => `<g transform="rotate(${i * 115}) translate(${r} 0) rotate(90)"><g class="a-swallow" style="--d:${-i * .2}s">${X.swallow(i)}</g></g>`).join('') + `</g></g>`;
  const roostBird = (x, y) => `<path d="M${x - 1.8} ${y}q1.8-2.6 3.6 0Z" fill="${K.ink}"/><path d="M${x - .6} ${y}q.6-.9 1.2 0Z" fill="#fff"/><path d="M${x + 1.6} ${y - .6}l1.4.8" stroke="${K.ink}" stroke-width=".5"/>`;
  /** A stork gliding home to the nest at dusk (spring–autumn). */
  const nestReturn = () => `<g class="a-land"><g transform="translate(${NEST[0] + 2} ${NEST[1] - 40})"><path d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/>` +
    `<path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="${K.coral}" stroke-width="1" fill="none"/><path d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="${K.ink}"/></g></g>`;

  /** New inhabitants with their own rig (sled, bicycle, rowing boat, café table) and the new animals. */
  function plusLife(R, push) {
    const L = W.life, A = L.amb, res = L.res, c = L.ctx, st = id => (R[id] ? R[id].stage : 0), sn = snowy(), s = W.wx.season;
    if (isVisible(res.sled)) {
      const [x, y] = LIFE_BY.sled.at, g = res.sled.gear;
      push(y, `<g class="p-sledrun">${X.sled(x, y, folk(x - 2, y - 4, { kid: true, skin: 2, top: TOPS[0], sit: true, act: 'idle', gear: g }))}</g>` +
        folk(x + 16, y - 6, { kid: true, skin: 4, top: TOPS[1], act: 'wave', gear: g, flip: true, d: -.4 }), 'village', 2);
    }
    if (isVisible(res.cyc)) { const [x, y] = LIFE_BY.cyc.at; push(y, `<g class="p-lane" style="--lx:58px;--ld:15s"><g class="p-face"><g transform="translate(${x} ${y})">${X.cyclist({ skin: SKINS[1], top: TOPS[3], hat: K.coral })}</g></g></g>`, 'town', 2); }
    if (isVisible(res.row)) { const [x, y] = LIFE_BY.row.at; push(y, `<g class="p-lane is-slow" style="--lx:42px;--ld:34s"><g class="p-face"><g transform="translate(${x} ${y})">${X.rowboat(SKINS[3], TOPS[5])}</g></g></g>`, 'river', 2); }
    if (st('town') >= 2 && !sn && !c.wet && (A.cafeOpen || isVisible(res.cafe))) {
      const [x, y] = LIFE_BY.cafe.at, g = res.cafe.gear, on = isVisible(res.cafe);
      const guests = on ? folk(x - 8, y + 2, { skin: 1, top: TOPS[3], sit: true, act: 'talk', gear: g, d: -.3 }) + folk(x + 9, y + 2, { skin: 4, top: TOPS[1], sit: true, act: 'talk', flip: true, bun: true, gear: g, d: -1.2 }) : '';
      push(y + 2, X.cafeTable(x, y, guests), 'town', 2);
    }
    // Animals: each one's presence follows the same context as the people (night, storm, snow, season).
    if (A.cat) { const [x, y, k, pose, z] = CAT[A.cat]; push(z, `<g id="r-cat" class="w-react-t"><g transform="translate(${x} ${y}) scale(${k})">${X.cat(0, 0, pose)}</g></g>`, 'village', 1); }
    if (!dogOut() && A.kennelDog) push(1186, `<g id="r-dog" class="w-react-t">${sn || c.wet || c.cold ? `<circle cx="334.4" cy="1181.6" r="1.9" fill="${X.F.fur}"/><circle cx="335.2" cy="1181.2" r=".4" fill="${K.ink}"/><ellipse cx="336.2" cy="1182" rx=".9" ry=".7" fill="${X.F.fur}"/>` : X.dog(345, 1188, 'lie', true)}</g>`, 'village', 1);
    if (A.rabbits && st('fields') >= 1) push(1004, `<g id="r-rabbit" class="w-react-t">${X.rabbit(340, 998, 0)}${X.rabbit(355, 1004, -1.3, true)}</g>`, 'fields', 1);
    if (A.cows && st('fields') >= 2) push(852, `<g id="r-cow" class="w-react-t">${X.cow(228, 846, 0)}${X.cow(266, 852, -2.2, true)}${s === 'spring' ? X.cow(286, 842, -1, false, true) : ''}</g>`, 'fields', 2);
    if (A.lambs) push(924, X.lamb(240, 922, -.4) + X.lamb(258, 918, -1.6, true), 'fields', 2);
    if (A.chicks) push(1388, X.chick(266, 1384, 0) + X.chick(259, 1387, -.7) + X.chick(272, 1387, -1.4), 'village', 2);
    if (A.sparrows === 'roof') push(1338.5, `<g id="r-birds" class="w-react-t">${X.sparrow(314, 1304.4, 0)}${X.sparrow(323, 1303.6, -1.1, true)}</g>`, 'village', 1);
    if (A.sparrows === 'feeder') push(1395.5, `<g id="r-birds" class="w-react-t">${X.sparrow(280.6, 1379, 0)}${X.sparrow(288, 1379, -.9, true)}${X.sparrow(276, 1395, -1.8)}</g>`, 'village', 1);
    if (A.swallows === 'roost') push(1356.5, roostBird(354, 1332) + roostBird(360, 1331.6) + roostBird(366, 1332), 'village', 1);
    if (A.pigeons && st('town') >= 1) push(294, X.pigeon(292, 286, 0) + X.pigeon(302, 291, -1.2, true) + X.pigeon(286, 294, -2), 'town', 1);
    if (A.squirrel) push(1046, X.squirrel(372, 1046) + `<circle cx="378" cy="1046" r=".9" fill="#8E6634"/>`, 'village', 1);
    if (A.fishJump && st('river') >= 1) push(522, `<g id="r-fish" class="w-react-t">${X.fish(160, 512, -2)}${X.fish(270, 506, -5.5)}${X.fish(296, 522, 0)}</g>`, 'river', 1);
    if (A.dragonflies && st('river') >= 1 && rich()) push(556, X.dragonfly(112, 548, 0) + X.dragonfly(254, 556, -2.3) + X.dragonfly(318, 552, -4.1), 'river', 1);
    if (A.moths && rich()) push(1312, LAMPS.slice(5).map(([x, y], i) => X.moth(x + 1, y - 7, -i * .9) + X.moth(x - 2, y - 4, -i * .9 - 1.6)).join(''), 'village', 1);
    if (A.rooster) push(1238.5, X.rooster(66, 1234), 'village', 1);
    if (A.nestReturn && A.storkNest !== false) push(1300, nestReturn(), 'village', 1);
  }

  /** Flower bed by the lane: tulips in spring, mixed blooms in summer, asters in autumn, straw mulch or snow in winter. */
  function flowerBed(x, y) {
    const A = W.life.amb, sn = snowy(), s = W.wx.season;
    let f = `<ellipse cx="${x}" cy="${y}" rx="17" ry="5" fill="${X.F.soilS}"/><ellipse cx="${x}" cy="${y - .8}" rx="16" ry="4.4" fill="${sn ? '#FBFBF8' : X.F.soil}"/>`;
    const pts = [[-11, 0], [-6, -2], [-1, 1], [4, -1.6], [9, .6], [13, -1], [-8.6, 2], [1.6, 2.4], [7, 2.4]];
    if (!sn && A.tulips) f += pts.map(([dx, dy], i) => X.tulip(x + dx, y + dy + 1, X.FLOWERS[[0, 4, 1, 3][i % 4]])).join('');
    else if (!sn && s === 'summer') f += pts.map(([dx, dy], i) => X.bloom(x + dx, y + dy, X.FLOWERS[i % 5], .8)).join('');
    else if (!sn && s === 'autumn') f += pts.map(([dx, dy], i) => X.bloom(x + dx, y + dy, i % 2 ? ['#9C8CC9', '#7D6EAD'] : ['#E5BD5C', '#C99A3A'], .7)).join('');
    else if (!sn) f += pts.slice(0, 6).map(([dx, dy]) => `<path d="M${x + dx - 1.6} ${y + dy}h3.2" stroke="${X.F.straw}" stroke-width="1.1" stroke-linecap="round"/>`).join('');
    if (!sn && (A.tulips || s === 'summer')) f += `<g class="p-flyaway">${X.butterfly(x + 2, y - 6, K.yel, 0)}</g>`;   // flies off when the bed is tapped
    return f;
  }
  const drips = (x, y) => `<g class="p-drip">${[-8, -1, 6].map((dx, i) => `<rect x="${x + dx}" y="${y + 7.6}" width=".6" height="1.8" rx=".3" fill="#9DB6C4" style="--d:${-i * .33}s"/>`).join('')}</g>`;

  /* ================================================================== Phase 4.3 — winter storytelling
   * Ordinary winter: snow-dusted wildlife (hares, a fox, robins at the feeder). Festive winter (preview: Lab →
   * festive, or ?festive=on; auto = 1 Dec – 6 Jan): two decorated trees, fairy lights on three houses and the
   * market, wreaths on two doors, a few presents, and Santa hats on just one hare and one robin. */
  const festive = () => !!W.wx && W.wx.season === 'winter' && (W.festive === 'on' || (W.festive === 'auto' && (() => { const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); })()));
  const XMAS = [[252, 1374, 1.5], [108, 298, 1.2]];
  const FAIRY_C = ['#FFD86B', '#FF9E5E', '#FFF1B8', '#E86A55'];
  /** Bulb positions of every festive light string (also used by the night glow layer). */
  function festivePts() {
    const sag = (x0, x1, y, dip, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [rd(x0 + (x1 - x0) * t), rd(y + dip * Math.abs(Math.sin(Math.PI * 2 * t)))]; });
    const eaves = [V_HOUSES[0], V_HOUSES[2], V_HOUSES[3]].map(([x, y]) => sag(x - 13, x + 13, y + 10 - 12 + 2.6, 1.8, 8));
    const trees = XMAS.map(([x, y, k]) => [[-6.5, -7, 6.5, -5], [-5, -13.5, 5, -12], [-3.4, -19.5, 3, -18.6]].map(([a, b, c, d2]) => sag(x + a * k, x + c * k, y + b * k, 1.2 * k, 4)));
    return { eaves, trees, market: sag(334, 388, 268, 2.2, 12) };
  }
  const bulbs = pts => pts.map(([x, y], i) => `<circle class="w-fairy${i % 3 ? '' : ' is-tw'}" cx="${x}" cy="${y}" r="1.25" fill="${FAIRY_C[i % 4]}" style="--d:${(-(i * .53) % 3).toFixed(2)}s"/>`).join('');
  const wire = pts => `<path d="M${pts.map(p => p.join(' ')).join('L')}" stroke="#3B4A3C" stroke-width=".35" fill="none" opacity=".7"/>`;
  const santaHat = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-2 0Q-.4 -4.8 3 -3.4 1.6 -1.8 2.1 0Z" fill="#D8433A"/><path d="M-.6 -1.6Q.6 -3.6 2.4 -3.3" stroke="#B5332C" stroke-width=".5" fill="none"/><rect x="-2.5" y="-.7" width="5" height="1.4" rx=".7" fill="#FBFBF8"/><circle cx="3.1" cy="-3.4" r=".8" fill="#FBFBF8"/></g>`;
  function xmasTree(x, y, k, pts) {
    const T = (by, w, h) => { const L = rd(x - w * k), Rr = rd(x + w * k), B = rd(y + by * k), Tp = rd(y + (by - h) * k);
      return `<path d="M${L} ${B}L${x} ${Tp}L${Rr} ${B}Z" fill="#2B654B"/><path d="M${L} ${B}L${x} ${Tp}L${rd(x - w * .12 * k)} ${B}Z" fill="#3D825D"/>` +
        `<path d="M${rd(x - w * .45 * k)} ${rd(y + (by - h * .5) * k)}L${x} ${Tp}L${rd(x + w * .45 * k)} ${rd(y + (by - h * .5) * k)}Q${x} ${rd(y + (by - h * .38) * k)} ${rd(x - w * .45 * k)} ${rd(y + (by - h * .5) * k)}Z" fill="#FCFCFA"/>`; };
    const balls = [[-4.6, -5.6, '#D8433A'], [3.6, -8.4, '#FFC83D'], [-2.4, -11.2, '#2A8C86'], [3, -14, '#D8433A'], [-1.6, -17.4, '#FFC83D'], [5.4, -4.6, '#2A8C86']]
      .map(([dx, dy, c]) => `<circle cx="${rd(x + dx * k)}" cy="${rd(y + dy * k)}" r="${rd(1.05 * k)}" fill="${c}"/><circle cx="${rd(x + dx * k - .35)}" cy="${rd(y + dy * k - .35)}" r="${rd(.32 * k)}" fill="#fff" opacity=".8"/>`).join('');
    const gifts = [[-7, '#D8433A', '#FFC83D'], [-3.2, '#2A8C86', '#FBF8F3'], [5.6, '#FFC83D', '#D8433A']]
      .map(([dx, c, rb], i) => { const gw = (i === 1 ? 3.4 : 2.8) * k, gx = rd(x + dx * k); return `<rect x="${gx}" y="${rd(y - gw + .6)}" width="${rd(gw)}" height="${rd(gw)}" rx=".4" fill="${c}"/><path d="M${rd(gx + gw / 2)} ${rd(y - gw + .6)}v${rd(gw)}M${gx} ${rd(y - gw / 2 + .6)}h${rd(gw)}" stroke="${rb}" stroke-width=".6"/>`; }).join('');
    return `<g class="w-xmas"><ellipse cx="${rd(x + 2)}" cy="${rd(y + .8)}" rx="${rd(11 * k)}" ry="${rd(2.4 * k)}" fill="#1E2A3B" opacity=".14"/><ellipse cx="${x}" cy="${rd(y + .4)}" rx="${rd(9 * k)}" ry="${rd(2 * k)}" fill="#FCFCFA"/>` +
      `<rect x="${rd(x - 1.3 * k)}" y="${rd(y - 3 * k)}" width="${rd(2.6 * k)}" height="${rd(3 * k)}" fill="#7A5030"/>` + T(-2.4, 9.4, 10) + T(-8.6, 7.4, 9.4) + T(-14.4, 5.4, 8.6) +
      pts.map(wire).join('') + balls + pts.map(bulbs).join('') +
      `<path class="w-xstar" d="M${x} ${rd(y - 25.6 * k)}l${rd(1 * k)} ${rd(2 * k)} ${rd(2.2 * k)}.3-${rd(1.6 * k)} ${rd(1.5 * k)}.4 ${rd(2.2 * k)}-${rd(2 * k)}-${rd(1 * k)}-${rd(2 * k)} ${rd(1 * k)}.4-${rd(2.2 * k)}-${rd(1.6 * k)}-${rd(1.5 * k)} ${rd(2.2 * k)}-.3Z" fill="#FFD86B" stroke="#E2A72A" stroke-width=".4"/>` + gifts + `</g>`;
  }
  const wreath = (x, y) => `<g class="w-wreath"><circle cx="${x}" cy="${y}" r="2.1" fill="none" stroke="#2B654B" stroke-width="1.7"/><circle cx="${x}" cy="${y}" r="2.1" fill="none" stroke="#4C9468" stroke-width=".7" stroke-dasharray=".9 1.1"/>` +
    `<circle cx="${rd(x - 1.4)}" cy="${rd(y - 1.2)}" r=".4" fill="#D8433A"/><circle cx="${rd(x + 1.6)}" cy="${rd(y - .6)}" r=".4" fill="#D8433A"/><path d="M${rd(x - 1.4)} ${rd(y + 2.4)}l1.4-1 1.4 1-.5 1.4-.9-.8-.9.8Z" fill="#D8433A"/></g>`;
  function hare(x, y, o = {}) {
    const f = o.flip ? -1 : 1;
    return `<g class="w-hare" style="--d:${o.d || 0}s"><g transform="translate(${x} ${y}) scale(${f} 1)"><ellipse cx=".4" cy=".5" rx="4" ry=".9" fill="#1E2A3B" opacity=".12"/>` +
      `<ellipse cx="-.5" cy="-2" rx="3.1" ry="2.3" fill="#C9BFB0"/><ellipse cx="-.9" cy="-2.5" rx="2.5" ry="1.7" fill="#E4DDD2"/><circle cx="-3.4" cy="-2.4" r="1" fill="#FFFFFF"/>` +
      `<g class="w-ears"><ellipse cx="1.7" cy="-6.5" rx=".55" ry="2" fill="#E4DDD2" transform="rotate(-14 1.7 -6.5)"/><ellipse cx="2.8" cy="-6.3" rx=".55" ry="1.9" fill="#C9BFB0" transform="rotate(12 2.8 -6.3)"/></g>` +
      `<circle cx="2.3" cy="-3.7" r="1.65" fill="#E4DDD2"/><circle cx="3" cy="-3.9" r=".32" fill="#1E2A3B"/><circle cx="3.85" cy="-3.3" r=".34" fill="#D99A9A"/>` +
      (o.hat ? santaHat(2.2, -5.1, .62) : '') + `</g></g>`;
  }
  const fox = (x, y) => `<g class="w-fox"><g transform="translate(${x} ${y})"><ellipse cx="0" cy=".5" rx="5" ry="1" fill="#1E2A3B" opacity=".12"/>` +
    `<g class="w-foxtail"><path d="M-1.2 -.6q-6 1.2-6.6-3.6 2.8 1.6 5.4-.8Z" fill="#C9672F"/><circle cx="-7.2" cy="-3.6" r="1.1" fill="#FBF8F3"/></g>` +
    `<path d="M-2.2 0q-.4-4.8 1.6-6.4 2.8-.6 3.2 1.6l.6 4.8Z" fill="#D9783E"/><path d="M.6 -1q.4-3.2 1.6-4.4.9 1.7.4 4.4Z" fill="#F6EFE6"/>` +
    `<path d="M-.6 -6.4l.9-3.3 1.5 1.9 1.4-1.9.8 3.3q1.7 1.2 2.5 1.5-1.9 1.5-3.8 1.3-2.9 0-3.3-2.8Z" fill="#D9783E"/><path d="M2.6 -5.2q1.6.6 3.5.9-1.6 1.2-3.5.8Z" fill="#F6EFE6"/>` +
    `<circle cx="1.9" cy="-6.6" r=".35" fill="#1E2A3B"/><circle cx="6.1" cy="-4.4" r=".45" fill="#1E2A3B"/><path d="M-.2 -9.2l.5 1.4.9-.7Z" fill="#3A2416"/>` +
    // Opus: a knitted teal-and-gold scarf with a trailing end.
    `<path d="M-1.3 -4.3q2.4 1.4 4.6.2l.3 1.5q-2.5 1.2-5.2-.2Z" fill="#127370"/><path d="M-.4 -3.6l-1.2 3.4 1.5.3 1-3.2Z" fill="#127370"/><path d="M-.2 -3.9h1M1.6 -3.6h1M-1.1 -1.6l1 .2" stroke="#FFC83D" stroke-width=".5"/></g></g>`;
  const robin = (x, y, o = {}) => `<g class="w-robin" style="--d:${o.d || 0}s"><g transform="translate(${x} ${y}) scale(${o.flip ? -1 : 1} 1)"><ellipse cx="0" cy=".4" rx="2" ry=".5" fill="#1E2A3B" opacity=".12"/>` +
    `<path d="M-2.6 -1.6l-1.4-.6 1.2 1.2Z" fill="#6B4E38"/><ellipse cx="-.3" cy="-1.8" rx="2" ry="1.6" fill="#7A5B43"/><ellipse cx=".6" cy="-1.5" rx="1.1" ry="1.1" fill="#D9583F"/><circle cx="1.2" cy="-3" r="1.05" fill="#7A5B43"/>` +
    `<circle cx="1.5" cy="-3.2" r=".22" fill="#1E2A3B"/><path d="M2.2 -3l.9.2-.9.3Z" fill="#E2A72A"/><path d="M-.4 -.4v.8M.4 -.4v.8" stroke="#6B4E38" stroke-width=".3"/>` +
    (o.hat ? santaHat(1.1, -3.7, .42) : '') + `</g></g>`;
  /** Winter vignettes for plusStatic's depth-sorted list. */
  /** Opus winter set dressing: snow-forest edges that frame the open land (deliberate rows, partly cut by the map
   *  edge, skipping fields, hives and houses), soft snowbanks with frost-lavender shadow, and a snowman. */
  const PINE_EDGES = [[8, 815, 895, 0, 1], [8, 945, 1065, 0, 1], [8, 1235, 1290, 0, 1], [392, 676, 1080, 1, 0], [392, 1150, 1225, 1, 0]];
  const DRIFTS = [[52, 1036, 26], [210, 930, 18], [372, 1092, 22], [132, 1238, 20], [246, 1006, 14], [86, 790, 16]];
  const drift = (x, y, w) => `<ellipse cx="${rd(x + w * .12)}" cy="${rd(y + .6)}" rx="${rd(w * 1.05)}" ry="${rd(w * .16)}" fill="#AEB8E6" opacity=".5"/>` +
    `<path d="M${rd(x - w)} ${y}C${rd(x - w * .6)} ${rd(y - w * .34)} ${rd(x - w * .1)} ${rd(y - w * .42)} ${rd(x + w * .25)} ${rd(y - w * .3)}C${rd(x + w * .6)} ${rd(y - w * .2)} ${rd(x + w * .85)} ${rd(y - w * .1)} ${rd(x + w)} ${y}Z" fill="#FDFEFF"/>` +
    `<path d="M${rd(x + w * .1)} ${rd(y - w * .3)}C${rd(x + w * .5)} ${rd(y - w * .2)} ${rd(x + w * .8)} ${rd(y - w * .1)} ${rd(x + w)} ${y}H${rd(x + w * .2)}Z" fill="#DCE2F6"/>`;
  function storySnowman(x, y) {
    const hat = festive() ? santaHat(x + .4, y - 17.6, 1.25) : `<rect x="${rd(x - 3)}" y="${rd(y - 21.4)}" width="6" height="4.6" rx=".6" fill="#2A2F3D"/><rect x="${rd(x - 4.4)}" y="${rd(y - 17.2)}" width="8.8" height="1.3" rx=".6" fill="#2A2F3D"/><rect x="${rd(x - 3)}" y="${rd(y - 18.4)}" width="6" height="1" fill="#C8573F"/>`;
    return `<g class="w-snowman"><ellipse cx="${rd(x + 2.5)}" cy="${rd(y + .6)}" rx="9" ry="2" fill="#AEB8E6" opacity=".55"/>` +
      `<path d="M${rd(x - 4)} ${rd(y - 9)}l-6 -4.4M${rd(x - 8.6)} ${rd(y - 12.6)}l-1.4 -1.6M${rd(x + 4)} ${rd(y - 9.4)}l5.6 -5" stroke="#7A5030" stroke-width=".9" stroke-linecap="round"/>` +
      `<circle cx="${x}" cy="${rd(y - 4.6)}" r="5.6" fill="#FDFEFF"/><path d="M${rd(x + 1)} ${rd(y - 9.6)}a5.6 5.6 0 0 1 0 10.4 5.6 5.6 0 0 0 0-10.4Z" fill="#D3DAF2"/>` +
      `<circle cx="${x}" cy="${rd(y - 12.4)}" r="4.2" fill="#FDFEFF"/><circle cx="${rd(x + 1.6)}" cy="${rd(y - 12)}" r="3" fill="#D3DAF2" opacity=".6"/>` +
      `<circle cx="${x}" cy="${rd(y - 18.2)}" r="3.2" fill="#FDFEFF"/>` +
      `<circle cx="${rd(x - 1.1)}" cy="${rd(y - 18.8)}" r=".45" fill="#1E2A3B"/><circle cx="${rd(x + 1.2)}" cy="${rd(y - 18.8)}" r=".45" fill="#1E2A3B"/><path d="M${x} ${rd(y - 17.9)}l3.4 .8-3.4.6Z" fill="#EE8A3A"/>` +
      `<circle cx="${x}" cy="${rd(y - 13)}" r=".5" fill="#1E2A3B"/><circle cx="${x}" cy="${rd(y - 11)}" r=".5" fill="#1E2A3B"/>` +
      `<path d="M${rd(x - 3.4)} ${rd(y - 15.6)}q3.4 1.6 6.8 0l.2 1.5q-3.6 1.6-7.2 0Z" fill="#127370"/><path d="M${rd(x + 1.6)} ${rd(y - 14.6)}l1 4.2 1.4-.3-.6-4.2Z" fill="#127370"/><path d="M${rd(x - 2)} ${rd(y - 15)}h1M${rd(x + .6)} ${rd(y - 15)}h1" stroke="#FFC83D" stroke-width=".55"/>` +
      hat + `</g>`;
  }
  /** Opus winter light: modelled snow instead of a flat white sheet — frost-lavender pools where forest edges and
   *  banks shade the ground, warm sunlit crests in the open, and a scatter of tiny glints that twinkle (static when
   *  calm or reduced motion, hidden in Lite). Drawn on the ground, under everything that stands up. */
  function snowLight() {
    const pool = (cx, cy, rx, ry, o = 1) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#w-snsh)" opacity="${o}"/>`;
    const sun = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#w-snsun)"/>`;
    const glints = P.scatter(77, 30, MW, MH - 700, (x, y) => P.distPoly(x, y + 660, ROUTE) > 26, 34).map((p, i) =>
      `<path class="w-glint" style="--d:${-(i * 1.37 % 5).toFixed(2)}s" d="M${rd(p.x)} ${rd(p.y + 657.6)}l.55 1.85 1.85.55-1.85.55-.55 1.85-.55-1.85-1.85-.55 1.85-.55Z" fill="#FFFFFF" stroke="#9DB0E6" stroke-width=".35"/>`).join('');
    return `<defs><radialGradient id="w-snsh"><stop offset="0" stop-color="#AEB9E8" stop-opacity=".72"/><stop offset=".6" stop-color="#BFC9EE" stop-opacity=".34"/><stop offset="1" stop-color="#C9D1F1" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="w-snsun"><stop offset="0" stop-color="#FFF6E0" stop-opacity=".95"/><stop offset=".55" stop-color="#FFF9EC" stop-opacity=".5"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>` +
      // Shade pools only where something casts it (the forest edges); open land gets soft sunlit crests, never stripes.
      pool(0, 858, 74, 84) + pool(0, 1008, 70, 96) + pool(0, 1262, 60, 52) + pool(400, 878, 78, 236) + pool(400, 1188, 60, 74) +
      sun(214, 792, 120, 70) + sun(150, 1150, 104, 70) + sun(262, 1332, 96, 56) + sun(236, 300, 110, 62) + `<g class="w-glints">${glints}</g>`;
  }
  function winterScene(add, townOpen) {
    let j = 0;
    // Two-deep forest edge: tall pines cut by the map edge, a smaller row stepping in where the land allows.
    PINE_EDGES.forEach(([x, y0, y1, right, front]) => {
      const dir = right ? -1 : 1;
      for (let y = y0; y <= y1; y += 16, j++) {
        const bx = x + dir * ((j % 3) * 5 - 8), by = y + (j % 3) * 2;
        add(by, X.conifer(bx, by, rd(1.5 + ((j * 7) % 5) * .13), j));
        if (front && j % 2 === 0) { const fy = by + 8; add(fy, X.conifer(x + dir * (17 + (j % 4) * 2.5), fy, rd(.95 + ((j * 3) % 4) * .1), j + 41)); }
      }
    });
    DRIFTS.forEach(([x, y, w]) => add(y - 2, drift(x, y, w)));
    add(1040, storySnowman(354, 1038), 'fields');
    add(1014, hare(332, 1008, { d: -1.2, hat: festive() }) + hare(346, 1014, { flip: true, d: -4.6 }), 'fields');
    add(824, fox(58, 822), 'fields');
    add(1397, robin(274, 1395, { d: -.8 }) + robin(294, 1396, { flip: true, d: -2.9, hat: festive() }));
    if (!festive()) return;
    const F = festivePts();
    XMAS.forEach(([x, y, k], i) => { if (!i || townOpen) add(y + .6, xmasTree(x, y, k, F.trees[i])); });
    F.eaves.forEach((pts, i) => { const [hx, hy] = [V_HOUSES[0], V_HOUSES[2], V_HOUSES[3]][i]; add(hy + 10.3, wire(pts) + bulbs(pts)); });
    if (!townOpen) return;
    add(296, wire(F.market) + bulbs(F.market));
    [T_HOUSES[1], T_HOUSES[4]].forEach(([x, y]) => add(y + 10.3, wreath(x, y + 10 - 8.4)));
  }
  /** Night glow for the festive bulbs (drawn in the lights layer, above the night tint). */
  function festiveGlow() {
    if (!festive()) return '';
    const F = festivePts(), town = W.R && W.R.town.st !== 'locked', all = [...F.eaves.flat(), ...F.trees[0].flat(), ...(town ? [...F.trees[1].flat(), ...F.market] : [])];
    return `<g class="w-festglow">${all.filter((_, i) => i % 2 === 0).map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${FAIRY_C[i % 4]}" opacity=".34"/><circle cx="${x}" cy="${y}" r="1.4" fill="#FFF6D8"/>`).join('')}` +
      XMAS.filter((_, i) => !i || town).map(([x, y, k]) => `<circle cx="${x}" cy="${rd(y - 24.6 * k)}" r="${rd(5 * k)}" fill="#FFD86B" opacity=".35"/>`).join('') + `</g>`;
  }

  /** Static scenery with identity (farmstead, barn, town hall, shop signs, fences, garden…), depth-sorted with the rest. */
  function plusStatic(R) {
    const A = W.life.amb, c = W.life.ctx, s = W.wx.season, sn = snowy(), lit = W.life.lit, it = [];
    const open = id => R[id].st !== 'locked', st = id => R[id].stage;
    const add = (y, svg, reg) => { if (svg) it.push([y, reg ? `<g class="w-vig" data-region="${reg}">${svg}</g>` : svg]); };
    const isLit = id => (lit.has(id) ? ' class="is-lit"' : '');
    // Village: a farmstead with a porch (tornác), laundry, kennel, pumpkins; the veg garden, woodpile, flower bed, feeder, dry-stone wall.
    add(1128, `<g id="h-farm"${isLit('h-farm')}>${bld(366, 1128, { roof: [K.terra, K.terraS], chimney: true, smoke: A.houseSmoke, boxes: true })}` +
      `${X.houseExtras(366, 1128, { rs: K.terraS, shutters: A.shutters, opening: W.shutOpening, shc: K.tealL, porch: true })}</g>`);
    if (A.laundry) add(1160, X.laundry(324, 354, 1160), 'village');
    add(1184, X.kennel(334, 1184));
    if (A.pumpkins) add(1173, X.pumpkin(384, 1164) + X.pumpkin(376, 1170, .8) + X.pumpkin(391, 1173, .7));
    if (A.apples) add(1138, X.appleBasket(346, 1138));
    add(1238, X.wattle(10, 1238, 66, 1238)); add(1274, X.wattle(10, 1274, 66, 1274));
    add(1346, X.woodpile(58, 1346, s === 'winter' || sn));
    add(1312, `<g id="r-bloom" class="w-react-t">${flowerBed(40, 1310)}</g>`);
    add(1392, X.feeder(284, 1392));
    add(1399.5, X.stoneWall(236, 1399, 296));
    if (A.bakeryOpen) add(1283, X.breadBasket(363, 1283));
    if (sn) winterScene(add, open('town'));
    // Fields: pasture fence, barn with a hay loft, bales, grain sacks at the mill, sunflowers (summer), sheaves (autumn).
    add(814, X.rails(198, 814, 302, 814)); add(861, X.rails(198, 861, 302, 861));
    add(872, X.barn(166, 872, open('fields')));
    add(890, X.hayBale(148, 882) + X.hayBale(158, 890));
    add(826, X.sack(356, 820, 0) + X.sack(363, 826, 1));
    if (A.sunflowers) add(863, Array.from({ length: 9 }, (_, i) => X.sunflower(rd(308 + i * 8.6), 860 + (i % 2) * 2, i)).join(''), 'fields');
    if (s === 'autumn' && !sn) add(950, X.wheatSheaf(356, 936) + X.wheatSheaf(368, 944) + X.wheatSheaf(344, 950));
    // River: a small pier with a net frame, reeds and cattails along both banks, stepping stones by the bridge.
    add(574, X.pier(140, 574)); add(590, X.netFrame(110, 590));
    add(576, [[14, 574], [124, 568], [262, 576], [392, 562], [30, 472], [160, 474], [334, 490], [372, 472]].map(([x, y], i) => X.cattail(x, y, i)).join(''), 'river');
    add(575, X.stones(176, 572) + X.stones(228, 575));
    // Town: the town hall (Városháza / Primăria), a notice board, hanging shop signs, planters, a bench, a low wall.
    add(352, `<g id="h-hall"${isLit('h-hall')}>${X.townHall(130, 352, open('town'))}</g>`);
    add(324, X.noticeBoard(84, 324));
    if (open('town')) T_HOUSES.forEach(([x, y, , awn], k) => {
      if (!awn) return;
      const yt = y + 10 - (14 + (k % 2) * 3);
      add(y + 10.2, X.shopSign(x + 12, yt + 1, X.ICON[['cup', 'book', 'key'][[0, 3, 5].indexOf(k)]]) + (c.wet ? drips(x, y) : ''));
    });
    add(258, X.planter(206, 258, A)); add(332, X.planter(258, 332, A));
    if (st('town') >= 3) add(286, X.benchArt(226, 286));
    add(450, X.stoneWall(98, 450, 150));
    // Foreground framing: seasonal bushes hugging the map edges.
    if (rich()) [['l', -2, 1180], ['r', 402, 1000], ['l', -2, 776], ['r', 402, 664], ['r', 404, 1384]].forEach(([sd, x, y]) => add(y + 22, X.edgeBush(x, y, sd)));
    return it;
  }

  /** Ground-level additions (under everything that stands): far hills, footpaths, garden beds, meadows, micro-events. */
  function plusGround(R) {
    const A = W.life.amb, sn = snowy(), st = id => R[id].stage;
    const path = d => `<path d="${d}" fill="none" stroke="#DCCB9E" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#EFE3C2" stroke-width="4.4" stroke-linecap="round" transform="translate(-.6 -.8)"/>`;
    // Far hills behind the camp: season-coloured silhouettes whose bases fade into the ground (no straight lower edge).
    const hc = groundC('camp', 1), hills = `<defs><linearGradient id="w-hillg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hc}"/><stop offset=".5" stop-color="${hc}" stop-opacity=".6"/><stop offset="1" stop-color="${hc}" stop-opacity="0"/></linearGradient></defs>` +
      `<g class="p-far"><path d="M0 46C40 20 80 18 120 32S200 8 250 24 340 14 400 30V104H0Z" fill="url(#w-hillg)" opacity=".5"/><path d="M0 60C50 40 100 44 150 52S240 34 300 46 370 42 400 50V122H0Z" fill="url(#w-hillg)" opacity=".7"/></g>`;
    let s = hills + path('M351 1275C334 1262 306 1236 278 1206') + path('M201 1324Q197 1290 186 1252') + path('M364 1132Q330 1136 292 1140') + path('M66 1276Q80 1296 100 1300') +
      (R.town.st !== 'locked' ? path('M130 354Q148 320 166 288') : '');
    // Farmyard and sheep pasture as soft organic patches in the season's own tones (no summer-green or rectangle in snow).
    s += `<ellipse cx="350" cy="1150" rx="46" ry="26" fill="${groundC('village', 1)}" opacity=".3"/>` +
      `<path d="M204 822C222 806 276 804 296 816S306 854 284 860 214 866 202 850 194 830 204 822Z" fill="${sn ? '#F7F9FE' : '#DDE7AE'}" opacity="${sn ? .9 : .8}"/>` + X.vegGarden(12, 1242, 54, 28, A.veg, A);
    if (rich() && !sn) s += X.meadow(176, 1054, 58, 26, 41, A) + X.meadow(312, 734, 46, 20, 43, A) + X.meadow(214, 588, 38, 16, 42, A);
    if (sn) s += `<ellipse cx="206" cy="1066" rx="38" ry="12" fill="#FBFBF8"/><ellipse cx="200" cy="1062" rx="26" ry="7" fill="#fff"/>`;   // sledging slope
    if (A.footprints) s += footprints();
    if (rich() && W.wx.season === 'autumn' && !sn) s += trees().filter((_, i) => i % 3 === 1).slice(0, 18).map((p, i) =>
      `<ellipse cx="${rd(p.x - 5 + (i % 3) * 4)}" cy="${rd(p.y + 2 + (i % 2))}" rx="1.4" ry=".8" class="${i % 2 ? 'tB' : 'tC'}"/><ellipse cx="${rd(p.x + 6)}" cy="${rd(p.y + 1)}" rx="1.2" ry=".7" class="tD"/>`).join('');
    if (rich() && A.dew) s += [[186, 1064], [214, 1070], [326, 744], [340, 748], [60, 1296], [28, 1290], [240, 1112], [150, 1180], [300, 960], [90, 880], [228, 596]].map(([x, y], i) =>
      `<g class="p-dew" style="--d:${(-i * .43).toFixed(2)}s"><path d="M${x} ${y - 1.8}l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5Z" fill="#fff"/></g>`).join('');
    if (rich() && !sn) s += [[150, 1220], [250, 1150], [88, 1120], [330, 1012], [40, 960], [250, 700], [36, 640], [300, 420], [70, 260], [380, 1220], [130, 1020], [220, 990]].map(([x, y], i) =>
      `<g class="p-grass" style="--d:${(-i * .61).toFixed(2)}s"><path d="M${x} ${y}q-1-4-2.6-6M${x} ${y}q.4-4.6.2-7M${x} ${y}q1.6-3.6 3.2-5" stroke="${K.leafS}" stroke-opacity=".55" stroke-width=".9" fill="none" stroke-linecap="round"/></g>`).join('');
    return s;
  }
  function footprints() {
    const trail = (x0, y0, x1, y1) => {
      const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 5), a = Math.atan2(y1 - y0, x1 - x0), px = -Math.sin(a), py = Math.cos(a);
      let s = '';
      for (let i = 0; i < n; i++) { const t = i / n, o = i % 2 ? 1.3 : -1.3; s += `<ellipse cx="${rd(x0 + (x1 - x0) * t + px * o)}" cy="${rd(y0 + (y1 - y0) * t + py * o)}" rx="1.1" ry=".7" fill="#C3CED6"/>`; }
      return s;
    };
    return trail(60, 1354, 190, 1334) + trail(351, 1276, 296, 1300) + trail(66, 1278, 100, 1302) + trail(166, 424, 214, 404);
  }
  /** Over the river surface: lilies (summer) and rain rings (wet weather). */
  function plusRiver(R) {
    const A = W.life.amb;
    let s = '';
    if (A.lilies && R.river.st !== 'locked') s += X.lily(140, 542, true) + X.lily(156, 536) + X.lily(60, 546, true) + X.lily(72, 541);
    if (A.riverRain) s += [[60, 500], [130, 522], [252, 494], [292, 540], [352, 488], [110, 490], [24, 530]].map(([x, y], i) =>
      `<ellipse class="w-ripple" cx="${x}" cy="${y}" rx="4" ry="1.6" fill="none" stroke="#fff" stroke-width=".7" style="--d:${-i * .45}s"/>`).join('');
    return s;
  }
  /** Ground-fog wisps [x, y, rx, ry, angle]: staggered across the map, each only part of its width. */
  const FOG_WISPS = [[70, 1330, 96, 30, -4], [300, 1240, 110, 28, 3], [150, 1120, 100, 32, -2], [340, 1012, 90, 26, 5], [70, 930, 112, 30, -6], [260, 820, 104, 28, 2],
    [110, 700, 96, 26, -3], [330, 620, 100, 30, 4], [60, 402, 104, 28, -5], [290, 300, 112, 30, 3], [140, 156, 100, 26, -2]];
  /** Above everything: swallows wheeling over the village and fields; drifting ground-fog wisps on foggy mornings. */
  function plusTop(R) {
    const A = W.life.amb, c = W.life.ctx;
    let s = '';
    if (W.wx.condition === 'rain' || W.wx.condition === 'storm') s += roofDrips(R.town.st !== 'locked');
    if (A.swallows === 'fly' && rich()) s +=`<g class="w-vig" data-region="village">${orbit(214, 1176, 24, 0)}</g>` + (R.fields.st !== 'locked' ? `<g class="w-vig" data-region="fields">${orbit(126, 716, 30, -4)}</g>` : '');
    // Ground fog (Opus): separate soft wisps lying in hollows at staggered places and angles, drifting slowly; never a
    // full-width band and never aligned with a region border.
    if (c.foggy) s += `<defs><radialGradient id="p-fogw"><stop offset="0" stop-color="#F6F3EC" stop-opacity=".58"/><stop offset=".6" stop-color="#F6F3EC" stop-opacity=".24"/><stop offset="1" stop-color="#F6F3EC" stop-opacity="0"/></radialGradient></defs><g class="p-fogwisps">` +
      FOG_WISPS.map(([x, y, rx, ry, a], i) => `<ellipse class="p-fogwisp" style="--d:${(-i * 2.7).toFixed(1)}s;--dx:${i % 2 ? 9 : -9}px" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="url(#p-fogw)"/>`).join('') + `</g>`;
    return s;
  }
  /** The camp (behind the future-region fog): evergreens, log seats, a canoe and backpacks. */
  const campPlus = () => [[168, 64], [158, 112], [304, 84], [318, 44], [146, 30], [322, 128], [186, 156], [126, 80]].map(([x, y], i) => X.conifer(x, y, .9 + (i % 3) * .15, i)).join('') +
    X.logSeat(204, 124) + X.logSeat(236, 126) + X.canoe(296, 152) + X.backpack(184, 98) + X.backpack(191, 100);

  const isVisible = r => !!r && (r.place === 'out' || r.place === 'shelter');
  /** Where an inhabitant stands for a given result (no pathfinding: fixed spots and a midpoint home). */
  function lifePos(slot, r) {
    if (r.place === 'shelter') return slot.shelter || slot.at;
    if (r.act === 'homeward') {
      const [dx, dy] = homeVec(slot, slot.at);
      return [rd(slot.at[0] + dx * .45), rd(slot.at[1] + dy * .45)];
    }
    return slot.at;
  }
  /** Vector from a spot to the door; long walks are shortened to a few steps and a fade. */
  function homeVec(slot, from) {
    if (!slot.door) return slot.away || [8, 10];
    const dx = slot.door[0] - from[0], dy = slot.door[1] - from[1], len = Math.hypot(dx, dy);
    return len > 72 ? [rd(dx / len * 18), rd(dy / len * 18)] : [rd(dx), rd(dy)];
  }
  function lifeFolk(slot, r, pos) {
    const pz = POSE[r.act] || { act: 'idle' }, hk = (slot.holds && slot.holds[r.act]) || pz.hold;
    const facing = r.act === 'homeward' || r.act === 'errand' ? homeVec(slot, slot.at)[0] < 0 : slot.flip;
    const hold = slot.role === 'builder' && r.act === 'carry' ? HOLD.plank : HOLD[hk] || '';
    return folk(pos[0], pos[1], Object.assign({}, slot.look, { act: pz.act, hold, bend: pz.bend, sit: pz.sit, gear: r.gear, flip: facing, d: slot.d || 0, umb: slot.umb, extra: pz.prop }));
  }
  /** Scene objects that belong to an activity (ball, leaf pile, puddle splash, picnic blanket, bench). */
  const leafPile = (x, y) => `<g class="l-pile"><ellipse cx="${x + 1}" cy="${y + .6}" rx="8" ry="1.8" fill="${K.ink}" opacity=".1"/><path d="M${x - 7} ${y}q3-5 7-5.4 4 .4 7 5.4Z" fill="#D98B3E"/><path d="M${x} ${y - 5.4}q4 .4 7 5.4h-4q-1-3.6-3-5.4Z" fill="#B8692F"/>` +
    `<circle cx="${x - 3}" cy="${y - 2.4}" r="1" fill="${K.yel}"/><circle cx="${x + 2.6}" cy="${y - 3.4}" r=".9" fill="${K.coral}"/></g>`;
  const snowman = (x, y) => `<g class="l-snowman"><ellipse cx="${x + 2}" cy="${y + .6}" rx="7" ry="1.6" fill="${K.ink}" opacity=".12"/><circle cx="${x}" cy="${y - 4.4}" r="4.8" fill="#FBFBF8"/><path d="M${x + 1.4} ${y - 9}a4.8 4.8 0 0 1 0 9.2 6 6 0 0 0 0-9.2Z" fill="#D9E2E6"/>` +
    `<circle cx="${x}" cy="${y - 11.6}" r="3.3" fill="#FBFBF8"/><path d="M${x + 1} ${y - 14.6}a3.3 3.3 0 0 1 0 6 4 4 0 0 0 0-6Z" fill="#D9E2E6"/><path d="M${x + 1} ${y - 11.4}l3.4 .8-3.4.6Z" fill="${K.coral}"/>` +
    `<circle cx="${x - .4}" cy="${y - 12.4}" r=".5" fill="${K.ink}"/><circle cx="${x + 1.6}" cy="${y - 12.6}" r=".5" fill="${K.ink}"/><path d="M${x - 3.2} ${y - 14.4}h6.4l-.6-1.2h-5.2Z" fill="${K.ink}"/><path d="M${x - 2.2} ${y - 15.6}v-2.6h4.4v2.6Z" fill="${K.ink}"/>` +
    `<path d="M${x - 2.6} ${y - 8.8}h5.2v1.4h-5.2Z" fill="${K.coral}"/><path d="M${x - 4.6} ${y - 6}l-3.4-2.4M${x + 4.6} ${y - 6}l3.4-2.6" stroke="${K.woodS}" stroke-width=".7" stroke-linecap="round"/></g>`;
  const splash = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="2.2" fill="#9DB6C4" opacity=".8"/><ellipse class="w-ripple" cx="${x}" cy="${y}" rx="5" ry="1.6" fill="none" stroke="#fff" stroke-width=".7"/>`;
  /** The elder's bench, by the doorstep of their house (clear of the bakery's surprise button). */
  const BENCH = [374, 1366];
  const bench = () => `<rect x="${BENCH[0] - 9}" y="${BENCH[1]}" width="18" height="2.4" rx="1" fill="${K.wood}"/><path d="M${BENCH[0] - 7} ${BENCH[1] + 2.4}v4M${BENCH[0] + 7} ${BENCH[1] + 2.4}v4" stroke="${K.woodS}" stroke-width="1.4"/>`;
  function picnicArt(r) {
    const [x, y] = LIFE.find(s => s.id === 'picnic').at;
    return `<g class="l-picnic"><path d="M${x - 14} ${y - 3}h28l4 7h-36Z" fill="${K.cream}"/>` + [0, 2, 4].map(i => `<path d="M${x - 14 + i * 5.6 + (i ? .8 : 0)} ${y - 3}h2.8l1.4 7h-3Z" fill="${K.coral}" opacity=".85"/>`).join('') +
      `<path d="M${x + 4} ${y - 1}h6l-1 3.6h-4Z" fill="${K.wood}"/><circle cx="${x + 6}" cy="${y - 1.6}" r="1.2" fill="${K.coral}"/><circle cx="${x + 8.2}" cy="${y - 1.4}" r="1.1" fill="#6FA36A"/>` +
      folk(x - 8, y + 2, { skin: 2, top: TOPS[1], sit: true, act: 'talk', gear: r.gear, d: -.2 }) + folk(x + 14, y + 2, { skin: 4, top: TOPS[6], sit: true, act: 'talk', flip: true, bun: true, gear: r.gear, d: -1.1 }) + `</g>`;
  }
  function activityExtras(slot, r) {
    const [x, y] = lifePos(slot, r);
    const pe = plusExtras(slot, r, [x, y]); if (pe) return pe;
    if (r.act === 'puddle') return splash(x + 2, y + 1);
    if (r.act === 'leaves' && slot.id === 'kidA') return leafPile(204, 1350);
    if (r.act === 'sweep') return leafPile(x + 13, y + 2);
    if (r.act === 'splash') return `<circle class="w-ripple" cx="${x - 4}" cy="${y - 1}" r="3" fill="none" stroke="#fff" stroke-width=".7"/>`;
    return '';
  }
  /** Animated walk in or out of a door, or a short shift between two spots. Skipped when motion is reduced. */
  const moveWrap = (cls, [dx, dy], svg) => `<g class="l-move ${cls}" style="--dx:${dx}px;--dy:${dy}px">${svg}</g>`;
  /**
   * Build depth-sorted items for every inhabitant (plus the animals and scene objects whose presence the
   * simulation decides). Returns [[groundY, svg], ...].
   */
  function lifeItems(R) {
    const L = W.life, A = L.amb, prev = W.lifePrev, red = reduced(), items = [], groups = {};
    const st = id => (R[id] ? R[id].stage : 0);
    const arrivingFor = (reg, min) => !red && (W.fresh.grown.includes(reg) || W.fresh.opened.includes(reg)) && st(reg) === min;
    const push = (y, svg, reg, min, group, cls = '') => {
      if (!svg) return;
      if (group) { (groups[group] = groups[group] || { y, reg, min, svg: '' }).svg += svg; groups[group].y = Math.max(groups[group].y, y); return; }
      items.push([y, `<g class="w-vig${arrivingFor(reg, min) ? ' is-arriving' : ''}${cls ? ' ' + cls : ''}" data-region="${reg}">${svg}</g>`]);
    };
    W.lanterns = [];
    LIFE.forEach(slot => {
      if (slot.special) return;
      const r = L.res[slot.id], p = prev && prev[slot.id];
      let svg = '', y = 0, mv = null, shown = null, at = null;
      if (isVisible(r)) {
        const pos = lifePos(slot, r);
        svg = plusStroll(slot, r, lifeFolk(slot, r, pos) + activityExtras(slot, r)); y = pos[1]; shown = r; at = pos;
        if (!red && p && p.place === 'in') mv = ['is-coming-out', homeVec(slot, pos)];
        else if (!red && isVisible(p)) {
          const pp = lifePos(slot, p);
          if (pp[0] !== pos[0] || pp[1] !== pos[1]) mv = ['is-shifting', [rd(pp[0] - pos[0]), rd(pp[1] - pos[1])]];
        }
      } else if (!red && isVisible(p) && (r.place === 'in' || r.place === 'absent')) {
        // Was outside a moment ago: walk to the door (or a few steps away) and fade.
        const pos = lifePos(slot, p);
        svg = lifeFolk(slot, p, pos); y = pos[1]; shown = p; at = pos; mv = ['is-going-in', homeVec(slot, pos)];
      }
      if (mv) svg = moveWrap(mv[0], mv[1], svg);
      // A carried lantern also lights the light layer (above the night tint) and moves with its walker.
      if (shown && shown.act === 'homeward') W.lanterns.push({ x: rd(at[0] + (homeVec(slot, slot.at)[0] < 0 ? -3.4 : 3.4)), y: rd(at[1] - 2.4), mv });
      push(y, svg, slot.region, slot.min, slot.group);
    });
    // Kids: the ball only while both are playing ball; the group stays tappable.
    const kA = L.res.kidA, kB = L.res.kidB;
    if (groups.kids) {
      const ball = kA.act === 'ball' && kB.act === 'ball' ? `<g class="w-ball"><circle cx="204" cy="1346" r="2.4" fill="${K.coral}"/><path d="M201.8 1346h4.4" stroke="#fff" stroke-width=".8"/></g>` : '';
      groups.kids.svg = `<g class="w-react-t" id="r-kids">${groups.kids.svg}${ball}</g>`;
    }
    Object.values(groups).forEach(g => items.push([g.y, `<g class="w-vig${arrivingFor(g.reg, g.min) ? ' is-arriving' : ''}" data-region="${g.reg}">${g.svg}</g>`]));
    // Special inhabitants and scene objects.
    if (isVisible(L.res.picnic)) push(1008, picnicArt(L.res.picnic), 'fields', 2);
    if (st('village') >= 3) push(BENCH[1], bench(), 'village', 3);
    if (A.snowman && st('village') >= 2) push(1378, snowman(204, 1378), 'village', 2);
    if (A.leafPiles && st('village') >= 1 && L.res.garden.act !== 'sweep') push(1372, leafPile(30, 1372), 'village', 1);
    if (A.seedlings && st('village') >= 1) push(1370, [0, 1, 2, 3].map(i => `<path d="M${6 + i * 6} 1372v-3m0 0q-1.6-1.4-2.4-.4m2.4.4q1.6-1.6 2.4-.6" stroke="${K.leafS}" stroke-width=".8" fill="none" stroke-linecap="round"/>`).join(''), 'village', 1);
    // Animals: their presence follows the same context (night, storm, snow, season).
    if (A.hens) push(1374, hen(262, 1366, 0) + hen(276, 1374, -.8, true) + hen(254, 1378, -1.6), 'village', 2);
    if (A.sheep) push(912, sheep(220, 896, 0) + sheep(248, 906, -1.2, true) + sheep(230, 914, -2.4), 'fields', 2);
    if (A.wader) push(548, `<g class="w-wade">${stork(44, 548, 'a-fish')}</g>`, 'river', 2);
    // Nocturnal life: an owl on the gate, a hedgehog in the yard, bats round the clock tower.
    if (A.owl) push(GATE[1] - 37, owl(GATE[0], GATE[1] - 37), 'village', 1);
    if (A.hedgehog && st('village') >= 2) push(1376, hedgehog(258, 1376), 'village', 2);
    if (A.bats && st('town') >= 1) push(TOWER[1] - 50, bats(TOWER[0] + 14, TOWER[1] - 56), 'town', 1);
    plusLife(R, push);
    return items;
  }
  const owl = (x, y) => `<g class="l-owl"><path d="M${x - 3.4} ${y}q-.4-7 3.4-7.6 3.8.6 3.4 7.6Z" fill="#8E6634"/><path d="M${x} ${y - 7.6}q3.8.6 3.4 7.6h-2.2q.6-5-1.2-7.6Z" fill="#6E4F28"/>` +
    `<path d="M${x - 3} ${y - 7.4}l.6-2 1.2 1.6M${x + 3} ${y - 7.4}l-.6-2-1.2 1.6" fill="#6E4F28"/><g class="l-owl-eyes"><circle cx="${x - 1.4}" cy="${y - 5.4}" r="1.3" fill="${K.yel}"/><circle cx="${x + 1.4}" cy="${y - 5.4}" r="1.3" fill="${K.yel}"/>` +
    `<circle cx="${x - 1.3}" cy="${y - 5.3}" r=".55" fill="${K.ink}"/><circle cx="${x + 1.5}" cy="${y - 5.3}" r=".55" fill="${K.ink}"/></g><path d="M${x - .5} ${y - 4.2}h1l-.5 1Z" fill="${K.ochre}"/></g>`;
  const hedgehog = (x, y) => `<g class="l-hog"><ellipse cx="${x + .6}" cy="${y + .3}" rx="5" ry="1.1" fill="${K.ink}" opacity=".14"/><path d="M${x - 4.6} ${y}q.4-5 4.6-5 3.8 0 4.4 3.4l1.8 1.2-1.8.4Z" fill="#7A5A3A"/>` +
    `<path d="M${x - 4.6} ${y}q.6-3.4 3-4.4M${x - 2.4} ${y - 4.4}l-.6-1.4M${x} ${y - 5}v-1.4M${x + 2.4} ${y - 4.4}l.6-1.4" stroke="#5A3F27" stroke-width=".7" fill="none"/><circle cx="${x + 6.6}" cy="${y - .4}" r=".5" fill="${K.ink}"/><circle cx="${x + 4.4}" cy="${y - 1.8}" r=".4" fill="${K.ink}"/></g>`;
  const bats = (x, y) => `<g class="l-bats">${[[0, 0, 0], [12, 6, -.4], [-6, 12, -.9]].map(([dx, dy, d]) => `<g class="l-bat" style="--d:${d}s"><path d="M${x + dx - 4} ${y + dy}q2-2 4 0 2-2 4 0-2 .2-4 1.4-2-1.2-4-1.4Z" fill="${K.ink}"/></g>`).join('')}</g>`;

  /** Lights in homes whose occupants are indoors when it is dark, wet, foggy or wintry. */
  function litHomes() {
    const L = W.life, c = L.ctx, dim = c.phase !== 'day' || c.wet || c.foggy || c.season === 'winter', lit = new Set();
    if (!dim) return lit;
    LIFE.forEach(s => { if (s.home && L.res[s.id].place === 'in') lit.add(s.home); });
    if (L.amb.bakeryOpen) lit.add('b-bakery');
    lit.add('h-farm'); if (W.R.town.st !== 'locked') lit.add('h-hall');
    return lit;
  }

  /** One pass per render: context → every inhabitant → ambient life. Pure apart from remembering the last result. */
  function simulate() {
    const w = W.wx, stages = {};
    REGIONS.forEach(r => { stages[r.id] = W.R[r.id].stage; });
    const ctx = PODLIFE.context({ phase: timeNow(), season: w.season, condition: w.condition, tempC: w.tempC, windKmh: w.windKmh, stages, bridgeDone: W.bridge.built >= PLANKS });
    const res = {};
    LIFE.forEach(s => { res[s.id] = PODLIFE.resolve(s, ctx); });
    W.lifePrev = W.life ? W.life.res : null;
    W.life = { ctx, res, amb: PODLIFE.ambient(ctx), podi: PODLIFE.podi(ctx) };
    if (W.life.podi === 'idle') W.life.podi = { autumn: 'leaf', spring: 'bloom' }[ctx.season] || 'idle';   // Plus: seasonal reactions
    W.life.lit = litHomes();
  }

  /** Tappable reactions (Living Picture-Book): small, optional delights; they never block learning. */
  const REACT = [
    { id: 'mill', at: [MILL[0], MILL[1] - 22], reg: 'fields', min: 1 },
    { id: 'bell', at: [TOWER[0], TOWER[1] - 22], reg: 'town', min: 1 },
    { id: 'stork', at: [NEST[0], NEST[1] - 34], reg: 'village', min: 1 },
    { id: 'ducks', at: [96, 518], reg: 'river', min: 1 },
    { id: 'kids', at: [204, 1344], reg: 'village', min: 2 },
    // Plus (Phase 4.1): each only while its subject is present; no XP, achievements or progression.
    { id: 'dog', reg: 'village', min: 1, at: () => (dogOut() ? [228, 1268] : [340, 1176]), when: () => dogOut() || W.life.amb.kennelDog },
    { id: 'cat', reg: 'village', min: 1, at: () => CAT_AT[W.life.amb.cat], when: () => !!W.life.amb.cat },
    { id: 'birds', reg: 'village', min: 1, at: () => (W.life.amb.sparrows === 'feeder' ? [284, 1374] : [318, 1296]), when: () => !!W.life.amb.sparrows },
    { id: 'cow', reg: 'fields', min: 2, at: [246, 836], when: () => W.life.amb.cows },
    { id: 'rabbit', reg: 'fields', min: 1, at: [348, 994], when: () => W.life.amb.rabbits },
    { id: 'fish', reg: 'river', min: 1, at: [266, 498], when: () => W.life.amb.fishJump },
    { id: 'bloom', reg: 'village', min: 1, at: [40, 1302], when: () => !snowy() && (W.life.amb.tulips || W.wx.season === 'summer') },
    { id: 'lamp', reg: 'town', min: 1, at: [224, 412], when: () => W.life.ctx.phase === 'dusk' || W.life.ctx.phase === 'night' },
    { id: 'wave', reg: 'village', min: 1, at: [44, 1248], when: () => isVisible(W.life.res.veg) }
  ];
  const reactAt = r => (typeof r.at === 'function' ? r.at() : r.at);

  function mapArt() {
    const R = W.R, cur = P.currentIdx(), b = W.bridge, townOpen = R.town.st !== 'locked', riverOpen = R.river.st !== 'locked';
    const full = P.smooth(ROUTE), done = P.smooth(ROUTE.slice(0, RIDX[cur] + 1));
    const band = (y0, y1, c, wave = 0) => `<path d="M0 ${y1}V${y0 + 6}C80 ${y0 - wave} 160 ${y0 + wave} 240 ${y0 + 2}S360 ${y0 - wave} 400 ${y0 + 4}V${y1}Z" fill="${c}"/>`;
    const SN = snowy(), SEA = W.wx.season;
    // Tufts: grass in the green seasons; in snow, soft drifts with a lavender shadow and the odd exposed tuft.
    const tufts = (y0, y1, c, seed) => P.scatter(seed, 26, MW, y1 - y0, (x, y) => P.distPoly(x, y + y0, ROUTE) > 22, 30)
      .map((p, i) => SN ? `<path d="M${rd(p.x - 6)} ${rd(p.y + y0 + 1)}q3-3.6 6.5-3 2.4-1.6 5.5 3Z" fill="${c}"/><path d="M${rd(p.x - 5.4)} ${rd(p.y + y0 + .4)}q3-3.4 6.2-2.8 2-1.2 4.6 2.6Z" fill="#FFFFFF"/>` +
          (i % 5 === 0 ? `<path d="M${p.x + 2} ${rd(p.y + y0 - 1)}q.6-2.6 1.6-3.4M${p.x + 3} ${rd(p.y + y0 - 1)}q1-2 2.2-2.4" stroke="#9AA77A" stroke-width=".8" fill="none" stroke-linecap="round"/>` : '')
        : `<path d="M${p.x - 3} ${rd(p.y + y0)}q1.6-4 3-5 .6 2.6 0 5 1.4-3.6 3-4-.6 3-1 4Z" fill="${c}"/>`).join('');
    const field = ([x, y, w, h, r, c], i) => {
      const wheat = i % 2 === 0, FC = SN ? ['#FAFBFE', '#E3E9F8', '#F7F9FD', '#DEE5F6'] : SEA === 'spring' ? ['#BEE384', '#90C65A', '#DCC69A', '#B49565'] : SEA === 'autumn' ? ['#F3BD52', '#D08A2C', '#DDB878', '#B5894A'] : SEA === 'winter' ? ['#E0D3A4', '#C2B07A', '#C9CFA2', '#A9B27E'] : ['#F5CF5E', '#DCA53A', '#A8CF66', '#86B44B'];
      const lit = wheat ? FC[0] : FC[2], sh = wheat ? FC[1] : FC[3];
      // Opus winter: a field under snow is a shallow hollow (no raised card) with wind-carved furrow ridges, stubble
      // poking through every other ridge and a half-buried split-rail fence along its near edge.
      if (SN) {
        let f = `<rect x="${x - 2}" y="${y - 1}" width="${w + 4}" height="${h + 3}" rx="24" fill="#D9E0F4"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="21" fill="#F6F8FE"/>`;
        const seg = rd((w - 24) / 4);
        for (let k = 15, n = 0; k < h - 14; k += 13, n++) {
          const d = `M${x + 12} ${y + k}q${rd(seg / 2)} -3 ${seg} 0t${seg} 0t${seg} 0t${seg} 0`;
          f += `<path d="${d}" stroke="#D3DAF2" stroke-width="3.4" fill="none" stroke-linecap="round" transform="translate(${n % 2 ? 3 : -3} 1.3)"/>` +
            `<path d="${d}" stroke="#FFFFFF" stroke-width="1.7" fill="none" stroke-linecap="round" transform="translate(${n % 2 ? 3 : -3} -.7)"/>` +
            (n % 2 ? `<path d="${d}" stroke="#A88E60" stroke-width="2.4" stroke-dasharray=".9 7.4" fill="none" transform="translate(4 -1.6)" opacity=".75"/>` : '');
        }
        const fy = y + h - 4;
        let posts = '';
        for (let px = x + 12; px <= x + w - 10; px += 19) posts += `<rect x="${rd(px - 1.1)}" y="${rd(fy - 8)}" width="2.3" height="8.4" rx=".8" fill="#7E5F42"/><path d="M${rd(px - 1.5)} ${rd(fy - 8.3)}h3.1" stroke="#FDFEFF" stroke-width="1.7" stroke-linecap="round"/>`;
        f += `<path d="M${x + 12} ${rd(fy - 4.8)}H${x + w - 10}" stroke="#94734F" stroke-width="1.3"/><path d="M${x + 12} ${rd(fy - 5.7)}H${x + w - 10}" stroke="#FDFEFF" stroke-width="1.1" stroke-linecap="round"/>` + posts +
          `<path d="M${x + 4} ${fy + 1}q${rd(w * .25)} -5 ${rd(w * .5)} -2.4t${rd(w * .5 - 8)} -.6V${fy + 4}H${x + 4}Z" fill="#FFFFFF"/><path d="M${x + 8} ${fy + 3.6}H${x + w - 6}" stroke="#D3DAF2" stroke-width="1.6" stroke-linecap="round"/>`;
        return `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})">${f}</g>`;
      }
      let rows = '';
      for (let k = 10; k < h - 4; k += 12) rows += `<rect x="${x + 6}" y="${y + k}" width="${w - 12}" height="${SN ? 3 : 4.4}" rx="2.2" fill="${SN ? '#E3E9F8' : sh}"/>` +
        (SN && (k / 12 | 0) % 2 ? `<path d="M${x + 12} ${y + k + 1}h${w - 24}" stroke="#B7A27A" stroke-width=".9" stroke-dasharray="1.2 4.6" stroke-linecap="round"/>` : '') +
        (SEA === 'spring' && !SN && !wheat ? `<path d="M${x + 10} ${y + k + 2.2}h${w - 20}" stroke="#8FC064" stroke-width="1.4" stroke-dasharray="1.6 3.4" stroke-linecap="round"/>` : '');
      return `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="16" fill="${SN ? '#D3DBF3' : sh}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${lit}"/>${rows}</g>`;
    };
    // Ground (Opus): ONE continuous painted field instead of a band per region. Its colour drifts along a single vertical
    // gradient whose stops sit at region centres (each transition spans the whole distance between two centres), and
    // large, softly rotated mottling patches in the local shade and a warm light break it up like a hand-painted wash.
    // No region rectangles, no wavy borders, no seams in any season, light or weather.
    const GSTOP = [[0, 'camp'], [100, 'camp'], [320, 'town'], [550, 'river'], [850, 'fields'], [1220, 'village'], [1400, 'village']];
    const mott = P.scatter(91, 30, MW, MH, () => true, 110).map((p, i) => {
      const lt = i % 3 === 0, a = (i * 29) % 40 - 20;
      return `<ellipse cx="${p.x}" cy="${p.y}" rx="${72 + (i * 37) % 64}" ry="${34 + (i * 23) % 30}" fill="url(#w-mot-${lt ? 'l' : regionAt(p.y).id})" transform="rotate(${a} ${p.x} ${p.y})"/>`;
    }).join('');
    let s = `<defs><linearGradient id="w-ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${MH}">${GSTOP.map(([y, id]) => `<stop offset="${rd(y / MH)}" stop-color="${groundC(id, 0)}"/>`).join('')}</linearGradient>` +
      REGIONS.map(r => `<radialGradient id="w-mot-${r.id}"><stop offset="0" stop-color="${groundC(r.id, 1)}" stop-opacity="${SN ? .3 : .26}"/><stop offset=".55" stop-color="${groundC(r.id, 1)}" stop-opacity="${SN ? .14 : .12}"/><stop offset="1" stop-color="${groundC(r.id, 1)}" stop-opacity="0"/></radialGradient>`).join('') +
      `<radialGradient id="w-mot-l"><stop offset="0" stop-color="${SN ? '#FFFFFF' : '#FFFBE6'}" stop-opacity="${SN ? .7 : .34}"/><stop offset="1" stop-color="${SN ? '#FFFFFF' : '#FFFBE6'}" stop-opacity="0"/></radialGradient></defs>` +
      `<rect x="-20" y="-20" width="${MW + 40}" height="${MH + 40}" fill="url(#w-ground)"/>` + mott +
      (SN ? snowLight() : '') +
      tufts(1050, 1390, groundC('village', 1), 31) + tufts(670, 1030, groundC('fields', 1), 32) + tufts(210, 430, groundC('town', 1), 33) +
      tufts(566, 664, groundC('river', 1), 34) + tufts(14, 204, groundC('camp', 1), 35) +
      (SN ? `<ellipse cx="320" cy="282" rx="74" ry="42" fill="#CFD8F0"/><ellipse cx="320" cy="279" rx="70" ry="38" fill="#F7F8FC"/>` : `<ellipse cx="320" cy="282" rx="74" ry="42" fill="#D6C196"/><ellipse cx="320" cy="279" rx="70" ry="38" fill="#ECDDB8"/>`) +
      FIELDS.map(field).join('') + plusGround(R);
    // River: shade body, lit band under the north bank, soft bank edges, flowing highlights.
    const WC = SN ? ['#2F7F94', '#4E9FB0', '#C9EBF3'] : SEA === 'spring' ? ['#3A94A0', '#58B8B8', '#B0E6D9'] : SEA === 'autumn' ? ['#3A8590', '#57A4A6', '#A8D8CB'] : SEA === 'winter' ? ['#3A8597', '#5AA5B2', '#BFE3EA'] : [K.waterS, K.water, K.waterL];
    s += `<path d="M0 476C80 448 150 464 200 472S322 496 400 462V558C330 582 262 562 200 558S80 540 0 566Z" fill="${groundC('river', 1)}"/>` +
      `<path d="M0 480C80 452 150 468 200 476S322 500 400 466V552C330 576 262 556 200 552S80 534 0 560Z" fill="${WC[0]}"/>` +
      `<path d="M0 480C80 452 150 468 200 476S322 500 400 466V530C330 552 262 534 200 530S80 514 0 538Z" fill="${WC[1]}"/>` +
      `<path d="M0 486C80 458 150 474 200 482S322 506 400 472" stroke="${WC[2]}" stroke-width="3" fill="none"/>` +
      // Winter: thin shelf ice and snowy lips along both banks; the middle keeps flowing.
      // Winter (Opus): natural shelf ice growing out from both banks — broken into floes, a frost-blue lip on the water
      // side, a few cracks and highlights; the middle of the river keeps flowing dark and cold.
      (SN ? (() => {
        const NB = 'M0 480C80 452 150 468 200 476S322 500 400 466', SB = 'M400 552C330 576 262 556 200 552S80 534 0 560';
        const dash = 'stroke-dasharray="64 10 38 16 92 8 54 22 70 12" stroke-linecap="round" fill="none"';
        const shelf = (d, dy) => `<path d="${d}" stroke="#7FB3C8" stroke-width="18" ${dash} transform="translate(0 ${dy * 1.15})" opacity=".55"/>` +
          `<path d="${d}" stroke="#EAF5FB" stroke-width="17" ${dash}/>` +
          `<path d="${d}" stroke="#FFFFFF" stroke-width="2.2" ${dash} transform="translate(0 ${-dy * .35})" opacity=".9"/>` +
          `<path d="${d}" stroke="#A9D2E4" stroke-width="1.1" stroke-dasharray="3 9 1.5 14" fill="none" transform="translate(0 ${dy * .55})"/>`;
        return shelf(NB, 7) + shelf(SB, -7);
      })() : '') +
      [['M-20 504c40-8 70 6 110 0s70-8 110 0 70 6 110 0 60-6 90-2', 7], ['M-30 524c40-6 70 6 110 0s70-8 110 0 70 6 110 0 60-6 90-2', 9.5], ['M-10 542c40-8 70 4 110-2s70-6 110 0 70 6 110 0', 8]]
        .map(([d, sp], i) => `<path class="w-flow" d="${d}" stroke="#fff" stroke-opacity="${SN ? .35 : .6}" stroke-width="2" fill="none" stroke-linecap="round" style="--sp:${SN ? sp * 1.6 : W.wx.condition === 'rain' || W.wx.condition === 'storm' ? sp * .55 : sp}s;--d:${-i * 2}s"/>`).join('') +
      `<g fill="${K.leafS}">${[[24, 470], [36, 466], [118, 470], [300, 486], [348, 474], [70, 560], [90, 556], [292, 566], [360, 548]].map(([x, y]) => `<path d="M${x} ${y}l-2 -8M${x} ${y}l2 -9M${x} ${y}l4 -7" stroke="${K.leafS}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}</g>` +
      (riverOpen && W.life.amb.ducks ? `<g class="w-ducks w-react-t" id="r-ducks">${duck(96, 520, 0)}${W.life.amb.ducklings ? X.duckling(89, 521.6, 0) + X.duckling(85, 522.8, 0) + X.duckling(81, 521.8, 0) : ''}${duck(84, 528, -1.2, K.yelS)}${duck(110, 528, -2.2, K.coral)}</g>` : '');
    // Road: warm two-tone dirt path; progress in teal on top.
    // Winter: soft snowbanks along the road, a packed-snow surface and a trail of small footprints; route stays clear.
    s += (SN ? `<path d="${full}" fill="none" stroke="#C3CDEB" stroke-width="33" stroke-linecap="round" stroke-linejoin="round" transform="translate(1 2)"/>` +
        `<path d="${full}" fill="none" stroke="#FFFFFF" stroke-width="31" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1.6 -2)"/>` +
        `<path d="${full}" fill="none" stroke="#C9CFE6" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${full}" fill="none" stroke="#EADFCB" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -1.4)"/>` +
        `<path d="${full}" fill="none" stroke="#C4B394" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.4 5.6" transform="translate(3.4 -.6)" opacity=".8"/>`
      : `<path d="${full}" fill="none" stroke="#C99F62" stroke-width="23" stroke-linecap="round" stroke-linejoin="round" transform="translate(.8 1.4)" opacity=".55"/>` +
        `<path d="${full}" fill="none" stroke="#D6B47A" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${full}" fill="none" stroke="#F6E4B6" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -1.4)"/>` +
        `<path d="${full}" fill="none" stroke="#FFF6DA" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="18 26" transform="translate(-3.2 -3.4)" opacity=".7"/>`) +
      `<path d="${done}" fill="none" stroke="${K.teal}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      (W.life.ctx.wet ? `<path class="l-wetroad" d="${full}" fill="none" stroke="#FFFFFF" stroke-opacity=".2" stroke-width="3" stroke-linecap="round" stroke-dasharray="14 9" transform="translate(-2 -2.4)"/>` : '') +
      puddles() + plusRiver(R) + bridgeMap(b);
    // Everything that stands up is depth-sorted by its ground line, so near things overlap far things.
    W.shutOpening = !reduced() && W.lastShut === 'closed' && W.life.amb.shutters === 'open'; W.lastShut = W.life.amb.shutters;
    const items = [], A = W.life.amb, lit = W.life.lit, res = W.life.res, litC = id => (lit.has(id) ? ' class="is-lit"' : '');
    V_HOUSES.forEach(([x, y], k) => items.push([y + 10, `<g id="h-v${k}"${litC('h-v' + k)}>${bld(x, y + 10, { roof: roofFor('village', k), chimney: k % 2 === 0, smoke: A.houseSmoke, boxes: k % 3 === 1, w: k === 6 ? 28 : 24 })}` +
      `${X.houseExtras(x, y + 10, { rs: roofFor('village', k)[1], shutters: [0, 2, 4].includes(k) ? A.shutters : null, opening: W.shutOpening, shc: [K.tealL, K.coral, K.ochreS][k % 3], porch: k === 1 || k === 3 })}</g>`]));
    T_HOUSES.forEach(([x, y, , awn], k) => items.push([y + 10, `<g id="h-t${k}"${litC('h-t' + k)}>` + bld(x, y + 10, { smoke: A.houseSmoke, roof: roofFor('town', k, townOpen), wall: townOpen ? [K.wall, K.wallS] : [K.grey, K.greyS], h: 14 + (k % 2) * 3, chimney: townOpen && k % 3 === 2,
      extra: awn ? `<path d="M${x - 11} ${y + 3}h22l-1.4 4h-19.2Z" fill="${townOpen ? K.cream : K.grey}"/>` + (townOpen ? [0, 1, 2].map(i => `<path d="M${x - 11 + i * 7.4} ${y + 3}h3.7l-.4 4h-3.7Z" fill="${k % 2 ? K.teal : K.coral}"/>`).join('') : '') : '' }) + `</g>`]));
    items.push([BAKERY[1] + 10, `<g id="b-bakery" class="w-bump${lit.has('b-bakery') ? ' is-lit' : ''}">${bakery(A.bakeryOpen)}</g>`], [WELL[1] + 4, `<g id="b-well" class="w-bump">${well()}</g>`],
      [MILL[1] + 2, `<g id="r-mill" class="w-react-t">${mill(R.fields.st !== 'locked')}</g>`], [HIVES[1] + 20, `<g id="b-hives" class="w-bump">${hives(A.bees)}</g>`],
      [CROW[1] + 3, `<g id="b-crow" class="w-bump">${crow()}</g>`], [556, `<g id="b-moor"><path d="M337 509Q344 530 346 552" stroke="${K.woodS}" stroke-width=".7" fill="none"/><ellipse cx="348" cy="558" rx="4" ry="1.2" fill="${K.ink}" opacity=".14"/><rect x="344.6" y="546" width="3" height="12" rx="1.2" fill="${K.wood}"/><rect x="346.2" y="546" width="1.4" height="12" fill="${K.woodS}"/></g>`], [BOAT[1] + 2, `<g id="b-boat">${boat(riverOpen && isVisible(res.fisher), res.fisher.gear)}</g>`], [SIGN[1] + 4, `<g id="b-sign" class="w-bump">${sign()}</g>`],
      [TOWER[1] + 2, `<g id="r-bell" class="w-react-t">${tower(townOpen)}</g>`], [FOUNTAIN[1] + 7, `<g id="b-fountain" class="w-bump">${fountain(townOpen)}</g>`],
      [STALLS[1] + 8, `<g id="b-market" class="w-bump">${stalls(townOpen, ['setup', 'sell', 'sellBusy'].includes(res.seller.act), res.seller.act === 'sellBusy', W.wx.season)}</g>`], [GATE[1] + 1, gate()], [NEST[1] + 2, nest(R.village.stage)],
      ...HAY.map(h => [h[1], haystack(h)]), ...POPLARS.map((p, i) => [p[1], poplar(p, i)]), ...LAMPS.map((l, i) => [l[1] + 6, i ? lamp([l[0], l[1] + 6]) : `<g id="r-lamp" class="w-react-t">${lamp([l[0], l[1] + 6])}</g>`]),
      ...trees().map((p, i) => [p.y, treeArt(p, i, R)]), ...plusStatic(R), ...lifeItems(R));
    s += flowers(R) + items.sort((a, b2) => a[0] - b2[0]).map(i => i[1]).join('') + plusTop(R) + camp();
    return s + label(20, 1032, P.t('r_village'), 'start') + label(20, 652, P.t('r_fields'), 'start') + label(346, 632, P.t('r_river')) + label(300, 455, P.t('r_town')) + fog(R);
  }
  const tent = (x, y) => `<path d="M${x - 12} ${y + 8}L${x} ${y - 10}L${x + 12} ${y + 8}Z" fill="${K.yel}"/><path d="M${x} ${y - 10}L${x + 12} ${y + 8}H${x + 3}Z" fill="${K.yelS}"/><path d="M${x - 2} ${y + 8}L${x} ${y}L${x + 2} ${y + 8}Z" fill="${K.ink}" opacity=".5"/>`;
  /** Camp fire: stone ring, crossed logs, three flickering flame tongues, glowing embers and a few rising sparks. */
  function campfire(x, y) {
    const tongue = (dx, h, w, c, d) => `<path class="l-flame" style="--d:${d}s" d="M${x + dx - w} ${y + 2}Q${x + dx - w} ${y - h * .5} ${x + dx} ${y - h}Q${x + dx + w} ${y - h * .5} ${x + dx + w} ${y + 2}Z" fill="${c}"/>`;
    return `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${K.stoneS}" stroke-width="3" stroke-dasharray="4 3"/>` +
      `<path d="M${x - 7} ${y + 4}L${x + 7} ${y - 1}M${x - 7} ${y - 1}L${x + 7} ${y + 4}" stroke="${K.woodS}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<g class="l-embers"><circle cx="${x - 3}" cy="${y + 3}" r="1.3" fill="${K.coral}"/><circle cx="${x + 2.6}" cy="${y + 3.4}" r="1.1" fill="${K.yel}"/><circle cx="${x}" cy="${y + 4}" r="1" fill="${K.coral}"/></g>` +
      tongue(0, 13, 4.4, K.coral, 0) + tongue(-2.4, 9, 3, K.yel, -.3) + tongue(2.6, 8, 2.6, K.yel, -.55) + tongue(0, 6, 1.8, '#FFF3C4', -.15) +
      `<g class="l-sparks">${[[-2, -.2], [1.5, -.9], [3, -1.6], [-1, -2.3]].map(([dx, d]) => `<circle cx="${x + dx}" cy="${y - 8}" r=".7" fill="#FFE7A6" style="--d:${d}s"/>`).join('')}</g>`;
  }
  function camp() {
    return `<circle cx="232" cy="96" r="70" fill="#E4E2CC"/>` + campPlus() + tent(206, 76) + tent(248, 68) + tent(262, 112) +
      campfire(226, 104) +
      `<path d="M284 48v-30" stroke="${K.teal}" stroke-width="3" stroke-linecap="round"/><path class="w-flag" d="M284 18l22 8-22 8Z" fill="${K.yel}"/>`;
  }

  /* ================================================================== animated layers (decorative) */
  const FLIES = [[60, 1250], [250, 1300], [160, 1180], [40, 880], [300, 960], [120, 720], [340, 690], [80, 620], [300, 600], [120, 400], [300, 260], [200, 380]];
  const BFLY = [['village', 30, 1240, '#FFC83D'], ['village', 250, 1340, '#E2725B'], ['fields', 60, 790, '#8E7CC3'], ['fields', 330, 960, '#FBF8F3'], ['town', 330, 300, '#FFC83D'], ['river', 110, 610, '#E2725B']];
  function mapLayers() {
    const R = W.R, open = id => R[id].st === 'now' || R[id].st === 'done';
    /* Atmospheric lighting (Living Picture-Book). Everything here is flat SVG/CSS: radial-gradient glows,
     * transform/opacity loops only, no filters or blur. Lights follow time, season, weather, region
     * (only opened regions are lit), NPC activity (lanterns, lit homes) and progression (bridge glow). */
    const L = W.life, cx0 = L.ctx, A = L.amb, tm = cx0.phase, cond = cx0.condition;
    const switching = !!W.lastPhase && W.lastPhase !== tm && (tm === 'dusk' || tm === 'night') && !reduced();
    W.lastPhase = tm;
    const glowAt = (x, y, r, core = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#w-glow)"/><circle cx="${x}" cy="${y}" r="${core}" fill="#FFE7A6"/>`;
    const win = ([x, y]) => [[x - 6.5, y + 3], [x + 7.4, y + 3]];
    // Windows: each a little different in warmth; some flicker very slowly; at dusk only some are lit yet.
    const wins = [...V_HOUSES.flatMap(win), [BAKERY[0] - 3, BAKERY[1] + 1]].concat(open('town') ? T_HOUSES.flatMap(win) : []).concat(open('fields') ? [[MILL[0], MILL[1] - 13]] : []).concat(win([366, 1118])).concat(open('town') ? [[116, 338], [126, 338], [136, 338], [146, 338]] : []);
    const winG = wins.map(([x, y], i) => `<g class="l-win${i % 3 === 0 ? ' is-late' : ''}${i % 4 === 1 ? ' is-flicker' : ''}" style="--b:${(.62 + ((i * 37) % 38) / 100).toFixed(2)};--i:${i % 14}">${glowAt(x, y, 11)}</g>`).join('');
    // Opus: lamplight spilling from lit homes and street lanterns onto the ground in front of them (warm on blue snow at
    // night), so the night reads cozy rather than uniformly cold. Ground lines match the eaves/drip geometry (+10).
    const homes = V_HOUSES.concat([[366, 1118]], open('town') ? T_HOUSES : []).map(([x, y]) => [x, y + 15]).concat([[BAKERY[0] + 2, BAKERY[1] + 15]]);
    const pools = `<g class="l-pools">` + homes.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${21 + (i % 3) * 3}" ry="7.5" fill="url(#l-pool)"/>`).join('') +
      LAMPS.slice(5).concat(open('town') ? LAMPS.slice(0, 5) : []).map(([x, y]) => `<ellipse cx="${x}" cy="${y + 1.5}" rx="14" ry="5" fill="url(#l-pool)"/>`).join('') + `</g>`;
    // Street lanterns: halo (wider in fog), and a warm reflection on wet ground after dark.
    const wetDark = cx0.wet && tm !== 'day';
    const lampG = LAMPS.slice(5).concat(open('town') ? LAMPS.slice(0, 5) : []).map(([x, y], i) => `<g class="l-lamp" style="--i:${i}"><g class="l-halo">${glowAt(x, y - 4, 15, 2)}</g>` +
      (wetDark ? `<ellipse class="l-refl" cx="${x + 1}" cy="${y + 11}" rx="2.2" ry="6.5" fill="#FFD873"/>` : '') + `</g>`).join('') +
      (open('town') ? `<g class="l-lamp"><g class="l-halo">${glowAt(FOUNTAIN[0], FOUNTAIN[1] + 2, 14)}</g></g>` : '');
    // Lanterns carried home at dusk (positions and moves recorded by lifeItems, so glow and walker stay together).
    const lanterns = (W.lanterns || []).map(l => {
      const g = `<g class="l-lantern"><circle cx="${l.x}" cy="${l.y}" r="9" fill="url(#w-glow)"/><circle cx="${l.x}" cy="${l.y}" r="1.2" fill="#FFF3C4"/></g>`;
      return l.mv ? `<g class="l-move ${l.mv[0]}" style="--dx:${l.mv[1][0]}px;--dy:${l.mv[1][1]}px">${g}</g>` : g;
    }).join('');
    // Moonlight: a shimmering path on the river (and a glint on the fountain) on clear or partly cloudy nights.
    const moonlit = tm === 'night' && ['sunny', 'wind', 'cloudy'].includes(cond);
    const moon = moonlit ? `<g class="l-moon${cond === 'cloudy' ? ' is-dim' : ''}"><ellipse class="l-moonpool" cx="301" cy="520" rx="30" ry="44" fill="url(#l-moonglow)"/>` +
      [[300, 494, 16], [294, 504, 12], [305, 514, 15], [297, 525, 10], [307, 536, 12], [300, 547, 7]]
      .map(([x, y, w], i) => `<ellipse style="--i:${i}" cx="${x}" cy="${y}" rx="${w}" ry="1.7" fill="#F4F7FF"/>`).join('') +
      (open('town') ? `<ellipse style="--i:3" cx="${FOUNTAIN[0] - 3}" cy="${FOUNTAIN[1] - 1.8}" rx="6" ry=".9" fill="#E4ECFF"/>` : '') + `</g>` : '';
    const fire = `<g class="l-fire"><circle cx="226" cy="102" r="30" fill="url(#w-glow)"/></g>`;
    // Fireflies (summer nights only, never in wet, windy or foggy weather): wandering, softly pulsing.
    const FF = [...FLIES, [180, 1240], [96, 1010], [330, 560], [60, 540]];
    const flies = !A.fireflies ? '' : FF.filter(([, y]) => { const r = regionAt(y); return r.future || open(r.id); }).map(([x, y], i) =>
      `<g class="l-ff" style="--d:${(-(i * 1.37) % 9).toFixed(2)}s;--dur:${7 + i % 5}s;--ax:${(i % 2 ? 1 : -1) * (4 + i % 5)}px;--ay:${-3 - (i % 4) * 2}px;--bx:${(i % 3 - 1) * 6}px;--by:${i % 2 ? 2 : -2}px">` +
      `<g class="l-ff-pulse" style="--p:${(2.2 + (i % 4) * .55).toFixed(2)}s"><circle cx="${x}" cy="${y}" r="5.5" fill="url(#l-ffglow)"/><circle cx="${x}" cy="${y}" r=".9" fill="#FBFFD0"/></g></g>`).join('');
    // Progression: a golden bloom where new planks land (visible in daylight too).
    const bursts = W.fresh.planks.map((i, n) => `<circle class="l-burst${i === PLANKS - 1 ? ' is-key' : ''}" style="--d:${(n * .14 + .15).toFixed(2)}s" cx="200" cy="${rd(562 - i * 10.2)}" r="${i === PLANKS - 1 ? 34 : 22}" fill="url(#l-burstglow)"/>`).join('');
    // Night sky over the far (camp) edge of the map: slow twinkles and, on clear nights, rare shooting stars.
    const STARS = [[6, 2], [14, 7], [23, 3], [31, 9], [40, 4], [52, 6], [61, 2], [70, 8], [78, 4], [88, 7], [94, 3], [46, 11], [19, 12], [84, 12]];
    const skyN = moonlit ? `<div class="l-sky${cond === 'cloudy' ? ' is-cloudy' : ''}" aria-hidden="true">` + STARS.slice(0, cond === 'cloudy' ? 5 : 14)
      .map(([x, y], i) => `<i style="left:${x}%;top:${rd(y * .7)}%;--d:${(-i * .73).toFixed(2)}s;--s:${(.7 + (i % 3) * .25).toFixed(2)}"></i>`).join('') +
      (cond !== 'cloudy' ? `<b class="l-shoot" style="--d:-4s;top:1.5%;left:22%"></b><b class="l-shoot" style="--d:-15s;top:5%;left:60%"></b>` : '') + `</div>` : '';
    const defs = `<defs><radialGradient id="w-glow"><stop offset="0" stop-color="#FFD873" stop-opacity=".85"/><stop offset="1" stop-color="#FFD873" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-pool"><stop offset="0" stop-color="#FFC56B" stop-opacity=".62"/><stop offset=".5" stop-color="#FFB257" stop-opacity=".26"/><stop offset="1" stop-color="#FFB257" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-ffglow"><stop offset="0" stop-color="#F1FF9E" stop-opacity=".95"/><stop offset=".4" stop-color="#E4F57E" stop-opacity=".35"/><stop offset="1" stop-color="#E4F57E" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-moonglow"><stop offset="0" stop-color="#EEF3FF" stop-opacity=".5"/><stop offset="1" stop-color="#EEF3FF" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-burstglow"><stop offset="0" stop-color="#FFE7A6" stop-opacity=".95"/><stop offset=".5" stop-color="#FFC83D" stop-opacity=".45"/><stop offset="1" stop-color="#FFC83D" stop-opacity="0"/></radialGradient></defs>`;
    // Butterflies only on sunny spring and summer days.
    const pct = (x, y) => `left:${rd(x / MW * 100)}%;top:${rd(y / MH * 100)}%`;
    const bf = BFLY.filter(b => open(b[0])).slice(0, 5).map(([, x, y, c], i) => `<span class="w-bfly" style="${pct(x, y)};--d:${-i * 2.3}s;--c:${c}"><svg viewBox="0 0 16 12"><path class="w-wing" d="M8 6C4 0 0 1 1 5s5 3 7 1Zm0 0c4-6 8-5 7-1s-5 3-7 1Z" fill="var(--c)"/><path d="M8 3.5v6" stroke="#1E2A3B" stroke-width="1.2" stroke-linecap="round"/></svg></span>`).join('');
    const wx = W.wx, c = wx.condition;
    const nLeaves = c === 'snow' || wx.season === 'winter' ? 0 : c === 'wind' || c === 'storm' ? 9 : wx.season === 'autumn' ? 7 : 3;
    const leaves = trees().filter((_, i) => i % 9 === 2).slice(0, nLeaves).map((p, i) => `<span class="w-leaf" style="${pct(p.x, p.y)};--d:${-i * 1.6}s"><svg viewBox="0 0 10 10"><path d="M1 9C1 4 4 1 9 1 9 6 6 9 1 9Z"/></svg></span>`).join('');
    const nClouds = { sunny: 2, cloudy: 5, rain: 5, storm: 5, snow: 4, wind: 4, fog: 3 }[c] || 3;
    const clouds = [[6, 78, -10], [36, 96, -60], [66, 84, -30], [20, 88, -45], [52, 70, -20]].slice(0, nClouds).map(([top, dur, d]) => `<span class="w-cloud-track" style="top:${top}%;--dur:${dur}s;--d:${d}s"><span class="w-cloud"></span><span class="w-cloud-shadow"></span></span>`).join('');
    const wxLayer = (c === 'rain' || c === 'storm' ? `<div class="w-rainmist"></div>` : '') + (c === 'snow' ? snowFlakes() : '') +
      (c === 'fog' ? `<div class="w-fogbands">${[[-8, 8, 62, 9, 30, -4], [46, 21, 58, 8, 26, -11], [4, 38, 54, 10, 34, -7], [50, 55, 56, 8, 28, -15], [-6, 70, 60, 9, 32, -2], [42, 85, 58, 8, 27, -9]]
        .map(([x, y, w, h, dur, d]) => `<i style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%;--dur:${dur}s;--d:${d}s"></i>`).join('')}</div>` : '') + (c === 'storm' ? `<div class="w-stormglow"></div>` : '') +
      // Opus: wind as short curling storybook gusts at staggered places, not horizontal lines across the map.
      (c === 'wind' || c === 'storm' ? `<div class="w-windlines">${[[12, 8], [27, 52], [41, 18], [58, 60], [72, 6], [86, 44]].map(([y, x], i) =>
        `<i style="top:${y}%;left:${x}%;--d:${(-i * 1.15).toFixed(2)}s"><svg viewBox="0 0 64 16"><path d="M2 10C12 5 22 12 33 8S48 2 53 6Q57 10 52 12Q48 13 48 9" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M14 14C22 12 28 14 34 13" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".7"/></svg></i>`).join('')}</div>` : '');
    // Sky life follows the season: storks and a V of migrants return in spring, a local flock and gliding
    // storks in summer, a long V leaving southwards in autumn, nothing in winter or bad weather.
    const bird = (i, dy) => `<svg style="--i:${i};margin-top:${dy}px" viewBox="0 0 20 8"><path d="M1 6q4-6 9 0 5-6 9 0" stroke="#1E2A3B" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
    const vee = n => Array.from({ length: n }, (_, i) => bird(i, Math.abs(i - (n - 1) / 2) * 4)).join('');
    const glide = `<span class="w-glide" style="top:58%;--d:-14s"><svg viewBox="-14 -12 28 20"><path d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/><path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="#E2725B" stroke-width="1" fill="none"/><path d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="#1E2A3B"/></svg></span>`;
    const sky = A.migrants === 'arrive' ? `<span class="w-flock is-vee" style="top:18%;--d:-6s">${vee(5)}</span>${glide}`
      : A.migrants === 'local' ? `<span class="w-flock" style="top:22%;--d:-6s">${[0, 1, 2].map(i => bird(i, i * 5)).join('')}</span>${glide}`
        : A.migrants === 'leave' ? `<span class="w-flock is-vee is-south" style="top:14%;--d:-10s">${vee(7)}</span>` : '';
    return `<div class="w-snowcover" aria-hidden="true"></div><div class="w-wxtint" aria-hidden="true"></div><div class="w-tint" aria-hidden="true"></div><div class="l-wash" aria-hidden="true"></div>${skyN}` +
      `<svg class="w-lights${switching ? ' is-switching' : ''}" viewBox="0 0 ${MW} ${MH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${defs}${moon}${pools}${winG}${lampG}${fire}${lanterns}${festiveGlow()}<g class="w-flies">${flies}</g></svg>` +
      (bursts ? `<svg class="l-fx" viewBox="0 0 ${MW} ${MH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${bursts}</svg>` : '') +
      `<div class="w-fauna" aria-hidden="true">${clouds}<div class="w-day-only">${A.butterflies ? bf : ''}${sky}</div>${leaves}</div>` +
      `<div class="w-wxfx" aria-hidden="true">${wxLayer}</div>` + (c === 'rain' || c === 'storm' ? rainDrops(c === 'storm') : '');
  }
  /** Rain (Phase 4.2): a few dozen short, thin, individually timed drops spread over the whole map (fixed pseudo-random
   *  layout, so re-renders do not reshuffle them) plus a handful of slightly closer drops. Each drop fades in, falls a
   *  short way and fades out: no full-screen stripe pattern. Sits above the characters, below chests and labels. */
  /** Snowfall (Opus): three depths of seeded flakes — many fine far flakes drifting slowly, a middle layer, a few large
   *  soft near flakes — plus a handful of turning six-armed crystals. Every flake sways along its own wobbling path
   *  with its own timing (no sheet moving in step). Calm / reduced motion hold them still; Lite keeps the far layer. */
  function snowFlakes() {
    let seed = 5;
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    // [layer, count, size, size var, duration, duration var, fall, sway, opacity, opacity var]
    const L = [['f', 100, 2.6, 1.3, 12, 5, 120, 16, .66, .2], ['m', 64, 4, 1.6, 9, 3, 160, 24, .86, .1], ['n', 16, 6.8, 2.6, 6.6, 2, 220, 34, .92, .06]];
    const flakes = L.map(([k, n, s, sv, t, tv, f, w, o, ov]) => Array.from({ length: n }, () =>
      `<i class="sf-${k}" style="left:${(r() * 102 - 1).toFixed(1)}%;top:${(r() * 98 - 6).toFixed(1)}%;--s:${(s + r() * sv).toFixed(1)}px;--t:${(t + r() * tv).toFixed(1)}s;--d:${(-r() * 14).toFixed(1)}s;--f:${f}px;--w:${((r() - .4) * w * 2).toFixed(0)}px;--o:${(o + r() * ov).toFixed(2)}"></i>`).join('')).join('');
    const xtal = `<svg viewBox="-6 -6 12 12"><g stroke="currentColor" stroke-width="1.05" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 -5V5M-1.7 -3.7 0 -2.2 1.7 -3.7M-1.7 3.7 0 2.2 1.7 3.7"/>`).join('')}</g></svg>`;
    const xtals = Array.from({ length: 10 }, () => `<b class="sf-x" style="left:${(r() * 94 + 3).toFixed(1)}%;top:${(r() * 90).toFixed(1)}%;--t:${(9 + r() * 4).toFixed(1)}s;--d:${(-r() * 12).toFixed(1)}s;--f:190px;--w:${((r() - .5) * 56).toFixed(0)}px;--o:.95">${xtal}</b>`).join('');
    return `<div class="w-snowfront" aria-hidden="true">${flakes}${xtals}</div>`;
  }
  /** Rain (Opus): three depths of drops — many fine far streaks, a middle layer and a few long, soft near streaks — that
   *  fall along their own slant, plus small splash rings popping on the ground. Storms are denser, steeper and faster.
   *  Seeded layout (re-renders never reshuffle it); sits above the characters, below chests and labels. */
  function rainDrops(storm) {
    let seed = storm ? 11 : 7;
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    // [layer, count, length, length var, duration, duration var, opacity, opacity var]
    const L = storm ? [['f', 140, 11, 5, .58, .2, .4, .16], ['m', 88, 17, 6, .46, .12, .56, .16], ['n', 26, 30, 8, .36, .08, .62, .12]]
      : [['f', 100, 10, 5, .72, .24, .38, .14], ['m', 56, 15, 6, .56, .14, .52, .14], ['n', 14, 26, 8, .44, .1, .58, .12]];
    const drops = L.map(([k, n, h, hv, t, tv, o, ov]) => Array.from({ length: n }, () =>
      `<i class="rd-${k}" style="left:${(r() * 104 - 2).toFixed(1)}%;top:${(r() * 98 - 2).toFixed(1)}%;--h:${(h + r() * hv).toFixed(1)}px;--t:${(t + r() * tv).toFixed(2)}s;--d:${(-r() * 4).toFixed(2)}s;--o:${(o + r() * ov).toFixed(2)}"></i>`).join('')).join('');
    const splashes = Array.from({ length: storm ? 48 : 32 }, () => `<b class="rs" style="left:${(r() * 94 + 3).toFixed(1)}%;top:${(r() * 96 + 2).toFixed(1)}%;--t:${(1.1 + r() * 1.3).toFixed(2)}s;--d:${(-r() * 2.6).toFixed(2)}s"></b>`).join('');
    return `<div class="w-wxfront${storm ? ' is-storm' : ''}" aria-hidden="true">${drops}${splashes}</div>`;
  }
  /** Rain on the houses: drops gather at the eaves and fall to the ground with a tiny splash (drawn above the houses). */
  function roofDrips(townOpen) {
    // [x, eave y, fall to the ground, half width] — eave = wall top + 1.5 as drawn by bld().
    const eaves = V_HOUSES.map(([x, y], k) => [x, y - .5, 10.6, k === 6 ? 14 : 12]).concat([[BAKERY[0] + 4, BAKERY[1] - 3.5, 13.6, 15], [366, 1117.5, 10.6, 12]],
      townOpen ? T_HOUSES.map(([x, y], k) => [x, y - 2.5 - (k % 2) * 3, 12.6 + (k % 2) * 3, 12]) : []);
    return `<g class="w-drips">` + eaves.map(([x, ye, fall, hw], i) => [-1, 1].map((sd, j) => {
      const dx = rd(x + sd * (hw - 2.6)), d = (-((i * 1.37 + j * .71) % 2.4)).toFixed(2), t = (1.5 + ((i + j) % 3) * .35).toFixed(2);
      return `<g style="--d:${d}s;--t:${t}s;--f:${fall}px"><circle class="w-drip" cx="${dx}" cy="${rd(ye + 1.2)}" r=".75" fill="#EAF3FA"/><ellipse class="w-dripring" cx="${dx}" cy="${rd(ye + fall + 1)}" rx="2.6" ry=".9" fill="none" stroke="#EAF3FA" stroke-width=".55"/></g>`;
    }).join('')).join('') + `</g>`;
  }

  /* ================================================================== marker: avatar + Podi */
  /** Podi's contextual companion cue (life.js → podi): a small vector sign next to Podi. Cosmetic only. */
  const PODI_CUE = { yawn: 'zz', snowplay: 'snow', sunny: 'sun', leaf: 'leaf', bloom: 'flower' };
  const podiCue = k => (PODI_CUE[k] ? `<i class="w-pcue is-${k}" aria-hidden="true">${icon(PODI_CUE[k])}</i>` : '');
  const podiMood = k => (k === 'sunny' ? 'happy' : undefined);
  /** Dragon: egg stages are carried by the learner; from the hatchling on Podi walks beside; the winged form is ridden. */
  const DSIZE = [0, 0, 0, 34, 48, 58];
  function marker() {
    const k = W.life.podi, s = W.dstage;
    const av = AVATAR.render(W.avatar, { style: W.style, size: 34, weather: gearCond() });
    const held = s <= 2 ? `<span class="w-carry">${DRAGON.render({ stage: s, size: s ? 21 : 13, tight: true, anim: 'carry' })}</span>` : '';
    const pal = s >= 3 ? `<span class="w-podi pc-${k}">${P.podi({ size: DSIZE[s], medal: P.S.tier, mood: podiMood(k) })}${podiCue(k)}</span>` : '';
    const rider = s === 5 ? DRAGON.ride(AVATAR.render(W.avatar, { style: W.style, size: 26, anim: 'still' })) : '';
    return `<span class="marker-shadow w-mshadow"></span><span class="w-duo ds-${s} mv-${MOVE[s]}">${pal}<span class="w-av">${av}${held}</span></span>${rider}`;
  }

  function mapExtras() {
    const R = W.R;
    // Rare, not noisy: each open region shows only its NEXT undiscovered chest; found ones remain as quiet keepsakes.
    const next = new Set();
    return `<div class="w-spots">` + SPOTS.filter(s => {
      const r = regionAt(s.at[1]); if (R[r.id].st !== 'now' && R[r.id].st !== 'done') return false;
      if (W.found.has(s.id)) return true;
      if (next.has(r.id)) return false; next.add(r.id); return true;
    }).map(s => {
      const f = W.found.has(s.id);
      // The button sits in a quiet spot beside its landmark (s.btn): clear of buildings, people, plaques, checkpoints and
      // the tappable map reactions, so it reads as a hidden find, not a marker.
      const [bx, by] = s.btn || s.at;
      const opening = f && W.openedNow === s.id && !P.S.overlay; if (opening) W.openedNow = null;
      return `<button type="button" class="w-spot${f ? ' is-found' : ''}${opening ? ' is-opening' : ''}${s.wet ? ' is-wet' : ''}" id="spot-${s.id}" style="--d:${-((s.id.length * 1.9) % 7).toFixed(1)}s;left:${rd(bx / MW * 100)}%;top:${rd(by / MH * 100)}%" data-action="spot" data-id="${s.id}" aria-label="${P.esc(f ? P.t('foundLbl', s.title[P.S.lang]) : P.t('hidden'))}">` +
        `<span class="w-spot-core">${chestArt(f ? s.kind : null, opening, s.wet)}</span></button>`;
    }).join('') + REACT.filter(r => R[r.reg].stage >= r.min && (r.id !== 'stork' || W.life.amb.storkNest) && (r.id !== 'ducks' || W.life.amb.ducks) &&
      (r.id !== 'kids' || isVisible(W.life.res.kidA) || isVisible(W.life.res.kidB)) && (!r.when || r.when())).map(r =>
      `<button type="button" class="w-react" style="left:${rd(reactAt(r)[0] / MW * 100)}%;top:${rd(reactAt(r)[1] / MH * 100)}%" data-action="react" data-id="${r.id}" aria-label="${P.esc(P.t('react_' + r.id))}"><span aria-hidden="true"></span></button>`).join('') + `</div>`;
  }
  const IC_KIND = { words: 'words', dialog: 'dialog', culture: 'culture', cosmetic: 'cosmetic' };
  /** Discovery chests (Opus). A small illustrated storybook chest: domed lid with curved planks, gold strapping that
   *  follows the curve, riveted corner guards, a shield lock plate with a keyhole, and warm light seeping from the
   *  seam. Closed while undiscovered (the kind stays a surprise); opening (first discovery only) swings the lid back
   *  and lets the light out around the discovery's emblem; afterwards a quiet keepsake token stays on the spot.
   *  The river chest is genuinely half-submerged: everything below the waterline is masked into a water-tinted,
   *  slightly wavering reflection band, with a bright waterline, ripples and (when opened) rising bubbles. */
  const CHEST_EMBLEM = {
    words: '<path d="M-4.6 -2.6q2.3-1 4.6 0 2.3-1 4.6 0v6.2q-2.3-1-4.6 0-2.3-1-4.6 0Z" fill="#FBF8F3"/><path d="M0 -2.6v6.2" stroke="#127370" stroke-width=".9"/>',
    dialog: '<path d="M-4.6 -3.4h9.2a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6h-4.8l-2.7 2.1v-2.1h-1.7a1.6 1.6 0 0 1-1.6-1.6v-3.2a1.6 1.6 0 0 1 1.6-1.6Z" fill="#FBF8F3"/>',
    culture: '<path d="M0 -4.6l1.6 3.3 3.6.5-2.6 2.5.6 3.6L0 3.6l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#FFE7A6"/>',
    cosmetic: '<path d="M-3.8 -1.4l2-2.4h3.6l2 2.4L0 3.4Z" fill="#A8E3D6"/><path d="M-3.8 -1.4h7.6M-1.8 -3.8 0 -1.4l1.8-2.4" stroke="#127370" stroke-width=".7" fill="none"/>'
  };
  /* Chest (Phase 6.1 shape, quieter 10 Dec polish, proposed): a small collectible tucked into the scenery, not a UI marker.
   * Muted wood and antique gold, a thin soft-brown line, no glow aura, one small sparkle, a soft contact shadow and a
   * tuft of grass (snow in winter) at its foot. Drawn at 30 px (token 20 px) inside the unchanged 44 px button. The
   * anchors are unchanged (lid hinge y = 21, base y ≈ 38.6, waterline y = 31.4), so every state and the river chest
   * still work. Ids stay unique per state (wet / dry · closed / opening / token). */
  const CHC = { line: '#7A5236', wood: '#B98559', woodLo: '#A0714A', woodHi: '#C99A70', lid: '#C2905F', lidLo: '#A87B52', lidHi: '#D3A87C',
    gold: '#D8B86E', goldLo: '#BC9A55', goldHi: '#E8D3A0', dark: '#4A2E18', grain: '#946642' };
  const CH_DEFS = id => `<radialGradient id="${id}gl">${gStops([[0, '#FFF6CF', .95], [.5, '#FFD45C', .45], [1, '#FFC83D', 0]])}</radialGradient>` +
    `<clipPath id="${id}bc"><rect x="7.4" y="20.6" width="33.2" height="18" rx="3.6"/></clipPath>` +
    `<clipPath id="${id}lc"><path d="M6.6 21.6V15.4Q6.6 6.2 24 6.2t17.4 9.2v6.2Z"/></clipPath>`;
  /** Chest body (planks, straps, rivets) in a 48 × 44 box; the lid sits on y = 21. */
  const chestBody = id => `<rect x="7.4" y="20.6" width="33.2" height="18" rx="3.6" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<g clip-path="url(#${id}bc)"><rect x="7" y="20" width="34" height="19" fill="${CHC.wood}"/><rect x="7" y="33" width="34" height="6" fill="${CHC.woodLo}"/>` +
    `<path d="M7 27h34M7 33h34" stroke="${CHC.grain}" stroke-width="1"/><path d="M7 28.1h34" stroke="${CHC.woodHi}" stroke-width=".9" opacity=".7"/>` +
    [10.6, 33.4].map(x => `<rect x="${x}" y="19" width="4" height="21" fill="${CHC.gold}"/><rect x="${x}" y="33" width="4" height="7" fill="${CHC.goldLo}"/>`).join('') + `</g>`;
  const chestLock = id => `<path d="M19.4 17.8h9.2v6.8q0 4.2-4.6 5.8-4.6-1.6-4.6-5.8Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M19.4 17.8h9.2v6.8q0 4.2-4.6 5.8-4.6-1.6-4.6-5.8Z" fill="${CHC.gold}"/><path d="M19.4 25.4q.6 3.6 4.6 5 4-1.4 4.6-5v-.8q-.6 3.4-4.6 4.6-4-1.2-4.6-4.6Z" fill="${CHC.goldLo}"/>` +
    `<circle cx="24" cy="22.8" r="1.6" fill="${CHC.line}"/><path d="M24 23.4v3" stroke="${CHC.line}" stroke-width="1.5" stroke-linecap="round"/>`;
  /** Domed lid (closed): outline, wood, lower band, a flat light on the upper-left, straps and the gold rim. */
  const chestLid = id => `<path d="M6.6 21.6V15.4Q6.6 6.2 24 6.2t17.4 9.2v6.2Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<g clip-path="url(#${id}lc)"><rect x="6" y="5" width="36" height="17" fill="${CHC.lid}"/><rect x="6" y="16.4" width="36" height="6" fill="${CHC.lidLo}"/>` +
    `<path d="M9.6 13Q11.2 9 18.6 8.2" fill="none" stroke="${CHC.lidHi}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>` +
    `<path d="M7 12.6Q24 7.6 41 12.6" fill="none" stroke="${CHC.grain}" stroke-width=".9" opacity=".6"/>` +
    [10.6, 33.4].map(x => `<rect x="${x}" y="4" width="4" height="18" fill="${CHC.gold}"/><rect x="${x}" y="16.4" width="4" height="6" fill="${CHC.goldLo}"/>`).join('') + `</g>` +
    `<rect x="5.8" y="19.2" width="36.4" height="3.8" rx="1.6" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.2"/><rect x="5.8" y="19.2" width="36.4" height="3.8" rx="1.6" fill="${CHC.gold}"/>` +
    `<rect x="5.8" y="21.2" width="36.4" height="1.8" rx=".9" fill="${CHC.goldLo}"/>`;
  /** Water band for the river chest: what lies below y = 31 is masked out of the chest and redrawn as a tinted,
   *  softened under-water copy; then the waterline, its highlight, ripples, glints and bubbles. */
  const chestWater = (id, token) => token
    ? '<ellipse class="w-chest-ripple" cx="0" cy="5.6" rx="9.5" ry="2.2" fill="none" stroke="#fff" stroke-width=".7" opacity=".75"/>'
    // Opus: the water around the sunken half is a soft oval of river colour that fades out at its rim (no rectangle),
    // under a rippled waterline that tapers at both ends.
    : `<ellipse cx="24" cy="34.6" rx="23.4" ry="7.4" fill="url(#${id}wt)"/>` +
      '<path d="M5 31.4q4.75-1.2 9.5 0t9.5 0 9.5 0 9.5 0" stroke="#F4FCFC" stroke-width="1" fill="none" opacity=".95"/>' +
      '<path d="M9 33.6h6M27 34.6h8" stroke="#E8FAFA" stroke-width=".6" stroke-linecap="round" opacity=".6"/>' +
      '<ellipse class="w-chest-ripple" cx="24" cy="32" rx="21" ry="3.4" fill="none" stroke="#fff" stroke-width=".75"/><ellipse class="w-chest-ripple is-b" cx="24" cy="32" rx="21" ry="3.4" fill="none" stroke="#fff" stroke-width=".6"/>' +
      '<path class="w-chest-glint" d="M14 36.4l.5 1 1 .5-1 .5-.5 1-.5-1-1-.5 1-.5Z" fill="#FFE7A6"/><path class="w-chest-glint is-b" d="M32 35.6l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4Z" fill="#FFE7A6"/>' +
      '<g class="w-chest-bubbles"><circle cx="16" cy="30" r="1"/><circle cx="31" cy="30" r=".8"/><circle cx="24" cy="30" r="1.25"/><circle cx="20" cy="30" r=".6"/></g>';
  function chestArt(kind, opening, wet) {
    const id = 'ch' + (wet ? 'w' : 'd') + (kind ? (opening ? 'o' : 't') : 'c');
    const emb = `<g transform="translate(24 11.5)"><circle r="6.2" fill="#2A7F78" stroke="#E8D3A0" stroke-width="1"/><circle r="5" fill="none" stroke="#2A9A8F" stroke-width=".6"/>${CHEST_EMBLEM[kind] || CHEST_EMBLEM.words}</g>`;
    if (kind && !opening) {
      return `<svg class="w-chest is-token" viewBox="-11 -11 22 22" aria-hidden="true" focusable="false"><defs>${CH_DEFS(id)}</defs>${wet ? chestWater(id, true) : ''}<circle cy="1.6" r="9.6" fill="#1E2A3B" opacity=".12"/>` +
        `<circle cy="1.4" r="9.4" fill="#A88848"/><circle r="9.4" fill="#D8B86E"/><path d="M-9.4 0a9.4 9.4 0 0 0 18.8 0 9.4 9.4 0 0 1-18.8 1.6Z" fill="#BC9A55"/><circle r="6.8" fill="#2A7F78"/>` +
        emb.replace('translate(24 11.5)', 'translate(0 0) scale(1.05)').replace(/<circle r="6.2"[^>]*\/><circle r="5"[^>]*\/>/, '') +
        `<g transform="translate(6.6 6.4)"><circle cy=".7" r="3.8" fill="#4E8A3F"/><circle r="3.8" fill="#7DB862"/><path d="M-1.7 0-.4 1.3 1.8-1.1" stroke="#FFFBEA" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
    }
    // Below the waterline the chest is seen through the water: a tinted copy that fades out with depth.
    const sink = wet ? `<clipPath id="${id}dry"><rect x="-4" y="-8" width="56" height="39.4"/></clipPath><clipPath id="${id}wet"><rect x="-4" y="31.4" width="56" height="14"/></clipPath>` +
      `<linearGradient id="${id}fg" x1="0" y1="31.4" x2="0" y2="40.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="${id}fade" maskUnits="userSpaceOnUse" x="-4" y="30" width="56" height="16"><rect x="-4" y="30" width="56" height="16" fill="url(#${id}fg)"/></mask>` +
      `<radialGradient id="${id}wt" cx=".5" cy=".42" r=".55"><stop offset="0" style="stop-color:var(--wtr, #56B2B8)" stop-opacity=".6"/><stop offset=".7" style="stop-color:var(--wtr, #56B2B8)" stop-opacity=".34"/><stop offset="1" style="stop-color:var(--wtr, #56B2B8)" stop-opacity="0"/></radialGradient>` : '';
    const shadow = wet ? '' : '<ellipse class="w-chest-shadow" cx="24.6" cy="39.2" rx="17.5" ry="2.8" fill="#1E2A3B" opacity=".13"/>';
    // a little tuft at the foot of the chest, so it sits in the ground (the colour follows the season in CSS)
    const tuft = wet ? '' : '<path class="w-chest-tuft" d="M3.6 40.6q.6-4.2 2.4-6.4-.1 2.8.6 4 .9-3.4 2.8-4.8-.9 3.6-.3 7.2Z"/><path class="w-chest-tuft" d="M44.6 40.6q-.5-3.6-2.2-5.6.1 2.4-.5 3.6-.8-2.6-2.4-3.8.6 3 .1 5.8Z"/>';
    const spk = (x, y, s, cls) => `<path class="${cls}" d="M${x} ${y - 3 * s}q${.5 * s} ${2.5 * s} ${3 * s} ${3 * s}-${2.5 * s} ${.5 * s}-${3 * s} ${3 * s}-${.5 * s}-${2.5 * s}-${3 * s}-${3 * s} ${2.5 * s}-${.5 * s} ${3 * s}-${3 * s}Z" fill="#FFF4D2"/>`;
    let art;
    if (!kind) {
      art = `<g class="w-chest-body">` + chestBody(id) +
        '<path class="w-chest-seam" d="M11.6 22.6h24.8" stroke="#F6E2A8" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".55"/>' +
        `<g class="w-chest-lid">${chestLid(id)}</g>` + chestLock(id) + '</g>' + tuft + spk(42.4, 7.4, .8, 'w-chest-spk');
    } else {
      art = `<g class="w-chest-body"><g class="w-chest-lid"><path d="M8 21.4 5.2 6.8Q24 1.4 42.8 6.8L40 21.4Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M9.6 20.4 7.4 8.4Q24 4 40.6 8.4L38.4 20.4Z" fill="#7E5434"/><path d="M9.6 20.4 8.6 14.6Q24 11 39.4 14.6L38.4 20.4Z" fill="#65432A"/>` +
        `<path d="M5.2 6.8Q24 1.4 42.8 6.8l-.5 2.6Q24 4.2 5.7 9.4Z" fill="${CHC.gold}"/><path d="M12 5.2l1 3.2M34.6 4.8l-1 3.2" stroke="${CHC.goldLo}" stroke-width="3"/></g>` +
        '<path class="w-chest-rays" d="M14.6 21 8.6 2.6h6.8L19.4 21ZM21.4 21l-1.2-20h7.6L26.6 21ZM28.6 21l4-18.4h6.8L33.4 21Z" fill="#FFEFC4" opacity=".4"/>' +
        `<ellipse class="w-chest-glow" cx="24" cy="21" rx="16" ry="4.6" fill="url(#${id}gl)"/><rect x="8.4" y="19.4" width="31.2" height="3.6" rx="1.2" fill="#3A220D"/>` + chestBody(id) + emb + '</g>' +
        '<g class="w-chest-burst">' + [[8, 8], [40, 6], [4, 24], [44, 20]].map(([x, y]) => `<path d="M${x} ${y - 2.6}q.4 2.2 2.6 2.6-2.2.4-2.6 2.6-.4-2.2-2.6-2.6 2.2-.4 2.6-2.6Z" fill="#FFEFC4"/>`).join('') + '</g>';
    }
    const body = wet ? `<g clip-path="url(#${id}dry)">${art}</g><g mask="url(#${id}fade)"><g clip-path="url(#${id}wet)" class="w-chest-under" opacity=".6" transform="translate(0 .8)">${art.replace(/class="w-chest-(aura|spk|rays|burst)[^"]*"/g, 'class="is-gone"')}</g></g>${chestWater(id, false)}` : art;
    return `<svg class="w-chest${kind ? ' is-open' : ''}${wet ? ' is-wet' : ''}" viewBox="0 0 48 44" aria-hidden="true" focusable="false"><defs>${CH_DEFS(id)}${sink}</defs>${shadow}${body}${kind ? tuft : ''}</svg>`;
  }

  /** Walk avatar + Podi along the road (and across the bridge) from one lesson to the next. */
  function walk(el, from, to, red) {
    const a = RIDX[from], b = RIDX[to];
    let pts = ROUTE.slice(Math.min(a, b), Math.max(a, b) + 1); if (a > b) pts = pts.reverse();
    const place = ([x, y]) => { el.style.left = rd(x / MW * 100) + '%'; el.style.top = rd(y / MH * 100) + '%'; };
    if (red || pts.length < 2) { place(pts[pts.length - 1]); W.walkEndsAt = 0; return; }
    const seg = []; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); total += l; }
    const dur = Math.max(1000, Math.min(3400, total / 105 * 1000)), tok = ++W.walkTok, t0 = performance.now();
    W.walkEndsAt = t0 + dur;
    el.classList.add('is-walking', 'is-moving', 'is-setting-off'); setTimeout(() => el.classList.remove('is-setting-off'), 340);
    let lastStep = 0;
    const step = now => {
      if (tok !== W.walkTok || !el.isConnected) return;
      const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      let d = e * total, i = 0;
      while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
      const f = seg[i] ? d / seg[i] : 1, p0 = pts[i], p1 = pts[i + 1];
      place([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
      if (Math.abs(p1[0] - p0[0]) > 4) el.classList.toggle('face-left', p1[0] < p0[0]);
      el.classList.toggle('on-bridge', p0[0] === 200 && p1[0] === 200);
      if (k < .96 && now - lastStep > 330) { lastStep = now; sfx('sfx.step', { wood: p0[0] === 200 && p1[0] === 200 }); }
      if (k < 1) requestAnimationFrame(step);
      else { el.classList.remove('is-walking', 'is-moving', 'on-bridge'); el.classList.add('is-arrived'); setTimeout(() => el.classList.remove('is-arrived'), 1400); arrive(); }
    };
    requestAnimationFrame(step);
  }

  /* ================================================================== checkpoints (cozy pebble system)
   * Soft illustrated game buttons on the same footprint as before (the learner and Podi keep standing on the same
   * top face: --lift 5 / 14 px). Each checkpoint is a rounded pebble: a cushioned body whose sides bulge a little and
   * round under, light bouncing inside its lower edge (jelly), a domed top face with a diffuse highlight, a soft lip of
   * light on the near edge and a soft contact shadow. No rims, rivets, inlay rings or banded metal.
   * Done = polished teal pebble with a cream check (and, now and then, a soft reflection).
   * Current = warm golden stepping stone with the lesson number, a breathing pool of honey light and rising motes.
   * Locked = quiet sage stone with a soft padlock. The level test stacks three pebbles; the top one carries the state.
   * Gradient ids are unique per node. */
  const COZY = "'POD Baloo','Baloo 2',ui-rounded,'Segoe UI',system-ui,sans-serif";   // Phase 6.1: bundled Baloo 2 (OFL), fonts/
  /* Phase 6.1 (proposed): soft illustrated platforms. Flat fills only (no gradients, no glossy highlights): a top face,
   * an inset inner face, a light rim on the upper-left, an extruded side with a darker lower band and a flat contact
   * shadow. Each state has its own silhouette: done = round leaf-green platform with grass tufts and a cream check;
   * current = scalloped honey "cookie" with the lesson number and static sparkles; locked = an irregular stone with a crack
   * and a lock. The level test stacks three platforms (teal base) with a star on top. Same footprint as before. */
  const CPM = {
    done: { top: '#86D365', inner: '#97DB78', rim: '#C2F0A2', side: '#4FA23B', low: '#3B852E', ink: '#FFFBEA', inkLo: '#3B852E', glow: '#C2F29C' },
    current: { top: '#FFC83D', inner: '#FFD45F', rim: '#FFEBA8', side: '#E8992A', low: '#C77A16', ink: '#8A4C06', inkLo: '#FFE7A2', glow: '#FFEAAA' },
    locked: { top: '#D4CEC1', inner: '#DED9CE', rim: '#EFEBE3', side: '#A79F90', low: '#8E8779', ink: '#7E776A', inkLo: '#EFEBE3', glow: '#E4DFD4' },
    teal: { top: '#3FB4A5', inner: '#4FC0B1', rim: '#9BE3D4', side: '#1D8D82', low: '#13716A', ink: '#FFFBEA', inkLo: '#13716A', glow: '#9BE3D4' },
    silver: { top: '#DCE3EC', inner: '#E7ECF2', rim: '#FFFFFF', side: '#A8B3C2', low: '#8C97A7', ink: '#4E5A6C', inkLo: '#FFFFFF', glow: '#F0F5FA' },
    bronze: { top: '#E9A878', inner: '#F0B88D', rim: '#FFD9BC', side: '#B8703F', low: '#97582E', ink: '#6A3412', inkLo: '#FFD9BC', glow: '#FFDCC2' }
  };
  CPM.gold = CPM.current;
  const gStops = stops => stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  /** Outline points of a platform top: round, scalloped (cookie) or rock (irregular, deterministic per seed). */
  function cpShape(cx, cy, rx, ry, shape, seed = 1, n = 72) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2;
      const k = shape === 'scallop' ? 1 + .045 * Math.cos(12 * t) : shape === 'rock' ? 1 + .055 * Math.sin(3 * t + seed) + .035 * Math.sin(5 * t + seed * 2.1) + .018 * Math.sin(9 * t + seed) : 1;
      pts.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t), t]);
    }
    return pts;
  }
  const ptsD = pts => 'M' + pts.map(p => rd(p[0]) + ' ' + rd(p[1])).join('L') + 'Z';
  /** The lower half of a top outline swept down by h: the visible side band of the extruded platform. */
  function cpBand(pts, y0, y1) {
    const a = pts.filter(p => p[2] <= Math.PI + .05).sort((p, q) => p[2] - q[2]);
    return 'M' + a.map(p => rd(p[0]) + ' ' + rd(p[1] + y0)).join('L') + 'L' + a.slice().reverse().map(p => rd(p[0]) + ' ' + rd(p[1] + y1)).join('L') + 'Z';
  }
  function platform(cx, cy, rx, ry, h, m, shape, seed = 1, k = 1) {
    const top = cpShape(cx, cy, rx, ry, shape, seed), inner = cpShape(cx, cy - .4 * k, rx - 4.4 * k, ry - 3.6 * k, shape, seed);
    const rim = top.filter(p => p[2] > Math.PI * 1.05 && p[2] < Math.PI * 1.62);
    const front = cpShape(cx, cy - .4 * k, rx - 4.4 * k, ry - 3.6 * k, shape, seed).filter(p => p[2] > .35 && p[2] < Math.PI - .35);
    return `<path d="${cpBand(top, 0, h)}" fill="${m.side}"/><path d="${cpBand(top, h * .55, h)}" fill="${m.low}"/>` +
      `<path d="${ptsD(top)}" fill="${m.top}"/><path d="${ptsD(inner)}" fill="${m.inner}"/>` +
      `<path d="M${rim.map(p => rd(p[0] + .6 * k) + ' ' + rd(p[1] + .9 * k)).join('L')}" fill="none" stroke="${m.rim}" stroke-width="${rd(2.4 * k)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M${front.map(p => rd(p[0]) + ' ' + rd(p[1])).join('L')}" fill="none" stroke="${m.side}" stroke-width="${rd(1.3 * k)}" stroke-linecap="round" opacity=".45"/>`;
  }
  const STAR_D = 'M0 -8.4 2.5 -2.9 8.4 -2.4 3.9 1.5 5.2 7.4 0 4.4 -5.2 7.4 -3.9 1.5 -8.4 -2.4 -2.5 -2.9Z';
  const tuft = (x, y, s, c, c2) => `<path d="M${x} ${y}q${rd(-1.6 * s)} ${rd(-3.2 * s)} ${rd(-3.4 * s)} ${rd(-3.6 * s)}q${rd(2.4 * s)} ${rd(.6 * s)} ${rd(3 * s)} ${rd(2.2 * s)}q${rd(.2 * s)} ${rd(-2.6 * s)} ${rd(1.6 * s)} ${rd(-4.4 * s)}q${rd(.6 * s)} ${rd(2.6 * s)} ${rd(.4 * s)} ${rd(4.2 * s)}q${rd(1 * s)} ${rd(-1.6 * s)} ${rd(3 * s)} ${rd(-2)}q${rd(-1.4 * s)} ${rd(1.6 * s)} ${rd(-1.8 * s)} ${rd(3.6 * s)}Z" fill="${c}"/>` +
    `<circle cx="${rd(x - .4 * s)}" cy="${rd(y - 1.4 * s)}" r="${rd(.6 * s)}" fill="${c2}"/>`;
  const sparkle = (x, y, s, c) => `<path d="M${x} ${rd(y - 3 * s)}q${rd(.5 * s)} ${rd(2.5 * s)} ${rd(3 * s)} ${rd(3 * s)}q${rd(-2.5 * s)} ${rd(.5 * s)} ${rd(-3 * s)} ${rd(3 * s)}q${rd(-.5 * s)} ${rd(-2.5 * s)} ${rd(-3 * s)} ${rd(-3 * s)}q${rd(2.5 * s)} ${rd(-.5 * s)} ${rd(3 * s)} ${rd(-3 * s)}Z" fill="${c}"/>`;
  const CP_GLYPH = {
    done: `<path d="M-7.6 .4-2.3 5.6 7.8-4.6" stroke="#3B852E" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2)"/>` +
      `<path d="M-7.6 .4-2.3 5.6 7.8-4.6" stroke="#FFFBEA" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    locked: `<g transform="translate(0 1.6)" fill="#8E8779"><rect x="-6.6" y="-1.4" width="13.2" height="10.2" rx="3.4"/></g>` +
      `<path d="M-3.8 -1.6v-2.2a3.8 3.8 0 0 1 7.6 0v2.2" fill="none" stroke="#7E776A" stroke-width="2.8" stroke-linecap="round"/>` +
      `<rect x="-6.6" y="-1.4" width="13.2" height="10.2" rx="3.4" fill="#F4F1EA"/><rect x="-6.6" y="4.6" width="13.2" height="4.2" rx="2" fill="#E2DDD2"/>` +
      `<circle cx="0" cy="2.4" r="1.6" fill="#7E776A"/><path d="M0 2.6v2.8" stroke="#7E776A" stroke-width="1.6" stroke-linecap="round"/>`
  };
  /** The lesson number, engraved into the honey face (a light catch below, the warm brown numeral above). */
  const cpNumeral = (n, m) => `<text x="0" y="8.6" text-anchor="middle" font-family="${COZY}" font-weight="800" font-size="25" fill="${m.inkLo}" transform="translate(0 1.4)">${n}</text>` +
    `<text x="0" y="8.6" text-anchor="middle" font-family="${COZY}" font-weight="800" font-size="25" fill="${m.ink}">${n}</text>`;
  const cpStar = (fill, dark) => `<path d="${STAR_D}" fill="${dark}" stroke="${dark}" stroke-width="3.4" stroke-linejoin="round" transform="translate(0 1.8)"/>` +
    `<path d="${STAR_D}" fill="${fill}" stroke="${fill}" stroke-width="3.4" stroke-linejoin="round"/>`;
  const CP_SHAPE = { done: 'round', current: 'scallop', locked: 'rock' };
  function discArt(l, st, id, x = {}) {
    const m = CPM[st], glyph = st === 'current' ? cpNumeral(l.n, m) : CP_GLYPH[st];
    // Hand-placed platforms: a slight, steady tilt per lesson (the current one sits level under the learner).
    const tilt = st === 'current' ? 0 : rd(((l.n * 37) % 5 - 2) * .9);
    const deco = st === 'done' ? tuft(11, 58, 1.1, '#5FB548', '#FFFFFF') + tuft(63, 56, .9, '#5FB548', '#FFD8E4') + tuft(57, 60.5, .7, '#4FA23B', '#FFF3B0')
      : st === 'locked' ? `<ellipse cx="9" cy="58.6" rx="3.6" ry="2.4" fill="#A79F90"/><ellipse cx="8.6" cy="57.9" rx="2.6" ry="1.5" fill="#C9C2B4"/><ellipse cx="63.6" cy="57" rx="2.6" ry="1.8" fill="#A79F90"/><ellipse cx="63.3" cy="56.5" rx="1.8" ry="1.1" fill="#C9C2B4"/>`
      : sparkle(8, 30, 1.1, '#FFE7A0') + sparkle(65, 27, .9, '#FFF3C4') + sparkle(60, 60, .7, '#FFE7A0');
    const crack = st === 'locked' ? '<path d="M50.6 31.4l-3 3.4 1.8 1.6-2.4 3" fill="none" stroke="#A79F90" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' : '';
    return `<svg viewBox="0 0 72 80"><defs>${x.defs || ''}</defs>${x.back || ''}` +
      `<ellipse cx="37" cy="58.6" rx="30" ry="8.2" fill="#1E2A3B" opacity=".16"/>${deco}<g${tilt ? ` transform="rotate(${tilt} 36 50)"` : ''}>` +
      platform(36, 40, 26, 18, 9, m, CP_SHAPE[st], l.n) + crack + (x.mid || '') + `<g transform="translate(36 41.4) scale(1 .8)">${glyph}</g>` + (x.front || '') + `</g></svg>`;
  }
  /** Level-test cairn: three stacked platforms on brand teal; the top one carries the state (gold when it is next,
   *  the earned medal once passed, stone while locked) with a star (or the lock). */
  function podiumArt(l, st, id, x = {}) {
    const medal = st === 'done' && P.S.tier && CPM[P.S.tier] ? P.S.tier : null;
    const mb = st === 'locked' ? CPM.locked : CPM.teal, mt = medal ? CPM[medal] : CPM[st];
    const glyph = st === 'locked' ? `<g transform="translate(50 39.6) scale(.74 .5)">${CP_GLYPH.locked}</g>`
      : `<g transform="translate(50 38.6) scale(.9 .5)">${cpStar(st === 'current' ? '#FFFBEA' : medal ? mt.ink : '#FFF3C4', st === 'current' ? '#C77A16' : mt.low)}</g>`;
    return `<svg viewBox="0 0 100 100"><defs>${x.defs || ''}</defs>${x.back || ''}` +
      `<ellipse cx="52" cy="86" rx="48" ry="10" fill="#1E2A3B" opacity=".16"/>` +
      platform(50, 66, 46, 18, 10, mb, st === 'locked' ? 'rock' : 'round', 3) + platform(49.5, 52, 33, 13, 8.5, mb, st === 'locked' ? 'rock' : 'round', 5, .9) +
      platform(50, 39, 21, 8.5, 8.5, mt, st === 'locked' ? 'rock' : 'scallop', 7, .8) + (x.mid || '') + glyph + (x.front || '') +
      (st !== 'locked' ? sparkle(14, 46, 1.2, '#FFE7A0') + sparkle(87, 40, 1, '#FFF3C4') : '') + `</svg>`;
  }
  function checkpointBase(l, st) { return l.kind ? podiumArt(l, st, `cpb${l.id}${st[0]}`) : discArt(l, st, `cpb${l.id}${st[0]}`); }

  /** Map checkpoint: the base pebble plus its state signature (shape and label text carry the meaning, never colour alone). */
  function checkpoint(l, st) {
    const pod = !!l.kind, id = `cp${l.id}${st[0]}`;
    const [tx, ty, trx, tr] = pod ? [50, 39, 21, 8.5] : [36, 40, 26, 18];
    const x = {};
    // Phase 6.1: no reflection sweep on completed platforms (flat illustrated material, one loop fewer).
    if (st === 'current') {
      // A breathing pool of honey light under the stone, a soft glow on its face, and motes that drift up and fade.
      const [cx, cy, rx, ry] = pod ? [50, 62, 56, 32] : [36, 47, 40, 28];
      x.defs = `<radialGradient id="${id}g">${gStops([[0, '#FFF3C4', .95], [.5, '#FFD45C', .5], [1, '#FFC83D', 0]])}</radialGradient>` +
        `<radialGradient id="${id}l" cx=".45" cy=".42" r=".6">${gStops([[0, '#FFFDF0', .85], [1, '#FFF6D0', 0]])}</radialGradient>` +
        `<radialGradient id="${id}m">${gStops([[0, '#FFFDF0'], [.45, '#FFE9A0', .85], [1, '#FFD45C', 0]])}</radialGradient>`;
      x.back = `<g class="cp-sig" aria-hidden="true"><ellipse class="cp-glow" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id}g)"/></g>`;
      // (Phase 6.1: no glossy face light; the honey pool underneath and the motes carry the signature.)
      const mote = (mx, my, r, d) => `<circle class="cp-mote" style="--d:${d}s" cx="${rd(mx)}" cy="${rd(my)}" r="${r}" fill="url(#${id}m)"/>`;
      x.front = `<g class="cp-motes" aria-hidden="true">${mote(tx - trx * .78, ty - 1, 3, 0)}${mote(tx + trx * .7, ty - 3, 2.6, -1.5)}` +
        `${mote(tx + trx * .18, ty - tr * .7, 2.2, -2.9)}${mote(tx - trx * .3, ty + tr * .35, 2.4, -3.9)}</g>`;
    }
    return pod ? podiumArt(l, st, id, x) : discArt(l, st, id, x);
  }

  /* ================================================================== UI parts */
  const seg = (action, values, cur, labelKey, pre = '') => `<div class="seg w-seg" role="group" aria-label="${P.esc(P.t(labelKey))}">` +
    values.map(v => `<button type="button" data-action="${action}" data-v="${v}" aria-pressed="${cur === v}">${P.esc(P.t(pre + v))}</button>`).join('') + `</div>`;

  function bridgeCard() {
    const b = W.bridge, fresh = W.fresh.planks;
    // Phase 6.1: an illustrated bridge — flat-shaded wooden planks with a darker lower edge, recessed empty slots,
    // teal posts with honey caps, a rope rail with hangers and a soft water band. Same anchors and classes as before.
    let planks = '';
    for (let i = 0; i < PLANKS; i++) {
      const x = 34 + i * 19.4, on = i < b.built, last = i === PLANKS - 1;
      const [f, lo, hi] = last ? ['#FFC83D', '#DB9A2C', '#FFE7A0'] : i % 2 ? ['#CF8A4A', '#A9652E', '#E6AC70'] : ['#D99A58', '#B06F35', '#EDBB80'];
      planks += on ? `<g class="w-bplank${fresh.includes(i) ? ' is-new' : ''}" style="--d:${fresh.indexOf(i) * .14}s">` +
          `<rect x="${x}" y="48.6" width="17.4" height="11.4" rx="2.6" fill="${lo}"/><rect x="${x}" y="47" width="17.4" height="10" rx="2.6" fill="${f}"/>` +
          `<path d="M${rd(x + 3)} ${50}H${rd(x + 11)}" stroke="${hi}" stroke-width="1.6" stroke-linecap="round"/>` +
          (last ? `<path d="${STAR_D}" transform="translate(${rd(x + 8.7)} 52.4) scale(.26)" fill="#FFFBEA"/>` : `<circle cx="${rd(x + 3.4)}" cy="54.4" r="1.1" fill="${lo}"/><circle cx="${rd(x + 14)}" cy="54.4" r="1.1" fill="${lo}"/>`) + `</g>`
        : `<rect x="${x + .6}" y="49" width="16.2" height="9" rx="2.4" fill="#EADFC8"/><rect x="${x + .6}" y="49" width="16.2" height="2.6" rx="1.3" fill="#D9CAAB"/>`;
    }
    const nx = 34 + b.built * 19.4 + 8.7, done = b.built >= PLANKS;
    const post = x => `<rect x="${x}" y="20" width="14" height="52" rx="4" fill="#0F6B63"/><rect x="${x}" y="18" width="14" height="50" rx="4" fill="#23A091"/>` +
      `<rect x="${x + 9}" y="22" width="3.4" height="44" rx="1.7" fill="#1A897D"/><rect x="${x + 2.6}" y="22" width="2.2" height="30" rx="1.1" fill="#5FC8B9"/>` +
      `<circle cx="${x + 7}" cy="17" r="7" fill="#DB9A2C"/><circle cx="${x + 7}" cy="15.6" r="6.4" fill="#FFC83D"/><circle cx="${x + 5}" cy="13.8" r="1.8" fill="#FFE7A0"/>`;
    const rope = done ? 'M27 24Q160 -2 293 24' : 'M27 24Q160 18 293 24';
    const hangers = [70, 115, 160, 205, 250].map(x => { const t = (x - 27) / 266, y = rd((1 - t) * (1 - t) * 24 + 2 * t * (1 - t) * (done ? -2 : 18) + t * t * 24); return `M${x} ${y}V47`; }).join('');
    const crane = done ? `<path d="M22 4l15 5.6-15 5.6Z" fill="#F26B4F" class="w-pennant"/><path d="M285 4l15 5.6-15 5.6Z" fill="#FFC83D" class="w-pennant"/><path d="M22 4v12M285 4v12" stroke="#5A3214" stroke-width="1.6" stroke-linecap="round"/>` :
      `<path d="M${nx} 6V14" stroke="#5A3214" stroke-width="1.8"/><rect x="${nx - 26}" y="2" width="44" height="6" rx="3" fill="#DB9A2C"/><rect x="${nx - 26}" y="1.4" width="44" height="4.6" rx="2.3" fill="#FFC83D"/>` +
      `<g class="w-hook" style="transform-origin:${nx}px 7px"><path d="M${nx} 7V30" stroke="#5A3214" stroke-width="1.4"/><rect x="${nx - 8.7}" y="31.2" width="17.4" height="9" rx="2.4" fill="#B06F35"/><rect x="${nx - 8.7}" y="30" width="17.4" height="8" rx="2.4" fill="#D99A58"/></g>`;
    return `<section class="a-card w-bridgecard"><div class="w-cardhead"><div><p class="a-kicker">${P.t('bridgeTitle')}</p><h2 class="w-h2">${P.t('planks', b.built, PLANKS)}</h2></div><span class="w-pill">${icon('sparkle')}${P.t('streakDays', P.S.streak)}</span></div>` +
      `<svg class="w-bridgesvg" viewBox="0 0 320 84" role="img" aria-label="${P.esc(P.t('planks', b.built, PLANKS))}">` +
      `<path d="M0 68q20-5 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V84H0Z" fill="#BFE6EC"/><path d="M0 74q20-4 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V84H0Z" fill="#A6DAE3"/>` +
      `<path class="w-water" d="M6 76q14-4 28 0M92 79q14-4 28 0M182 76q14-4 28 0M262 79q14-4 28 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>` +
      `<path d="M30 58.4H290" stroke="#8A5A2B" stroke-width="3.4" stroke-linecap="round"/>` +
      `<path d="${hangers}" stroke="#A97A4A" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="${rope}" fill="none" stroke="#8A5A2B" stroke-width="3.2" stroke-linecap="round"/><path d="${rope}" fill="none" stroke="#C99A62" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="3 3"/>` +
      planks + post(20) + post(286) + crane + `</svg>` +
      `<p class="a-sub">${done ? P.t('bridgeDone') : P.t('bridgeHow', b.daily, b.lessons)}</p></section>`;
  }

  /** Phase 6.1: region medals in the plate language — a green rosette medal with ribbon tails (explored), a honey star
   * (you are here), a stone disc with a lock (not yet). The state is also written beside it, never colour alone. */
  function regionMedal(st) {
    const k = st === 'done' ? 'rosette' : st === 'now' ? 'star' : 'disc', R = k === 'star' ? 13.6 : 14;
    const b = (st === 'done' ? PL.done : st === 'now' ? PL.current : PL.locked).b, d = badgeD(k, R);
    const lw = k === 'star' ? ` stroke-width="3.6" stroke-linejoin="round"` : '';
    const sh = (f, x = '') => `<path d="${d}" fill="${f}"${lw ? ` stroke="${f}"${lw}` : ''}${x}/>`;
    const tails = st === 'done' ? `<path d="M-8.6 6.4-12 21l4.6-2.4 3 4 3-13.4Z" fill="#0F6B63"/><path d="M8.6 6.4 12 21l-4.6-2.4-3 4-3-13.4Z" fill="#F26B4F"/>` : '';
    const glyph = st === 'done'
      ? `<circle r="9.6" fill="${b[1]}"/><path d="M-5 .6l3.4 3.4 6.8-7" fill="none" stroke="${b[2]}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.4)"/><path d="M-5 .6l3.4 3.4 6.8-7" fill="none" stroke="#FFFBEA" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
      : st === 'now'
        ? `<path d="${badgeD('star', R * .62)}" fill="${b[3]}" stroke="${b[3]}" stroke-width="2" stroke-linejoin="round" transform="translate(0 .6)"/><circle cy="1" r="2.6" fill="#C77A16"/>`
        : `<circle r="10.6" fill="${b[1]}"/><path d="M-3.4-1.2v-2.6a3.4 3.4 0 0 1 6.8 0v2.6" fill="none" stroke="#8D8577" stroke-width="2.4"/><rect x="-5.4" y="-1.8" width="10.8" height="8.4" rx="2.4" fill="#8D8577"/><circle cy="2.2" r="1.3" fill="#E4DFD5"/>`;
    return `<svg class="w-medal" viewBox="-20 -18 40 42" aria-hidden="true" focusable="false">${tails}${sh(b[2], ' transform="translate(0 2.2)"')}${sh(b[0])}${glyph}</svg>`;
  }

  function journeyCard(cls = '') {
    return `<section class="a-card w-journey ${cls}"><p class="a-kicker">${P.t('journeyKicker')}</p><h2 class="w-h2">${P.t('journeyTitle')}</h2><ol class="w-regions">` +
      REGIONS.map(r => {
        const i = W.R[r.id];
        const state = i.st === 'done' ? P.t('rs_done') : i.st === 'now' ? P.t('rs_now', i.done, i.total) : i.st === 'future' ? P.t('rs_future') : P.t('rs_locked');
        const what = i.st === 'locked' || i.st === 'future' ? P.t('ru_' + r.id) : P.t('rc_' + r.id);
        return `<li class="w-region is-${i.st}"><span class="w-region-dot" aria-hidden="true">${regionMedal(i.st)}</span>` +
          `<span class="w-region-txt"><b>${P.t('r_' + r.id)}</b><small class="w-region-state">${state}</small><small>${what}</small></span>` +
          `<span class="w-stagebar" aria-hidden="true">${[1, 2, 3].map(k => `<i class="${i.stage >= k ? 'on' : ''}"></i>`).join('')}</span></li>`;
      }).join('') + `</ol></section>`;
  }

  function surprisesCard() {
    const n = W.found.size;
    return `<section class="a-card w-surprises"><div class="w-cardhead"><div><p class="a-kicker">${P.t('surprisesTitle')}</p><h2 class="w-h2">${P.t('found', n, SPOTS.length)}</h2></div><span class="w-spark-ic">${icon('sparkle')}</span></div>` +
      `<ul class="w-found">${SPOTS.map(s => {
        const f = W.found.has(s.id);
        return `<li class="${f ? 'is-found' : ''}">${icon(f ? IC_KIND[s.kind] : 'lock')}<span>${f ? P.esc(s.title[P.S.lang]) : P.t('r_' + regionAt(s.at[1]).id)}</span></li>`;
      }).join('')}</ul><p class="a-sub">${P.t('surpHint')}</p></section>`;
  }

  function labCard(sfx = '') {
    return `<section class="a-card w-lab"><p class="a-kicker">${P.t('labKicker')}</p><h2 class="w-h2">${P.t('labTitle')}</h2><p class="a-sub">${P.t('labDesc')}</p>` +
      `<div class="w-labrow"><span>${P.t('timeLbl')}</span>${seg('time', ['auto', ...TIMES], W.time, 'timeLbl', 't_')}</div>` +
      `<div class="w-labrow"><span>${P.t('styleLbl')}</span><small class="w-cmp-txt">${P.t('compareTxt')}</small><div class="w-cmp">${[['flat', 'cmpFlat'], ['clay', 'cmpClay'], ['plush', 'cmpPlush']].map(([k, l]) =>
        `<a class="w-chipbtn" href="../concept-a-evolution/index.html?world=ro0&amp;style=${k}&amp;lang=${P.S.lang}">${P.t(l)}${icon('arrow')}</a>`).join('')}</div></div>` +
      weatherControls(sfx) + lifePanel() +
      `<div class="w-labrow"><span>${P.t('detailLbl')}</span>${seg('detail', ['rich', 'lite'], W.detail, 'detailLbl', 'dt_')}<small class="a-sub">${P.t('detailDesc')}</small></div>` +
      `<div class="w-labrow"><span>${P.t('stageLbl')}</span>${seg('stage', ['start', 'today', 'bridge', 'town', 'end'], W.stage, 'stageLbl', 'st_')}</div>` + dragonLab(sfx) +
      `<div class="w-labrow"><span>${P.t('audioTitle')}</span><button type="button" class="w-chipbtn" data-action="audio" id="audio-lab${sfx}">${icon(soundState() === 'on' ? 'speaker' : 'speakerOff')}${P.t('audioBtn')}</button></div>` +
      `<div class="w-labrow"><span>${P.t('cineLbl')}</span><button type="button" class="w-chipbtn w-cinebtn" data-action="cineplay" id="cine-play${sfx}">${icon('sparkle')}${P.t('playCine')}</button></div></section>`;
  }

  /** Design Lab readout of the environmental simulation: who is where, and why. */
  function lifePanel() {
    const L = W.life, n = { out: 0, shelter: 0, in: 0 }, rows = [];
    let wx = null;
    LIFE.forEach(s => {
      const r = L.res[s.id]; if (r.place === 'absent') return;
      n[r.place]++;
      if (['storm', 'wind', 'rain', 'snow', 'fog'].includes(r.why) && r.place !== 'out') wx = wx || r.why;
      if (s.label === null) return;
      const act = P.t('act_' + r.act);
      rows.push(`<li class="is-${r.place}"><b>${P.esc(P.t(s.label || 'role_' + s.role))}</b> <span>${P.esc(r.place === 'shelter' ? P.t('lifeShelter', act) : act)}</span></li>`);
    });
    const why = wx ? P.t('lifeWhy', P.t('wx_' + (wx === 'wind' ? 'wind' : wx))) : L.ctx.phase === 'night' ? P.t('lifeNight') : P.t('lifeSched');
    return `<div class="w-labrow w-life"><span>${P.t('lifeLbl')}</span><p class="w-life-sum" role="status"><b>${P.t('lifeCounts', n.out, n.shelter, n.in)}</b><small>${P.esc(why)}</small></p>` +
      `<details class="w-life-list"><summary>${P.t('lifeMore')}</summary><ul>${rows.join('')}</ul></details><p class="a-sub">${P.t('lifeNote')}</p></div>`;
  }

  const hhmm = m => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
  const srcKey = st => (st.status === 'fallback' ? 'fallback' : st.mode === 'manual' ? 'manual' : st.status === 'live' ? 'live' : 'simulated');
  function weatherPill() {
    const w = W.wx, st = WX.state, src = srcKey(st);
    // Simulated/manual weather shows the season-plausible temperature the living world uses (live data as reported).
    const temp = src === 'live' || !W.life ? w.tempC : Math.round(W.life.ctx.tempC);
    return `<p class="w-wxpill is-${src}" aria-label="${P.esc(P.t('wxAria', P.t('wx_' + w.condition), temp, P.t('wxStatus', P.t('src_' + src))))}">` +
      `<span aria-hidden="true">${icon(wxIcon(w))}${temp}°</span><em aria-hidden="true">${P.t('src_' + (src === 'fallback' ? 'simulated' : src))}</em></p>`;
  }
  function weatherControls(sfx) {
    const st = WX.state, w = W.wx;
    return `<div class="w-labrow"><span>${P.t('wxModeLbl')}</span>${seg('wxmode', ['auto', 'manual'], st.mode, 'wxModeLbl', 'wm_')}</div>` +
      `<div class="w-labrow"><span>${P.t('weatherLbl')}</span>${seg('wxcond', PODWEATHER.CONDITIONS, st.mode === 'manual' ? st.manual.condition : '', 'weatherLbl', 'wx_')}</div>` +
      `<div class="w-labrow"><span>${P.t('seasonLbl')}</span>${seg('season', ['auto', ...PODWEATHER.SEASONS], st.manual.season, 'seasonLbl', 'se_')}</div>` +
      `<div class="w-labrow"><span>${P.t('festiveLbl')}</span>${seg('festive', ['auto', 'on', 'off'], W.festive, 'festiveLbl', 'fe_')}</div>` +
      `<div class="w-labrow"><label for="w-city${sfx}">${P.t('cityLbl')}</label><select id="w-city${sfx}" class="w-select" data-city>${PODWEATHER.CITIES.map(c => `<option value="${c.id}"${c.id === st.cityId ? ' selected' : ''}>${P.esc(c.name)}</option>`).join('')}</select></div>` +
      `<div class="w-labrow w-liverow"><span><b>${P.t('liveLbl')}</b><small>${P.t('liveDesc')}</small></span><button type="button" class="switch" role="switch" aria-checked="${st.liveOptIn}" data-action="wxlive" id="wx-live${sfx}"><span class="sr-only">${P.t('liveLbl')}</span></button></div>` +
      `<p class="w-wxstatus is-${srcKey(st)}" role="status">${icon(wxIcon(w))}<span><b>${P.t('wx_' + w.condition)} · ${w.tempC} °C · ${P.t('se_' + w.season)}</b><small>${P.t('wxStatus', P.t('src_' + srcKey(st)))} · ${P.t('sunLine', hhmm(w.sunrise), hhmm(w.sunset))}</small></span></p>` +
      `<p class="a-sub">${P.t('wxNever')}</p>`;
  }

  function helloCard() {
    const [acc, why] = P.S.outfit !== 'none' ? [P.S.outfit, 'manual'] : outfitReason(P.S);
    const anims = ['wave', 'nod', 'celebrate', 'point'], anim = anims[W.poke % anims.length], ctxK = W.life.podi;
    return `<section class="a-card w-hello"><div class="w-hello-stage">` +
      `<button type="button" class="w-poke" data-action="poke" aria-label="${P.esc(P.t('pokePodi'))}"><span class="w-pctx pc-${ctxK}">${P.podi({ anim, mood: W.poke ? 'happy' : podiMood(ctxK) || 'idle', size: 76, medal: P.S.tier })}${podiCue(ctxK)}</span></button>` +
      `<span class="w-hello-av">${AVATAR.render(W.avatar, { style: W.style, size: 46, anim: W.poke % 2 ? 'wave' : 'idle', weather: gearCond() })}</span></div>` +
      `<div class="w-hello-copy"><p class="a-kicker">${icon(TIME_IC[timeNow()], 'w-kic')}${P.esc(P.t('helloName', W.name))}</p><p class="a-msg">${P.esc(P.podiLine())}</p>` +
      (ctxK !== 'idle' ? `<p class="w-podictx">${P.esc(P.t('podi_' + ctxK))}</p>` : '') +
      growLine() +
      `<button type="button" class="w-chipbtn" data-action="studio" id="studio-open">${icon('shirt')}${P.t('editChar')}</button></div></section>`;
  }

  function worldBar() {
    return `<button type="button" class="w-worldbtn" data-action="worlds" id="worlds-open">${icon('globe')}<span><small>${P.t('worldKicker')}</small><b>Română de la 0</b></span>${icon('chev', 'w-chev')}</button>`;
  }

  /* ================================================================== world selection */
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

  function worldsScreen() {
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

  /* ================================================================== overlays: avatar studio + surprise */
  const AV = AVATAR.OPTIONS;
  function optBtn(k, v, inner, labelTxt, locked) {
    const on = W.avatar[k] === v;
    return `<li><button type="button" class="w-opt${locked ? ' is-locked' : ''}" data-action="av" data-k="${k}" data-v="${v}" aria-pressed="${on}"${locked ? ' aria-disabled="true"' : ''}>` +
      `<span class="w-opt-art">${inner}</span><span class="w-opt-l">${P.esc(labelTxt)}</span>${locked ? `<span class="w-opt-lock">${icon('lock')}${P.t('lockedFind')}</span>` : ''}</button></li>`;
  }
  const swatches = (k, list) => `<ul class="w-swatches">${list.map((c, i) => `<li><button type="button" class="w-sw" style="--c:${c}" data-action="av" data-k="${k}" data-v="${i}" aria-pressed="${W.avatar[k] === i}" aria-label="${P.esc(P.t('swatch', i + 1))}"></button></li>`).join('')}</ul>`;
  const group = (key, body) => `<fieldset class="w-group"><legend>${P.t(key)}</legend>${body}</fieldset>`;
  const tryOn = patch => AVATAR.render(Object.assign({}, W.avatar, patch), { style: W.style, bust: true, size: 52, anim: 'still' });
  const tryBody = patch => AVATAR.render(Object.assign({}, W.avatar, patch), { style: W.style, size: 34, anim: 'still' });

  function studioPanel() {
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

  function spotHTML(o) {
    const s = SPOTS.find(x => x.id === o.id), L = P.S.lang, other = L === 'hu' ? 'ro' : 'hu';
    let body = '';
    if (s.kind === 'words') body = `<ul class="word-list">${s.words.map(w => `<li><span class="w-ro" lang="ro">${w[0]}</span><span class="w-hu" lang="hu">${w[1]}</span></li>`).join('')}</ul>`;
    else if (s.kind === 'dialog') body = `<ol class="w-dialog">${s.lines.map((l, i) => `<li class="${i % 2 ? 'is-them' : 'is-you'}"><span lang="ro">${P.esc(l[0])}</span><small lang="hu">${P.esc(l[1])}</small></li>`).join('')}</ol>`;
    else body = `<p class="sheet-text">${P.esc(s.body[L])}</p>`;
    const item = s.item ? s.item[1] : null;
    if (item) body = `<div class="w-reward">${tryOn({ [s.item[0]]: item })}<span><b>${P.t('unlocked', P.t('v_' + item))}</b></span></div>` + body;
    const wearing = item && W.avatar[s.item[0]] === item;
    return `<div class="pod-backdrop" data-action="close"></div><section class="pod-sheet w-spotsheet w-k-${s.kind}" role="dialog" aria-modal="true" aria-labelledby="spot-title"><div class="sheet-grip" aria-hidden="true"></div>` +
      `<header class="sheet-head"><div class="w-spot-badge" aria-hidden="true">${icon(IC_KIND[s.kind])}</div><div class="sheet-titles"><p class="sheet-kicker">${P.t('k_' + s.kind)} · ${P.t('r_' + regionAt(s.at[1]).id)}</p>` +
      `<h2 id="spot-title" tabindex="-1">${P.esc(s.title[L])}</h2><p class="sheet-other" lang="${other}">${P.esc(s.title[other])}</p></div>` +
      `<button type="button" class="icon-btn" data-action="close" aria-label="${P.t('close')}">${P.icon('x')}</button></header>` +
      `<div class="sheet-body">${body}</div><footer class="sheet-foot">` +
      (item && !wearing ? `<button type="button" class="btn btn-primary btn-block" data-action="wear" data-id="${s.id}">${icon('shirt')}${P.t('wearIt')}</button>` : `<button type="button" class="btn btn-primary btn-block" data-action="close">${P.t('gotIt')}</button>`) +
      `</footer></section>`;
  }

  /* ================================================================== cinematic: "The bridge" (Living Picture-Book)
   * One continuous camera, layered 2D only (no fake 3D). Timeline (ms from the overlay opening):
   *   lead-in   map zooms onto the learner's avatar, then an iris opens into the illustrated scene
   *   0–2200    bridgehead, close and high: the golden keystone plank drops in, planks ripple, Podi hops
   *   2200–5400 the crossing: avatar and Podi (seen from behind) walk onto the bridge; the camera
   *             dollies with them, so each plane scales about the horizon by its depth
   *   5400–8600 over-the-shoulder reveal: fog flats slide apart, lights pop on in sequence, the flag
   *             unfurls, townsfolk come out and wave, storks lift off, Podi turns to the learner
   *   8600–     front-on celebration: confetti, achievement title, Continue
   * Skippable at any moment; reduced motion shows the final frame only. Weather, season and time apply. */
  const CINE = { bridge: { region: 'town' }, B: 8600, END: 10400 };

  function startCine(id) {
    if (!P || P.S.overlay || W.screen !== 'world') return;
    const red = reduced(), map = document.querySelector('.w-mapcard .map'), mk = document.querySelector('.w-world .pod-marker');
    const go = () => { if (P.S.overlay) return; W.cine = { id, shot: red ? 'b' : 'a', end: red }; P.openOverlay({ type: 'cine', id }, null); runCine(); };
    if (!red && map && mk) {
      mk.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setTimeout(() => {
        map.style.setProperty('--zx', mk.style.left); map.style.setProperty('--zy', mk.style.top);
        map.classList.add('is-zoomed');
        setTimeout(go, 900);
      }, 420);
    } else go();
  }
  function runCine() {
    const tok = ++W.cineTok, el = () => document.querySelector('.w-cine');
    cineAudio(tok);
    if (!W.cine || W.cine.end) return;
    setTimeout(() => { if (tok !== W.cineTok || !W.cine) return; W.cine.shot = 'b'; const e = el(); if (e) e.dataset.shot = 'b'; }, CINE.B);
    setTimeout(() => {
      if (tok !== W.cineTok || !W.cine) return; W.cine.end = true;
      const e = el(); if (e) { e.classList.add('is-end'); const b = e.querySelector('.w-cine-continue'); if (b) b.focus({ preventScroll: true }); }
    }, CINE.END);
  }
  /** Cinematic sound: everything goes through one cine group so Skip/Escape silences it within ~30 ms. */
  function cineAudio(tok) {
    if (!AUD || !AUD.active || !W.cine) return;
    AUD.cineStart();
    const C = { cine: true }, at = s => Object.assign({ at: s }, C);
    if (W.cine.end) { AUD.play('effects', 'cine.reveal', C); return; }                 // reduced motion: final frame, one chord
    AUD.play('music', 'cine.swell', C);                                              // musical build-up under the bridgehead shot
    AUD.play('effects', 'sfx.plank', at(.35)); AUD.play('effects', 'sfx.plank', at(.62));       // keystone drops, planks ripple
    for (let s = 2.3; s < 5.3; s += .46) AUD.play('effects', 'sfx.step', Object.assign({ wood: true }, at(s)));   // the crossing
    AUD.play('effects', 'cine.air', at(5.0));                                         // fog flats part
    AUD.play('effects', 'cine.reveal', at(5.6)); AUD.play('effects', 'sfx.achievement', at(8.7));
    setTimeout(() => { if (tok === W.cineTok && W.cine) { W.cineRegion = 'town'; updateScape(); } }, 5400);   // ambience crosses into the town
  }
  function endCine() {
    if (AUD) AUD.cineStop(W.cine && W.cine.end ? 'finished' : 'skipped');
    W.cineRegion = null; updateScape();
    W.cine = null; W.cineTok++;
    const map = document.querySelector('.w-mapcard .map');
    if (map && map.classList.contains('is-zoomed')) { map.classList.add('is-returning'); map.classList.remove('is-zoomed'); setTimeout(() => map.classList.remove('is-returning'), 1400); }
    setTimeout(() => refocus('.cp-current'), 60);
  }

  /** Number the windows of a scene so they light up one after another. */
  const seqWindows = (svg, start = 0) => { let i = start; return svg.replace(/class="w-win"/g, () => `class="c-win" style="--i:${i++}"`); };
  const layer = (cls, k, inner, extra = '') => `<svg class="cl ${cls}" style="--k:${k}" viewBox="0 0 900 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;

  function cineScene(wx) {
    const snow = wx.condition === 'snow', winter = wx.season === 'winter' || snow;
    const hill = (x0, x1, top, lit, sh) => { const xc = (x0 + x1) / 2; return `<path d="M${x0} 344Q${xc} ${top} ${x1} 344Z" fill="${sh}"/><path d="M${x0} 344Q${xc - (x1 - x0) * .08} ${top + 6} ${xc + (x1 - x0) * .12} ${rd((top + 344) / 2 - 6)}Q${xc - (x1 - x0) * .04} 300 ${xc + (x1 - x0) * .02} 344Z" fill="${lit}"/>`; };
    const far = layer('cl-far', .1, `<g class="k-hills">${hill(-120, 360, 150, 'var(--h1)', 'var(--h1s)')}${hill(520, 1020, 140, 'var(--h1)', 'var(--h1s)')}${hill(200, 700, 196, 'var(--h2)', 'var(--h2s)')}</g>` +
      [[96, 318], [130, 322], [770, 320], [812, 316]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(1.6)">${poplar([0, 0], i)}</g>`).join(''));
    // Town on the far bank, drawn with the same map rig at 2.4× so the map and the film are one world.
    const bunting = `<g class="c-bunting"><path d="M-62 -26Q-30 -16 0 -24T58 -26" fill="none" stroke="${K.ink}" stroke-width=".5"/>` +
      Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = -60 + t * 116, y = -25 + Math.sin(t * Math.PI) * 4.6; return `<path style="--i:${i}" d="M${rd(x - 2.4)} ${rd(y)}h4.8l-2.4 4.4Z" fill="${[K.yel, K.coral, K.teal, K.cream][i % 4]}"/>`; }).join('') + `</g>`;
    const welcome = [[-46, 3, { skin: 0, top: TOPS[4], hat: 'chef', apron: '#fff' }], [-28, 5, { skin: 3, top: TOPS[2], kid: true, act: 'hop' }], [34, 4, { skin: 2, top: TOPS[5], hat: 'kerchief', hatC: K.yel, dress: true, flip: true }],
      [50, 2, { skin: 4, top: TOPS[0], hat: 'cap', hatC: K.yel, flip: true }], [64, 5, { skin: 1, top: TOPS[1], kid: true, flip: true, bun: true, dress: true }]]
      .map(([x, y, o], i) => `<g class="c-welcome" style="--i:${i}">${folk(x, y, Object.assign({ act: o.act || 'wave', d: -i * .3 }, o))}</g>`).join('');
    let town = bld(-86, -4, { w: 24, h: 12, roof: [K.terra, K.terraS], chimney: true, smoke: false }) + bld(-60, -6, { w: 22, h: 17, roof: [K.yel, K.yelS] }) +
      bld(48, -6, { w: 24, h: 15, roof: [K.tealL, K.tealS], chimney: true, smoke: false, extra: winter ? '' : `<g class="c-nest"><path d="M50 -38h10l-1.4 2.6h-7.2Z" fill="${K.wood}"/></g>` }) +
      bld(78, -3, { w: 26, h: 12, roof: [K.coral, K.terraS] }) + tower(true, [-4, 0]) +
      bld(-34, 0, { w: 26, h: 13, roof: [K.ochre, K.ochreS], boxes: true, extra: `<path d="M-46 -8h24l-1.4 4h-21.2Z" fill="${K.cream}"/>` + [0, 1, 2].map(i => `<path d="M${-46 + i * 8} -8h4l-.4 4h-4Z" fill="${K.coral}"/>`).join('') }) +
      bld(24, 1, { w: 24, h: 15, roof: [K.terra, K.terraS], boxes: true }) + bunting + welcome;
    town = seqWindows(town);
    const lampsT = [[-58, 4], [10, 5], [72, 4]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><path d="M0 0v-12" stroke="${K.ink}" stroke-width="1"/><rect class="c-lamp" style="--i:${i + 3}" x="-1.6" y="-14.6" width="3.2" height="3" rx=".8"/></g>`).join('');
    const townL = layer('cl-town', .3, `<path d="M180 334Q450 312 720 334V352H180Z" fill="var(--bank)"/><path d="M180 344Q450 330 720 344V352H180Z" fill="var(--banks)"/>` +
      [[214, 330, 1.7], [252, 334, 1.3], [662, 332, 1.6], [700, 334, 1.2]].map(([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})">${treeArt({ x: 0, y: 0, s: .7 + i % 2 * .2 }, i, W.R).replace(/class="w-tree[^"]*"/, 'class="c-tree"')}</g>`).join('') +
      `<g transform="translate(450 334) scale(2.4)">${town}${lampsT}</g>`);
    // Glow for windows and lamps: same plane and motion as the town, above the night tint.
    const glowT = layer('cl-town cl-glow', .3, `<g transform="translate(450 334) scale(2.4)">` + (town.match(/<rect class="c-win" style="--i:\d+" x="[-\d.]+" y="[-\d.]+"/g) || []).map(m => {
      const [, i, x, y] = m.match(/--i:(\d+)" x="([-\d.]+)" y="([-\d.]+)"/); return `<circle class="c-glow" style="--i:${i}" cx="${rd(+x + 2.1)}" cy="${rd(+y + 2.1)}" r="7" fill="url(#c-glow)"/>`;
    }).join('') + `</g><defs><radialGradient id="c-glow"><stop offset="0" stop-color="#FFD873" stop-opacity=".8"/><stop offset="1" stop-color="#FFD873" stop-opacity="0"/></radialGradient></defs>`);
    // Fog flats: picture-book clouds that slide apart.
    const cloud = (x, y, s, dir) => `<g class="c-fogflat" style="--dir:${dir}"><g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 20a22 22 0 0 1 14-34 30 30 0 0 1 54-10 24 24 0 0 1 42 12 18 18 0 0 1 10 32Z" fill="#E6E2D8"/>` +
      `<path d="M-60 14a22 22 0 0 1 14-34 30 30 0 0 1 54-10 24 24 0 0 1 42 12 18 18 0 0 1 10 32Z" fill="${K.cream}"/></g></g>`;
    const fogL = layer('cl-fog', .32, cloud(330, 270, 1.9, -1) + cloud(560, 250, 1.7, 1) + cloud(450, 300, 2.2, -1) + cloud(250, 300, 1.4, -1) + cloud(660, 300, 1.5, 1) + cloud(450, 200, 1.4, 1));
    // River and the bridge in perspective; plank 0 is the far (keystone) end.
    let planks = '';
    for (let k = 0; k <= 12; k++) {
      const f0 = Math.pow(k / 13, 1.5), f1 = Math.pow((k + .78) / 13, 1.5), y0 = 338 + f0 * 262, y1 = 338 + f1 * 262, xl0 = 428 - f0 * 150, xr0 = 472 + f0 * 150, xl1 = 428 - f1 * 150, xr1 = 472 + f1 * 150;
      const key = k === 0, lit = key ? K.yel : k % 2 ? '#CCA26A' : K.wood, sh = key ? K.yelS : K.woodS, th = rd(1.2 + f1 * 7);
      planks += `<g class="c-plank${key ? ' c-key' : ''}" style="--i:${k}"><path d="M${rd(xl0)} ${rd(y0)}H${rd(xr0)}L${rd(xr1)} ${rd(y1)}H${rd(xl1)}Z" fill="${lit}"/><path d="M${rd(xl1)} ${rd(y1)}H${rd(xr1)}v${th}H${rd(xl1)}Z" fill="${sh}"/></g>`;
    }
    const posts = [0, 3, 6, 9, 12].map(k => { const f = Math.pow(k / 13, 1.5), y = 338 + f * 262, xl = 428 - f * 150, xr = 472 + f * 150, h = 8 + f * 46, w = rd(2 + f * 7);
      return `<rect x="${rd(xl - w)}" y="${rd(y - h)}" width="${w}" height="${rd(h)}" rx="${w / 2}" fill="${K.tealS}"/><rect x="${rd(xr)}" y="${rd(y - h)}" width="${w}" height="${rd(h)}" rx="${w / 2}" fill="${K.teal}"/>`; }).join('');
    const rails = `<path d="M427 ${338 - 8}Q350 420 270 ${600 - 52}" stroke="${K.tealS}" stroke-width="3" fill="none"/><path d="M473 ${338 - 8}Q550 420 630 ${600 - 52}" stroke="${K.teal}" stroke-width="3" fill="none"/>`;
    const river = layer('cl-river', .55, `<path d="M0 334Q450 322 900 334V600H0Z" fill="var(--water)"/><path d="M0 334Q450 322 900 334V350Q450 338 0 350Z" fill="var(--waterl)"/>` +
      [[372, 9], [420, 11], [480, 7.5], [540, 10]].map(([y, sp], i) => `<path class="w-flow c-shine" d="M-20 ${y}q60-6 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0" style="--sp:${sp}s;--d:${-i * 2}s"/>`).join('') +
      `<path d="M424 338L268 600H632L476 338Z" fill="${K.ink}" opacity=".14" transform="translate(14 6)"/>${planks}${posts}${rails}` +
      `<g class="c-dust">${[[-1, 0], [1, 0], [-1.6, -1], [1.6, -1]].map(([dx, dy], i) => `<circle style="--dx:${dx};--dy:${dy}" cx="${450 + dx * 18}" cy="${344 + dy * 4}" r="${5 - i % 2}" fill="${K.cream}"/>`).join('')}</g>` +
      `<g class="c-ducks">${duck(220, 470, 0)}${duck(204, 480, -1, K.yelS)}</g>`);
    // Near bank: the bridgehead with grass, flowers and two lamp posts; it passes below camera as we cross.
    const near = layer('cl-near', .85, `<path d="M0 640V500Q180 466 300 476H600Q720 466 900 500V640Z" fill="var(--grass)"/><path d="M0 640V520Q180 492 300 500H600Q720 492 900 520V640Z" fill="var(--grasss)"/>` +
      `<path d="M300 476H600L700 640H200Z" fill="#EADBB4"/><path d="M308 478H592L680 640H220Z" fill="#F4EBD0"/>` +
      (winter ? '' : [[120, 540], [170, 580], [70, 600], [760, 556], [820, 590], [700, 600]].map(([x, y], i) => `<g class="c-flower" style="--d:${-i * .4}s"><path d="M${x} ${y + 12}v-10" stroke="${K.leafS}" stroke-width="2"/>${[[-5, 0], [5, 0], [0, -5]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="4.6" fill="${FLOWER_C[i % 4]}"/>`).join('')}<circle cx="${x}" cy="${y - 1}" r="2.4" fill="${K.yelS}"/></g>`).join('')) +
      [[40, 512], [860, 516]].map(([x, y], i) => `<g class="w-sway" style="--d:${-i}s">${[-8, 0, 8].map(dx => `<path d="M${x} ${y}q${dx} -22 ${dx * 1.8} -44" stroke="var(--reed)" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}</g>`).join('') +
      [[292, 480], [608, 480]].map(([x, y], i) => `<g><path d="M${x} ${y}v-60" stroke="${K.ink}" stroke-width="5" stroke-linecap="round"/><path d="M${x - 9} ${y - 60}h18l-4-10h-10Z" fill="${K.ink}"/><rect class="c-lamp" style="--i:${i}" x="${x - 6}" y="${y - 58}" width="12" height="9" rx="2"/></g>`).join(''));
    // Storks and a flock lift off from the town once the fog parts.
    const flock = `<div class="c-flock" aria-hidden="true">${[0, 1].map(i => `<svg class="c-flystork" style="--i:${i}" viewBox="-14 -12 28 20"><path class="c-wing" d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-12 -6.4l-1.6 1.6 3 .2Z" fill="${K.ink}"/>` +
      `<path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/><path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="${K.coral}" stroke-width="1" fill="none"/><path d="M-6 .4l-5 2M-6 .6l-5 2.6" stroke="${K.coral}" stroke-width=".8"/>` +
      `<path class="c-wing" d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="${K.ink}"/></svg>`).join('')}` +
      [0, 1, 2, 3].map(i => `<svg class="c-flybird" style="--i:${i}" viewBox="0 0 20 8"><path d="M1 6q4-6 9 0 5-6 9 0" stroke="${K.ink}" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`).join('') + `</div>`;
    return [far + townL + fogL + river + near, glowT + flock];
  }
  /** Out-of-focus framing in the very front: two-tone leaves in the lower corners (no blur filters). */
  const cineFg = () => `<div class="cl cl-fg" style="--k:1.3" aria-hidden="true">` +
    `<svg class="fg-l" viewBox="0 0 200 200"><path d="M-20 210Q10 90 90 40Q60 120 70 210Z" fill="var(--fg)"/><path d="M-20 210Q40 120 150 96Q90 150 100 210Z" fill="var(--fgs)"/><path d="M-20 210Q0 150 40 110Q30 160 40 210Z" fill="var(--fg)"/></svg>` +
    `<svg class="fg-r" viewBox="0 0 200 200"><path d="M220 210Q190 90 110 40Q140 120 130 210Z" fill="var(--fgs)"/><path d="M220 210Q160 120 50 96Q110 150 100 210Z" fill="var(--fg)"/></svg></div>`;

  function cineHTML() {
    const c = W.cine || { shot: 'b', end: true }, wx = W.wx || WX.current(), tm = timeNow(), g = gearCond();
    const tier = P.S.tier ? P.t('tier' + P.S.tier[0].toUpperCase() + P.S.tier.slice(1)) : null;
    const wxLayer = (wx.condition === 'rain' || wx.condition === 'storm' ? `<div class="w-rain"><i></i><i></i></div>` : '') + (wx.condition === 'snow' ? `<div class="w-snow"><i></i><i></i></div>` : '') +
      (wx.condition === 'fog' ? `<div class="w-fogbands"><i></i><i></i><i></i></div>` : '') + (wx.condition === 'storm' ? `<div class="w-stormglow"></div>` : '');
    const clouds = [[8, 60, -10], [18, 80, -40], [4, 70, -25]].slice(0, wx.condition === 'sunny' ? 1 : 3).map(([top, dur, d]) => `<span class="w-cloud-track" style="top:${top}%;--dur:${dur}s;--d:${d}s"><span class="c-cloud"></span></span>`).join('');
    const confetti = Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100}%;--d:${(i * .17).toFixed(2)}s;--r:${(i * 47) % 360}deg;--c:${[K.yel, K.coral, K.teal, K.cream, K.lilac][i % 5]}"></i>`).join('');
    const motes = Array.from({ length: 10 }, (_, i) => `<i style="--x:${(i * 29 + 7) % 96}%;--y:${38 + (i * 17) % 44}%;--d:${(-i * .9).toFixed(1)}s;--s:${(.7 + (i % 3) * .3).toFixed(1)}"></i>`).join('');
    const pv = { medal: P.S.tier }, [scene, glow] = cineScene(wx);
    return `<section class="w-cine is-book${c.end ? ' is-end' : ''}${reduced() ? ' is-static' : ''}" data-shot="${c.shot}" data-time="${tm}" data-wx="${wx.condition}" data-season="${wx.season}" role="dialog" aria-modal="true" aria-labelledby="cine-title" aria-describedby="cine-desc">` +
      `<div class="c-sky" aria-hidden="true"><span class="c-sun"></span>${tm === 'night' ? '<span class="c-stars"></span>' : ''}${clouds}</div>` +
      `<div class="c-world"><div class="c-cam">${scene}` +
      `<div class="cl cl-chars" style="--k:1" aria-hidden="true"><span class="c-av">${AVATAR.render(W.avatar, { style: 'book', view: 'back', weather: g, size: 120, anim: 'idle' })}</span>` +
      `<span class="c-podi c-podi-back">${P.podi({ view: 'back', size: 140 })}</span><span class="c-podi c-podi-turn">${P.podi({ anim: 'point', mood: 'happy', size: 140 })}</span></div>` +
      `<div class="cl cl-hero" aria-hidden="true"><span class="c-av">${AVATAR.render(W.avatar, { style: 'book', weather: g, size: 130, anim: 'wave' })}</span><span class="c-podi">${P.podi(Object.assign({ anim: 'celebrate', mood: 'happy', size: 160 }, pv))}</span></div>` +
      cineFg() + `<div class="c-tint" aria-hidden="true"></div>${glow}</div></div>` +
      `<div class="c-wx" aria-hidden="true">${wxLayer}</div><div class="c-shade" aria-hidden="true"></div><div class="c-confetti" aria-hidden="true">${confetti}</div><div class="c-motes" aria-hidden="true">${motes}</div>` +
      `<div class="c-bars" aria-hidden="true"><i></i><i></i></div>` +
      `<div class="w-cine-title"><p class="w-cine-kicker">${P.t('cineChapter')}</p><h2 id="cine-title" tabindex="-1">${P.t('r_' + CINE.bridge.region)}</h2><p class="w-cine-sub">${P.t('cineSub')}</p>` +
      `<ul class="w-cine-chips"><li>${icon('check')}${P.t('achBridge')}</li>${tier ? `<li>${icon('sparkle')}${P.esc(P.t('achTest', tier))}</li>` : ''}<li>${icon('pin')}${P.t('achRegion', P.t('r_town'))}</li></ul>` +
      `<button type="button" class="btn btn-primary w-cine-continue" data-action="close">${P.t('cineContinue')}${P.icon('arrow')}</button></div>` +
      `<p id="cine-desc" class="sr-only">${P.esc(P.t('cineDesc'))}</p>` +
      `<button type="button" class="w-cine-skip" data-action="cineskip">${P.t('skip')}${icon('arrow')}</button></section>`;
  }

  /* ================================================================== progression previews (Design Lab) */
  function applyStage(k) {
    const S = P.S, L = P.LESSONS;
    const doneTo = { start: 0, today: 3, bridge: 6, town: 7, end: 9 }[k];
    L.forEach((l, i) => { S.status[l.id] = i < doneTo ? 'done' : i === doneTo ? 'current' : 'locked'; });
    S.streak = { start: 0, today: 4, bridge: 6, town: 9, end: 14 }[k];
    S.week = S.week.map((_, i) => (k === 'start' ? 0 : i < S.todayIdx ? 1 : i === S.todayIdx && k !== 'today' ? 1 : 0));
    S.today = k === 'start' || k === 'today' ? 0 : 30;
    S.tier = k === 'town' ? 'silver' : k === 'end' ? 'gold' : null;
    S.xp = { start: 0, today: 340, bridge: 430, town: 520, end: 640 }[k];
    S.markerFrom = null; S.scrolled = false; W.stage = k; W.stageJump = true;
  }

  /* ================================================================== render */
  function snapshot() {
    W.wx = WX.current();
    W.R = {}; REGIONS.forEach(r => { W.R[r.id] = regionInfo(r); });
    W.bridge = bridgeCount();
    simulate();
    syncDragon();
    const now = { built: W.bridge.built, stages: {}, open: {}, cur: P.currentIdx() };
    REGIONS.forEach(r => { now.stages[r.id] = W.R[r.id].stage; now.open[r.id] = W.R[r.id].st === 'now' || W.R[r.id].st === 'done'; });
    const p = W.prev;
    W.fresh = { planks: [], opened: [], grown: [], burst: null };
    if (p && !reduced()) {
      for (let i = p.built; i < now.built; i++) W.fresh.planks.push(i);
      REGIONS.forEach(r => { if (now.open[r.id] && !p.open[r.id]) W.fresh.opened.push(r.id); if (now.stages[r.id] > p.stages[r.id]) W.fresh.grown.push(r.id); });
      if (now.cur > p.cur) W.fresh.burst = P.LESSONS[p.cur].id;
    }
    W.announce = p ? { opened: REGIONS.filter(r => now.open[r.id] && !p.open[r.id]).map(r => r.id), bridge: p.built < PLANKS && now.built >= PLANKS } : { opened: [], bridge: false };
    W.prevStages = p ? p.stages : null;   // trees grow from the previous stage (W.prev is replaced below)
    W.prev = now;
  }

  /** Production lighting palette names (src/world/environment.ts): dawn sunrise · day daylight · dusk sunset · night moonlight. */
  const PALETTE = { dawn: 'sunrise', day: 'daylight', dusk: 'sunset', night: 'moonlight' };
  function render(p) {
    P = p;
    if (!W.motionInit) {
      W.motionInit = true;
      let saved = null; try { saved = localStorage.getItem(MOTION_KEY); } catch (e) { /* private mode */ }
      if (saved === 'calm') { p.S.calm = true; document.body.classList.add('is-calm'); }
    }
    if (W.screen === 'worlds') { W.prev = null; return worldsScreen(); }
    // Design Lab deep link: ?stage=start|today|bridge|town|end (same as the Progress preview buttons).
    if (!W.doneQ && /^[0-9]$/.test(q.get('done') || '')) { W.doneQ = true; W.stageQ = true; W.suppressCine = true; applyDone(+q.get('done')); }
    if (!W.stageQ && ['start', 'today', 'bridge', 'town', 'end'].includes(q.get('stage'))) { W.stageQ = true; W.suppressCine = true; applyStage(q.get('stage')); }
    snapshot();
    W.slimeFrom = captureSlimes();   // read before the DOM is replaced, so the selection slime continues from where it is
    W.cta = W.cta || { on: false, dir: 'down' };
    const t = p.t, S = p.S, pct = p.progressPct(), tm = timeNow();
    const learn = `${worldBar()}${helloCard()}
      <section class="a-card a-level"><div class="a-level-row"><div><p class="a-kicker">${t('level')}</p><h1 class="a-h1">${t('mapTitle')}</h1></div><span class="a-pct">${pct}%</span></div>
        <div class="a-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${t('level')}"><i style="width:${pct}%"></i></div><p class="a-sub">${t('lessonsOf', p.doneCount(), p.LESSON_COUNT)}</p></section>
      <section class="a-today a-only-mobile">
        <div class="a-card a-mini">${p.ring(44)}<span><b>${t('goal')}</b><small>${t('goalVal', Math.min(S.today, S.goal), S.goal)}</small></span></div>
        <div class="a-card a-mini"><span class="a-mini-ic">${uic('bridge')}</span><span><b>${t('planks', W.bridge.built, PLANKS)}</b><small>${t('streakDays', S.streak)}</small></span></div>
      </section>
      ${motionNote()}<section class="a-mapcard w-mapcard" aria-label="${t('mapTitle')}" data-time="${tm}" data-wx="${W.wx.condition}" data-season="${W.wx.season}" data-style="${W.style}" data-palette="${PALETTE[tm]}" data-detail="${W.detail}">
        <button type="button" class="w-timebtn" data-action="timecycle" id="time-btn" aria-label="${p.esc(t('timeBtn', t('t_' + tm)))}">${icon(TIME_IC[tm])}<span>${t('t_' + tm)}</span></button>
        ${weatherPill()}
        ${dressMap(p.map())}</section>
      <div class="a-jump${W.cta.on ? ' is-on' : ''}" data-dir="${W.cta.dir}">${jumpHtml(p)}</div>
      <div class="w-below a-only-mobile">${bridgeCard()}${journeyCard()}${surprisesCard()}${labCard('-m')}</div>
      <p class="a-note">${t('synthetic')}</p>`;
    const profile = `${worldBar()}<section class="a-card w-profile-char"><div class="w-profile-art">${AVATAR.render(W.avatar, { style: W.style, size: 64 })}${p.podi({ size: 70, anim: 'wave' })}</div>` +
      `<div><p class="a-kicker">${t('studioTitle')}</p><p class="a-msg">${p.esc(W.name)} · ${t('age_' + W.age)} · ${t('job_' + W.job)}</p><button type="button" class="btn btn-primary" data-action="studio" id="studio-open-2">${icon('shirt')}${t('editCharLong')}</button></div></section>${p.tabBody()}`;
    const body = S.tab === 'learn' ? learn : S.tab === 'profile' ? profile : worldBar() + p.tabBody();
    return `<div class="a-app w-world">
      <header class="a-top"><div class="a-brand">${p.logo('icon', 38)}</div><div class="a-chips">${chipsHtml(p)}${langHtml(p)}${soundBtn()}</div></header>
      <aside class="a-side"><div class="a-brand">${p.logo('full', 60)}</div>
        <nav class="a-sidenav" aria-label="${t('navLabel')}">${navHtml(p)}</nav>
        <div class="a-side-foot"><div class="a-chips">${chipsHtml(p)}</div><div class="g-side-row">${langHtml(p)}${soundBtn('sound-btn-d')}</div><p class="a-sub">${t('synthetic')}</p></div></aside>
      <main class="a-main" id="main">${body}</main>
      <aside class="a-rail" aria-label="${t('journeyTitle')}">
        <section class="a-card a-goal">${p.ring(72)}<div><p class="a-kicker">${t('goal')}</p><b>${t('goalVal', Math.min(S.today, S.goal), S.goal)}</b><small>${S.today >= S.goal ? t('goalDone') : t('todayLesson') + ': ' + p.esc(p.name(p.currentLesson()))}</small></div></section>
        ${bridgeCard()}${journeyCard()}${surprisesCard()}${labCard()}
      </aside>
      <nav class="a-bottom" aria-label="${t('navLabel')}">${navHtml(p)}</nav>
    </div>`;
  }

  /* ---------- cozy header + dock (Phase 4.4): light cream–mint glass, the POD picture-book icon family and a yellow
   * slime selection. Wraps the shared nav / chip / lang / jump markup — ids, actions, labels and destinations are unchanged. */
  const TABS = ['learn', 'practice', 'talk', 'opps', 'profile'];
  /** POD UI icons: tiny picture-book stickers on a 32 grid — flat lit + shade fills, one top-left light, small colour
   *  accents and a soft contour in each object's own deep tone (teal for paper and routes, bark for wood, honey for gold).
   *  Inline and id-free, so the same icon can appear in the dock and the desktop rail at once. */
  const UIC = {
    // Learning: a folded adventure map — a hill and a pond, a dashed teal route, three golden checkpoints
    learn: '<path d="M4 8 11.5 6l9 2.5L28 6v18.5L20.5 27l-9-2.5L4 26.5Z" fill="#FFF7E2" stroke="#0F5853" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M4 21.2c3.2-3.4 7.6-3.6 11-1.1 2 1.5 3.6 2 5.5 1.7V27l-9-2.5L4 26.5Z" fill="#9BD49B"/>' +
      '<path d="M21.8 18.4c1.4-1.7 4.3-1.9 5.6-.5.6 1.6-1.4 3.2-3.7 3.1-1.6 0-2.5-.9-1.9-2.6Z" fill="#9EDBDA"/>' +
      '<path d="M7 22.6c2.4-3.6 5.8-3 8.4-6.6 2.3-3.2 5.4-1.6 8.9-4.8" fill="none" stroke="#127370" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="2.2 2.1"/>' +
      '<path d="M11.5 6l9 2.5V27l-9-2.5Z" fill="#7A5A1E" opacity=".13"/><path d="M5.8 9.6l4-1.1" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>' +
      '<g fill="#FFC83D" stroke="#8A5A12" stroke-width="1.1"><circle cx="7" cy="22.6" r="2"/><circle cx="15.4" cy="16" r="2"/><circle cx="24.3" cy="11.2" r="2.6"/></g>' +
      '<g fill="#FFF6D0"><circle cx="6.4" cy="22" r=".7"/><circle cx="14.8" cy="15.4" r=".7"/><circle cx="23.5" cy="10.4" r=".9"/></g>',
    // Practice: an open notebook — lines on the left page, a looping practice path closed by a sparkle, a peach ribbon
    practice: '<path d="M18.4 23.6v6.2l1.6-1.4 1.6 1.4v-6.2Z" fill="#F28C6E" stroke="#9C4A33" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M3.2 9.6c4.6-1.8 9.2-1.2 12.8 1 3.6-2.2 8.2-2.8 12.8-1l.8 15.8c-4.8-1.4-9.7-.9-13.6 1.5-3.9-2.4-8.8-2.9-13.6-1.5Z" fill="#1E8C84" stroke="#0E4F4B" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M3.2 9.6c4.6-1.8 9.2-1.2 12.8 1v14c-3.6-2-8.1-2.5-12.4-1.2Z" fill="#FFFBF1"/><path d="M16 10.6c3.6-2.2 8.2-2.8 12.8-1l-.4 13.8c-4.3-1.3-8.8-.8-12.4 1.2Z" fill="#F2E4C6"/>' +
      '<path d="M16 10.6v14" stroke="#C9B07A" stroke-width=".9"/>' +
      '<path d="M6.4 12.8c2.2-.7 4.5-.5 6.9.5M6.4 15.8c2.2-.7 4.5-.5 6.9.5M6.4 18.8c1.6-.5 3.3-.4 4.8.2" fill="none" stroke="#86C9BF" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M25 14.5a3.4 3.4 0 1 1-5.6 0" fill="none" stroke="#127370" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M22.2 9.9q.4 2 2.3 2.4-1.9.4-2.3 2.4-.4-2-2.3-2.4 1.9-.4 2.3-2.4Z" fill="#FFC83D" stroke="#9A6210" stroke-width=".7" stroke-linejoin="round"/>',
    // Opportunities: a wooden signpost on a grassy tuft — a honey board and a mint board pointing to different paths
    opps: '<ellipse cx="16" cy="27.4" rx="7.4" ry="2.4" fill="#9BD49B" stroke="#2F6B45" stroke-width="1.8" paint-order="stroke"/>' +
      '<rect x="14.3" y="5.8" width="3.6" height="22" rx="1.6" fill="#C98E55" stroke="#5E3A1E" stroke-width="2.2" paint-order="stroke"/><rect x="16.4" y="6.8" width="1.2" height="20" rx=".6" fill="#9E6A3B"/>' +
      '<path d="M8 8.8h15.2l4.3 3.5-4.3 3.5H8a1.6 1.6 0 0 1-1.6-1.6v-3.8A1.6 1.6 0 0 1 8 8.8Z" fill="#FFC83D" stroke="#8A5A12" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M6.4 13.2h20l-3.2 2.6H8a1.6 1.6 0 0 1-1.6-1.6Z" fill="#F0AA32"/><path d="M8.8 10.6h11" stroke="#FFF1BE" stroke-width="1.2" stroke-linecap="round"/>' +
      '<path d="M24 17.6H8.8l-4.3 3.5 4.3 3.5H24a1.6 1.6 0 0 0 1.6-1.6v-3.8a1.6 1.6 0 0 0-1.6-1.6Z" fill="#86DCC6" stroke="#0E5A55" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M5.6 22h20v1a1.6 1.6 0 0 1-1.6 1.6H8.8Z" fill="#52BBA5"/><path d="M11 19.4h11.4" stroke="#E6FFF8" stroke-width="1.2" stroke-linecap="round"/>' +
      '<circle cx="16.1" cy="5" r="2.1" fill="#FFC83D" stroke="#8A5A12" stroke-width="1.8" paint-order="stroke"/><circle cx="15.4" cy="4.4" r=".7" fill="#FFF6D0"/>' +
      '<circle cx="16.1" cy="12.3" r=".9" fill="#7A4A12"/><circle cx="16.1" cy="21.1" r=".9" fill="#0B4642"/>',
    // Bridge progress: a little arched plank bridge on soft teal posts over a ripple
    bridge: '<path d="M3 27c2.2-1.2 4.4-1.2 6.6 0s4.4 1.2 6.6 0 4.4-1.2 6.6 0 4.4 1.2 6.6 0" fill="none" stroke="#7CCFD0" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M4.2 17.4Q16 3.8 27.8 17.4" fill="none" stroke="#127370" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M9.8 12.5v4.2M16 10.6v4.6M22.2 12.5v4.2" stroke="#127370" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M2.4 21.6Q16 7.6 29.6 21.6v2.8Q16 12.4 2.4 24.4Z" fill="#C98E55" stroke="#5E3A1E" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M2.4 23.2Q16 10.6 29.6 23.2v1.2Q16 12.4 2.4 24.4Z" fill="#9E6A3B"/>' +
      '<path d="M7.8 17.1v3.4M11.9 15.2v3.7M16 14.6v3.8M20.1 15.2v3.7M24.2 17.1v3.4" stroke="#7A4E2A" stroke-width=".9"/>' +
      '<path d="M5.4 19.6Q16 11.2 26.6 19.6" fill="none" stroke="#F2C48E" stroke-width="1" stroke-linecap="round"/>' +
      '<g fill="#1E8C84" stroke="#0E4F4B" stroke-width="1.9" paint-order="stroke"><rect x="1.4" y="15.6" width="4.2" height="10.6" rx="2.1"/><rect x="26.4" y="15.6" width="4.2" height="10.6" rx="2.1"/></g>' +
      '<path d="M4.3 17.2v7.6M29.3 17.2v7.6" stroke="#127370" stroke-width="1.2" stroke-linecap="round"/>' +
      '<g fill="#9AE6D2" stroke="#0E4F4B" stroke-width="1.5" paint-order="stroke"><circle cx="3.5" cy="15.4" r="1.9"/><circle cx="28.5" cy="15.4" r="1.9"/></g>',
    // XP: a soft, rounded honey star with a lit face and a warm lower shade
    xp: '<path d="M16 5.6 19.1 12.7l7.4.9-5.5 5 1.5 7.3L16 22.3l-6.5 3.6 1.5-7.3-5.5-5 7.4-.9Z" fill="#9A6210" stroke="#9A6210" stroke-width="4.4" stroke-linejoin="round"/>' +
      '<path d="M16 5.6 19.1 12.7l7.4.9-5.5 5 1.5 7.3L16 22.3l-6.5 3.6 1.5-7.3-5.5-5 7.4-.9Z" fill="#FFCB45" stroke="#FFCB45" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M26.5 13.6 21 18.6l1.5 7.3L16 22.3l-6.5 3.6 1.1-5.3c5.6 1.4 11.4-1.2 15.9-7Z" fill="#F2A92E" stroke="#F2A92E" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M10.8 14.3c1-.7 2.2-1 3.3-.9" fill="none" stroke="#FFF6D2" stroke-width="1.7" stroke-linecap="round"/><circle cx="16" cy="10.6" r="1.1" fill="#FFF6D2"/>',
    // Direction: a chubby two-tone arrow (the CTA flips it vertically for "up", so the light stays top-left)
    arrow: '<path d="M13 5h6a1.8 1.8 0 0 1 1.8 1.8V15h3.6c1.5 0 2.2 1.8 1.2 2.8l-8.3 8.6a1.8 1.8 0 0 1-2.6 0l-8.3-8.6c-1-1-.3-2.8 1.2-2.8h3.6V6.8A1.8 1.8 0 0 1 13 5Z" fill="#1A8A82" stroke="#0E4F4B" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M16 5h3a1.8 1.8 0 0 1 1.8 1.8V15h3.6c1.5 0 2.2 1.8 1.2 2.8l-8.3 8.6A1.8 1.8 0 0 1 16 27Z" fill="#0F625D"/><path d="M13.6 7.6v6.2" stroke="#8FE3D0" stroke-width="1.6" stroke-linecap="round"/>'
  };
  const GUIC = { learn: 'map', practice: 'book', opps: 'signpost', bridge: 'bridge', xp: 'star', arrow: 'arrow' };
  const uic = k => window.PODGUI ? PODGUI.icon(GUIC[k] || k, 'uic uic-' + k) : `<svg class="uic uic-${k}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${UIC[k]}</svg>`;
  const swapIc = (html, art) => html.replace(/<svg class="ic[\s\S]*?<\/svg>/, art);
  /** HUD counters (Phase 6.1): game resource meters — a big illustrated icon overlapping a recessed bar with a
   *  textured fill and an outlined number. Bridge: built / required planks, the fill made of wooden planks. XP: the
   *  total, the striped honey fill showing today's progress toward the daily goal. Existing values only; the `.chip-*`
   *  classes and the first <b> stay, so the count-up and gain animation (uiMotion / gain) work unchanged. */
  const meter = (cls, ic, pct, num, of, sr, mod) => `<span class="chip ${cls} g-meter ${mod}" title="${P.esc(sr)}"><span class="g-meter-ic">${ic}</span>` +
    `<span class="g-meter-bar" aria-hidden="true"><i class="g-meter-fill" style="width:${rd(Math.max(0, Math.min(100, pct)))}%"></i>` +
    `<span class="g-meter-txt"><b>${num}</b>${of ? `<i class="chip-of">/${of}</i>` : ''}</span></span><span class="sr-only">${P.esc(sr)}</span></span>`;
  const chipsHtml = p => { const S = p.S, built = W.bridge.built, g = Math.min(S.today, S.goal);
    return meter('chip-streak chip-bridge', uic('bridge'), built / PLANKS * 100, built, PLANKS, p.t('planks', built, PLANKS), 'g-planks') +
      meter('chip-xp', uic('xp'), S.goal ? g / S.goal * 100 : 0, S.xp, 0, `${p.t('xpTotal', S.xp)} · ${p.t('goal')}: ${p.t('goalVal', g, S.goal)}`, 'g-honey'); };
  const jumpHtml = p => swapIc(p.jumpBtn(), `<span class="jump-arrow" aria-hidden="true">${uic('arrow')}</span>`);
  /** Dock / rail items: the illustrated icons, Podi's own portrait (current evolution stage) and the learner's own face. */
  function navHtml(p) {
    const st = DRAGON.current(), i = Math.max(0, TABS.indexOf(p.S.tab));
    const podi = `<span class="nav-podi ds-${st}" aria-hidden="true">${DRAGON.render({ stage: st, size: st <= 2 ? 24 : 34, tight: st <= 2, anim: 'still' })}</span>`;
    const face = `<span class="nav-face" aria-hidden="true">${AVATAR.render(W.avatar, { style: W.style, size: 30, bust: true, anim: 'still' })}</span>`;
    const art = { learn: uic('learn'), practice: uic('practice'), opps: uic('opps'), profile: face };
    const html = `<span class="nav-sockets" aria-hidden="true">${'<i></i>'.repeat(TABS.length)}</span><span class="nav-slime" aria-hidden="true" style="--i:${i}"></span>` +
      p.nav().replace(/(<button[^>]*?data-v="(\w+)"[^>]*>)(<svg class="ic[\s\S]*?<\/svg>)/g, (m, open, k, svg) => open + (art[k] || svg))
        .replace(/(<button[^>]*nav-talk[^>]*>)<svg class="ic[\s\S]*?<\/svg>/, '$1' + podi);
    // Phase 5: the Podi dock button opens the roleplay hub ("Beszélgetés Podival"); the scripted dialogues stay reachable from it.
    return window.PODRP ? html.replace(/(<button[^>]*nav-talk[^>]*?)data-action="talk"([^>]*?)aria-label="[^"]*"/, (m, a, b) => `${a}data-action="rphub"${b}aria-label="${p.esc(PODRP.txl(p.S.lang, 'hubTitle'))}"`) : html;
  }
  /** HU/RO: the selected-language knob is its own element so the slime can carry it between the two options. */
  const langHtml = p => p.langToggle('w-lang').replace(/^(<div[^>]*>)/, `$1<span class="lang-knob" aria-hidden="true" style="--i:${p.S.lang === 'ro' ? 1 : 0}"></span>`);

  /* Yellow slime selection. Rendering replaces the DOM, so the on-screen extent of every selection blob is captured just
   * before a render (mid-flight too) and the new blob travels from there to its CSS rest slot: rapid taps continue from
   * wherever the slime is, and the resting state is always plain CSS (it can never be left stuck or misplaced). Two edges
   * ride separate springs — the leading edge leaves first, the trailing edge follows ~70 ms later and overshoots a touch,
   * so the body stretches thin while travelling (volume kept), squashes softly on arrival and settles. Transform-only
   * WAAPI keyframes (compositor-friendly, no filters); skipped entirely in Calm / reduced motion. */
  const SLIME = [['.a-bottom .nav-slime', 'X'], ['.a-sidenav .nav-slime', 'Y'], ['.a-top .lang-knob', 'X'], ['.a-side .lang-knob', 'X']];
  const rd3 = n => Math.round(n * 1000) / 1000;
  function captureSlimes() {
    const out = {};
    SLIME.forEach(([sel, axis]) => {
      const el = document.querySelector('.w-world ' + sel); if (!el || !el.getClientRects().length) return;
      const r = el.getBoundingClientRect(), h = el.parentElement.getBoundingClientRect();
      out[sel] = axis === 'Y' ? [r.top - h.top, r.bottom - h.top] : [r.left - h.left, r.right - h.left];
    });
    return out;
  }
  function slime(el, from, axis) {
    if (!el.animate) return;
    const Y = axis === 'Y', r = el.getBoundingClientRect(), h = el.parentElement.getBoundingClientRect();
    const A = Y ? r.top - h.top : r.left - h.left, B = A + (Y ? r.height : r.width), size = B - A;
    let [a, b] = from, va = 0, vb = 0, t = 0;
    if (size < 1 || (Math.abs(a - A) < 1 && Math.abs(b - B) < 1)) return;
    const fwd = A + B > a + b, soft = Math.max(.74, 1 - Math.abs(A + B - a - b) / 1800);
    // lead: stiffer, damping ratio .78 (≈2 % overshoot); trail: softer, .68 (≈5 % overshoot → the slight arrival squash)
    const kL = 420 * soft, kT = 250 * soft, cL = 1.56 * Math.sqrt(kL), cT = 1.36 * Math.sqrt(kT), delay = .07, dt = 1 / 240, frames = [];
    const step = (x, v, to, k, c) => { v += (k * (to - x) - c * v) * dt; return [x + v * dt, v]; };
    for (let n = 0; t < 1.1; n++, t += dt) {
      if (fwd) { [b, vb] = step(b, vb, B, kL, cL); if (t >= delay) [a, va] = step(a, va, A, kT, cT); }
      else { [a, va] = step(a, va, A, kL, cL); if (t >= delay) [b, vb] = step(b, vb, B, kT, cT); }
      if (n % 4 === 0) {
        const lo = Math.min(a, b), s = Math.max(Math.abs(b - a), size * .8) / size, th = Math.min(1.12, Math.max(.72, 1 / Math.sqrt(s)));
        frames.push({ transform: Y ? `translateY(${rd(lo - A)}px) scale(${rd3(th)}, ${rd3(s)})` : `translateX(${rd(lo - A)}px) scale(${rd3(s)}, ${rd3(th)})` });
      }
      if (t > delay + .2 && Math.abs(a - A) < .8 && Math.abs(b - B) < .8 && Math.abs(va) < 15 && Math.abs(vb) < 15) break;
    }
    frames.push({ transform: 'none' });
    try { el.animate(frames, { duration: Math.round(t * 1000) + 17, easing: 'linear' }); } catch (e) {}
  }
  /** A real gain: the number counts up, the star (or bridge) answers elastically, a few sparkles and a small +XP. */
  function gain(sel, from, to, red, plus) {
    document.querySelectorAll(sel).forEach(chip => {
      const b = chip.querySelector('b'); if (!b) return;
      if (red) return;
      const t0 = performance.now(), dur = 900;
      const tick = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(from + (to - from) * e); if (k < 1 && b.isConnected) requestAnimationFrame(tick); };
      b.textContent = from; requestAnimationFrame(tick);
      chip.classList.remove('is-gain'); void chip.offsetWidth; chip.classList.add('is-gain');
      if (plus && to > from) {
        const s = document.createElement('span'); s.className = 'chip-plus'; s.setAttribute('aria-hidden', 'true'); s.textContent = '+' + (to - from); chip.appendChild(s);
        for (let i = 0; i < 3; i++) { const k = document.createElement('i'); k.className = 'chip-spark'; k.setAttribute('aria-hidden', 'true'); k.style.setProperty('--n', i); chip.appendChild(k); }
      }
      setTimeout(() => { chip.classList.remove('is-gain'); chip.querySelectorAll('.chip-plus, .chip-spark').forEach(x => x.remove()); }, 1500);
    });
  }
  function uiMotion() {
    const S = P.S, red = reduced(), prev = W.ui || {}, from = W.slimeFrom || {};
    const ti = Math.max(0, TABS.indexOf(S.tab)), li = S.lang === 'ro' ? 1 : 0;
    if (!red) {
      SLIME.forEach(([sel, axis]) => { const el = document.querySelector('.w-world ' + sel); if (from[sel] && el && el.getClientRects().length) slime(el, from[sel], axis); });
      if (prev.tab != null && prev.tab !== ti) document.querySelectorAll('.w-world .nav-item.is-on').forEach(n => n.classList.add('is-arrive'));
    }
    W.slimeFrom = null;
    // XP / bridge only react once the learner can actually see the header (not under a lesson overlay).
    const seen = !S.overlay;
    if (seen && prev.xp != null && S.xp > prev.xp) gain('.w-world .chip-xp', prev.xp, S.xp, red, true);
    const built = W.bridge ? W.bridge.built : 0;
    if (seen && prev.built != null && built > prev.built) gain('.w-world .chip-streak', prev.built, built, red, false);
    W.ui = { tab: ti, lang: li, xp: seen || prev.xp == null ? S.xp : prev.xp, built: seen || prev.built == null ? built : prev.built };
  }
  /** Podi's tab answers a press in character: the egg wiggles, the dragon blinks and tilts its head, the winged one flaps. */
  let pokeBound = false;
  function bindPoke() {
    if (pokeBound) return; pokeBound = true;
    document.addEventListener('pointerdown', e => {
      const s = e.target.closest && e.target.closest('.w-world .nav-talk') && e.target.closest('.nav-talk').querySelector('.nav-podi');
      if (!s || reduced()) return;
      s.classList.remove('is-poke'); void s.offsetWidth; s.classList.add('is-poke');
      setTimeout(() => s.classList.remove('is-poke'), 900);
    }, { passive: true });
  }

  /* Contextual "today's lesson" CTA. Shown only when the current lesson (pebble + plaque) is outside the usable map
   * viewport — the band between the fixed HUD and the dock, safe areas included — with the arrow pointing to it. The
   * decision is position based (never scroll direction), runs at most once per frame on scroll / resize, and uses
   * hysteresis: it appears below 45 % visible and hides only past 90 %. Overlays (lesson, dialogue, sheets, evolution,
   * cinematics) and character travel hide it in CSS; without a current lesson it stays hidden. Hidden = visibility
   * hidden: no taps, no keyboard focus. */
  let ctaRAF = 0, ctaBound = false;
  const ctaQueue = () => { if (!ctaRAF) ctaRAF = requestAnimationFrame(ctaCheck); };
  function ctaCheck() {
    ctaRAF = 0;
    const wrap = document.querySelector('.w-world .a-jump'); if (!wrap || !wrap.getClientRects().length) return;
    const node = document.querySelector('.w-world .w-mapcard .cp-current'), st = W.cta;
    let on = false, dir = st.dir;
    if (node && !W.pendingWalk && !W.cine) {
      const hud = document.querySelector('.w-world .a-top'), dock = document.querySelector('.w-world .a-bottom');
      const top = hud ? hud.getBoundingClientRect().bottom : 0, bot = dock ? dock.getBoundingClientRect().top : innerHeight;
      const r1 = (node.querySelector('.cp-art') || node).getBoundingClientRect(), lab = node.querySelector('.cp-label'), r2 = lab ? lab.getBoundingClientRect() : r1;
      const t0 = Math.min(r1.top, r2.top), b0 = Math.max(r1.bottom, r2.bottom), f = Math.max(0, Math.min(b0, bot) - Math.max(t0, top)) / Math.max(1, b0 - t0);
      on = st.on ? f < .9 : f < .45;
      if (on) dir = t0 + b0 < top + bot ? 'up' : 'down';
    }
    if (on !== st.on || dir !== st.dir) { W.cta = { on, dir }; wrap.classList.toggle('is-on', on); wrap.dataset.dir = dir; }
  }
  function ctaWatch() {
    if (!ctaBound) { ctaBound = true; addEventListener('scroll', ctaQueue, { passive: true }); addEventListener('resize', ctaQueue, { passive: true }); }
    ctaQueue();
    setTimeout(ctaQueue, Math.max(0, W.walkEndsAt - performance.now()) + 450);
  }

  /* ================================================================== lesson nameplates (cozy cloud glass)
   * Each lesson name floats on a soft cloud of frosted glass beside its checkpoint (art and materials below, next to
   * plateSVG). Placement is solved at runtime by placePlates(); PLATE_AT is only the authored first guess / tie-breaker. */
  const PLATE_AT = {
    l1: ['r', 0, 0], l2: ['l', 0, 0], l3: ['l', 0, 0], l4: ['r', 0, 0], l5: ['r', 0, 0], l6: ['l', 0, 8],
    p1: ['b', 32, -4], l7: ['l', 0, 0], l8: ['r', 4, 0]
  };
  /** Adds the first-guess placement to the shared map markup (no change to ids, actions or accessible names). */
  const dressMap = html => html.replace(/<span class="cp-num">0(\d)<\/span>/g, '<span class="cp-num">$1</span>').replace(/<button type="button" class="cp ([^"]*)" id="node-(\w+)"/g, (m, cls, id) => {
    const [side, dx, dy] = PLATE_AT[id] || ['r', 0, 0];
    return `<button type="button" class="cp ${cls}" id="node-${id}" data-pl="${side}" style="--pdx:${dx}px;--pdy:${dy}px"`;
  });

  /* ------------------------------------------------------------------ smart plaque placement
   * Every plaque is a callout attached to its plinth. After layout we measure what is actually drawn around each
   * checkpoint and pick, per plaque, the anchor that hides the least valuable content:
   *   sides   r / l   (beside the plinth, medallion tucked into it), slid up or down → right, upper-right, lower-right …
   *           t / b   (stacked above / below for narrow spots), slid left or right
   * Each candidate is scored as  preference + Σ (overlap area × tier weight) + fixed penalties for any touch of a
   * must-avoid object. Tiers:
   *   must    other plinths, the learner + Podi (at their destination), chests, region ribbons, lock tags, map controls,
   *           other plaques, the map edge (hard)
   *   high    houses, bakery, well, mill, hives, bell tower, fountain, market, bridge, barn, gate, nest, festive tree,
   *           snowman, the tappable centre of landmark hotspots
   *   folk    villagers (they wander, so a little below landmarks)
   *   medium  trees, poplars, haystacks, lamps, animals and small props, the route itself (sampled points)
   * Composition rules: above/below is a fallback for wide or boxed-in plinths (it costs more than any side slide), and
   * plaques keep clear air between each other so they never read as a stacked list. Re-solved on width change.
   * Plaques are solved jointly: the current lesson first, then a few passes so neighbours settle around each other.
   * Pure layout: it reads rects, writes data-pl and two custom properties, and never touches state or ids. */
  const PL_MUST = '.w-ribbon, .w-locktag', PL_UI = '.w-timebtn, .w-wxpill, .w-soundbtn';
  const PL_HIGH = '[id^="h-"], #b-bakery, #b-well, #r-mill, #b-hives, #b-crow, #r-bell, #b-fountain, #b-market, .w-xmas, .w-snowman';
  // Villagers wander (their spots change with time and weather), so they rank between landmarks and props.
  const PL_FOLK = '.map-art g.f';
  const PL_MED = '.w-tree,.map-art [class^="a-"]:not([class^="a-"] [class^="a-"]), .map-art [class^="p-"]:not([class^="p-"] [class^="p-"])';
  // Static props without their own group, in map units [x0, y0, x1, y1] (drawn from the same constants as the art).
  const plStatic = () => [[GATE[0] - 14, GATE[1] - 26, GATE[0] + 14, GATE[1] + 2, 'h'], [NEST[0] - 12, NEST[1] - 44, NEST[0] + 12, NEST[1] + 2, 'h'],
    [176, 440, 224, 572, 'h'],   // the bridge
    [146, 842, 188, 876, 'h'], [322, 1168, 346, 1186, 'h'], [300, 1142, 350, 1162, 'm'], [72, 306, 96, 326, 'h'],   // barn, kennel, laundry line, notice board
    [212, 276, 240, 288, 'm'], [126, 560, 156, 578, 'm'], [44, 1334, 72, 1348, 'm']]   // bench, pier, woodpile
    .concat(HAY.map(([x, y]) => [x - 12, y - 22, x + 12, y + 2, 'm']), POPLARS.map(([x, y]) => [x - 6, y - 34, x + 6, y + 2, 'm']),
      LAMPS.map(([x, y]) => [x - 3, y - 14, x + 3, y + 7, 'm']));
  function placePlates(cps, dims) {
    const map = document.querySelector('.w-mapcard .map');
    if (!map || !dims.length) return;
    const M = map.getBoundingClientRect(), k = M.width / MW;
    if (!M.width) return;
    const rel = b => ({ l: b.left - M.left, t: b.top - M.top, r: b.right - M.left, b: b.bottom - M.top });
    const box = (el, ins = 0) => { const b = rel(el.getBoundingClientRect()); return b.r - b.l < 1 ? null : { l: b.l + ins, t: b.t + ins, r: b.r - ins, b: b.b - ins }; };
    const obs = [];   // { r, w (cost per px² hidden), hit (fixed cost on any touch) }
    const add = (r, w, hit = 0) => { if (r && r.r > r.l && r.b > r.t) obs.push({ r, w, hit }); };
    const q = sel => [...map.querySelectorAll(sel)].concat(sel === PL_UI ? [...document.querySelectorAll('.w-mapcard ' + sel)].filter(e => !map.contains(e)) : []);
    cps.forEach(cp => { const a = cp.querySelector('.cp-art'); const r = a && box(a); if (r) { r.t += (r.b - r.t) * .2; add(Object.assign(r, { own: cp }), 9, 6000); } });
    // chests: keep plates off the whole 44 px tap area, not just the (now smaller) drawing
    map.querySelectorAll('.w-spot').forEach(s => add(box(s), 9, 6000));
    q(PL_MUST).forEach(e => add(box(e), 9, 6000));
    q(PL_UI).forEach(e => add(box(e, -4), 9, 6000));
    // Learner + Podi: measured where they stand now, then moved to where they will stand (the current plinth).
    const mk = document.querySelector('.w-world .pod-marker'), cur = P.currentIdx(), dest = N[cur];
    if (mk && dest) {
      const mx = parseFloat(mk.style.left), my = parseFloat(mk.style.top);
      const dx = isNaN(mx) ? 0 : dest[0] * k - mx / 100 * M.width, dy = isNaN(my) ? 0 : dest[1] * k - my / 100 * M.height;
      mk.querySelectorAll(':scope :is(.w-av, .w-podi, .w-carry) > svg').forEach(s => { const r = box(s, 4); if (r) add({ l: r.l + dx, r: r.r + dx, t: r.t + dy, b: r.b + dy }, 9, 6000); });
    }
    q(PL_HIGH).forEach(e => { const r = box(e, 1); if (r && (r.r - r.l) * (r.b - r.t) < 9000) add(r, 2.6); });
    // Landmark tap targets are 44 px hit areas over art that is already counted: only keep their centre tappable.
    q('.w-react').forEach(e => add(box(e, 14), 2.6));
    q(PL_FOLK).forEach(e => { const r = box(e, 1); if (r && (r.r - r.l) * (r.b - r.t) < 4000) add(r, 2.2); });
    q(PL_MED).forEach(e => { const r = box(e, 1); if (r && (r.r - r.l) * (r.b - r.t) < 5000) add(r, .7); });
    plStatic().forEach(([x0, y0, x1, y1, t]) => add({ l: x0 * k, t: y0 * k, r: x1 * k, b: y1 * k }, t === 'h' ? 2.6 : .7));
    // The route: points every 7 map units; a plaque pays a little for every stretch of road it hides.
    const road = [];
    for (let i = 1; i < ROUTE.length; i++) { const [ax, ay] = ROUTE[i - 1], [bx, by] = ROUTE[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 7);
      for (let j = 0; j < n; j++) road.push([(ax + (bx - ax) * j / n) * k, (ay + (by - ay) * j / n) * k]); }
    const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const EL = 4, ER = M.width - 4, ET = 2, EB = M.height - 2;
    // Candidates per plaque (css px offsets), each with its preference cost.
    const items = dims.map(([cp, lab, w, h]) => {
      const c = rel(cp.getBoundingClientRect()), cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2, ch = c.b - c.t;
      const id = cp.id.replace('node-', ''), au = (PLATE_AT[id] || ['r'])[0], crest = 0;   // cloud plates stay inside the label box; their soft halo is covered by the 3 px margin
      const cand = [], reach = Math.max(10, ch / 2 + h / 2 - 18), push = (side, dx, dy, pref) => {
        const x = side === 'r' ? c.r - 4 + dx : side === 'l' ? c.l + 4 - w + dx : cx - w / 2 + dx;
        const y = side === 'b' ? c.b - 12 + dy : side === 't' ? c.t + 20 - h + dy : cy - h / 2 + dy;
        cand.push({ side, dx, dy, pref: pref + (side === au ? 0 : 90), r: { l: x - 3, t: y - 3 - crest, r: x + w + 3, b: y + h + 3 } });
      };
      ['r', 'l'].forEach(s => [0, 7].forEach(gx => [0, -10, 10, -20, 20, -30, 30, -40, 40].forEach(dy => {
        if (Math.abs(dy) <= reach) push(s, s === 'r' ? gx : -gx, dy, dy * dy * .25 + gx * 9);
      })));
      ['t', 'b'].forEach(s => [0, -18, 18, -36, 36].forEach(dx => { if (Math.abs(dx) <= w / 2 - 26) push(s, dx, 0, 1300 + dx * dx * .25 + (s === 't' ? 60 : 0)); }));
      return { cp, lab, w, h, cur: cp.classList.contains('cp-current'), cand, pick: null };
    });
    const score = (it, cd) => {
      const r = cd.r; let s = cd.pref;
      s += (Math.max(0, EL - r.l) + Math.max(0, r.r - ER) + Math.max(0, ET - r.t) + Math.max(0, r.b - EB)) * 4000;
      for (const o of obs) { if (o.r.own === it.cp) continue; const a = ov(r, o.r); if (a > 0) s += o.hit + a * o.w; }
      for (const [x, y] of road) if (x > r.l && x < r.r && y > r.t && y < r.b) s += 22;
      for (const o of items) if (o !== it && o.pick) {
        const a = ov(r, o.pick.r); if (a > 0) s += 9000 + a * 30;
        else {   // keep air between plaques (graded, so a squeeze between three plaques settles in the middle): no stacked columns
          const q2 = o.pick.r, gx = Math.max(0, Math.max(r.l, q2.l) - Math.min(r.r, q2.r)), gy = Math.max(0, Math.max(r.t, q2.t) - Math.min(r.b, q2.b));
          if (gx < 22 && gy < 30) s += 600 + 1600 * Math.min(1 - gx / 22, 1 - gy / 30);
        }
      }
      return s;
    };
    const best = it => it.cand.reduce((b, cd) => { const s = score(it, cd); return s < b.s ? { cd, s } : b; }, { cd: null, s: Infinity }).cd;
    const order = items.slice().sort((a, b) => b.cur - a.cur);
    for (let pass = 0; pass < 4; pass++) order.forEach(it => { it.pick = best(it); });
    // Write phase (no reads after this point).
    items.forEach(it => { const p = it.pick; if (!p) return; it.cp.dataset.pl = p.side; it.cp.style.setProperty('--pdx', rd(p.dx) + 'px'); it.cp.style.setProperty('--pdy', rd(p.dy) + 'px'); });
  }
  /* Illustrated nameplates (Phase 6.1, proposed). Each lesson name sits on a warm cream plaque with an organic outline
   * (the top arches gently, the bottom sags a touch, the ends are fully round), a flat lower shade band, a warm lower
   * edge it stands on and a soft contact shadow — flat fills, no outlines, no gloss. The badge nearest the checkpoint
   * carries the number: a green medal rosette when done, a big honey star for the current lesson, a stone disc when
   * locked (the level test shows a star). State is also carried by the label text and its icon, never by colour alone.
   * Static and opaque; body and badge sit inside the label box, so the placement solver measures what is drawn. */
  const PL = {
    done: { body: '#FFF8E9', shade: '#F5E6C8', edge: '#E3C894', hi: '#FFFFFF', badge: 'rosette', b: ['#7DCB58', '#62B245', '#3F8A30', '#B4E68F'] },
    current: { body: '#FFF4D2', shade: '#FFE6A6', edge: '#EDB24A', hi: '#FFFDF2', badge: 'star', b: ['#FFC83D', '#F3A22C', '#C77C14', '#FFE9A0'] },
    locked: { body: '#F6F3ED', shade: '#E8E2D7', edge: '#CEC6B7', hi: '#FFFFFF', badge: 'disc', b: ['#E4DFD5', '#D6D0C4', '#B0A99C', '#F2EFE9'] }
  };
  const PL_TOP = 5;   // the label keeps its top room (padding), so the plate body starts a little below the box top
  const plNumX = (w, st, side) => { const rN = st === 'current' ? 14 : 12.5; return [side === 'l' ? w - 6 - rN : 6 + rN, rN]; };
  /** The organic plaque outline in label-box coordinates. */
  function plaqueD(w, y0, y1, seed) {
    const r = rd((y1 - y0) / 2), mid = rd(w / 2 + ((seed * 7) % 5 - 2) * 4), up = 2.6, down = 1.4;
    return `M${r} ${y0}Q${mid} ${rd(y0 - up * 2)} ${rd(w - r)} ${y0}A${r} ${r} 0 0 1 ${rd(w - r)} ${y1}Q${mid} ${rd(y1 + down * 2)} ${r} ${y1}A${r} ${r} 0 0 1 ${r} ${y0}Z`;
  }
  /** Badge shapes centred on 0,0: a 12-lobed rosette, a plump rounded star, a disc. */
  function badgeD(kind, R) {
    if (kind === 'disc') return `M0 ${-R}a${R} ${R} 0 1 1 0 ${2 * R}a${R} ${R} 0 1 1 0 ${-2 * R}Z`;
    const pts = [], n = kind === 'star' ? 10 : 48;
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2 - Math.PI / 2;
      const r = kind === 'star' ? (i % 2 ? R * .56 : R * 1.08) : R * (1 + .085 * Math.cos(12 * (t + Math.PI / 2)));
      pts.push(rd(r * Math.cos(t)) + ' ' + rd(r * Math.sin(t)));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function plateSVG(key, w, h, st, side, pod) {
    const p = PL[st], id = 'pl' + key, y0 = PL_TOP - 1, y1 = h - 2, bh = y1 - y0, pad = 16, my = rd((y0 + y1) / 2);
    const [nx, rN] = plNumX(w, st, side), seed = [...key].reduce((a, c) => a + c.charCodeAt(0), 0);
    const d = plaqueD(w, y0, y1, seed), kind = pod ? (st === 'current' ? 'star' : 'rosette') : p.badge, b = p.b;
    const R = kind === 'star' ? rN + 3.2 : rN + 1;
    const lw = kind === 'star' ? 3.2 : 0;   // rounded star corners
    const sh = (dd, f, extra = '') => `<path d="${dd}" fill="${f}"${lw ? ` stroke="${f}" stroke-width="${lw}" stroke-linejoin="round"` : ''}${extra}/>`;
    const bd = badgeD(kind, R), inner = kind === 'rosette' ? `<circle r="${rd(R - 4.2)}" fill="${b[1]}"/><path d="M${rd(-(R - 4.2) * .72)} ${rd(-(R - 4.2) * .36)}a${rd(R - 4.2)} ${rd(R - 4.2)} 0 0 1 ${rd((R - 4.2) * .9)} ${rd(-(R - 4.2) * .62)}" fill="none" stroke="${b[3]}" stroke-width="1.6" stroke-linecap="round"/>`
      : kind === 'disc' ? `<circle r="${rd(R - 3)}" fill="${b[1]}"/>` : '';
    const podStar = pod ? `<path d="${STAR_D}" transform="scale(.7)" fill="${st === 'current' ? '#FFFBEA' : '#FFF3C4'}" stroke="${st === 'current' ? '#FFFBEA' : '#FFF3C4'}" stroke-width="2.6" stroke-linejoin="round"/>` : '';
    return `<svg class="cp-plate" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" style="left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px" aria-hidden="true" focusable="false">` +
      `<defs><clipPath id="${id}c"><path d="${d}"/></clipPath></defs>` +
      // contact shadow · lower edge · cream body · flat lower shade band · soft top light
      `<path d="${d}" fill="#3B2A14" opacity=".14" transform="translate(1.5 7)"/>` +
      `<path d="${d}" fill="${p.edge}" transform="translate(0 3.6)"/>` +
      `<path d="${d}" fill="${p.body}"/>` +
      `<g clip-path="url(#${id}c)"><rect x="0" y="${rd(y1 - bh * .3)}" width="${w}" height="${rd(bh * .3 + 4)}" fill="${p.shade}"/>` +
      `<path d="M${rd(bh * .5 + 2)} ${rd(y0 + 3.2)}Q${rd(w / 2)} ${rd(y0 - 1.6)} ${rd(w - bh * .5 - 2)} ${rd(y0 + 3.2)}" fill="none" stroke="${p.hi}" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>` +
      // the badge: lower edge, body, lower-right shade (flat), inner face, a small light
      `<g transform="translate(${rd(nx)} ${my})">` + sh(bd, b[2], ' transform="translate(0 2)"') + sh(bd, b[0]) +
      (kind === 'star' ? `<path d="${badgeD('star', R * .78)}" fill="${b[3]}" opacity=".55" transform="translate(-1 -1.6)"/>` : '') + inner + podStar + `</g>` +
      (st === 'current' ? `<path d="M${rd(side === 'l' ? 8 : w - 8)} ${rd(y0 - 3)}q.5 2.4 2.8 2.8-2.3.4-2.8 2.8-.5-2.4-2.8-2.8 2.3-.4 2.8-2.8Z" fill="#FFC83D"/>` : '') + `</svg>`;
  }
  /** After layout: read every label size first, then draw (one forced layout per render, no read/write thrash). */
  function plates() {
    const cps = [...document.querySelectorAll('.w-mapcard .map-nodes .cp')];
    cps.forEach(cp => cp.querySelectorAll(':scope .cp-label > :is(.cp-glass, .cp-plate, .cp-shine)').forEach(e => e.remove()));
    const dims = cps.map(cp => { const lab = cp.querySelector('.cp-label'); return lab ? [cp, lab, lab.offsetWidth, lab.offsetHeight] : null; }).filter(Boolean);
    placePlates(cps, dims);
    dims.forEach(([cp, lab, w, h], i) => {
      if (!w || !h) return;
      const st = cp.classList.contains('cp-current') ? 'current' : cp.classList.contains('cp-done') ? 'done' : 'locked';
      const key = cp.id.replace('node-', '') + st[0], side = cp.dataset.pl || 'r', pod = cp.classList.contains('cp-podium');
      lab.insertAdjacentHTML('afterbegin', plateSVG(key, w, h, st, side, pod));
      // The number is placed from the same coordinates as its badge (one source of truth), centred on the badge face
      // and lifted half a pixel for optical balance; the narrow "1" gets a tiny nudge so its ink sits centred too.
      const num = lab.querySelector('.cp-num');
      if (num && !pod) {
        const [nx] = plNumX(w, st, side), my = (PL_TOP - 1 + h - 2) / 2;
        num.style.cssText = `left:${rd(nx)}px;right:auto;top:${rd(my - .5)}px;width:auto;translate:-50% -50%`;
        num.dataset.n = num.textContent.trim();
      }
    });
  }

  // Re-solve the plaques when the map width changes (rotation, desktop window resize); layout only, no re-render.
  let plW = 0, plT = 0;
  window.addEventListener('resize', () => { clearTimeout(plT); plT = setTimeout(() => {
    const m = document.querySelector('.w-mapcard .map'), w = m ? Math.round(m.getBoundingClientRect().width) : 0;
    if (w && w !== plW) { plW = w; plates(); }
  }, 180); });
  // Plates are measured from the rendered labels: re-measure once the bundled display face has loaded, so a label that
  // grew with the font never leaves its badge or number behind (left-hand plates draw the badge from the right edge).
  if (document.fonts && document.fonts.ready) {
    const remeasure = () => { if (document.querySelector('.w-mapcard .map-nodes .cp')) plates(); };
    document.fonts.ready.then(remeasure);
    document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { clearTimeout(plT); plT = setTimeout(remeasure, 60); });
  }

  /* Phase 6: icons drawn by the shared core (sheets, lesson player, reward screen, chips) are swapped for the illustrated
   * library by matching their exact outline markup, so the shared files stay untouched. The roleplay and the scripted
   * talk keep their own look. The reward screen's stats also get their illustrated icons. */
  const CORE_GI = { learn: 'map', practice: 'book', opps: 'signpost', profile: 'profile', talk: 'voice', bridge: 'bridge', xp: 'star', x: 'close',
    lock: 'lockMuted', check: 'check', clock: 'clock', target: 'goal', arrow: 'next', down: 'arrow' };
  let coreIcons = null;
  const markupOf = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild ? d.firstElementChild.innerHTML : ''; };
  function gameIcons(root) {
    if (!root || !window.PODGUI || !P) return;
    if (!coreIcons) { coreIcons = new Map(); Object.keys(CORE_GI).forEach(k => coreIcons.set(markupOf(P.icon(k)), CORE_GI[k])); }
    root.querySelectorAll('svg.ic:not(.gi)').forEach(svg => {
      const k = coreIcons.get(svg.innerHTML); if (!k) return;
      const t = document.createElement('template'); t.innerHTML = PODGUI.icon(k, svg.getAttribute('class')); svg.replaceWith(t.content.firstChild);
    });
    root.querySelectorAll('.pod-done .done-stats dt:not(.g-has-ic)').forEach((dt, i) => { dt.classList.add('g-has-ic'); dt.insertAdjacentHTML('afterbegin', PODGUI.icon(['star', 'tick', 'goal'][i] || 'sparkle', 'g-stat-ic')); });
  }
  function watchOverlay() {
    const host = document.getElementById('pod-overlay'); if (!host || host.__gi) return;
    host.__gi = true;
    const run = () => { const k = host.dataset.kind; if (k !== 'rp' && k !== 'talk') gameIcons(host); };
    new MutationObserver(run).observe(host, { childList: true }); run();
  }

  let io = null;
  function afterRender(p) {
    document.body.classList.toggle('is-worlds', W.screen === 'worlds');
    if (W.screen === 'worlds') return;
    anchor(document.querySelector('.w-world .pod-marker'), P.S.markerFrom ?? P.currentIdx());
    plates();
    gameIcons(document.querySelector('.w-world')); watchOverlay();
    uiMotion();
    bindPoke();
    ctaWatch();
    if (W.fresh.burst) { const n = document.getElementById('node-' + W.fresh.burst); if (n) n.classList.add('is-burst'); }
    // Major milestone (bridge complete + level test + Town) → cinematic; minor unlocks → toast only.
    const major = W.announce.bridge && !W.suppressCine;
    const msgs = W.announce.opened.filter(id => !(major && id === 'town')).map(id => p.t('regionOpened', p.t('r_' + id)));
    if (W.announce.bridge && !major) msgs.unshift(p.t('bridgeComplete'));
    if (msgs.length && !p.S.overlay) p.toast(msgs.join(' · '));
    if (W.announce.opened.length && !major && !reduced()) { const m = document.querySelector('.w-mapcard .map'); if (m) { m.classList.add('is-regionin'); setTimeout(() => m.classList.remove('is-regionin'), 1700); } }
    if (major && !p.S.overlay) setTimeout(() => startCine('bridge'), Math.max(0, W.walkEndsAt - performance.now()) + 350);
    if (W.evo && !W.evo.preview && !W.pendingWalk && !W.evoOpen && !major && !p.S.overlay && !W.cine) setTimeout(openEvo, 600);
    if (W.justEvolved) { W.justEvolved = false; const m = document.querySelector('.w-world .pod-marker'); if (m && !reduced()) { m.classList.add('is-evolved'); setTimeout(() => m.classList.remove('is-evolved'), 1700); } }
    W.suppressCine = false;
    // Design Lab deep link: ?world=ro0&rp=mama-manu opens the roleplay (and starts that scene) once
    if (window.PODRP && q.get('rp') && !W.rpAuto && !p.S.overlay) { W.rpAuto = true; setTimeout(() => PODRP.open(P), 0); }
    updateScape();
    W.fresh.planks.forEach((i, n) => sfx('sfx.plank', { at: .15 + n * .14 }));
    if (W.announce.opened.length && !major) sfx('sfx.region.unlock', { at: .3 + W.fresh.planks.length * .14 });
    if (W.announce.bridge && !major) sfx('sfx.bridge.complete', { at: .2 });
    // Pause world animations whenever the map is scrolled out of view (mobile battery + jank).
    const card = document.querySelector('.w-mapcard');
    if (io) io.disconnect();
    if (card && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(e => (e.target === card ? card.classList.toggle('is-offscreen', !e.isIntersecting) : e.target.classList.toggle('is-idle', !e.isIntersecting))), { rootMargin: '80px 0px' });
      io.observe(card);
      // Living Picture-Book: also pause each region's vignettes while that part of the tall map is off-screen.
      card.querySelectorAll('.w-vig').forEach(v => io.observe(v));
    }
  }

  /* ================================================================== actions */
  /** Focus the visible match (mobile and desktop layouts render some cards twice, one hidden). */
  const refocus = sel => { const el = [...document.querySelectorAll(sel)].find(x => x.getClientRects().length) || document.querySelector(sel); if (el) el.focus({ preventScroll: true }); };
  const rerenderStudio = sel => { W.dirty = true; P.rerender(); if (sel) refocus('#pod-overlay ' + sel); };
  const sel = (a, v, k) => `[data-action="${a}"]${k ? `[data-k="${k}"]` : ''}[data-v="${v}"]`;

  const actions = {
    worlds() { W.screen = 'worlds'; P.S.tab = 'learn'; P.rerender(); window.scrollTo(0, 0); refocus('.w-worlds-h'); },
    enter(el) { if (el.dataset.v !== 'ro0') return; W.screen = 'world'; P.S.scrolled = false; P.rerender(); refocus('#worlds-open'); },
    studio(el) { P.openOverlay({ type: 'studio' }, el.id); },
    stab(el) { W.studioTab = el.dataset.v; rerenderStudio(sel('stab', el.dataset.v)); },
    av(el) {
      const k = el.dataset.k, raw = el.dataset.v, v = /^\d+$/.test(raw) ? +raw : raw;
      if (AVATAR.UNLOCKABLE[v] && !W.owned.has(v)) { P.toast(P.t('lockedFind')); return; }
      W.avatar = AVATAR.clean(Object.assign({}, W.avatar, { [k]: v })); rerenderStudio(sel('av', raw, k));
    },
    age(el) { W.age = el.dataset.v; rerenderStudio(sel('age', W.age)); },
    job(el) { W.job = el.dataset.v; rerenderStudio(sel('job', W.job)); },
    rand() {
      const r = l => Math.floor(Math.random() * l), O = AV, free = l => l.filter(v => !AVATAR.UNLOCKABLE[v] || W.owned.has(v));
      W.avatar = AVATAR.clean({ skin: r(O.skin.length), hair: O.hair[r(O.hair.length)], hairC: r(O.hairC.length), top: O.top[r(3)], topC: r(O.topC.length), bottom: O.bottom[r(3)], bottomC: r(O.bottomC.length),
        hat: free(O.hat)[r(free(O.hat).length)], eyes: O.eyes[r(3)], extra: free(O.extra)[r(free(O.extra).length)] });
      rerenderStudio('[data-action="rand"]');
    },
    spot(el) { const id = el.dataset.id; W.found.add(id); W.dirty = true; P.openOverlay({ type: 'spot', id }, el.id); },
    wear(el) {
      const s = SPOTS.find(x => x.id === el.dataset.id); if (!s || !s.item) return;
      W.owned.add(s.item[1]); W.avatar = AVATAR.clean(Object.assign({}, W.avatar, { [s.item[0]]: s.item[1] }));
      W.dirty = true; P.closeOverlay(); P.toast(P.t('unlocked', P.t('v_' + s.item[1])));
    },
    time(el) { W.time = el.dataset.v; P.rerender(); refocus(sel('time', W.time)); },
    timecycle() { const c = timeNow(); W.time = TIMES[(TIMES.indexOf(c) + 1) % 4]; P.rerender(); refocus('#time-btn'); },
    wxmode(el) { WX.setMode(el.dataset.v).then(() => refocus(sel('wxmode', el.dataset.v))); },
    wxcond(el) { WX.setCondition(el.dataset.v).then(() => refocus(sel('wxcond', el.dataset.v))); },
    season(el) { WX.setSeason(el.dataset.v).then(() => refocus(sel('season', el.dataset.v))); },
    festive(el) { W.festive = el.dataset.v; P.rerender(); refocus(sel('festive', el.dataset.v)); },
    wxlive() { WX.setLiveOptIn(!WX.state.liveOptIn).then(() => refocus('[data-action="wxlive"]')); },
    cineplay() { startCine('bridge'); },
    react(el) { sfx('sfx.react'); poke('r-' + el.dataset.id, el.dataset.id); podiNotice(); },
    cineskip() { P.closeOverlay(); },
    stage(el) { W.suppressCine = true; applyStage(el.dataset.v); P.rerender(); refocus(sel('stage', W.stage)); },
    poke() { W.poke++; P.rerender(); refocus('.w-poke'); },
    detail(el) { W.detail = el.dataset.v === 'lite' ? 'lite' : 'rich'; try { localStorage.setItem(DETAIL_KEY, W.detail); } catch (e) { /* private mode */ } P.rerender(); refocus(sel('detail', W.detail)); },
    // Phase 5 roleplay hub (roleplay/rp-engine.js); map progress, XP and the bridge are never touched by it
    rphub() { if (window.PODRP) PODRP.open(P); }
  };

  /* Surprise cosmetics are owned as soon as they are discovered (the sheet offers to wear them). */
  const _spot = actions.spot;
  // Phase 6: an undiscovered chest first gives a short anticipation wobble (~0.26 s) and then the existing flow runs
  // (sound at the tap, same event, same reward). Calm mode and reduced motion skip the wait entirely.
  const spotSound = (el) => { if (!W.found.has(el.dataset.id)) { sfx('sfx.discovery'); W.openedNow = el.dataset.id; } else sfx('sfx.ui.tap'); };
  const spotNow = (el, heard) => { if (!heard) spotSound(el); const s = SPOTS.find(x => x.id === el.dataset.id); if (s && s.item) W.owned.add(s.item[1]); poke('b-' + el.dataset.id); podiNotice(); peek(s ? s.btn || s.at : null); _spot(el); };
  actions.spot = (el) => {
    if (W.found.has(el.dataset.id) || reduced() || document.body.classList.contains('is-calm')) return spotNow(el);
    if (el.classList.contains('is-anticipate')) return;
    spotSound(el); el.classList.add('is-anticipate');
    setTimeout(() => { el.classList.remove('is-anticipate'); spotNow(el, true); }, 260);
  };
  /** Living Picture-Book reaction: the tapped thing squashes, bounces and shows a little emote; never blocks. */
  const EMOTE = { mill: 'wind', bell: 'note', stork: 'heart', ducks: 'note', kids: 'star', dog: 'heart', cat: 'heart', birds: 'note', cow: 'note', rabbit: 'heart', fish: 'star', bloom: 'star', lamp: 'star', wave: 'heart' };
  function poke(id, kind) {
    const g = document.getElementById(id); if (!g) return;
    g.classList.remove('is-poked'); void g.getBoundingClientRect(); g.classList.add('is-poked');
    if (kind) {
      const map = g.ownerSVGElement && g.ownerSVGElement.parentElement, r = REACT.find(x => x.id === kind);
      if (map && r) {
        const e = document.createElement('span'); e.className = 'w-emote is-' + EMOTE[kind]; e.setAttribute('aria-hidden', 'true');
        const at = reactAt(r); e.style.left = rd(at[0] / MW * 100) + '%'; e.style.top = rd(at[1] / MH * 100) + '%';
        e.innerHTML = icon(EMOTE[kind] === 'wind' ? 'wind' : EMOTE[kind] === 'heart' ? 'heart' : EMOTE[kind] === 'note' ? 'note' : 'sparkle');
        map.appendChild(e); setTimeout(() => e.remove(), 1500);
      }
    }
    clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('is-poked'), 1600);
  }

  /* Plus · Podi and camera polish (decorative; never blocks or delays learning). */
  const marker$ = () => document.querySelector('.w-world .pod-marker');
  function podiNotice() {
    const m = marker$(); if (!m || reduced()) return;
    m.classList.remove('is-cheer'); void m.offsetWidth; m.classList.add('is-cheer');
    clearTimeout(m._c); m._c = setTimeout(() => m.classList.remove('is-cheer'), 1300);
  }
  function arrive() {
    const n = document.querySelector('.w-mapcard .cp-current'); if (!n || reduced()) return;
    n.classList.add('is-arrive'); setTimeout(() => n.classList.remove('is-arrive'), 1500);
  }
  /** Discovery zoom: the map leans in towards the spot while its sheet is open, then eases back. */
  function peek(at) {
    const map = document.querySelector('.w-mapcard .map'); if (!map || !at || reduced() || map.classList.contains('is-zoomed')) return;
    map.style.setProperty('--zx', rd(at[0] / MW * 100) + '%'); map.style.setProperty('--zy', rd(at[1] / MH * 100) + '%');
    map.classList.add('is-peek');
  }
  function unpeek() {
    const map = document.querySelector('.w-mapcard .map.is-peek'); if (!map) return;
    map.classList.add('is-returning'); map.classList.remove('is-peek'); setTimeout(() => map.classList.remove('is-returning'), 1400);
  }
  /** Camera state of the map before a re-render (discovery peek or cinematic zoom), so the return can survive it. */
  function camState() {
    const map = document.querySelector('.w-mapcard .map'); if (!map) return null;
    const cls = map.classList.contains('is-zoomed') ? 'is-zoomed' : map.classList.contains('is-peek') ? 'is-peek' : null;
    return cls && { map, cls, zx: map.style.getPropertyValue('--zx'), zy: map.style.getPropertyValue('--zy') };
  }
  /** A re-render replaces the map element; put the new one at the old camera pose (without a transition), then ease back. */
  function easeBackAfterRerender(cam) {
    const map = document.querySelector('.w-mapcard .map'); if (!cam || !map || map === cam.map) return;
    map.style.setProperty('--zx', cam.zx); map.style.setProperty('--zy', cam.zy);
    map.style.transition = 'none'; map.classList.add(cam.cls); void map.offsetWidth; map.style.transition = '';
    map.classList.add('is-returning'); map.classList.remove(cam.cls); setTimeout(() => map.classList.remove('is-returning'), 1400);
  }
  /** Podi encourages once after a first mistake in a question (no extra dialogue otherwise). */
  function encourage() {
    const L = P && P.S.lesson; if (!L) return;
    const before = L.fb ? L.fb.k + L.att + ':' + L.i : '';
    setTimeout(() => {
      const L2 = P.S.lesson; if (!L2 || !L2.fb || L2.fb.k !== 'retry' || L2.fb.k + L2.att + ':' + L2.i === before) return;
      const fb = document.querySelector('#pod-overlay .q-feedback.fb-retry'); if (!fb || fb.querySelector('.px-cheer')) return;
      const b = document.createElement('span'); b.className = 'px-cheer';
      b.innerHTML = `<span class="px-cheer-podi" aria-hidden="true">${P.podi({ size: 30, anim: 'nod', mood: 'happy' })}</span><span>${P.esc(P.t('podiCheer'))}</span>`;
      fb.appendChild(b);
    }, 0);
  }
  document.addEventListener('click', encourage, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'type-in') encourage(); }, true);

  document.addEventListener('change', e => {
    if (e.target.matches('[data-city]')) WX.setCity(e.target.value).then(() => refocus('[data-city]'));
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'w-name') { const v = e.target.value.replace(/\s+/g, ' ').slice(0, 16); W.name = v.trim() || 'Bence'; const lbl = document.querySelector('.w-studio-av svg'); if (lbl) lbl.setAttribute('aria-label', W.name); }
  });

  /* ================================================================== audio (Phase 4)
   * Thin adapter over PODAUDIO (audio.js). It mirrors the production contract in src/media/audio-engine.ts:
   * channels music · ambience · effects · voice, settings key pod.audio-settings.v1, activate() only inside a
   * user gesture, play(channel, assetId), hidden page → silent. The shared core exposes no answer/XP hooks, so
   * lesson sounds come from diffing POD.state around each click/Enter (read-only; core.js is untouched). */
  const AUD = window.PODAUDIO || null;
  const sfx = (id, o) => { if (AUD && AUD.active) AUD.play('effects', id, o); };
  // Phase 5 roleplay: reuses this audio adapter (mute / volume respected), the saved avatar and the detail setting
  if (window.PODRP) PODRP.connect({ sfx, audio: AUD, avatar: () => W.avatar, name: () => W.name, detail: () => W.detail });
  function audioRegion() {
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
  const soundBtn = (id = 'sound-btn') => { const s = soundState(); return `<button type="button" class="w-soundbtn g-gear is-${s}" data-action="audio" id="${id}" aria-label="${P.esc(P.t(SOUND_LBL[s]))}">${gearArt(s)}</button>`; };
  function syncSoundBtn() {
    const s = soundState();
    document.querySelectorAll('.w-soundbtn').forEach(b => { b.className = 'w-soundbtn g-gear is-' + s; b.setAttribute('aria-label', P.t(SOUND_LBL[s])); b.innerHTML = gearArt(s); });
  }
  if (AUD) AUD.subscribe(() => { if (P) syncSoundBtn(); });

  /** Settings sheet (HU/RO): explicit enable, master mute, four channel volumes, ducking test, live readout. */
  function audioHTML() {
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
  const rerenderAudio = id => { P.rerender(); refocus('#pod-overlay #' + id); };

  /* Animations: Automatic (device decides) · Rich (explicitly on, overrides the device's reduced-motion request and Lite)
   * · Calm (still). The default stays Automatic, so a device reduced-motion request is honoured until the learner says
   * otherwise. One saved value (MOTION_KEY); the core's Calm switch on the Profile tab and the map note stay in sync. */
  const motionMode = () => P.S.calm ? 'calm' : P.motionOn() ? 'rich' : 'auto';
  const saveMotion = v => { try { localStorage.setItem(MOTION_KEY, v); } catch (e) { /* private mode */ } };
  function motionSetting() {
    const t = P.t, m = motionMode(), now = m === 'calm' ? 'motionNowCalm' : (m === 'auto' && P.deviceReduce()) ? 'motionNowDev' : 'motionNowRun';
    return `<section class="w-motionset" aria-labelledby="motion-lbl"><p class="w-motionhead">${icon('sparkle')}<b id="motion-lbl">${t('motionLbl')}</b></p>` +
      `<div class="seg w-motionseg" role="group" aria-labelledby="motion-lbl">${['auto', 'rich', 'calm'].map(v =>
        `<button type="button" data-action="motionmode" data-v="${v}" id="mo-${v}" aria-pressed="${m === v}">${t('mo_' + v)}</button>`).join('')}</div>` +
      `<p class="w-motion-now" role="status">${t(now)}</p><small class="w-motion-desc">${t('motionDesc')}</small></section>`;
  }
  Object.assign(actions, {
    motionmode(el) {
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
    const a = e.target.closest && e.target.closest('[data-action="calm"], [data-action="motionon"]'); if (!a || !P) return;
    setTimeout(() => saveMotion(P.S.calm ? 'calm' : P.motionOn() ? 'on' : 'auto'), 0);
  }, true);
  Object.assign(actions, {
    audio(el) { P.openOverlay({ type: 'audio' }, el.id); },
    // activate() runs synchronously inside this click (autoplay policy); the context resumes in the same gesture.
    audioon() { if (!AUD) return; AUD.activate().then(() => { updateScape(); if (P.S.overlay && P.S.overlay.type === 'audio') rerenderAudio('audio-mute'); }); updateScape(); },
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
  const lessonSnap = () => { const L = P && P.S.lesson; return L ? { fb: L.fb ? L.fb.k : null, att: L.att, i: L.i, done: L.done } : null; };
  const NO_TAP = new Set(['spot', 'react', 'audioon', 'audiooff', 'audiomute', 'voicetest', 'cineplay']);
  function observe(e) {
    if (!AUD) return;
    if (AUD.optedIn && !AUD.active && !document.hidden) AUD.activate();   // returning learner: resume on the first gesture
    if (!AUD.active) return;
    const before = lessonSnap(), el = e.target.closest && e.target.closest('button, a, [role="switch"]'), action = el && el.dataset.action;
    setTimeout(() => {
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

  /* ================================================================== Dragon Podi: growth arc */
  /**
   * Lessons done (0–9) → growth stage. Quick early rewards, then longer anticipation before the payoff:
   *   egg 0 · cracked + head 1 · legs 2 · hatchling 3–4 · young dragon 5–6 · winged 7–9.
   * The winged form arrives after the bridge test and its cinematic, so the last two journeys are ridden.
   * Decorative only: never reads or writes XP, rewards or unlocks; it only follows the lesson count.
   */
  const DSTAGE_AT = [0, 1, 2, 3, 3, 4, 4, 5, 5, 5], FIRST_AT = [0, 1, 2, 3, 5, 7];
  const MOVE = ['hands', 'arms', 'carry', 'hop', 'stride', 'ride'];
  /** Checkpoints cleared, the level test included (core doneCount() leaves the test out). */
  const cleared = () => P.LESSONS.filter(l => P.S.status[l.id] === 'done').length;
  const stageOf = n => DSTAGE_AT[Math.max(0, Math.min(DSTAGE_AT.length - 1, n))];
  Object.assign(W, { dstage: null, evo: null, pendingWalk: null, evoOpen: false, stageJump: false, justEvolved: false });
  DRAGON.current = () => (W.dstage == null ? 0 : W.dstage);

  /** The form the learner has *seen* lags the lesson count until its evolution moment has played. */
  function syncDragon() {
    const st = stageOf(cleared());
    if (W.dstage == null || W.stageJump || st < W.dstage) { W.dstage = st; W.evo = null; W.pendingWalk = null; W.stageJump = false; return; }
    if (st > W.dstage && !W.evo) W.evo = { from: W.dstage, to: st };
  }
  /** Design Lab: jump to any lesson count (same shape as the stage presets). */
  function applyDone(n) {
    applyStage(n === 0 ? 'start' : n <= 3 ? 'today' : n <= 6 ? 'bridge' : n === 7 ? 'town' : 'end');
    P.LESSONS.forEach((l, i) => { P.S.status[l.id] = i < n ? 'done' : i === n ? 'current' : 'locked'; });
    P.S.tier = n > 6 ? P.S.tier || 'gold' : null; W.stage = null; W.stageJump = true;
  }
  const dName = k => P.t('ds_' + k);
  function nextIn(stage, n) { const nx = FIRST_AT[stage + 1]; return nx == null ? 0 : Math.max(1, nx - n); }
  function growLine() {
    const s = W.dstage, left = nextIn(s, cleared());
    const pips = MOVE.map((_, i) => `<i class="${i < s ? 'is-past' : i === s ? 'is-now' : ''}"></i>`).join('');
    return `<p class="w-wears w-grow"><span class="w-grow-pips" aria-hidden="true">${pips}</span><span>${P.esc(P.t('growLine', dName(s)))} · ${P.esc(left ? P.t(left === 1 ? 'growNext1' : 'growNext', left) : P.t('growFinal'))}</span></p>`;
  }
  function dragonLab(sfxId) {
    return `<div class="w-labrow"><span>${P.t('dLabLbl')}</span><div class="w-cmp">${[0, 1, 2, 3, 4, 5].map(k => `<button type="button" class="w-chipbtn" data-action="dstage" data-v="${k}" aria-pressed="${W.dstage === k}">${P.esc(dName(k))}</button>`).join('')}</div></div>` +
      `<div class="w-labrow"><span>${P.t('dLabPlay')}</span><div class="w-cmp">${[1, 2, 3, 4, 5].map(k => `<button type="button" class="w-chipbtn" data-action="evoplay" data-v="${k}" id="evo-play-${k}${sfxId}">${icon('sparkle')}${P.esc(dName(k))}</button>`).join('')}` +
      `<button type="button" class="w-chipbtn" data-action="dmove" id="dmove${sfxId}">${icon('chev')}${P.t('dLabMove')}</button></div><small class="a-sub">${P.t('dLabDesc')}</small></div>`;
  }

  /** Evolution moment: a short, skippable sheet (anticipation → one soft bloom → the new form). */
  function openEvo() {
    if (!W.evo || W.evoOpen || P.S.overlay) return;
    W.evoOpen = true; if (!W.evo.preview) W.dirty = true;
    sfx('sfx.discovery'); sfx('sfx.achievement', { at: reduced() ? 0 : 1.15 });
    P.openOverlay({ type: 'evo' }, null);
  }
  function finishEvo() {
    const e = W.evo; W.evoOpen = false; W.evo = null; if (!e || e.preview) return;
    W.dstage = e.to; W.justEvolved = true; W.dirty = true;
    if (W.pendingWalk) { P.S.markerFrom = W.pendingWalk[0]; W.pendingWalk = null; }   // now travel in the new form
  }
  function evoHTML() {
    const e = W.evo || { from: 0, to: 1 }, n = e.preview ? FIRST_AT[e.to] : cleared(), left = nextIn(e.to, n);
    const track = MOVE.map((_, i) => `<li class="${i < e.to ? 'is-past' : i === e.to ? 'is-now' : ''}"${i === e.to ? ' aria-current="step"' : ''}><span aria-hidden="true">${DRAGON.render({ stage: i, size: 34, anim: 'still' })}</span><small>${P.esc(dName(i))}</small></li>`).join('');
    return `<div class="pod-backdrop" data-action="close"></div><section class="pod-sheet w-evo evo-k${e.to}${reduced() ? ' is-static' : ''}" role="dialog" aria-modal="true" aria-labelledby="evo-title" aria-describedby="evo-line"><div class="sheet-grip" aria-hidden="true"></div>` +
      `<div class="evo-stage" aria-hidden="true"><span class="evo-glow"></span><span class="evo-ring"></span>` +
      `<span class="evo-from">${DRAGON.render({ stage: e.from, size: 150, anim: 'still' })}</span>` + (e.to === 3 ? `<span class="evo-halves">${DRAGON.halves(150)}</span>` : '') +
      `<span class="evo-to">${DRAGON.render({ stage: e.to, size: 150, mood: 'happy', anim: 'evo' })}</span><span class="evo-sparks">${'<i></i>'.repeat(10)}</span></div>` +
      `<p class="sheet-kicker evo-kicker">${P.t('evoKicker')} · ${P.esc(dName(e.from))} → ${P.esc(dName(e.to))}</p>` +
      `<h2 id="evo-title" tabindex="-1">${P.t('evoT' + e.to)}</h2><p id="evo-line" class="sheet-text">${P.t('evoL' + e.to)}</p>` +
      `<ol class="evo-track" aria-label="${P.esc(P.t('evoTrack'))}">${track}</ol>` +
      `<p class="evo-next">${left ? P.t(left === 1 ? 'evoNext1' : 'evoNext', left) : P.t('evoFinal')}</p>` +
      `<footer class="sheet-foot"><button type="button" class="btn btn-primary btn-block" data-action="close">${icon('sparkle')}${P.t('evoGo')}</button></footer></section>`;
  }

  /** Movement between lessons follows the growth stage; the winged form flies with the learner on its back. */
  /** Feet on the checkpoint's top face: a disc's face centre sits ~4px above its node, a podium's top tier ~17px. */
  const anchor = (el, i) => { if (el && P.LESSONS[i]) el.style.setProperty('--lift', P.LESSONS[i].kind ? '14px' : '5px'); };
  function walkD(el, from, to, red) {
    anchor(el, to);
    if (W.evo && !W.evo.preview && !(W.announce.bridge && !W.suppressCine)) {   // grow first, then travel in the new form
      W.pendingWalk = [from, to]; W.walkEndsAt = 0; setTimeout(openEvo, red ? 0 : 450); return;
    }
    if (W.dstage === 5 && !red) {
      const all = cleared() >= P.LESSONS.length;
      if (from === to && all) return flight(el, [N[to], [300, 318], [214, 250], [112, 312], [160, 392], N[to]], 5200);   // victory lap over the town
      if (from !== to) return flight(el, [N[from], N[to]]);
    }
    walk(el, from, to, red);
  }
  function flight(el, pts, fixed) {
    const place = ([x, y]) => { el.style.left = rd(x / MW * 100) + '%'; el.style.top = rd(y / MH * 100) + '%'; };
    const seg = []; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); total += l; }
    const lift = 520, dur = fixed || Math.max(1500, Math.min(3200, total / 120 * 1000)) + lift, tok = ++W.walkTok, t0 = performance.now();
    W.walkEndsAt = t0 + dur + lift;
    el.classList.add('is-walking', 'is-moving', 'is-flying', 'is-setting-off'); setTimeout(() => el.classList.remove('is-setting-off'), 340);
    sfx('cine.air');
    const step = now => {
      if (tok !== W.walkTok || !el.isConnected) return;
      const raw = Math.max(0, (now - t0 - lift * .6) / (dur - lift)), k = Math.min(1, raw), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      let d = e * total, i = 0;
      while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
      const f = seg[i] ? d / seg[i] : 1, p0 = pts[i], p1 = pts[i + 1];
      place([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
      if (Math.abs(p1[0] - p0[0]) > 4) el.classList.toggle('face-left', p1[0] < p0[0]);
      if (k < 1) requestAnimationFrame(step);
      else {
        el.classList.remove('is-flying'); el.classList.add('is-landing');
        setTimeout(() => { el.classList.remove('is-walking', 'is-moving', 'is-landing'); el.classList.add('is-arrived'); setTimeout(() => el.classList.remove('is-arrived'), 1400); arrive(); }, lift);
      }
    };
    requestAnimationFrame(step);
  }
  Object.assign(actions, {
    dstage(el) { W.suppressCine = true; applyDone(FIRST_AT[+el.dataset.v]); P.rerender(); refocus(`[data-action="dstage"][data-v="${el.dataset.v}"]`); },
    evoplay(el) { const k = +el.dataset.v; if (W.evoOpen) return; W.evo = { from: k - 1, to: k, preview: true }; openEvo(); },
    dmove() {
      const m = document.querySelector('.w-world .pod-marker'); if (!m) return;
      const cur = P.currentIdx(), all = cleared() >= P.LESSONS.length, from = all ? cur : Math.max(0, cur - 1);
      if (from === cur && !all) return;
      m.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
      setTimeout(() => walkD(m, from, cur, reduced()), reduced() ? 0 : 450);
    }
  });

  /** Shown only while the device's reduced-motion request is what keeps the map still (not when the learner chose calm mode). */
  const motionNote = () => (P.deviceReduce() && !P.motionOn() && !P.S.calm)
    ? `<div class="a-card w-motionnote" role="note"><p>${P.t('motionNote')}<small>${P.t('motionNoteHint')}</small></p><button type="button" class="w-chipbtn" data-action="motionon">${icon('sparkle')}${P.t('motionBtn')}</button></div>` : '';

  POD.register({
    id: 'a-book', podiVariant: 'dragon', bridgeVariant: 'flat',
    motionOverride: { key: MOTION_KEY },
    mapSize: { w: MW, h: MH }, nodes: N, strings: STR,
    mapArt, checkpoint, render, afterRender, mapLayers, marker, mapExtras, walk: walkD, actions,
    overlays: { studio: () => studioHTML(), spot: (p, o) => spotHTML(o), cine: (p, o) => cineHTML(o), audio: () => audioHTML(), evo: () => evoHTML(), rp: (p, o) => (window.PODRP ? PODRP.overlay(p, o) : '') },
    podiExtras: base => podiGear(base),
    outfitFor: S => [outfitReason(S)[0]],
    talkOptions: () => ({ age: W.age }),
    learnerName: () => W.name,
    profileAvatar: () => AVATAR.render(W.avatar, { style: W.style, bust: true, size: 72, anim: 'still' }),
    // Studio / surprise changes are reflected in the world once their overlay closes.
    afterClose: p => {
      if (window.PODRP) PODRP.hostClosed();   // roleplay scene: stop its clock, timers and sounds
      const cam = camState(), wasCine = !!W.cine;
      if (W.cine) endCine(p);
      unpeek();
      if (W.evoOpen) finishEvo();
      if (W.dirty) { W.dirty = false; p.rerender(); easeBackAfterRerender(cam); }
      if (wasCine && W.evo) setTimeout(openEvo, reduced() ? 0 : 500);   // the bridge milestone: wings unfold after its cinematic
      ctaQueue();
    },
    people: {
      ana: { skin: '#B27A55', hair: '#2A211C', hairStyle: 'bun', top: '#127370', shade: '#0E5755', bottom: '#1E2A3B', accent: '#FFC83D' },
      bence: { skin: '#E0B08A', hair: '#5C4330', hairStyle: 'short', top: '#FFC83D', shade: '#F0B52C', bottom: '#33405A', accent: '#FFC83D' },
      ilona: { skin: '#C98F6B', hair: '#A8A69A', hairStyle: 'bob', top: '#FFC83D', shade: '#E0A82A', bottom: '#127370', accent: '#FBF8F3' }
    }
  });
})();
