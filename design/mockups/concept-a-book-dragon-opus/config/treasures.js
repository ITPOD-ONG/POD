/*
 * POD Design Lab · Opus prototype · discoverable treasures ("surprises") on the world map.
 * Moved verbatim from book.js in Phase 7 (Batch B). Each spot is one chest on the map:
 *   id      unique id; the map button is #spot-<id>
 *   at      the landmark it belongs to (shared with config/world-map.js, same array object)
 *   btn     chest position [x, y] in map units (the 44 × 44 hit area is centred on it)
 *   wet     true for the chest submerged in the river (drawn half under water)
 *   kind    'words' (bonus vocabulary) · 'culture' (fact) · 'dialog' (mini dialogue) · 'cosmetic' (avatar item)
 *   title   { hu, ro } sheet title; body { hu, ro } text for culture and cosmetic spots
 *   words   [[ro, hu], …] for word spots; lines [[ro, hu], …] for dialogue spots
 *   item    [slot, id] avatar item granted by a cosmetic spot (see ../shared/avatar.js)
 * Discovery rules live in book.js (one unfound chest per open region at a time).
 *
 * Module: PODBOOK.define('config/treasures', { SPOTS })
 */
(function () {
  'use strict';

  const { WELL, BAKERY, HIVES, CROW, BOAT, SIGN, FOUNTAIN, STALLS } = PODBOOK.require('config/world-map');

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

  PODBOOK.define('config/treasures', { SPOTS });
})();
