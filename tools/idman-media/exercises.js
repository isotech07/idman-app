// İdman: ilk 30 hareketin pozları. Her hareket: pose(u, p) → rig pozu (u: 0 başlangıç, 1 öbür uç; p: döngü içindeki yer),
// isteğe bağlı setup(sahne) → (u, eklemler, p) ile ekipmanı yerleştiren işlev, dur (saniye), cam {t, d, az, el},
// still: duruk resmin döngüdeki yeri (0–1; varsayılan .5, hareketin öbür ucu).
// Koordinatlar: ayakta duran maskot +x'e bakar; sol kol ve bacak +z tarafında. Sırtüstü yatışta baş -x'te, yüzüstünde +x'te.
import * as THREE from 'three';
import { V, L, barbell, dumbbell, box, cyl, bench, cable, COL } from './rig.js';

const D = Math.PI / 180, lerp = (a, b, u) => a + (b - a) * u, mix = (a, b, u) => a.clone().lerp(b, u);
const clamp01 = x => Math.min(1, Math.max(0, x)), ss = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** Sol/sağ çift: sol +z, sağ -z. */
const both = (x, y, z) => ({ L: V(x, y, z), R: V(x, y, -z) });
/** Gövde: pelvis P'den öne doğru deg derece eğik, uzunluğu L.torso. */
const lean = (P, deg) => P.clone().add(V(Math.sin(deg * D), Math.cos(deg * D), 0).multiplyScalar(L.torso));
const fwd = deg => V(Math.cos(deg * D), -Math.sin(deg * D), 0);
const FEET = (x = 0, w = .13, out = .03) => ({ ankle: both(x, .08, w), toe: both(x + .17, .02, w + out) });
const WIDE = { ankle: both(0, .08, .17), toe: both(.15, .02, .24) };
/** Ayakta duran gövde: P, eğim, ayaklar; o ile her alan değişebilir. */
const stand = (P, deg, o = {}) => ({ P, S: lean(P, deg), F: fwd(deg), ...FEET(), kneePole: V(1, 0, 0), ...o });

// —— ekipman yardımcıları ——
const mat = (c, r = .5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
/** İki nokta arasında çubuk (kol, tutamak, ip). */
function rod(sc, r, c, metal = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat(c, metal ? .3 : .6, metal)); o.castShadow = true; sc.add(o);
  o.userData.place = (a, b) => { const d = b.clone().sub(a); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); };
  return o;
}
const held = (bar, J) => bar.userData.place(J.L.hand, J.R.hand);
/** Barı ellerin ortasından eksen boyunca tam boy yerleştirir. */
const heldBar = (bar, J) => { const c = J.L.hand.clone().add(J.R.hand).multiplyScalar(.5), ax = J.L.hand.clone().sub(J.R.hand).normalize(); bar.userData.place(c.clone().addScaledVector(ax, -.01), c.clone().addScaledVector(ax, .01)); };
const pair = (sc, o) => [dumbbell(sc, o), dumbbell(sc, o)];
/** Kablo makinesi: kolon + makara + ağırlık yığını. */
function station(sc, x, top, side = 1) {
  box(sc, .09, 2.3, .26, '#8a95a3', [x + side * .1, 1.15, 0]);
  cyl(sc, .05, .06, COL.dark, [x, top, 0], [Math.PI / 2, 0, 0]);
}
/** Barfiks ya da paralel bar iskeleti. */
function rack(sc, x, h, w = .75) { for (const s of [-1, 1]) box(sc, .08, h + .05, .08, COL.frame, [x, (h + .05) / 2, s * w]); }

export const EX = {
  // 1. Squat (halter): bar sırtta, kalça geri ve aşağı.
  '0043': {
    dur: 2.6, setup: sc => { const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => {
      const P = V(lerp(0, -.26, u), lerp(.95, .53, u), 0), deg = lerp(8, 42, u), S = lean(P, deg);
      return stand(P, deg, { ...WIDE, hand: both(S.x - .08, S.y - .02, .42), kneePole: both(1, 0, .45), elbowPole: both(-.6, -1, .4), headPitch: deg * D * .55 });
    },
  },
  // 2. Bench press: sırtüstü sehpada, bar göğse iner.
  '0025': {
    dur: 2.6, cam: { t: [0, .7, 0], d: 4.2, az: 30, el: 18 },
    setup: sc => { bench(sc, { x: -.05, len: 1.25, h: .44 }); rack(sc, -.62, 1.15, .55); const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => ({
      P: V(.32, .58, 0), S: V(-.23, .59, 0), F: V(0, 1, 0), hand: both(lerp(-.2, -.1, u), lerp(1.12, .76, u), .4),
      elbowPole: both(.1, -1, 1), ankle: both(.78, .08, .25), toe: both(.94, .02, .28), kneePole: V(.3, 1, 0),
    }),
  },
  // 3. Leg curl (makine): yüzüstü, topuklar kalçaya doğru.
  '0586': {
    dur: 2.6, cam: { t: [-.1, .7, 0], d: 4.2, az: 20, el: 16 },
    setup: sc => {
      box(sc, 1.4, .1, .42, COL.pad, [.15, .55, 0]); box(sc, .1, .5, .3, COL.frame, [-.3, .25, 0]); box(sc, .1, .5, .3, COL.frame, [.6, .25, 0]);
      const roll = cyl(sc, .06, .5, COL.pad, [0, 0, 0], [Math.PI / 2, 0, 0]), arm = rod(sc, .025, COL.frame, .3);
      return (u, J) => { const a = J.L.ankle.clone().add(J.R.ankle).multiplyScalar(.5), k = J.L.knee.clone().add(J.R.knee).multiplyScalar(.5), d = a.clone().sub(k).normalize();
        roll.position.copy(a).add(V(d.y, -d.x, 0).multiplyScalar(.09)); arm.userData.place(V(-.56, .5, -.28), roll.position.clone().setZ(-.28)); };
    },
    pose: u => {
      const th = lerp(4, 112, u) * D, K = V(-.56, .67, 0), a = K.clone().add(V(-Math.cos(th), Math.sin(th), 0).multiplyScalar(L.shin));
      const toeDir = V(-Math.sin(th), -Math.cos(th), 0).multiplyScalar(.16);
      return { P: V(-.1, .72, 0), S: V(.45, .72, 0), F: V(0, -1, 0), hand: both(.66, .56, .2), elbowPole: both(0, -1, .5),
        ankle: both(a.x, a.y, .1), toe: both(a.x + toeDir.x, a.y + toeDir.y, .11), kneePole: V(0, -1, 0), headPitch: .25 };
    },
  },
  // 4. Calf raise (makine): omuzlar pedin altında, topuklar yükselir.
  '0605': {
    dur: 2.2,
    setup: sc => {
      box(sc, .5, .08, .6, COL.dark, [.12, .04, 0]); for (const s of [-1, 1]) box(sc, .12, 2.1, .12, COL.frame, [-.38, 1.05, s * .45]);
      const pads = [box(sc, .22, .1, .14, COL.pad, [0, 0, 0]), box(sc, .22, .1, .14, COL.pad, [0, 0, 0])], beam = box(sc, .5, .06, 1.0, COL.frame, [0, 0, 0]);
      return (u, J) => { const y = J.S.y + .06; pads[0].position.set(J.S.x, y, .17); pads[1].position.set(J.S.x, y, -.17); beam.position.set(J.S.x - .25, y + .08, 0); };
    },
    pose: u => { const P = V(-.02, lerp(.99, 1.12, u), 0), S = lean(P, 3);
      return stand(P, 3, { ankle: both(.04, lerp(.13, .26, u), .13), toe: both(.21, .1, .15), hand: both(S.x + .1, S.y - .02, .3), elbowPole: both(0, -1, .5) }); },
  },
  // 5. Dambılla ayakta omuz pres.
  '0426': {
    setup: sc => { const d = pair(sc); return (u, J) => { d[0].userData.place(J.L.hand, V(0, 0, 1)); d[1].userData.place(J.R.hand, V(0, 0, 1)); }; },
    pose: u => stand(V(0, .96, 0), 2, { hand: both(lerp(.06, 0, u), lerp(1.5, 2.08, u), lerp(.32, .22, u)), elbowPole: both(-.2, -1, 1) }),
  },
  // 6. Halterle eğilerek kürek (row).
  '0027': {
    setup: sc => { const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => { const P = V(-.12, .86, 0), S = lean(P, 50);
      return stand(P, 50, { hand: both(lerp(S.x - .02, S.x - .1, u), lerp(S.y - .58, S.y - .33, u), .27), elbowPole: both(-1, .2, .3), kneePole: both(1, 0, .1), headPitch: .5 }); },
  },
  // 7. Dambılla yana açış (lateral raise).
  '0334': {
    setup: sc => { const d = pair(sc); return (u, J) => { d[0].userData.place(J.L.hand, V(1, 0, 0)); d[1].userData.place(J.R.hand, V(1, 0, 0)); }; },
    pose: u => stand(V(0, .96, 0), 2, { hand: both(lerp(.04, .02, u), lerp(.9, 1.42, u), lerp(.24, .74, u)), elbowPole: both(-1, -.2, 0) }),
  },
  // 8. Kabloda triceps pushdown (V-bar).
  '0241': {
    setup: sc => { station(sc, .55, 2.05); const h = rod(sc, .018, COL.metal, .6), c = cable(sc);
      return (u, J) => { held(h, J); c.userData.place(V(.55, 2.05, 0), J.L.hand.clone().add(J.R.hand).multiplyScalar(.5)); }; },
    pose: u => stand(V(0, .95, 0), 12, { hand: both(lerp(.24, .21, u), lerp(1.22, .86, u), lerp(.09, .11, u)), elbowPole: both(-1, -.3, .2) }),
  },
  // 9. Barfiks (pull-up), geniş tutuş.
  '0652': {
    cam: { t: [0, 1.45, 0], d: 5 },
    setup: sc => { rack(sc, .14, 2.35); cyl(sc, .02, 1.6, COL.metal, [.14, 2.35, 0], [Math.PI / 2, 0, 0], .6); return null; },
    pose: u => { const S = V(lerp(-.03, -.1, u), lerp(1.8, 2.2, u), 0), P = S.clone().add(V(-.04, -.55, 0));
      return { P, S, F: V(1, 0, 0), hand: both(.14, 2.33, .4), elbowPole: both(0, -1, 1), ankle: both(P.x - .12, P.y - .82, .08), toe: both(P.x, P.y - .9, .09), kneePole: V(1, 0, 0), headPitch: .2 }; },
  },
  // 10. Şınav (push-up).
  '0662': {
    cam: { t: [-.1, .45, 0], d: 4.2, az: 30, el: 14 },
    pose: u => { const A = V(-.82, .12, 0), a = lerp(20, 6, u) * D, dir = V(Math.cos(a), Math.sin(a), 0), P = A.clone().addScaledVector(dir, .9), S = P.clone().addScaledVector(dir, .55);
      return { P, S, F: V(0, -1, 0), hand: both(.5, .05, .26), elbowPole: both(-.6, .4, 1), ankle: both(A.x, A.y, .12), toe: both(A.x + .04, .01, .12), kneePole: V(0, -1, 0), headPitch: .3 }; },
  },
  // 11. Plank (önkollar üzerinde, sabit tutuş; hafif nefes).
  '0463': {
    dur: 3, cam: { t: [-.1, .4, 0], d: 4.2, az: 30, el: 14 },
    pose: u => { const A = V(-.85, .12, 0), a = lerp(10.5, 11.5, u) * D, dir = V(Math.cos(a), Math.sin(a), 0), P = A.clone().addScaledVector(dir, .9), S = P.clone().addScaledVector(dir, .55);
      return { P, S, F: V(0, -1, 0), hand: both(S.x + .26, .06, .1), elbowPole: V(0, -1, 0), ankle: both(A.x, A.y, .12), toe: both(A.x + .04, .01, .12), kneePole: V(0, -1, 0), headPitch: .15 }; },
  },
  // 12. Lat pulldown (makine).
  '2330': {
    cam: { t: [0, 1.25, 0], d: 5 },
    setup: sc => { box(sc, .42, .08, .42, COL.pad, [0, .45, 0]); box(sc, .1, .42, .1, COL.frame, [0, .21, 0]); cyl(sc, .07, .42, COL.pad, [.32, .72, 0], [Math.PI / 2, 0, 0]);
      box(sc, .15, 2.6, .5, COL.frame, [-.4, 1.3, 0]); box(sc, .6, .08, .14, COL.frame, [-.12, 2.58, 0]); cyl(sc, .05, .06, COL.dark, [.08, 2.55, 0], [Math.PI / 2, 0, 0]);
      const bar = rod(sc, .018, COL.metal, .6), c = cable(sc);
      return (u, J) => { const m = J.L.hand.clone().add(J.R.hand).multiplyScalar(.5), ax = J.L.hand.clone().sub(J.R.hand).normalize();
        bar.userData.place(J.R.hand.clone().addScaledVector(ax, -.12), J.L.hand.clone().addScaledVector(ax, .12)); c.userData.place(V(.08, 2.55, 0), m); }; },
    pose: u => { const P = V(0, .56, 0), deg = lerp(-5, -15, u);
      return { P, S: lean(P, deg), F: fwd(deg), hand: both(lerp(.08, .14, u), lerp(2.05, 1.4, u), lerp(.5, .42, u)), elbowPole: both(-.3, -1, .8),
        ankle: both(.42, .08, .17), toe: both(.58, .02, .19), kneePole: both(1, .3, .2), headPitch: lerp(.25, .1, u) }; },
  },
  // 13. Halatla oturarak kablo row.
  '1323': {
    cam: { t: [.25, .65, 0], d: 4.4, az: 25 },
    setup: sc => { box(sc, 1.1, .36, .34, COL.pad, [-.05, .18, 0]); const plate = box(sc, .06, .3, .5, COL.dark, [.84, .26, 0]); plate.rotation.z = -.35;
      box(sc, .18, .7, .5, COL.frame, [1.12, .35, 0]); cyl(sc, .05, .06, COL.dark, [1.05, .42, 0], [Math.PI / 2, 0, 0]);
      const c = cable(sc), r1 = rod(sc, .012, COL.cable), r2 = rod(sc, .012, COL.cable);
      return (u, J) => { const m = J.L.hand.clone().add(J.R.hand).multiplyScalar(.5), C = m.clone().add(V(.14, 0, 0)); c.userData.place(V(1.05, .42, 0), C); r1.userData.place(C, J.L.hand); r2.userData.place(C, J.R.hand); }; },
    pose: u => { const P = V(0, .47, 0), deg = lerp(25, -8, u);
      return { P, S: lean(P, deg), F: fwd(deg), hand: both(lerp(.66, .16, u), lerp(.62, .78, u), lerp(.06, .15, u)), elbowPole: both(-1, 0, .3),
        ankle: both(.72, .22, .14), toe: both(.8, .37, .15), kneePole: both(.2, 1, .2), headPitch: deg * D * .5 }; },
  },
  // 14. Halterle ayakta askeri pres.
  '1162': {
    setup: sc => { const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => stand(V(0, .96, 0), 2, { hand: both(lerp(.15, .01, u), lerp(1.47, 2.06, u), .28), elbowPole: both(.5, -1, .6), headPitch: lerp(.3, 0, u) }),
  },
  // 15. Deadlift: bar yerden kalçaya.
  '0032': {
    dur: 2.8, setup: sc => { const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => { const P = mix(V(-.2, .5, 0), V(0, .95, 0), u), deg = lerp(55, 3, Math.pow(u, .8)), S = lean(P, deg);
      return stand(P, deg, { ankle: both(0, .08, .14), toe: both(.17, .02, .17), hand: both(.1, lerp(.235, .84, u), .24), kneePole: both(1, 0, .25), headPitch: lerp(.6, 0, u) }); },
  },
  // 16. Halterle biceps curl.
  '0031': {
    setup: sc => { const b = barbell(sc, { len: 1.3, plate: .15 }); return (u, J) => heldBar(b, J); },
    pose: u => { const th = lerp(12, 140, u) * D, E = V(.03, 1.17, 0);
      return stand(V(0, .96, 0), 2, { hand: both(E.x + .28 * Math.sin(th), E.y - .28 * Math.cos(th), .2), elbowPole: both(-.5, -1, .1) }); },
  },
  // 17. Vücut ağırlığıyla squat, kollar önde.
  '1197': {
    pose: u => { const P = V(lerp(0, -.24, u), lerp(.95, .55, u), 0), deg = lerp(5, 35, u), S = lean(P, deg);
      return stand(P, deg, { ...WIDE, hand: both(S.x + .5, S.y - .07, .16), kneePole: both(1, 0, .45), elbowPole: both(0, -1, 0), headPitch: deg * D * .55 }); },
  },
  // 18. Pike push-up: ters V, baş yere doğru.
  '2921': {
    cam: { t: [0, .5, 0], d: 4.2, az: 30, el: 12 },
    pose: u => { const P = mix(V(-.05, .85, 0), V(.05, .75, 0), u), dir = V(lerp(.75, .45, u), lerp(-.66, -.89, u), 0).normalize(), S = P.clone().addScaledVector(dir, L.torso);
      return { P, S, F: V(-.4, -1, 0), hand: both(.6, .05, .24), elbowPole: both(-.4, .6, .8), ankle: both(-.55, .1, .13), toe: both(-.5, .01, .13), kneePole: V(1, 0, 0), headPitch: .4 }; },
  },
  // 19. Glute bridge (yerde).
  '2471': {
    cam: { t: [0, .3, 0], d: 4, az: 30, el: 16 },
    pose: u => { const S = V(-.38, .14, 0), a = lerp(0, 36, u) * D, P = S.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso));
      return { P, S, F: V(0, 1, 0), hand: both(-.08, .05, .32), elbowPole: V(0, 1, 0), ankle: both(.55, .08, .14), toe: both(.71, .02, .15), kneePole: both(.2, 1, .1) }; },
  },
  // 20. Yan plank (dirsek üstünde), kalça iner ve kalkar.
  '0715': {
    dur: 3, cam: { t: [-.2, .55, 0], d: 4.4, az: 8, el: 12 },
    pose: u => { const S = V(.45, .55, 0), A = V(-.94, .145, 0), dir = S.clone().sub(A).normalize(), P = A.clone().addScaledVector(dir, .9).add(V(0, -.1 * (1 - u), 0));
      return { P, S, F: V(0, 0, 1), hand: { L: P.clone().add(V(.1, .17, .1)), R: V(.42, .05, .27) }, elbowPole: { L: V(0, 1, .3), R: V(0, -1, -.2) },
        ankle: { L: V(-.93, .2, 0), R: V(-.95, .09, .02) }, toe: { L: V(-.93, .17, .17), R: V(-.95, .06, .18) }, kneePole: V(0, 0, 1) }; },
  },
  // 21. Romanian deadlift: dizler hafif bükük, kalça geri.
  '0085': {
    setup: sc => { const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => { const P = mix(V(0, .95, 0), V(-.24, .87, 0), u), deg = lerp(3, 72, u), S = lean(P, deg);
      return stand(P, deg, { hand: both(S.x - .04, S.y - .62, .24), kneePole: both(1, 0, .15), headPitch: lerp(0, .7, u) }); },
  },
  // 22. Dambılla eğilerek row.
  '0293': {
    setup: sc => { const d = pair(sc); return (u, J) => { d[0].userData.place(J.L.hand, V(1, 0, 0)); d[1].userData.place(J.R.hand, V(1, 0, 0)); }; },
    pose: u => { const P = V(-.12, .86, 0), S = lean(P, 50);
      return stand(P, 50, { hand: both(lerp(S.x - .02, S.x - .12, u), lerp(S.y - .58, S.y - .3, u), .21), elbowPole: both(-1, .2, .15), kneePole: both(1, 0, .1), headPitch: .5 }); },
  },
  // 23. Kabloda face pull.
  '5609': {
    cam: { t: [.3, 1.1, 0], d: 4.8, az: 40 },
    setup: sc => { station(sc, 1.05, 1.52, 1); const c = cable(sc), r1 = rod(sc, .012, COL.cable), r2 = rod(sc, .012, COL.cable);
      return (u, J) => { const m = J.L.hand.clone().add(J.R.hand).multiplyScalar(.5), C = mix(m, V(1.05, 1.52, 0), .25); c.userData.place(V(1.05, 1.52, 0), C); r1.userData.place(C, J.L.hand); r2.userData.place(C, J.R.hand); }; },
    pose: u => stand(V(0, .95, 0), -4, { hand: both(lerp(.6, .14, u), lerp(1.47, 1.62, u), lerp(.06, .3, u)), elbowPole: both(-.5, .3, 1), headPitch: 0 }),
  },
  // 24. Dambılla hammer curl (avuçlar içe bakar).
  '0313': {
    setup: sc => { const d = pair(sc); return (u, J) => { const th = lerp(12, 140, u) * D, ax = V(Math.cos(th), Math.sin(th), 0); d[0].userData.place(J.L.hand, ax); d[1].userData.place(J.R.hand, ax); }; },
    pose: u => { const th = lerp(12, 140, u) * D, E = V(.03, 1.17, 0);
      return stand(V(0, .96, 0), 2, { hand: both(E.x + .28 * Math.sin(th), E.y - .28 * Math.cos(th), .22), elbowPole: both(-.5, -1, .1) }); },
  },
  // 25. Paralel barda dips (göğüs).
  '0251': {
    cam: { t: [0, 1.15, 0], d: 5 },
    setup: sc => { for (const s of [-1, 1]) { cyl(sc, .025, 1.0, COL.metal, [.02, 1.22, s * .3], [0, 0, Math.PI / 2], .6); for (const x of [-.4, .44]) box(sc, .06, 1.22, .06, COL.frame, [x, .61, s * .3]); } return null; },
    pose: u => { const S = mix(V(-.02, 1.8, 0), V(.06, 1.46, 0), u), deg = lerp(8, 22, u), P = S.clone().sub(V(Math.sin(deg * D), Math.cos(deg * D), 0).multiplyScalar(L.torso));
      return { P, S, F: fwd(deg), hand: both(.02, 1.25, .3), elbowPole: both(-1, 0, .4), ankle: both(P.x - .32, P.y - .62, .06), toe: both(P.x - .22, P.y - .74, .07), kneePole: both(1, 0, .1), headPitch: deg * D * .4 }; },
  },
  // 26. Chin-up: dar ve ters tutuş.
  '1326': {
    cam: { t: [0, 1.45, 0], d: 5 },
    setup: sc => { rack(sc, .14, 2.35); cyl(sc, .02, 1.6, COL.metal, [.14, 2.35, 0], [Math.PI / 2, 0, 0], .6); return null; },
    pose: u => { const S = V(lerp(-.03, -.1, u), lerp(1.8, 2.2, u), 0), P = S.clone().add(V(-.04, -.55, 0));
      return { P, S, F: V(1, 0, 0), hand: both(.14, 2.33, .17), elbowPole: both(.3, -1, .4), ankle: both(P.x - .12, P.y - .82, .08), toe: both(P.x, P.y - .9, .09), kneePole: V(1, 0, 0), headPitch: .2 }; },
  },
  // 27. Split squat: adımlı duruşta aşağı ve yukarı.
  '0781': {
    pose: u => { const P = mix(V(-.06, .86, 0), V(-.08, .52, 0), u);
      return { P, S: lean(P, 4), F: fwd(4), hand: both(P.x + .04, P.y + .1, .23), elbowPole: both(-1, -.2, 1),
        ankle: { L: V(.36, .08, .12), R: V(-.5, lerp(.14, .13, u), -.12) }, toe: { L: V(.53, .02, .13), R: V(-.36, .02, -.13) }, kneePole: { L: V(1, 0, 0), R: V(.2, -1, 0) } }; },
  },
  // 28. Lunge: öne adım, alçal, geri dön.
  '0612': {
    dur: 3.2,
    pose: u => { const st = ss(u / .45), dn = ss((u - .35) / .65), lift = .1 * Math.sin(Math.PI * st);
      const P = V(lerp(0, .28, st), lerp(.95, .88, st) - .38 * dn, 0), ax = lerp(0, .7, st);
      return { P, S: lean(P, 4), F: fwd(4), hand: both(P.x + .04, P.y + .1, .23), elbowPole: both(-1, -.2, 1),
        ankle: { L: V(ax, .08 + lift, .13), R: V(0, lerp(.08, .15, dn), -.13) }, toe: { L: V(ax + .17, .02 + lift, .15), R: V(.16, .02, -.15) }, kneePole: { L: V(1, 0, 0), R: V(lerp(1, .2, dn), lerp(0, -1, dn), 0) } }; },
  },
  // 29. Dead bug: sırtüstü, çapraz kol ve bacak uzanır (sol kol + sağ bacak, sonra öbürü).
  '0276': {
    dur: 4.8, still: .25, cam: { t: [0, .35, 0], d: 4.2, az: 30, el: 18 },
    pose: (u, p) => { const e1 = Math.pow(Math.max(0, Math.sin(2 * Math.PI * p)), 1.5), e2 = Math.pow(Math.max(0, -Math.sin(2 * Math.PI * p)), 1.5);
      const arm = e => V(lerp(-.3, -.9, e), lerp(.72, .22, e), 0), leg = e => V(lerp(.62, 1.05, e), lerp(.6, .2, e), 0);
      const aL = arm(e1), aR = arm(e2), lL = leg(e2), lR = leg(e1);
      return { P: V(.2, .14, 0), S: V(-.35, .14, 0), F: V(0, 1, 0), hand: { L: aL.setZ(.19), R: aR.setZ(-.19) }, elbowPole: V(1, 0, 0),
        ankle: { L: lL.setZ(.13), R: lR.setZ(-.13) }, toe: { L: lL.clone().add(V(.15, .05, 0)), R: lR.clone().add(V(.15, .05, 0)) }, kneePole: V(.2, 1, 0) }; },
  },
  // 30. Hip thrust (halter): sırt sehpada, kalça yükselir.
  '1060': {
    cam: { t: [0, .45, 0], d: 4.2, az: 30, el: 14 },
    setup: sc => { box(sc, .4, .42, 1.2, COL.pad, [-.62, .21, 0]); const b = barbell(sc); return (u, J) => heldBar(b, J); },
    pose: u => { const S = V(-.42, .54, 0), a = lerp(-38, 2, u) * D, P = S.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso));
      const ax = S.clone().sub(P).normalize(), F = V(0, 1, 0).sub(ax.clone().multiplyScalar(ax.y)).normalize(), B = P.clone().addScaledVector(F, .2).addScaledVector(ax, -.04);
      return { P, S, F: V(0, 1, 0), hand: both(B.x, B.y, .36), elbowPole: both(0, 1, .3), ankle: both(.5, .08, .16), toe: both(.66, .02, .18), kneePole: both(.2, 1, .1) }; },
  },
};

/** Kullanıcıya gösterilen kısa adlar (yalnızca araç içi; uygulama katalogdaki çevirileri kullanır). */
export const IDS = Object.keys(EX);
