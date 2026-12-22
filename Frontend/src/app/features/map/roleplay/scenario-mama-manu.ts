import { card, CT, FLOOR, PT, restaurant, stepIcon } from './art';
import type { Director, GrabOptions, PlaceOptions, ReachOptions, RoleplayLine } from './director';
import { M, type Pt } from './kernel';
import type { Hand, PoseBones, Prop, Rig } from './rig';
import { anchor, SC, type Target } from './scene';
import type { Caption, ScenarioDef, ScenarioOption, ScenarioStep } from './types';

/*
 * Roleplay scenario 1, "Discuția 1 — Restaurant tip fast-food" / "1. beszélgetés — Gyorsétterem" (the prototype's
 * roleplay/scenario-mama-manu.js, ported as it was). All educational text lives here (editable data; owner,
 * 2026-12-18: it stays in the frontend). The conversation is always Romanian; HU/RO only changes the interface, hints,
 * explanations and the optional translation. Answer keys (owner decision): s1 B · s2 B · s3 A · s4 B · s5 C · s6 A or B
 * (C is not accepted, although it is a correct Romanian sentence). Choreography is written in the director's vocabulary;
 * every wrong answer returns an undo that puts its temporary props away, and sync() rebuilds the canonical scene for any
 * (order, step, phase) at once. Branding: "Mama Manu" is an unapproved concept name for an illustrative location (not a
 * partner, no logo). Reach budget (world units): Podi's arm ~59 from the shoulder, the learner's ~49.
 */

/** What the scenario needs from the engine: the brand shown, the narrator caption, the order state. */
export type ScenarioRuntime = Readonly<{
  brandKey: () => 'concept' | 'neutral';
  caption: (line: Caption | null) => void;
  order: () => object | null;
}>;

/** The order as accepted so far (only accepted choices are ever shown). */
type Order = {
  ordered: boolean;
  meat: boolean;
  veg: string[];
  sauces: string[];
  dining: string | null;
  pay: string | null;
  price: number | null;
  paid: boolean;
  handed: boolean;
  bye: string | null;
};

export function mamaManu(rt: ScenarioRuntime): ScenarioDef {
  const LH = 'learner',
    PD = 'podi';
  const HOME = {
    learner: { x: 150, y: FLOOR, s: 1, face: 1 },
    podi: { x: 288, y: FLOOR, s: 1.04, face: -1 },
  };
  // how far the object's centre sits ahead of the hand when it is held by its near end
  const HOLD = { bread: 13, wrap: 14, tray: 17 };
  const TRAY_HALF = 23.4;
  const POUR_X = 280; // where Podi stands to pour the sauces (one small step toward the customer)
  // the learner carries the tray in front of the body, both hands at the near end (rig-local points)
  const CARRY = { near: [19, -74], far: [16, -73], lift: -88 } as const;
  const S = () => SC;
  /** A character the restaurant has (as the prototype assumed). */
  const need = (R: Rig | undefined): Rig => {
    if (!R) throw new Error('roleplay: no rig');
    return R;
  };
  /** A prop the restaurant has (as the prototype assumed). */
  const P = (pid: string): Prop => {
    const p = SC.props[pid];
    if (!p) throw new Error(`roleplay: no prop ${pid}`);
    return p;
  };
  const an = (k: Target): Pt => anchor(k);
  const lean = (k: number): ReachOptions['pose'] & object => ({ bones: { body: { r: k } } });
  /** Fire-and-forget director calls: a cancelled run must not surface as an unhandled rejection. */
  const bg = <T>(p: Promise<T>): Promise<T> => {
    p.catch(() => undefined);
    return p;
  };

  /* ================================================================== branding (data, replaceable) */
  const BRANDING = {
    concept: {
      name: 'Mama Manu',
      status: 'concept-unapproved',
      scene: {
        en: 'Mama Manu – shawarma shop',
        hu: 'Mama Manu – Shaormerie (gyorsétterem)',
        ro: 'Mama Manu – Shaormerie',
      },
      intro: {
        ro: 'Astăzi suntem la shaormeria «Mama Manu».',
        en: 'Today we order a shawarma at the Mama Manu fast-food restaurant.',
        hu: 'Ma a Mama Manu gyorsétteremben rendelünk egy gyrost.',
      },
      disclaimer: {
        en: '“Mama Manu” is a concept venue name. It does not mean a partnership, a sponsorship or an official logo; the final use of the brand awaits approval.',
        hu: 'A „Mama Manu” koncepciós helyszínnév. Nem jelent együttműködést, támogatást vagy hivatalos logót; a végleges márkahasználat jóváhagyásra vár.',
        ro: '„Mama Manu” este un nume de locație conceptual. Nu implică un parteneriat, o sponsorizare sau un logo oficial; folosirea mărcii așteaptă aprobare.',
      },
      // §42 sponsor configuration: fields only. Inactive; nothing is tracked or collected; education never depends on it.
      sponsor: {
        active: false,
        displayName: 'Mama Manu',
        approvedLogoAsset: null,
        approvedColors: null,
        locationIdentity: 'shaormerie',
        interiorVariant: 'mama-manu-concept',
        acknowledgement: null,
        educationalTopic: 'ordering-food',
        approvalStatus: 'not-approved',
      },
    },
    neutral: {
      name: null,
      status: 'neutral',
      scene: { en: 'Shawarma shop', hu: 'Shaormerie (gyorsétterem)', ro: 'Shaormerie' },
      intro: {
        ro: 'Astăzi suntem la o shaormerie.',
        en: 'Today we order a shawarma at a fast-food restaurant.',
        hu: 'Ma egy gyorsétteremben rendelünk egy gyrost.',
      },
      disclaimer: null,
      sponsor: {
        active: false,
        displayName: null,
        approvedLogoAsset: null,
        approvedColors: null,
        locationIdentity: 'shaormerie',
        interiorVariant: 'neutral',
        acknowledgement: null,
        educationalTopic: 'ordering-food',
        approvalStatus: 'n/a',
      },
    },
  };
  const brand = () => BRANDING[rt.brandKey()];

  /* ================================================================== Podi's lines (Romanian, HU translation, voice cue ids) */
  const LINE = {
    s1q: {
      ro: 'Bună ziua! Cu ce vă pot servi?',
      en: 'Good afternoon! What can I get you?',
      hu: 'Jó napot! Mivel szolgálhatok?',
      voice: 'mm.s1.q',
    },
    s1a: {
      ro: 'Sigur! Dar hai să comandăm puțin mai clar și mai politicos.',
      en: 'Sure! But let’s order a little more clearly and politely.',
      hu: 'Persze! De rendeljünk egy kicsit egyértelműbben és udvariasabban.',
      voice: 'mm.s1.a.reply',
    },
    s1c: {
      ro: 'Nu vă este foame? Atunci ați venit doar să mă salutați?',
      en: 'Not hungry? So you only came to say hello?',
      hu: 'Nem éhes? Akkor csak köszönni jött?',
      voice: 'mm.s1.c.reply',
    },
    s2q: {
      ro: 'Sigur! Cu ce legume doriți să fie?',
      en: 'Sure! Which vegetables would you like?',
      hu: 'Persze! Milyen zöldséggel legyen?',
      voice: 'mm.s2.q',
    },
    s2a1: {
      ro: 'Două mere? Facem o salată de fructe sau o shaorma?',
      en: 'Two apples? Are we making a fruit salad or a shawarma?',
      hu: 'Két alma? Gyümölcssalátát csinálunk, vagy gyrost?',
      voice: 'mm.s2.a.reply1',
    },
    s2a2: {
      ro: 'Merele sunt fructe. Eu v-am întrebat ce legume doriți.',
      en: 'Apples are fruit. I asked which vegetables you would like.',
      hu: 'Az alma gyümölcs. Én azt kérdeztem, milyen zöldséget kér.',
      voice: 'mm.s2.a.reply2',
    },
    s2c: {
      ro: 'Carnea de vită este carne, nu o legumă. Ce legume doriți?',
      en: 'Beef is meat, not a vegetable. Which vegetables would you like?',
      hu: 'A marhahús hús, nem zöldség. Milyen zöldséget kér?',
      voice: 'mm.s2.c.reply',
    },
    s3q: {
      ro: 'Sigur! Ce sosuri doriți să punem peste?',
      en: 'Sure! Which sauces shall we put on it?',
      hu: 'Persze! Milyen szószt tegyünk rá?',
      voice: 'mm.s3.q',
    },
    s3b: {
      ro: 'Castraveții sunt gustoși, dar nu sunt sosuri!',
      en: 'Cucumbers are tasty, but they are not a sauce!',
      hu: 'Az uborka finom, de nem szósz!',
      voice: 'mm.s3.b.reply',
    },
    s3c: {
      ro: 'Puiul este carne. Acum alegem sosurile!',
      en: 'Chicken is meat. We are choosing the sauces now!',
      hu: 'A csirke hús. Most a szószokat választjuk!',
      voice: 'mm.s3.c.reply',
    },
    s4q: {
      ro: 'Desigur! Doriți să serviți aici sau la pachet?',
      en: 'Of course! Will you eat here or take it away?',
      hu: 'Természetesen! Helyben fogyasztja, vagy elviszi?',
      voice: 'mm.s4.q',
    },
    s4a: {
      ro: 'Sigur, vă pot da și tacâmuri! Dar serviți aici sau la pachet?',
      en: 'Sure, I can give you cutlery too! But will you eat here or take it away?',
      hu: 'Persze, evőeszközt is adhatok! De helyben eszik, vagy elviszi?',
      voice: 'mm.s4.a.reply',
    },
    s4c: {
      ro: 'Da... aici sau la pachet?',
      en: 'Yes... here or to take away?',
      hu: 'Igen... itt, vagy elvitelre?',
      voice: 'mm.s4.c.reply',
    },
    s5q: {
      ro: 'Super! Vă costă 20 de lei. Achitați cu cardul sau cash?',
      en: 'Great! That will be 20 lei. Will you pay by card or in cash?',
      hu: 'Szuper! 20 lej lesz. Kártyával vagy készpénzzel fizet?',
      voice: 'mm.s5.q',
    },
    s5a: {
      ro: 'Stați puțin! Mai avem de achitat comanda.',
      en: 'One moment! The order still has to be paid for.',
      hu: 'Egy pillanat! Még ki kell fizetni a rendelést.',
      voice: 'mm.s5.a.reply',
    },
    s5b: {
      ro: 'Fără usturoi, am înțeles! Dar cum doriți să achitați?',
      en: 'Without garlic, I see! But how would you like to pay?',
      hu: 'Fokhagyma nélkül, értem! De hogyan szeretne fizetni?',
      voice: 'mm.s5.b.reply',
    },
    s6q: {
      ro: 'Puteți apropia cardul. Vă mulțumim, poftă bună!',
      en: 'You can tap your card. Thank you, enjoy your meal!',
      hu: 'Odaérintheti a kártyát. Köszönjük, jó étvágyat!',
      voice: 'mm.s6.q',
    },
    s6c: {
      ro: 'Ce frumos! Dar aici exersăm o formulă de salut potrivită pentru încheierea conversației.',
      en: 'How nice! But here we practise the goodbye that fits the end of the conversation.',
      hu: 'De szép! De itt a beszélgetés végére illő elköszönést gyakoroljuk.',
      voice: 'mm.s6.c.reply',
    },
    final: {
      ro: 'Cu drag! Poftă bună!',
      en: 'You are welcome! Enjoy your meal!',
      hu: 'Szívesen! Jó étvágyat!',
      voice: 'mm.final',
    },
  };

  /* ================================================================== geometry helpers (fresh FK, so they also work in calm mode) */
  const fresh = (R: Rig) => R.fk();
  const shoulder = (R: Rig, hand: Hand) => {
    const u = R.def.arms[hand][0],
      b = R.b(u);
    return M.ap(R.fkm(fresh(R), u), b.p[0], b.p[1]);
  };
  /** A point in the direction of a target, within comfortable reach (pointing / presenting gestures). */
  const toward = (R: Rig, hand: Hand, target: Target, len = 40): Pt => {
    const s = shoulder(R, hand),
      t = an(target),
      dx = t[0] - s[0],
      dy = t[1] - s[1],
      d = Math.hypot(dx, dy) || 1;
    return [s[0] + (dx / d) * len, s[1] + (dy / d) * len];
  };
  const headPt = (R: Rig, x: number, y: number) => M.ap(R.fkm(fresh(R), R.def.head), x, y);
  const bodyPt = (R: Rig, x: number, y: number) => M.ap(R.fkm(fresh(R), R.def.body), x, y);
  const rootPt = (R: Rig, x: number, y: number) => M.ap(R.rootM(), x, y);
  /** Grab options for holding an object by its near end (the object's centre ends up `g` ahead of the hand). */
  const byEnd = (
    R: Rig,
    g: number,
    extra?: GrabOptions & PlaceOptions,
  ): GrabOptions & PlaceOptions => Object.assign({ dx: -R.root.face * g, gx: g }, extra || {});
  /** Where the hand must go so that an object held `g` ahead lands on point p. */
  const handFor = (R: Rig, p: Target, g: number, dy = 0): Pt => {
    const q = an(p);
    return [q[0] - R.root.face * g, q[1] + dy];
  };

  /* ================================================================== instant helpers (sync) */
  function rigSet(R: Rig, root: Readonly<Record<string, number>>): void {
    Object.assign(R.root, { sx: 1, sy: 1, flip: 1 }, root);
    R.bones.forEach((b) => Object.assign(b.ch, { r: 0, tx: 0, ty: 0, sx: 1, sy: 1 }));
    Object.assign(R.proc, { walk: 0, talk: 0, flutter: 0 });
    R.setHand('near', 'rest');
    R.setHand('far', 'rest');
    R.el.setAttribute('data-mouth', R.state.mouth);
    R.apply();
  }
  function reachNow(
    R: Rig,
    hand: Hand,
    T: Pt,
    o: Readonly<{
      bones?: PoseBones;
      bend?: number;
      level?: boolean;
      wrist?: number;
      hand?: string;
    }> = {},
  ): void {
    if (o.bones)
      Object.entries(o.bones).forEach(([id, ch]) => {
        const b = R.by[id];
        if (b) Object.assign(b.ch, ch);
      });
    R.apply();
    const sol = R.ik(hand, T, undefined, o.bend == null ? 1 : o.bend),
      [u, f, h] = R.def.arms[hand];
    R.b(u).ch.r = sol[u] ?? 0;
    R.b(f).ch.r = sol[f] ?? 0;
    if (o.level) {
      let l = 0,
        b = R.b(u).parent;
      while (b) {
        l += R.b(b).ch.r;
        b = R.b(b).parent;
      }
      R.b(h).ch.r = -(l + (sol[u] ?? 0) + (sol[f] ?? 0)) + (o.wrist || 0);
    } else if (o.wrist != null) R.b(h).ch.r = o.wrist;
    if (o.hand) R.setHand(hand, o.hand);
    R.apply();
  }
  function holdNow(R: Rig, hand: Hand, id: string, L?: Readonly<Record<string, number>>) {
    const p = S().props[id];
    if (!p) return null;
    p.show(true);
    p.attach(R, hand);
    Object.assign(p.L, { x: 0, y: 0, r: 0, s: p.L.s || 1 }, L || {});
    R.setHand(hand, 'grip');
    p.sync();
    return p;
  }
  function lookNow(R: Rig, target: Target): void {
    const H = R.wm(R.def.head),
      hp = M.ap(H, R.def.eyeAt[0], R.def.eyeAt[1]);
    const o = typeof target === 'string' ? S().rigs[target] : null,
      t = o ? M.ap(o.wm(o.def.head), o.def.eyeAt[0], o.def.eyeAt[1]) : an(target);
    const inv = M.inv(H),
      a = M.ap(inv, t[0], t[1]),
      b = M.ap(inv, hp[0], hp[1]),
      d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    R.proc.lookTo = [((a[0] - b[0]) / d) * R.def.lookR[0], ((a[1] - b[1]) / d) * R.def.lookR[1]];
    R.proc.look = [R.proc.lookTo[0], R.proc.lookTo[1]];
  }
  function faceNow(R: Rig, name: string): void {
    const F = R.def.faces?.[name];
    if (F) {
      R.setFace(F);
      if (F.tail != null) R.proc.tail = F.tail;
    }
  }
  function part(id: string, name: string, on: boolean): void {
    const p = S().props[id];
    const el = p?.el.querySelector<SVGElement>(`[data-part="${name}"]`);
    if (el) el.style.display = on ? '' : 'none';
  }
  function cupUtensils(on: boolean): void {
    const g = S().svg?.querySelector<SVGElement>('[data-cup]');
    if (g) g.style.display = on ? '' : 'none';
  }
  /** Release a held prop properly and hide it (card back into the pocket, ...). */
  function drop(id: string): void {
    const p = S().props[id];
    if (!p) return;
    if (p.par) p.detach(p.homeLayer);
    p.show(false);
  }
  /** The learner carries the tray with both hands (instant). */
  function carryNow(R: Rig): void {
    reachNow(R, 'near', rootPt(R, CARRY.near[0], CARRY.near[1]), { level: true });
    holdNow(R, 'near', 'tray', { x: HOLD.tray, y: -2 });
    reachNow(R, 'far', rootPt(R, CARRY.far[0], CARRY.far[1]), { level: true, hand: 'grip' });
    R.held.far = P('tray');
  }

  /* ================================================================== shared choreography */
  async function settle(D: Director, w: string, d = 300): Promise<void> {
    const R = D.rig(w);
    if (!R) return;
    (['near', 'far'] as const).forEach((h) => {
      if (!R.held[h]) R.setHand(h, 'rest');
    });
    await D.rest(w, d);
  }
  /** Podi asks: anticipation, bubble at once, a speaking gesture, then a listening tilt. */
  async function podiAsk(
    D: Director,
    line: RoleplayLine,
    gesture?: (D: Director) => Promise<void>,
  ): Promise<void> {
    D.look(PD, LH);
    D.look(LH, PD);
    D.face(PD, 'friendly');
    D.face(LH, 'smile');
    await D.pose(PD, { bones: { body: { r: -2.5 }, head: { r: -5 } } }, 170, 'out');
    const g = bg((gesture || PG.present)(D));
    await D.say(PD, line);
    await g;
    D.face(PD, 'friendly');
    D.look(PD, LH);
    void bg(D.tilt(PD, -4, 420));
  }
  /** Podi gestures while asking. */
  const PG = {
    present: async (D: Director) => {
      D.hand(PD, 'near', 'open');
      await D.pose(
        PD,
        { bones: { armN: { r: -34 }, foreN: { r: -52 }, handN: { r: 8 }, head: { r: -6 } } },
        320,
        'out',
      );
      await D.wait(560);
      await D.pose(
        PD,
        {
          bones: {
            armN: { r: 0 },
            foreN: { r: 0 },
            handN: { r: 0 },
            head: { r: 0 },
            body: { r: 0 },
          },
        },
        380,
      );
      D.hand(PD, 'near', 'rest');
    },
    bread: async (D: Director) => {
      await D.reach(PD, 'near', [258, CT - 22], 300, {
        level: true,
        wrist: -10,
        pose: { bones: { body: { r: 2 }, head: { r: -8 } } },
      });
      await D.wait(420);
      await D.reach(PD, 'near', [264, CT - 16], 360, {
        level: true,
        wrist: -6,
        pose: { bones: { body: { r: 0 }, head: { r: 0 } } },
      });
    },
    bins: async (D: Director) => {
      D.look(PD, 'tomatoBin');
      await D.reach(PD, 'near', [244, CT - 30], 340, { hand: 'open', wrist: -20 });
      await D.wait(380);
      D.look(PD, LH);
      await D.wait(260);
      await D.relax(PD, 'near', 360);
      await D.pose(PD, { bones: { body: { r: 0 }, head: { r: 0 } } }, 200);
    },
    sauces: async (D: Director) => {
      D.look(PD, 'sauces');
      await D.reach(PD, 'near', toward(need(D.rig(PD)), 'near', 'sauces', 44), 340, {
        hand: 'open',
        wrist: -30,
      });
      await D.wait(380);
      D.look(PD, LH);
      await D.wait(240);
      await D.relax(PD, 'near', 360);
      await D.pose(PD, { bones: { body: { r: 0 }, head: { r: 0 } } }, 200);
    },
    // "aici" (an open hand toward the tables) … "sau la pachet" (a glance and a gesture at the takeaway bags)
    here: async (D: Director) => {
      D.look(PD, 'dining');
      await D.reach(PD, 'near', toward(need(D.rig(PD)), 'near', 'dining', 46), 320, {
        hand: 'open',
      });
      await D.wait(380);
      await D.relax(PD, 'near', 220);
      await D.turn(PD, 1, 220);
      D.look(PD, 'bags');
      await D.reach(PD, 'near', toward(need(D.rig(PD)), 'near', 'bags', 46), 300, { hand: 'open' });
      await D.wait(360);
      await D.relax(PD, 'near', 220);
      await D.turn(PD, -1, 220);
      D.look(PD, LH);
      await D.pose(PD, { bones: { body: { r: 0 }, head: { r: 0 } } }, 200);
    },
  };
  /** Learner speaking gestures (one per chosen sentence). */
  const LG = {
    casual: async (D: Director) => {
      D.face(LH, 'smile');
      D.hand(LH, 'near', 'open');
      await D.pose(
        LH,
        { bones: { armN: { r: -26 }, foreN: { r: -46 }, head: { r: 6 } } },
        300,
        'out',
      );
      await D.wait(300);
    },
    order: async (D: Director) => {
      D.face(LH, 'smile');
      D.hand(LH, 'near', 'open');
      await D.pose(
        LH,
        { bones: { body: { r: 3 }, armN: { r: -52 }, foreN: { r: -36 }, handN: { r: -12 } } },
        320,
        'out',
      );
      await D.nod(LH, 1);
    },
    belly: async (D: Director) => {
      D.face(LH, 'think');
      await D.reach(LH, 'near', bodyPt(need(D.rig(LH)), 13, -74), 320, {
        hand: 'open',
        wrist: -40,
      });
      await D.shake(LH, 1);
    },
    two: async (D: Director) => {
      D.face(LH, 'smile');
      D.hand(LH, 'near', 'point');
      await D.pose(LH, { bones: { armN: { r: -64 }, foreN: { r: -86 } } }, 320, 'out');
      await D.pose(LH, { bones: { handN: { r: -10 } } }, 120);
      await D.pose(LH, { bones: { handN: { r: 6 } } }, 140);
    },
    pointBins: async (D: Director) => {
      D.face(LH, 'smile');
      D.look(LH, 'tomatoBin');
      await D.reach(LH, 'near', toward(need(D.rig(LH)), 'near', 'tomatoBin', 42), 340, {
        hand: 'point',
      });
      await D.wait(240);
    },
    pointMeat: async (D: Director) => {
      D.face(LH, 'smile');
      D.look(LH, 'grill');
      await D.reach(LH, 'near', toward(need(D.rig(LH)), 'near', 'grill', 42), 340, {
        hand: 'point',
      });
      await D.wait(240);
    },
    pointSauce: async (D: Director) => {
      D.face(LH, 'smile');
      D.look(LH, 'sauces');
      await D.reach(LH, 'near', toward(need(D.rig(LH)), 'near', 'sauces', 42), 340, {
        hand: 'point',
      });
      await D.wait(240);
    },
    pointCuc: async (D: Director) => {
      D.face(LH, 'smile');
      D.look(LH, 'cucBin');
      await D.reach(LH, 'near', toward(need(D.rig(LH)), 'near', 'cucBin', 42), 340, {
        hand: 'point',
      });
      await D.wait(240);
    },
    mime: async (D: Director) => {
      D.face(LH, 'think');
      D.hand(LH, 'near', 'grip');
      D.hand(LH, 'far', 'grip');
      await D.pose(
        LH,
        { bones: { armN: { r: -24 }, foreN: { r: -70 }, armF: { r: -18 }, foreF: { r: -76 } } },
        280,
        'out',
      );
      for (let i = 0; i < 2; i++) {
        await D.pose(LH, { bones: { foreN: { r: -82 }, foreF: { r: -64 } } }, 150);
        await D.pose(LH, { bones: { foreN: { r: -62 }, foreF: { r: -84 } } }, 150);
      }
    },
    dining: async (D: Director) => {
      D.face(LH, 'smile');
      await D.turn(LH, -1, 240);
      D.look(LH, 'dining');
      await D.reach(LH, 'near', toward(need(D.rig(LH)), 'near', 'dining', 42), 300, {
        hand: 'open',
      });
      await D.wait(380);
      await D.relax(LH, 'near', 240);
      await D.turn(LH, 1, 240);
      D.look(LH, PD);
    },
    yes: async (D: Director) => {
      D.face(LH, 'happy');
      await D.nod(LH, 2);
    },
    wave: async (D: Director) => {
      D.face(LH, 'happy');
      D.hand(LH, 'near', 'wave');
      await D.pose(LH, { bones: { armN: { r: -148 }, foreN: { r: -14 } } }, 300, 'out');
      for (let i = 0; i < 2; i++) {
        await D.pose(LH, { bones: { foreN: { r: -34 } } }, 150);
        await D.pose(LH, { bones: { foreN: { r: 4 } } }, 150);
      }
    },
    stop: async (D: Director) => {
      D.face(LH, 'think');
      D.hand(LH, 'near', 'open');
      await D.pose(LH, { bones: { armN: { r: -58 }, foreN: { r: -92 } } }, 280, 'out');
      await D.shake(LH, 1);
    },
    pocket: async (D: Director) => {
      D.face(LH, 'proud');
      await D.reach(LH, 'near', 'pocket', 300, { hand: 'open' });
      await D.nod(LH, 1);
    },
    bow: async (D: Director) => {
      D.face(LH, 'smile');
      D.hand(LH, 'near', 'open');
      await D.pose(
        LH,
        { bones: { body: { r: 8 }, head: { r: 10 }, armN: { r: -38 }, foreN: { r: -58 } } },
        320,
        'out',
      );
      await D.wait(220);
      await D.pose(LH, { bones: { body: { r: 0 }, head: { r: 0 } } }, 300);
    },
    window: async (D: Director) => {
      D.face(LH, 'happy');
      D.look(LH, 'window');
      D.hand(LH, 'near', 'open');
      await D.pose(
        LH,
        { bones: { head: { r: -9 }, armN: { r: -40 }, foreN: { r: -50 } } },
        320,
        'out',
      );
      await D.wait(340);
    },
  };
  async function learnerHappy(D: Director, hop = true): Promise<void> {
    D.face(LH, 'happy');
    D.look(LH, PD);
    if (hop) await D.hop(LH, 4);
    else await D.nod(LH, 1);
    D.face(LH, 'smile');
  }
  /** Podi waves beside the head. */
  async function podiWave(D: Director, n = 2): Promise<void> {
    D.hand(PD, 'near', 'wave');
    await D.reach(PD, 'near', headPt(need(D.rig(PD)), 38, -128), 300, { hand: 'wave' });
    const f = need(D.rig(PD)).b('foreN').ch.r;
    for (let i = 0; i < n; i++) {
      await D.pose(PD, { bones: { foreN: { r: f - 26 } } }, 150);
      await D.pose(PD, { bones: { foreN: { r: f + 10 } } }, 150);
    }
  }
  /** Ingredient from a salad-bar bin into the wrap: reach, take a pinch, arc over, drop; the filling stays. */
  async function addVeg(D: Director, kind: 'cabbage' | 'tomato' | 'cucumber'): Promise<void> {
    const bin = { cabbage: 'cabbageBin', tomato: 'tomatoBin', cucumber: 'cucBin' }[kind],
      pinch = 'pinch_' + kind;
    D.look(PD, bin);
    await D.grab(PD, 'near', pinch, 320, { level: true, pose: lean(3) });
    D.look(PD, 'wrapTop');
    await D.reach(PD, 'near', [224, CT - 30], 280, { level: true, pose: lean(8) });
    await D.place(PD, 'near', 'wrapTop', 220, { level: true, pose: lean(10), cue: 'veg' });
    D.hide(pinch);
    D.part('wrap', kind, true);
  }
  /** One sauce: take the squeeze bottle, hold it over the wrap, tilt, a stream runs along the wrap, upright, put it back. */
  async function pourSauce(
    D: Director,
    bottle: string,
    partName: string,
    color: string,
  ): Promise<void> {
    D.look(PD, bottle);
    await D.grab(PD, 'near', bottle, 340, { level: true, pose: lean(3) });
    D.look(PD, 'wrapTop');
    // held low over the wrap, well in front of the snout, then tipped: the nozzle ends ~18 above the flatbread
    // (Podi stands at POUR_X, upright: leaning in would bring the big head into the bottle)
    await D.reach(PD, 'near', [214, CT - 37], 340, { level: true, pose: lean(2) });
    await D.reach(PD, 'near', [214, CT - 37], 220, { level: true, wrist: 124, pose: lean(2) });
    D.setv('streamProp', bottle);
    D.setv('streamColor', color);
    D.sfx('pour');
    await D.val('stream', 1, 200, 'out');
    D.part('wrap', partName, true);
    await D.reach(PD, 'near', [225, CT - 36], 520, {
      level: true,
      wrist: 132,
      pose: lean(1),
      ease: 'linear',
    });
    await D.val('stream', 0, 160, 'in');
    D.sfx('pourEnd');
    await D.reach(PD, 'near', [226, CT - 47], 240, { level: true, wrist: 0, pose: lean(0) });
    await D.putBack(PD, 'near', bottle, 380);
  }
  /** Podi walks to the make line behind him (the camera follows so he never leaves the frame) … and back to the counter. */
  async function toBack(D: Director, x: number, d = 560): Promise<void> {
    await D.turn(PD, 1, 240);
    await D.all(D.walk(PD, x, { d }), D.cam('prep', d + 80));
  }
  async function toFront(D: Director, d = 560): Promise<void> {
    await D.turn(PD, -1, 240);
    await D.all(D.walk(PD, HOME.podi.x, { d, face: false }), D.cam('counter', d + 80));
  }

  /* ================================================================== canonical scene for (order, step, phase) */
  function sync(_D: Director, o: Order, i: number, phase: string): void {
    const SCN = S(),
      Lr = SCN.rigs['learner'],
      Pr = SCN.rigs['podi'];
    if (!Lr || !Pr) return;
    [Lr, Pr].forEach((R) => {
      (['near', 'far'] as const).forEach((h) => {
        const p = R.held[h];
        if (p) {
          if (p.par) p.detach(p.homeLayer);
          R.held[h] = null;
        }
      });
    });
    Object.values(SCN.props).forEach((p) => {
      if (p.par) p.detach(p.homeLayer);
    });
    rigSet(Lr, HOME.learner);
    rigSet(Pr, HOME.podi);
    Object.values(SCN.props).forEach((p) => {
      const h = p.home;
      if (!h) return;
      SCN.layer(p, p.homeLayer);
      p.at(h.x, h.y, h.r || 0, h.s || 1);
      p.show(!h.hidden);
    });
    ['meat', 'cabbage', 'tomato', 'cucumber', 'sauceR', 'sauceC', 'rolled'].forEach((k) => {
      part('wrap', k, false);
    });
    part('wrap', 'bread', true);
    part('tray', 'trayWrap', false);
    part('terminal', 'tprice', false);
    part('terminal', 'tok', false);
    part('terminal', 'twave', true);
    part('register', 'rprice', false);
    part('register', 'ridle', true);
    cupUtensils(true);
    Object.assign(SCN.vals, { door: 0, bell: 0, stream: 0, lAlpha: 1 });
    Lr.el.style.opacity = '';
    faceNow(Lr, 'smile');
    faceNow(Pr, 'friendly');
    const cams = SCN.env?.cams ?? {};
    Object.assign(SCN.camS, cams['counter'] || { x: 220, y: 150, z: 1 });
    if (phase === 'intro') {
      rigSet(Lr, { x: 40, y: 214, s: 0.8, face: 1 });
      SCN.vals['lAlpha'] = 0;
      Lr.el.style.opacity = '0';
      rigSet(Pr, { x: 310, y: FLOOR, s: 1.04, face: 1 });
      faceNow(Pr, 'focus');
      reachNow(Pr, 'near', [344, PT - 4], { level: true, hand: 'open' });
      Object.assign(SCN.camS, cams['door'] || { x: 110, y: 168, z: 1.12 });
      lookNow(Pr, [360, PT - 6]);
      lookNow(Lr, PD);
      return;
    }
    // S1 is asked while Podi holds a flatbread by its edge, ready to start
    if (!o.ordered) {
      reachNow(Pr, 'near', [264, CT - 16], { level: true, wrist: -6 });
      holdNow(Pr, 'near', 'bread', { x: HOLD.bread });
    }
    // the order on the counter (only accepted choices are ever shown)
    if (o.ordered && o.dining !== 'here') {
      P('wrap').show(true);
      part('wrap', 'meat', o.meat);
      o.veg.forEach((k) => {
        part('wrap', k, true);
      });
      if (o.sauces.includes('tomato')) part('wrap', 'sauceR', true);
      if (o.sauces.includes('cheese')) part('wrap', 'sauceC', true);
    }
    if (o.dining === 'here') {
      const t = P('tray');
      t.show(true);
      SCN.layer(t, 'counter');
      const a = an(i >= 5 ? 'handover' : 'service');
      t.at(a[0], a[1]);
      part('tray', 'trayWrap', true);
    }
    // the order is rung up when S5 is asked: the customer display shows the price from then on
    if (i >= 4) {
      part('register', 'rprice', true);
      part('register', 'ridle', false);
    }
    if (o.pay === 'card' && i === 4) {
      // S5 accepted: Podi holds the terminal out (20 lei), the learner holds the card
      reachNow(Pr, 'near', an('termHold'), { level: true, bones: { body: { r: 14 } } });
      holdNow(Pr, 'near', 'terminal');
      part('terminal', 'tprice', true);
      part('terminal', 'twave', false);
      reachNow(Lr, 'near', [167, 197], { level: true });
      holdNow(Lr, 'near', 'card');
    }
    if (phase === 'final') {
      rigSet(Lr, { x: 132, y: FLOOR, s: 1, face: -1 });
      carryNow(Lr);
      faceNow(Lr, 'happy');
      faceNow(Pr, 'happy');
      reachNow(Pr, 'near', headPt(Pr, 38, -128), { hand: 'wave' });
      Object.assign(SCN.camS, cams['wide'] || { x: 220, y: 150, z: 1 });
      lookNow(Lr, 'dining');
      lookNow(Pr, LH);
      return;
    }
    lookNow(Lr, PD);
    lookNow(Pr, LH);
  }

  /* ================================================================== intro, finale */
  async function intro(D: Director, o: Readonly<{ replay: boolean }>): Promise<void> {
    const b = brand();
    rt.caption({
      ro: b.intro.ro,
      ui: {
        en: b.intro.en + ' You order in Romanian: at every step choose what you say to Podi.',
        hu: b.intro.hu + ' Románul rendelsz: minden lépésnél válaszd ki, mit mondasz Podinak.',
        ro: 'Comanzi în limba română: la fiecare pas alege ce îi spui lui Podi.',
      },
    });
    if (o.replay) D.fast(true);
    await D.wait(500);
    // the door opens (bell), the learner steps in and walks to the counter, the camera follows
    D.sfx('door');
    await D.all(D.val('door', 1, 460, 'out'), D.val('bell', 1, 120, 'out'));
    void bg(D.val('bell', 0, 1300, 'out'));
    await D.val('lAlpha', 1, 260);
    const walk = bg(D.walk(LH, HOME.learner.x, { y: FLOOR, s: 1, d: 1800 }));
    void bg(D.cam('counter', 1900));
    await D.wait(420);
    // Podi, busy at the make line, notices (ear-perk, glance over the shoulder), takes a flatbread, turns, comes over
    D.face(PD, 'surprised');
    await D.jolt(PD);
    D.look(PD, LH);
    await D.wait(220);
    D.face(PD, 'friendly');
    D.look(PD, 'breadBox');
    await D.grab(
      PD,
      'near',
      'bread',
      340,
      byEnd(need(D.rig(PD)), HOLD.bread, { level: true, pose: lean(4) }),
    );
    await D.turn(PD, -1, 260);
    await D.all(D.walk(PD, HOME.podi.x, { d: 520 }), walk);
    void bg(
      (async () => {
        await D.val('door', 0, 520, 'in');
        D.sfx('doorClose');
      })(),
    ); // the latch catches as the door swings shut
    D.look(PD, LH);
    D.look(LH, PD);
    D.face(LH, 'smile');
    D.face(PD, 'happy');
    D.flutter(PD, 0.5, 520);
    // they greet each other with a wave
    D.hand(LH, 'near', 'wave');
    const lw = bg(
      (async () => {
        await D.pose(LH, { bones: { armN: { r: -140 }, foreN: { r: -10 } } }, 280, 'out');
        await D.pose(LH, { bones: { foreN: { r: -30 } } }, 160);
        await D.pose(LH, { bones: { foreN: { r: 0 } } }, 160);
        await settle(D, LH, 300);
      })(),
    );
    await D.reach(PD, 'near', [262, CT - 34], 280, { level: true, wrist: -14 });
    await D.reach(PD, 'near', [258, CT - 38], 150, { level: true, wrist: 12 });
    await D.reach(PD, 'near', [262, CT - 34], 150, { level: true, wrist: -14 });
    await D.reach(PD, 'near', [264, CT - 16], 340, { level: true, wrist: -6 });
    await lw;
    D.face(PD, 'friendly');
    if (!D.instant()) rt.caption(null);
  }
  async function finale(D: Director): Promise<void> {
    D.look(PD, LH);
    D.face(PD, 'happy');
    await D.say(PD, LINE.final, { beat: 500 });
    // the learner receives the food: both hands at the near end of the tray, lift, turn toward the tables
    const R = need(D.rig(LH));
    D.look(LH, 'tray');
    D.face(LH, 'happy');
    await D.grab(
      LH,
      'near',
      'tray',
      420,
      byEnd(R, HOLD.tray, { level: true, gy: -2, dy: 2, pose: lean(4) }),
    );
    D.sfx('handover');
    await D.all(
      D.reach(LH, 'near', rootPt(R, CARRY.near[0], CARRY.lift), 300, {
        level: true,
        pose: lean(0),
      }),
      D.reach(LH, 'far', rootPt(R, CARRY.far[0], CARRY.lift + 1), 300, {
        level: true,
        hand: 'grip',
      }),
    );
    R.held.far = P('tray');
    D.flutter(PD, 0.7, 700);
    const wave = bg(podiWave(D, 2));
    await D.turn(LH, -1, 300);
    await D.all(
      D.reach(LH, 'near', rootPt(R, CARRY.near[0], CARRY.near[1]), 260, { level: true }),
      D.reach(LH, 'far', rootPt(R, CARRY.far[0], CARRY.far[1]), 260, { level: true, hand: 'grip' }),
    );
    D.look(LH, 'dining');
    void bg(D.cam('wide', 1100));
    await D.walk(LH, 132, { d: 700, face: false });
    await wave;
    // gentle celebration
    D.face(PD, 'celebrate');
    D.sfx('cheer');
    D.spawn('sparkle', [120, 92], { layer: 'fx' });
    D.spawn('heart', [276, 96], { layer: 'fx' });
    await D.all(
      D.move('sparkle', [120, 80], 900, 'out'),
      D.move('heart', [278, 82], 900, 'out'),
      D.hop(PD, 6),
    );
    D.face(PD, 'happy');
    await D.wait(400);
  }

  /* ================================================================== the six steps */
  const steps: ScenarioStep[] = [
    {
      id: 's1-order',
      icon: 'order',
      label: { en: 'Ordering', hu: 'Rendelés', ro: 'Comanda' },
      ask: async (D: Director) => {
        await D.cam('counter', 500);
        await podiAsk(D, LINE.s1q, PG.bread);
      },
      options: [
        {
          id: 'a',
          ro: 'Bună ziua, ar merge o shaorma.',
          en: 'Good afternoon, a shawarma would be nice.',
          hu: 'Jó napot, jólesne egy gyros.',
          voice: 'mm.s1.a',
          gesture: 'casual',
          explain: {
            en: 'This can be understood, but when you order it is more natural to say clearly what you want and to use «vă rog».',
            hu: 'Ez érthető, de rendeléskor természetesebb egyértelműen megmondani, mit kérsz, és használni a «vă rog» kifejezést.',
            ro: 'Propoziția se înțelege, dar la comandă e mai firesc să spui clar ce dorești și să folosești «vă rog».',
          },
          react: async (D: Director) => {
            D.face(PD, 'curious');
            await D.tilt(PD, -11, 280);
            D.face(PD, 'thinking');
            await D.wait(420);
            D.face(PD, 'encouraging');
            D.look(PD, 'menu');
            D.hand(PD, 'far', 'point');
            await D.reach(PD, 'far', toward(need(D.rig(PD)), 'far', 'menu', 52), 420);
            await D.say(PD, LINE.s1a, { beat: 700 });
            D.look(PD, LH);
            await D.tilt(PD, 0, 260);
            return async (D2: Director) => {
              await D2.relax(PD, 'far', 300);
              D2.face(PD, 'friendly');
            };
          },
        },
        {
          id: 'b',
          ro: 'Bună ziua, o shaorma, vă rog.',
          en: 'Good afternoon, a shawarma, please.',
          hu: 'Jó napot, egy gyrost kérek.',
          voice: 'mm.s1.b',
          gesture: 'order',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            D.flutter(PD, 0.45, 420);
            await D.nod(PD, 2);
            D.look(PD, 'sheet');
            const R = need(D.rig(PD));
            await D.place(PD, 'near', handFor(R, 'sheet', HOLD.bread, -1), 420, {
              level: true,
              pose: lean(8),
              snap: [210, CT - 3.6],
            });
            D.hide('bread');
            D.spawn('wrap', [210, CT - 3.6]);
            await D.relax(PD, 'near', 240);
            await D.turn(PD, 1, 240);
            D.look(PD, 'meatPan');
            await D.grab(PD, 'near', 'pinch_meat', 360, { level: true, pose: lean(8) });
            await D.turn(PD, -1, 240);
            D.look(PD, 'wrapTop');
            await D.place(PD, 'near', 'wrapTop', 420, {
              level: true,
              pose: lean(10),
              cue: 'place',
            });
            D.hide('pinch_meat');
            D.part('wrap', 'meat', true);
            D.look(PD, LH);
            D.face(PD, 'friendly');
            await D.all(settle(D, PD, 320), learnerHappy(D, false));
          },
        },
        {
          id: 'c',
          ro: 'Bună ziua, nu îmi este foame.',
          en: 'Good afternoon, I am not hungry.',
          hu: 'Jó napot, nem vagyok éhes.',
          voice: 'mm.s1.c',
          gesture: 'belly',
          explain: {
            en: 'Podi asks what you would like. You want to order here: say politely what you want.',
            hu: 'Podi azt kérdezi, mivel szolgálhat. Itt rendelni szeretnél: mondd meg udvariasan, mit kérsz.',
            ro: 'Podi te întreabă cu ce te poate servi. Aici vrei să comanzi: spune politicos ce dorești.',
          },
          react: async (D: Director) => {
            D.face(PD, 'surprised');
            await D.jolt(PD);
            D.sfx('droop');
            await D.reach(PD, 'near', [274, CT + 18], 420, { level: true, wrist: 46 }); // the flatbread droops
            await D.tilt(PD, 12, 260);
            D.face(PD, 'smirk');
            D.hand(PD, 'far', 'open');
            await D.pose(
              PD,
              {
                bones: { body: { ty: -2.6 }, armF: { r: -18 }, foreF: { r: -70 }, head: { r: 14 } },
              },
              260,
              'out',
            ); // playful shrug
            await D.pose(PD, { bones: { body: { ty: 0 } } }, 220, 'back');
            D.face(PD, 'amused');
            await D.say(PD, LINE.s1c, { beat: 700 });
            D.face(PD, 'encouraging');
            return async (D2: Director) => {
              await D2.all(
                D2.reach(PD, 'near', [264, CT - 16], 380, { level: true, wrist: -6 }),
                D2.pose(
                  PD,
                  { bones: { armF: { r: 0 }, foreF: { r: 0 }, head: { r: 0 }, body: { ty: 0 } } },
                  360,
                ),
              );
              D2.hand(PD, 'far', 'rest');
              D2.face(PD, 'friendly');
            };
          },
        },
      ],
      accept: ['b'],
      commit: (o: Order) => {
        o.ordered = true;
        o.meat = true;
      },
      key: { ro: '… o shaorma, vă rog', en: 'a shawarma, please', hu: 'egy gyros, kérem' },
      hint: {
        en: 'Greet, say what you want, and add politely: «vă rog» (please).',
        hu: 'Köszönj, mondd meg, mit kérsz, és tedd hozzá udvariasan: «vă rog» (kérem).',
        ro: 'Salută, spune ce dorești și adaugă politicos «vă rog».',
      },
      words: [
        ['o shaorma', 'egy gyros', 'a shawarma'],
        ['vă rog', 'kérem', 'please'],
        ['Cu ce vă pot servi?', 'Mivel szolgálhatok?', 'What can I get you?'],
        ['foame', 'éhség', 'hunger'],
      ],
    },
    {
      id: 's2-veg',
      icon: 'veg',
      label: { en: 'Vegetables', hu: 'Zöldségek', ro: 'Legume' },
      ask: async (D: Director) => {
        await podiAsk(D, LINE.s2q, PG.bins);
      },
      options: [
        {
          id: 'a',
          ro: 'Cu două mere.',
          en: 'With two apples.',
          hu: 'Két almával.',
          voice: 'mm.s2.a',
          gesture: 'two',
          explain: {
            en: 'Podi asks about vegetables, but apples are fruit.',
            hu: 'Podi zöldségeket kérdez, az alma viszont gyümölcs.',
            ro: 'Podi întreabă de legume, iar merele sunt fructe.',
          },
          react: async (D: Director) => {
            D.face(PD, 'curious');
            await D.tilt(PD, -8, 220);
            await toBack(D, 330, 520);
            D.look(PD, 'apples');
            await D.grab(PD, 'near', 'appleA', 320, { pose: lean(2), gr: 0 });
            await D.grab(PD, 'far', 'appleB', 320, { pose: lean(4), gr: 0 });
            await toFront(D, 520);
            // holds the two apples up, looks at one, the other, the learner … considers … amused
            const R = need(D.rig(PD));
            // one apple in each paw, presented in front of the chest (both stay visible, the face stays free)
            await D.all(
              D.reach(PD, 'near', bodyPt(R, 53, -83), 360, { pose: lean(0) }),
              D.reach(PD, 'far', bodyPt(R, 38, -99), 360),
            );
            D.look(PD, 'appleA');
            await D.wait(360);
            D.look(PD, 'appleB');
            await D.wait(320);
            D.look(PD, LH);
            D.face(PD, 'thinking');
            await D.wait(380);
            D.face(PD, 'amused');
            D.sfx('boing');
            await D.jolt(PD);
            if (D.instant())
              await D.say(PD, {
                ro: LINE.s2a1.ro + ' ' + LINE.s2a2.ro,
                hu: LINE.s2a1.hu + ' ' + LINE.s2a2.hu,
                en: LINE.s2a1.en + ' ' + LINE.s2a2.en,
                voice: LINE.s2a1.voice,
              });
            else {
              await D.say(PD, LINE.s2a1, { beat: 1100 });
              D.face(PD, 'encouraging');
              await D.say(PD, LINE.s2a2, { beat: 700 });
            }
            D.face(PD, 'encouraging');
            return async (D2: Director) => {
              await toBack(D2, 330, 460);
              await D2.putBack(PD, 'near', 'appleA', 300);
              await D2.putBack(PD, 'far', 'appleB', 300);
              await toFront(D2, 460);
              await settle(D2, PD, 260);
              D2.face(PD, 'friendly');
              D2.look(PD, LH);
            };
          },
        },
        {
          id: 'b',
          ro: 'Cu varză, roșii și castraveți.',
          en: 'With cabbage, tomatoes and cucumbers.',
          hu: 'Káposztával, paradicsommal és uborkával.',
          voice: 'mm.s2.b',
          gesture: 'pointBins',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            await D.nod(PD, 1);
            D.face(PD, 'focus');
            void bg(D.cam({ x: 226, y: 164, z: 1.24 }, 600));
            await addVeg(D, 'cabbage');
            await addVeg(D, 'tomato');
            await addVeg(D, 'cucumber');
            D.look(PD, LH);
            D.face(PD, 'happy');
            await D.all(settle(D, PD, 320), D.cam('counter', 600), learnerHappy(D));
          },
        },
        {
          id: 'c',
          ro: 'Cu carne de vită.',
          en: 'With beef.',
          hu: 'Marhahússal.',
          voice: 'mm.s2.c',
          gesture: 'pointMeat',
          explain: {
            en: 'Beef is meat, not a vegetable. Podi asks about vegetables.',
            hu: 'A marhahús hús, nem zöldség. Podi zöldségeket kérdez.',
            ro: 'Carnea de vită este carne, nu legumă. Podi întreabă de legume.',
          },
          react: async (D: Director) => {
            D.face(PD, 'curious');
            await D.turn(PD, 1, 240);
            D.look(PD, 'meatPan');
            await D.reach(PD, 'near', toward(need(D.rig(PD)), 'near', 'meatPan', 48), 360, {
              hand: 'point',
            });
            D.sfx('sizzle'); // the meat on the grill answers with a sizzle
            await D.wait(420);
            await D.relax(PD, 'near', 260);
            await D.turn(PD, -1, 240);
            D.look(PD, 'tomatoBin');
            D.face(PD, 'thinking');
            await D.reach(PD, 'far', headPt(need(D.rig(PD)), 26, -104), 340, { hand: 'rest' }); // paw to the chin
            D.sfx('hmm');
            await D.wait(480);
            D.look(PD, LH);
            D.face(PD, 'encouraging');
            await D.all(
              D.relax(PD, 'far', 280),
              D.reach(PD, 'near', [244, CT - 30], 320, { hand: 'open', wrist: -20 }),
            );
            await D.say(PD, LINE.s2c, { beat: 700 });
            return async (D2: Director) => {
              await settle(D2, PD, 300);
              D2.face(PD, 'friendly');
            };
          },
        },
      ],
      accept: ['b'],
      commit: (o: Order) => {
        o.veg = ['cabbage', 'tomato', 'cucumber'];
      },
      key: { ro: 'legume: varză, roșii, castraveți', en: 'vegetables', hu: 'zöldségek' },
      hint: {
        en: 'Podi asks about vegetables («legume»). Choose vegetables!',
        hu: 'Podi zöldségeket kérdez («legume»). Válassz zöldségeket!',
        ro: 'Podi întreabă de legume. Alege legume!',
      },
      words: [
        ['legume', 'zöldségek', 'vegetables'],
        ['varză', 'káposzta', 'cabbage'],
        ['roșii', 'paradicsom', 'tomatoes'],
        ['castraveți', 'uborka', 'cucumbers'],
        ['mere', 'almák', 'apples'],
        ['carne de vită', 'marhahús', 'beef'],
      ],
    },
    {
      id: 's3-sauce',
      icon: 'sauce',
      label: { en: 'Sauces', hu: 'Szószok', ro: 'Sosuri' },
      ask: async (D: Director) => {
        await podiAsk(D, LINE.s3q, PG.sauces);
      },
      options: [
        {
          id: 'a',
          ro: 'Sos de roșii și sos de brânză.',
          en: 'Tomato sauce and cheese sauce.',
          hu: 'Paradicsomszószt és sajtszószt.',
          voice: 'mm.s3.a',
          gesture: 'pointSauce',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            await D.nod(PD, 1);
            D.face(PD, 'focus');
            void bg(D.cam({ x: 226, y: 166, z: 1.24 }, 600));
            await D.walk(PD, POUR_X, { d: 300, face: false }); // a small step in to the counter: the bottle stays clear of the snout
            await pourSauce(D, 'sauceR', 'sauceR', '#D94430');
            await pourSauce(D, 'sauceC', 'sauceC', '#F5DC8E');
            D.look(PD, LH);
            D.face(PD, 'happy');
            await D.all(
              settle(D, PD, 320),
              D.walk(PD, HOME.podi.x, { d: 320, face: false }),
              D.cam('counter', 600),
              learnerHappy(D, false),
            );
          },
        },
        {
          id: 'b',
          ro: 'Mai mulți castraveți.',
          en: 'More cucumbers.',
          hu: 'Több uborkát.',
          voice: 'mm.s3.b',
          gesture: 'pointCuc',
          explain: {
            en: 'Cucumbers are tasty, but they are not a sauce. We are choosing the sauces now.',
            hu: 'Az uborka finom, de nem szósz. Most a szószokat választjuk.',
            ro: 'Castraveții sunt legume, nu sosuri. Acum alegem sosurile.',
          },
          react: async (D: Director) => {
            D.face(PD, 'friendly');
            D.look(PD, 'cucBin');
            await D.grab(PD, 'near', 'cuke', 360, { gr: -24 });
            await D.reach(PD, 'near', headPt(need(D.rig(PD)), 44, -114), 340, { wrist: -40 });
            D.look(PD, 'cuke');
            await D.wait(420);
            D.look(PD, 'sauces');
            await D.wait(420);
            D.look(PD, LH);
            D.face(PD, 'confused');
            D.sfx('hmm');
            await D.tilt(PD, 9, 260);
            await D.say(PD, LINE.s3b, { beat: 700 });
            D.face(PD, 'encouraging');
            return async (D2: Director) => {
              await D2.putBack(PD, 'near', 'cuke', 360);
              await settle(D2, PD, 280);
              D2.face(PD, 'friendly');
            };
          },
        },
        {
          id: 'c',
          ro: 'Cu carne de pui.',
          en: 'With chicken.',
          hu: 'Csirkehússal.',
          voice: 'mm.s3.c',
          gesture: 'casual',
          explain: {
            en: 'Chicken is meat. Podi is now asking which sauce should go on it.',
            hu: 'A csirke hús. Podi most azt kérdezi, milyen szósz kerüljön rá.',
            ro: 'Puiul este carne. Acum Podi întreabă ce sosuri să pună.',
          },
          react: async (D: Director) => {
            D.face(PD, 'smirk');
            D.look(PD, 'wrapTop');
            await D.reach(PD, 'near', [222, CT - 18], 380, {
              hand: 'point',
              pose: lean(9),
              wrist: 20,
            });
            await D.wait(260);
            D.face(PD, 'amused');
            D.sfx('boing');
            await D.jolt(PD);
            D.look(PD, 'sauces');
            await D.reach(PD, 'near', toward(need(D.rig(PD)), 'near', 'sauces', 46), 420, {
              hand: 'open',
              pose: lean(0),
            });
            D.look(PD, LH);
            await D.say(PD, LINE.s3c, { beat: 700 });
            return async (D2: Director) => {
              await settle(D2, PD, 300);
              D2.face(PD, 'friendly');
            };
          },
        },
      ],
      accept: ['a'],
      commit: (o: Order) => {
        o.sauces = ['tomato', 'cheese'];
      },
      key: { ro: 'sosuri: sos de …', en: 'sauces', hu: 'szószok' },
      hint: {
        en: 'Podi asks about sauces («sosuri»), and two sauces can go on it.',
        hu: 'Podi szószokat kérdez («sosuri»), és két szósz is kerülhet rá.',
        ro: 'Podi întreabă de sosuri; poți alege două.',
      },
      words: [
        ['sos', 'szósz', 'sauce'],
        ['sosuri', 'szószok', 'sauces'],
        ['brânză', 'sajt', 'cheese'],
        ['peste', 'rá (a tetejére)', 'on top'],
        ['carne de pui', 'csirkehús', 'chicken'],
      ],
    },
    {
      id: 's4-dine',
      icon: 'dine',
      label: { en: 'Eat in or take away', hu: 'Helyben vagy elvitelre', ro: 'Aici sau la pachet' },
      ask: async (D: Director) => {
        await podiAsk(D, LINE.s4q, PG.here);
      },
      options: [
        {
          id: 'a',
          ro: 'Vreau furculiță și cuțit.',
          en: 'A fork and a knife, please.',
          hu: 'Villát és kést kérek.',
          voice: 'mm.s4.a',
          gesture: 'mime',
          explain: {
            en: 'Asking for cutlery does not answer whether you eat here or take it away.',
            hu: 'Az evőeszköz kérése nem válasz arra, hogy helyben eszel-e, vagy elviszed.',
            ro: 'Cererea de tacâmuri nu spune dacă mănânci aici sau iei mâncarea la pachet.',
          },
          react: async (D: Director) => {
            D.face(PD, 'friendly');
            await D.nod(PD, 1);
            await toBack(D, 364);
            D.look(PD, 'cup');
            await D.grab(PD, 'near', 'cutlery', 340, { pose: lean(2), gr: 0, cue: 'cutlery' });
            cupUtensils(false);
            const cut = D.prop('cutlery');
            if (cut) {
              cut.L.s = 1.35;
              cut.sync();
            } // picture-book scale: the fork and knife must read at 390 px
            await toFront(D);
            // fork and knife held up in front of the chest … for here? to go? Podi doesn't know yet
            await D.reach(PD, 'near', bodyPt(need(D.rig(PD)), 54, -94), 340, { level: true });
            D.look(PD, 'dining');
            await D.wait(420);
            await D.turn(PD, 1, 220);
            D.look(PD, 'bags');
            await D.wait(360);
            await D.turn(PD, -1, 220);
            D.look(PD, LH);
            D.face(PD, 'confused');
            D.sfx('hmm');
            await D.tilt(PD, 10, 240);
            await D.say(PD, LINE.s4a, { beat: 700 });
            return async (D2: Director) => {
              await toBack(D2, 364, 480);
              await D2.putBack(PD, 'near', 'cutlery', 300, { cue: 'cutlery' });
              cupUtensils(true);
              await toFront(D2, 480);
              await settle(D2, PD, 260);
              D2.face(PD, 'friendly');
              D2.look(PD, LH);
            };
          },
        },
        {
          id: 'b',
          ro: 'Am să servesc aici, mulțumesc!',
          en: 'I will eat here, thank you!',
          hu: 'Itt fogyasztom, köszönöm!',
          voice: 'mm.s4.b',
          gesture: 'dining',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            await D.nod(PD, 2);
            D.face(PD, 'focus');
            // roll the wrap in its paper for eating in
            D.look(PD, 'wrapTop');
            await D.reach(PD, 'near', [228, CT - 10], 300, {
              level: true,
              pose: lean(9),
              hand: 'open',
            });
            D.sfx('wrap'); // the paper rustles and crinkles while it is rolled up
            await D.reach(PD, 'near', [206, CT - 12], 360, {
              level: true,
              wrist: 30,
              pose: lean(11),
            });
            ['bread', 'meat', 'cabbage', 'tomato', 'cucumber', 'sauceR', 'sauceC'].forEach((k) => {
              D.part('wrap', k, false, false);
            });
            D.part('wrap', 'rolled', true);
            await D.reach(PD, 'near', [222, CT - 12], 240, { level: true, pose: lean(9) });
            // carry it to a tray from the stack at the make line
            await D.grab(
              PD,
              'near',
              'wrap',
              300,
              byEnd(need(D.rig(PD)), HOLD.wrap, { level: true, pose: lean(9) }),
            );
            await D.turn(PD, 1, 240);
            await D.walk(PD, 340, { d: 560 });
            D.spawn('tray', 'trayStack');
            D.look(PD, 'trayStack');
            await D.place(PD, 'near', handFor(need(D.rig(PD)), [396, PT - 18], HOLD.wrap), 360, {
              level: true,
              pose: lean(4),
              snap: [396, PT - 18],
            });
            D.hide('wrap');
            D.part('tray', 'trayWrap', true, false);
            await D.grab(
              PD,
              'near',
              'tray',
              320,
              byEnd(need(D.rig(PD)), HOLD.tray, { level: true, gy: -2, dy: 2, pose: lean(4) }),
            );
            await D.turn(PD, -1, 240);
            await D.walk(PD, HOME.podi.x, { d: 560, face: false });
            // set it down on the counter and slide it toward the learner
            D.look(PD, 'trayBoard');
            await D.place(PD, 'near', handFor(need(D.rig(PD)), 'trayBoard', HOLD.tray, 2), 400, {
              level: true,
              pose: lean(9),
              snap: 'trayBoard',
              cue: 'tray',
            });
            const tb = an('trayBoard'),
              sv = an('service');
            await D.reach(PD, 'near', [tb[0] + TRAY_HALF + 2, CT - 6], 220, {
              level: true,
              pose: lean(8),
              hand: 'open',
            });
            D.sfx('slide');
            await D.all(
              D.move('tray', 'service', 420, 'out'),
              D.reach(PD, 'near', [sv[0] + TRAY_HALF + 2, CT - 6], 420, {
                level: true,
                pose: lean(10),
                hand: 'open',
              }),
            );
            D.look(PD, LH);
            D.face(PD, 'happy');
            await D.all(settle(D, PD, 320), learnerHappy(D, false));
          },
        },
        {
          id: 'c',
          ro: 'Da!',
          en: 'Yes!',
          hu: 'Igen!',
          voice: 'mm.s4.c',
          gesture: 'yes',
          explain: {
            en: '«Da!» does not choose between the two options. Say clearly: do you eat here or take it away?',
            hu: 'A «Da!» nem választ a két lehetőség közül. Mondd meg egyértelműen: itt eszel, vagy elviszed?',
            ro: '«Da!» nu alege între cele două variante. Spune clar: servești aici sau la pachet?',
          },
          react: async (D: Director) => {
            D.face(PD, 'curious');
            await toBack(D, 364);
            D.spawn('plate', 'plates');
            D.look(PD, 'plates');
            await D.grab(PD, 'near', 'plate', 320, { level: true, pose: lean(3), cue: 'plate' });
            D.spawn('bag', 'bags');
            D.look(PD, 'bags');
            await D.grab(PD, 'far', 'bag', 320, { level: true, pose: lean(2), cue: 'bag' });
            await toFront(D);
            // a plate held out toward the tables, a takeaway bag held back toward the bags: which one?
            const R = need(D.rig(PD));
            await D.all(
              D.reach(PD, 'near', bodyPt(R, 56, -84), 360, { level: true }),
              D.reach(PD, 'far', bodyPt(R, -40, -68), 360, { level: true }),
            );
            D.look(PD, 'plate');
            D.face(PD, 'thinking');
            await D.tilt(PD, -6, 260);
            await D.wait(360);
            D.look(PD, 'bag');
            await D.tilt(PD, 7, 300);
            await D.wait(360);
            D.look(PD, LH);
            D.face(PD, 'smirk');
            D.sfx('hmm');
            await D.tilt(PD, -4, 220);
            await D.say(PD, LINE.s4c, { beat: 900 });
            D.face(PD, 'encouraging');
            return async (D2: Director) => {
              await toBack(D2, 364, 480);
              await D2.putBack(PD, 'near', 'plate', 300, { cue: 'plate' });
              await D2.putBack(PD, 'far', 'bag', 300, { cue: 'bag' });
              await toFront(D2, 480);
              await settle(D2, PD, 260);
              D2.face(PD, 'friendly');
              D2.look(PD, LH);
            };
          },
        },
      ],
      accept: ['b'],
      commit: (o: Order) => {
        o.dining = 'here';
      },
      key: { ro: 'aici / la pachet', en: 'here / to take away', hu: 'itt / elvitelre' },
      hint: {
        en: 'There are two options: «aici» (here) or «la pachet» (to take away). Choose one!',
        hu: 'Két lehetőség van: «aici» (itt, helyben) vagy «la pachet» (elvitelre). Válassz egyet!',
        ro: 'Ai două variante: «aici» sau «la pachet». Alege una!',
      },
      words: [
        ['aici', 'itt', 'here'],
        ['la pachet', 'elvitelre', 'to take away'],
        ['a servi', 'fogyasztani', 'to eat (to be served)'],
        ['tacâmuri', 'evőeszközök', 'cutlery'],
        ['furculiță și cuțit', 'villa és kés', 'fork and knife'],
      ],
    },
    {
      id: 's5-pay',
      icon: 'pay',
      label: { en: 'Paying', hu: 'Fizetés', ro: 'Plata' },
      ask: async (D: Director) => {
        // Podi rings the order up: the customer display shows 20 lei
        await D.turn(PD, 1, 240);
        D.look(PD, 'registerKeys');
        await D.reach(PD, 'near', 'registerKeys', 320, { hand: 'point' });
        await D.reach(PD, 'near', ((p: Pt): Pt => [p[0], p[1] + 3])(an('registerKeys')), 110, {
          hand: 'point',
        });
        D.part('register', 'ridle', false, false);
        D.part('register', 'rprice', true);
        D.sfx('beep');
        D.look(PD, 'registerScreen');
        await D.wait(240);
        await D.relax(PD, 'near', 220);
        await D.turn(PD, -1, 240);
        await podiAsk(D, LINE.s5q, PG.present);
      },
      options: [
        {
          id: 'a',
          ro: 'Mulțumesc, la revedere!',
          en: 'Thank you, goodbye!',
          hu: 'Köszönöm, viszontlátásra!',
          voice: 'mm.s5.a',
          gesture: 'wave',
          explain: {
            en: 'You have not paid yet! First answer how you pay: by card or in cash.',
            hu: 'Még nem fizettél! Előbb válaszolj, hogyan fizetsz: kártyával vagy készpénzzel.',
            ro: 'Încă nu ai plătit! Mai întâi spune cum achiți: cu cardul sau cash.',
          },
          react: async (D: Director) => {
            await D.turn(LH, -1, 260);
            D.look(LH, 'door');
            const step = bg(D.walk(LH, 136, { d: 460, face: false }));
            D.face(PD, 'surprised');
            D.sfx('whoa');
            await D.jolt(PD);
            D.flutter(PD, 0.4, 300);
            D.hand(PD, 'near', 'open');
            await D.pose(
              PD,
              { bones: { armN: { r: -122 }, foreN: { r: -24 }, handN: { r: 0 } } },
              260,
              'out',
            ); // "wait!"
            await step;
            D.face(PD, 'friendly');
            const say = bg(D.say(PD, LINE.s5a, { beat: 500 }));
            await D.relax(PD, 'near', 200);
            await D.turn(PD, 1, 220);
            D.look(PD, 'termDock');
            await D.reach(PD, 'near', toward(need(D.rig(PD)), 'near', 'termDock', 46), 320, {
              hand: 'point',
            });
            await say;
            await D.turn(LH, 1, 260);
            D.look(LH, PD);
            D.face(LH, 'sheepish');
            await D.reach(LH, 'near', headPt(need(D.rig(LH)), -6, -138), 320, { hand: 'open' }); // hand to the back of the head
            await D.relax(PD, 'near', 240);
            await D.turn(PD, -1, 220);
            D.look(PD, LH);
            D.face(PD, 'encouraging');
            return async (D2: Director) => {
              await D2.all(
                D2.walk(LH, HOME.learner.x, { d: 400, face: false }),
                settle(D2, LH, 300),
                settle(D2, PD, 300),
              );
              D2.face(LH, 'smile');
              D2.face(PD, 'friendly');
            };
          },
        },
        {
          id: 'b',
          ro: 'Fără usturoi.',
          en: 'Without garlic.',
          hu: 'Fokhagyma nélkül.',
          voice: 'mm.s5.b',
          gesture: 'stop',
          explain: {
            en: 'This is about paying now, not about the ingredients.',
            hu: 'Most a fizetésről van szó, nem a hozzávalókról.',
            ro: 'Acum e vorba despre plată, nu despre ingrediente.',
          },
          react: async (D: Director) => {
            // garlic? fetches the garlic bulb, holds it up, looks from it to the card terminal … that's not the question
            D.face(PD, 'curious');
            await toBack(D, 374);
            D.look(PD, 'garlic');
            await D.grab(PD, 'near', 'garlic', 340, { pose: lean(2), gr: 0 });
            await toFront(D);
            await D.reach(PD, 'near', bodyPt(need(D.rig(PD)), 54, -92), 320, { level: true });
            D.look(PD, 'garlic');
            D.face(PD, 'thinking');
            await D.wait(460);
            D.look(PD, 'terminal');
            D.sfx('hmm');
            await D.tilt(PD, 8, 260);
            await D.wait(360);
            D.look(PD, LH);
            D.face(PD, 'friendly');
            await D.nod(PD, 1);
            await D.say(PD, LINE.s5b, { beat: 700 });
            return async (D2: Director) => {
              await toBack(D2, 374, 480);
              await D2.putBack(PD, 'near', 'garlic', 300);
              await toFront(D2, 480);
              await settle(D2, PD, 260);
              D2.face(PD, 'friendly');
              D2.look(PD, LH);
            };
          },
        },
        {
          id: 'c',
          ro: 'Voi achita cu cardul!',
          en: 'I will pay by card!',
          hu: 'Kártyával fizetek!',
          voice: 'mm.s5.c',
          gesture: 'pocket',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            await D.nod(PD, 1);
            // the terminal: from its cradle, the amount keyed in (20 lei), turned toward the learner
            await D.turn(PD, 1, 240);
            D.look(PD, 'termDock');
            await D.grab(PD, 'near', 'terminal', 340, { level: true, pose: lean(3) });
            const R = need(D.rig(PD));
            await D.reach(PD, 'near', rootPt(R, 34, -84), 260, { level: true, pose: lean(0) });
            D.look(PD, 'terminal');
            await D.reach(PD, 'far', rootPt(R, 33, -86), 220, { hand: 'point' });
            D.part('terminal', 'twave', false, false);
            D.part('terminal', 'tprice', true);
            D.sfx('terminal');
            await D.relax(PD, 'far', 200);
            await D.turn(PD, -1, 240);
            D.look(PD, LH);
            await D.reach(PD, 'near', 'termHold', 440, { level: true, pose: lean(14) });
            // the learner nods and takes out a plain card (no numbers); it stays in the hand
            D.face(LH, 'smile');
            D.look(LH, 'terminal');
            await D.nod(LH, 1);
            await D.reach(LH, 'near', 'pocket', 280, { hand: 'open' });
            const L = need(D.rig(LH)),
              card = D.spawn('card', M.ap(L.gripM('near'), 0, 0));
            if (card) {
              card.attach(L, 'near');
              Object.assign(card.L, { x: 0, y: 0, r: 0, s: 1 });
              card.sync();
            }
            D.hand(LH, 'near', 'grip');
            D.sfx('card');
            await D.reach(LH, 'near', [167, 197], 340, { level: true });
            D.look(LH, PD);
            D.face(PD, 'friendly');
          },
        },
      ],
      accept: ['c'],
      commit: (o: Order) => {
        o.pay = 'card';
        o.price = 20;
      },
      key: { ro: 'cu cardul / cash', en: 'by card / in cash', hu: 'kártyával / készpénzzel' },
      hint: {
        en: 'Podi asks how you pay: by card («cu cardul») or in cash («cash»).',
        hu: 'Podi azt kérdezi, hogyan fizetsz: kártyával («cu cardul») vagy készpénzzel («cash»).',
        ro: 'Podi te întreabă cum plătești: cu cardul sau cash.',
      },
      words: [
        ['a achita', 'fizetni', 'to pay'],
        ['cu cardul', 'kártyával', 'by card'],
        ['cash', 'készpénzzel', 'in cash'],
        ['20 de lei', '20 lej', '20 lei'],
        ['usturoi', 'fokhagyma', 'garlic'],
      ],
    },
    {
      id: 's6-bye',
      icon: 'bye',
      label: { en: 'Saying goodbye', hu: 'Elköszönés', ro: 'Salutul de final' },
      ask: async (D: Director) => {
        const SCN = S(),
          Lr = SCN.rigs['learner'];
        if (Lr?.held.near?.id !== 'card') sync(D, { ...(rt.order() as Order) }, 4, 'done'); // review jumps start from the S5 result
        D.look(PD, LH);
        D.look(LH, 'terminal');
        D.face(PD, 'friendly');
        const say = bg(D.say(PD, LINE.s6q, { beat: 600 }));
        await D.cam('pay', 520);
        await say;
        // the card moves with the learner's hand to the contactless area of the terminal (drawn in front of it)
        const card = P('card');
        SCN.layer(card, 'hand');
        await D.walk(LH, 157, { d: 360, face: false });
        D.face(LH, 'think');
        await D.reach(LH, 'near', M.ap(P('terminal').M(), 0, -9), 420, {
          level: true,
          pose: lean(9),
        });
        await D.wait(320);
        D.part('terminal', 'tprice', false, false);
        D.part('terminal', 'tok', true);
        D.sfx('pay');
        D.face(PD, 'happy');
        D.flutter(PD, 0.5, 420);
        await D.all(
          D.hop(PD, 4),
          D.reach(LH, 'near', [167, 197], 340, { level: true, pose: lean(0) }),
        );
        D.face(LH, 'happy');
        await D.walk(LH, HOME.learner.x, { d: 340, face: false });
        // the card goes back into the pocket; Podi returns the terminal and slides the tray over
        await D.reach(LH, 'near', 'pocket', 300, { level: true });
        drop('card');
        D.hand(LH, 'near', 'rest');
        const lset = bg(settle(D, LH, 300));
        await D.turn(PD, 1, 240);
        await D.place(PD, 'near', 'termDock', 360, {
          level: true,
          pose: lean(3),
          snap: true,
          cue: 'dock',
        });
        D.part('terminal', 'tok', false, false);
        D.part('terminal', 'twave', true, false);
        await D.turn(PD, -1, 240);
        D.look(PD, 'service');
        const sv = an('service'),
          ho = an('handover');
        await D.reach(PD, 'near', [sv[0] + TRAY_HALF + 2, CT - 6], 320, {
          level: true,
          pose: lean(10),
          hand: 'open',
        });
        D.sfx('slide');
        await D.all(
          D.move('tray', 'handover', 420, 'out'),
          D.reach(PD, 'near', [ho[0] + TRAY_HALF + 2, CT - 6], 420, {
            level: true,
            pose: lean(13),
            hand: 'open',
          }),
        );
        D.look(PD, LH);
        D.face(PD, 'happy');
        await D.all(settle(D, PD, 320), lset, D.cam('counter', 600));
        D.face(PD, 'friendly');
      },
      options: [
        {
          id: 'a',
          ro: 'Mulțumesc, la revedere!',
          en: 'Thank you, goodbye!',
          hu: 'Köszönöm, viszontlátásra!',
          voice: 'mm.s6.a',
          gesture: 'wave',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            await podiWave(D, 2);
            await settle(D, PD, 280);
          },
        },
        {
          id: 'b',
          ro: 'Mulțumesc, bună ziua!',
          en: 'Thank you, have a good day!',
          hu: 'Köszönöm, jó napot!',
          voice: 'mm.s6.b',
          gesture: 'bow',
          react: async (D: Director) => {
            D.face(PD, 'happy');
            await D.reach(PD, 'near', bodyPt(need(D.rig(PD)), 24, -70), 320, {
              hand: 'open',
              wrist: -30,
            }); // paw on the chest
            await D.pose(PD, { bones: { body: { r: 10 }, head: { r: 8 } } }, 280, 'out'); // a small bow
            await D.wait(220);
            await D.pose(PD, { bones: { body: { r: 0 }, head: { r: 0 } } }, 300);
            await settle(D, PD, 280);
          },
        },
        {
          id: 'c',
          ro: 'Mulțumesc, ce zi frumoasă!',
          en: 'Thank you, what a lovely day!',
          hu: 'Köszönöm, milyen szép nap van!',
          voice: 'mm.s6.c',
          gesture: 'window',
          explain: {
            en: 'A kind and correct sentence! But here we practise the usual goodbye that closes the conversation.',
            hu: 'Kedves és helyes mondat! Itt viszont a beszélgetést lezáró, szokásos elköszönést gyakoroljuk.',
            ro: 'Propoziția este corectă și frumoasă, dar aici exersăm o formulă potrivită pentru încheierea conversației.',
          },
          react: async (D: Director) => {
            D.look(PD, 'window');
            D.face(PD, 'happy');
            await D.wait(380);
            await D.nod(PD, 1);
            D.look(PD, LH);
            D.face(PD, 'encouraging');
            await D.say(PD, LINE.s6c, { beat: 900 });
            return async (D2: Director) => {
              D2.look(LH, PD);
              D2.face(LH, 'smile');
              await settle(D2, LH, 260);
            };
          },
        },
      ],
      accept: ['a', 'b'],
      commit: (o: Order, id: string) => {
        o.paid = true;
        o.handed = true;
        o.bye = id;
      },
      key: { ro: 'la revedere / bună ziua', en: 'saying goodbye', hu: 'elköszönés' },
      hint: {
        en: 'A polite goodbye after being served.',
        hu: 'Udvarias elköszönés a kiszolgálás után.',
        ro: 'Un salut politicos la final, după ce ai fost servit.',
      },
      words: [
        ['la revedere', 'viszontlátásra', 'goodbye'],
        ['bună ziua', 'jó napot', 'good afternoon'],
        ['poftă bună', 'jó étvágyat', 'enjoy your meal'],
        ['a apropia cardul', 'odaérinteni a kártyát', 'to tap the card'],
      ],
    },
  ];

  /* ================================================================== ambient life (grill, steam, light, door, sauce stream) */
  const AMB: {
    svg: SVGSVGElement | null;
    door?: SVGElement | null;
    bell?: SVGElement | null;
    sign?: SVGElement | null;
    spit?: SVGElement | null;
    steam?: SVGElement | null;
    glow?: SVGElement | null;
    leaf?: SVGElement | null;
    lamps: SVGElement[];
    stream?: SVGElement | null;
  } = { svg: null, lamps: [] };
  function ambient(t: number, _dt: number, o: Readonly<{ calm: boolean; lite: boolean }>): void {
    const SCN = S();
    if (!SCN.svg) return;
    const svg = SCN.svg;
    if (AMB.svg !== svg) {
      const q = (s: string) => svg.querySelector<SVGElement>(s);
      Object.assign(AMB, {
        svg,
        door: q('[data-door]'),
        bell: q('[data-bell]'),
        sign: q('[data-opensign]'),
        spit: q('[data-spit]'),
        steam: q('[data-steam]'),
        glow: q('[data-heatglow]'),
        leaf: q('[data-leaf]'),
        lamps: [...svg.querySelectorAll<SVGElement>('.rp-lamp')],
        stream: q('.rp-stream'),
      });
    }
    const v = SCN.vals,
      calm = o.calm,
      lite = o.lite;
    if (AMB.door)
      AMB.door.setAttribute(
        'transform',
        `translate(14 0) scale(${(1 - 0.8 * (v['door'] || 0)).toFixed(3)} 1) translate(-14 0)`,
      );
    if (AMB.bell)
      AMB.bell.setAttribute(
        'transform',
        `rotate(${calm ? 0 : (Math.sin(t / 55) * 22 * (v['bell'] || 0)).toFixed(2)} 39 76)`,
      );
    if (AMB.sign)
      AMB.sign.setAttribute(
        'transform',
        `rotate(${calm ? 0 : (Math.sin(t / 140) * 9 * (v['bell'] || 0)).toFixed(2)} 39 110)`,
      );
    const L = SCN.rigs['learner'];
    if (L) {
      const a = v['lAlpha'] == null ? 1 : v['lAlpha'];
      L.el.style.opacity = a >= 0.999 ? '' : a.toFixed(3);
    }
    if (AMB.spit)
      AMB.spit.setAttribute(
        'transform',
        calm ? '' : `translate(${((t * (lite ? 0.004 : 0.009)) % 6).toFixed(2)} 0)`,
      );
    if (AMB.steam) {
      AMB.steam.style.display = calm || lite ? 'none' : '';
      if (!calm && !lite) {
        const k = (t % 2600) / 2600;
        AMB.steam.setAttribute('transform', `translate(0 ${(-k * 8).toFixed(2)})`);
        AMB.steam.style.opacity = (Math.sin(k * Math.PI) * 0.7).toFixed(3);
      }
    }
    if (AMB.glow)
      AMB.glow.style.opacity = calm
        ? '.85'
        : (0.78 + Math.sin(t / 420) * 0.1 + Math.sin(t / 133) * 0.05).toFixed(3);
    if (!calm && !lite) {
      AMB.lamps.forEach((l, i) => {
        l.style.transform = `rotate(${(Math.sin(t / 2300 + i * 1.7) * 0.8).toFixed(3)}deg)`;
      });
      if (AMB.leaf)
        AMB.leaf.setAttribute(
          'transform',
          `rotate(${(Math.sin(t / 1700) * 3).toFixed(2)} 125 125)`,
        );
    } else {
      AMB.lamps.forEach((l) => {
        l.style.transform = '';
      });
      if (AMB.leaf) AMB.leaf.removeAttribute('transform');
    }
    // the sauce stream flows from the bottle's nozzle down onto the wrap
    const st = AMB.stream,
      k = v['stream'] || 0,
      streamProp = SCN.tags['streamProp'],
      bottle = streamProp ? SCN.props[streamProp] : undefined;
    if (st) {
      if (k > 0.02 && bottle && !calm) {
        const n = M.ap(bottle.M(), 0, -21.4),
          w = SCN.props['wrap'],
          top: Pt = w ? M.ap(w.M(), 0, -8) : [n[0], n[1] + 18];
        const ty = Math.max(top[1], n[1] + 2),
          tx = n[0] - 1.2,
          ey = n[1] + (ty - n[1]) * Math.min(1, k * 1.15);
        st.setAttribute(
          'd',
          `M${n[0].toFixed(2)} ${n[1].toFixed(2)}Q${(n[0] - 1.6).toFixed(2)} ${((n[1] + ey) / 2).toFixed(2)} ${tx.toFixed(2)} ${ey.toFixed(2)}`,
        );
        st.setAttribute('stroke', SCN.tags['streamColor'] || '#D94430');
        st.setAttribute('stroke-width', (2.6 * Math.min(1, k * 1.4)).toFixed(2));
        st.style.display = '';
      } else st.style.display = 'none';
    }
  }

  /* ================================================================== the learner says the chosen sentence */
  async function learnerSays(D: Director, _step: ScenarioStep, opt: ScenarioOption): Promise<void> {
    D.look(LH, PD);
    const g = bg(((opt.gesture ? LG[opt.gesture as keyof typeof LG] : undefined) ?? LG.casual)(D));
    await D.say(
      LH,
      { ro: opt.ro, hu: opt.hu, en: opt.en, ...(opt.voice ? { voice: opt.voice } : {}) },
      { beat: 850 },
    );
    await g;
    D.hush(LH);
    D.face(LH, 'smile');
    await settle(D, LH, 280);
  }

  /* ================================================================== scenario definition */
  const def: ScenarioDef = {
    id: 'mama-manu',
    minutes: 4,
    kicker: { en: 'Situation practice', hu: 'Helyzetgyakorlat', ro: 'Situație practică' },
    title: {
      en: 'Conversation 1 — Fast-food restaurant',
      hu: '1. beszélgetés — Gyorsétterem',
      ro: 'Discuția 1 — Restaurant tip fast-food',
    },
    desc: (b) => ({
      en: `Order a shawarma in Romanian ${b.name ? `at the ${b.name} fast-food restaurant` : 'at a fast-food restaurant'}: vegetables, sauces, paying. Podi serves you.`,
      hu: `Rendelj egy gyrost románul ${b.name ? `a ${b.name} gyorsétteremben` : 'egy gyorsétteremben'}: zöldségek, szószok, fizetés. Podi szolgál ki.`,
      ro: `Comandă o shaorma în limba română ${b.name ? `la ${b.name}` : 'într-o shaormerie'}: legume, sosuri, plată. Te servește Podi.`,
    }),
    branding: BRANDING,
    cardArt: (b) => card(b),
    stepIcon: (k) => stepIcon(k),
    env: (o) => restaurant(o),
    order: (): Order => ({
      ordered: false,
      meat: false,
      veg: [],
      sauces: [],
      dining: null,
      pay: null,
      price: null,
      paid: false,
      handed: false,
      bye: null,
    }),
    sync,
    intro,
    finale,
    learnerSays,
    ambient,
    steps,
    completion: {
      title: {
        en: 'You did it! You can now order food in Romanian at a fast-food restaurant.',
        hu: 'Sikerült! Már tudsz románul ételt rendelni egy gyorsétteremben.',
        ro: 'Felicitări! Ai exersat cum să comanzi mâncare într-un restaurant fast-food.',
      },
      phrases: [
        {
          ro: 'Bună ziua, o shaorma, vă rog.',
          en: 'Good afternoon, a shawarma, please.',
          hu: 'Jó napot, egy gyrost kérek.',
        },
        {
          ro: 'Cu varză, roșii și castraveți.',
          en: 'With cabbage, tomatoes and cucumbers.',
          hu: 'Káposztával, paradicsommal és uborkával.',
        },
        {
          ro: 'Sos de roșii și sos de brânză.',
          en: 'Tomato sauce and cheese sauce.',
          hu: 'Paradicsomszószt és sajtszószt.',
        },
        {
          ro: 'Am să servesc aici, mulțumesc!',
          en: 'I will eat here, thank you!',
          hu: 'Itt fogyasztom, köszönöm!',
        },
        { ro: 'Voi achita cu cardul!', en: 'I will pay by card!', hu: 'Kártyával fizetek!' },
        {
          ro: 'Mulțumesc, la revedere!',
          en: 'Thank you, goodbye!',
          hu: 'Köszönöm, viszontlátásra!',
        },
      ],
    },
    // Inside the restaurant the map's music, ambience and sounds stop; this interior soundscape plays instead (audio.js).
    ambience: 'restaurant',
    // Scene cue → procedural effect of the variant's audio engine (mute / volume respected; nothing is downloaded).
    // Answer feedback reuses the app's own signals; every other cue is fired at the matching on-screen action.
    audio: {
      correct: 'sfx.rp.correct',
      gentle: 'sfx.answer.retry',
      complete: 'sfx.achievement',
      step: 'sfx.rp.step',
      'step@podi': 'sfx.rp.pad',
      door: 'sfx.rp.door.open',
      doorClose: 'sfx.rp.door.close',
      pick: 'sfx.rp.pick',
      place: 'sfx.rp.place',
      veg: 'sfx.rp.veg',
      pour: 'sfx.rp.squeeze',
      pourEnd: 'sfx.rp.pfft',
      wrap: 'sfx.rp.wrap',
      plate: 'sfx.rp.plate',
      bag: 'sfx.rp.bag',
      cutlery: 'sfx.rp.cutlery',
      tray: 'sfx.rp.tray',
      slide: 'sfx.rp.slide',
      beep: 'sfx.rp.key',
      terminal: 'sfx.rp.terminal',
      card: 'sfx.rp.card',
      pay: 'sfx.rp.paid',
      dock: 'sfx.rp.dock',
      handover: 'sfx.rp.handover',
      cheer: 'sfx.rp.cheer',
      boing: 'sfx.rp.boing',
      droop: 'sfx.rp.droop',
      whoa: 'sfx.rp.whoa',
      hmm: 'sfx.rp.hmm',
      sizzle: 'sfx.rp.sizzle',
    },
    // human recordings only: cue id → same-origin file. None are recorded yet, so the scene runs text-only.
    voiceFiles: {},
  };
  return def;
}
