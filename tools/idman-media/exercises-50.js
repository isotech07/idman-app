// İdman: ikinci parti, 50 hareket (rutinlerde geçen geri kalanlar ve salonların en yaygın hareketleri).
// Biçim exercises.js ile aynı. Koordinatlar: ayakta +x'e bakar, sol +z; sırtüstü baş -x'te; yüzüstü baş +x'te.
import * as THREE from 'three';
import { D, lerp, mix, ss, clamp01, FEET, WIDE, both, fwd, held, heldBar, lean, mat, pair, rack, rod, stand, station, V, L, barbell, dumbbell, box, cyl, bench, cable, COL } from './kit.js';

/** Baş +x'te sırtüstü yatışta sol taraf -z'dedir. */
const bothF = (x, y, z) => ({ L: V(x, y, -z), R: V(x, y, z) });
const mid = J => J.L.hand.clone().add(J.R.hand).multiplyScalar(.5);
const dbs = (sc, ax = V(1, 0, 0)) => { const d = pair(sc); return (u, J) => { d[0].userData.place(J.L.hand, typeof ax === 'function' ? ax(u) : ax); d[1].userData.place(J.R.hand, typeof ax === 'function' ? ax(u) : ax); }; };
const bb = (o) => sc => { const b = barbell(sc, o); return (u, J) => heldBar(b, J); };
const EZ = { len: 1.3, plate: .15 };
/** Eğimli sehpa: oturak + a derece eğik sırt. */
function incline(sc, a, { x = 0, seat = .45 } = {}) {
  box(sc, .4, .08, .32, COL.pad, [x + .15, seat - .04, 0]); box(sc, .08, seat - .08, .2, COL.frame, [x + .15, (seat - .08) / 2, 0]);
  const back = box(sc, 1.0, .09, .32, COL.pad, [0, 0, 0]); back.rotation.z = -a * D;
  back.position.set(x - .05 - .5 * Math.cos(a * D) + .05, seat + .5 * Math.sin(a * D) - .02, 0);
  box(sc, .06, seat + .3, .2, COL.frame, [x - .35, (seat + .3) / 2, 0]);
}
function kettlebell(sc) {
  const g = new THREE.Group(); sc.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 16), mat(COL.plate, .5)); b.position.y = -.15; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.TorusGeometry(.065, .014, 8, 20, Math.PI * 1.25), mat(COL.plate, .5)); h.rotation.z = -Math.PI * .125; h.position.y = -.04; g.add(h);
  g.userData.place = (at, down) => { g.position.copy(at); g.quaternion.setFromUnitVectors(V(0, -1, 0), down.clone().normalize()); };
  return g;
}
/** Ana kare listesi [[p, poz], …] arasında yumuşak geçiş; vektörler, {L,R} çiftleri ve sayılar. */
function keys(list, p) {
  let i = 0; while (i < list.length - 2 && p >= list[i + 1][0]) i++;
  const [p0, a] = list[i], [p1, b] = list[i + 1], u = ss((p - p0) / (p1 - p0));
  const lerpAny = (x, y) => x?.isVector3 ? x.clone().lerp(y, u) : typeof x === 'number' ? x + (y - x) * u : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).map(k => [k, lerpAny(x[k], y[k])])) : x;
  return Object.fromEntries(Object.keys(a).map(k => [k, lerpAny(a[k], b[k] ?? a[k])]));
}
/** Sırtüstü düz sehpada pres gövdesi (exercises.js 0025 ile aynı). */
const benchBody = o => ({ P: V(.32, .58, 0), S: V(-.23, .59, 0), F: V(0, 1, 0), ankle: both(.78, .08, .25), toe: both(.94, .02, .28), kneePole: V(.3, 1, 0), ...o });
const LYING_CAM = { t: [0, .7, 0], d: 4.2, az: 30, el: 18 };
const FLOOR_CAM = { t: [0, .35, 0], d: 4.2, az: 30, el: 16 };
/** Eğimli sehpada (a derece) yatan gövde. */
const inclineBody = (a, o) => { const P = V(.2, .56, 0), ax = V(-Math.cos(a * D), Math.sin(a * D), 0), S = P.clone().addScaledVector(ax, L.torso);
  return { P, S, F: V(Math.sin(a * D), Math.cos(a * D), 0), ankle: both(.62, .08, .22), toe: both(.78, .02, .25), kneePole: V(.3, 1, 0), ...o(S) }; };
/** Şınav gövdesi: ayak bileği A'dan a derece; eller verilir. */
const plankBody = (A, a, o) => { const dir = V(Math.cos(a * D), Math.sin(a * D), 0), P = A.clone().addScaledVector(dir, .9), S = P.clone().addScaledVector(dir, .55);
  return { P, S, F: V(0, -1, 0), ankle: both(A.x, A.y, .12), toe: both(A.x + .04, A.y - .11, .12), kneePole: V(0, -1, 0), headPitch: .3, ...o(S, P) }; };
/** Lunge: ön bacak 'L' ya da 'R'; u 0 ayakta, 1 en altta. */
function lungePose(u, front = 'L', o = {}) {
  const back = front === 'L' ? 'R' : 'L', zs = front === 'L' ? 1 : -1;
  const st = ss(u / .45), dn = ss((u - .35) / .65), lift = .1 * Math.sin(Math.PI * st);
  const P = V(lerp(0, .28, st), lerp(.95, .88, st) - .38 * dn, 0), ax = lerp(0, .7, st);
  const ankle = { [front]: V(ax, .08 + lift, .13 * zs), [back]: V(0, lerp(.08, .15, dn), -.13 * zs) };
  const toe = { [front]: V(ax + .17, .02 + lift, .15 * zs), [back]: V(.16, .02, -.15 * zs) };
  const kneePole = { [front]: V(1, 0, 0), [back]: V(lerp(1, .2, dn), lerp(0, -1, dn), 0) };
  return { P, S: lean(P, 4), F: fwd(4), hand: both(P.x + .04, P.y + .1, .23), elbowPole: both(-1, -.2, 1), ankle, toe, kneePole, ...o(P) };
}
const hang = P => both(P.x + .02, P.y - .06, .27);

export const EX50 = {
  // —— göğüs ——
  '0289': { cam: LYING_CAM, setup: sc => { bench(sc, { x: -.05, len: 1.25, h: .44 }); return dbs(sc, V(0, 0, 1)); },
    pose: u => benchBody({ hand: both(lerp(-.2, -.14, u), lerp(1.12, .76, u), lerp(.24, .4, u)), elbowPole: both(.1, -1, 1) }) },
  '0314': { cam: LYING_CAM, setup: sc => { incline(sc, 35); return dbs(sc, V(0, 0, 1)); },
    pose: u => inclineBody(35, S => ({ hand: both(lerp(S.x + .08, S.x + .1, u), lerp(S.y + .55, S.y + .2, u), lerp(.24, .4, u)), elbowPole: both(0, -1, 1) })) },
  '0047': { cam: LYING_CAM, setup: sc => { incline(sc, 35); rack(sc, -.62, 1.4, .55); return bb()(sc); },
    pose: u => inclineBody(35, S => ({ hand: both(lerp(S.x + .08, S.x + .14, u), lerp(S.y + .55, S.y + .18, u), .4), elbowPole: both(0, -1, 1) })) },
  '0308': { cam: LYING_CAM, setup: sc => { bench(sc, { x: -.05, len: 1.25, h: .44 }); return dbs(sc, V(1, 0, 0)); },
    pose: u => benchBody({ hand: both(lerp(-.18, -.18, u), lerp(1.1, .7, u), lerp(.13, .74, u)), elbowPole: both(0, -1, .6) }) },
  '0155': { cam: { t: [.1, 1.2, 0], d: 5.2, az: 55 },
    setup: sc => { for (const s of [-1, 1]) { box(sc, .09, 2.3, .26, '#8a95a3', [.05, 1.15, s * 1.0]); cyl(sc, .05, .06, COL.dark, [.05, 2.0, s * .92], [0, 0, Math.PI / 2]); }
      const c = [cable(sc), cable(sc)]; return (u, J) => { c[0].userData.place(V(.05, 2.0, .92), J.L.hand); c[1].userData.place(V(.05, 2.0, -.92), J.R.hand); }; },
    pose: u => stand(V(0, .95, 0), 15, { ankle: { L: V(.15, .08, .13), R: V(-.15, .08, -.13) }, toe: { L: V(.32, .02, .15), R: V(.02, .02, -.15) },
      hand: both(lerp(.15, .5, u), lerp(1.62, 1.0, u), lerp(.72, .06, u)), elbowPole: both(-.4, -.5, 1) }) },
  '1030': { cam: { t: [0, 1.0, 0], d: 4.6, az: 50 },
    setup: sc => { box(sc, .4, .08, .4, COL.pad, [0, .46, 0]); box(sc, .1, .44, .1, COL.frame, [0, .22, 0]); const bk = box(sc, .09, .75, .36, COL.pad, [-.2, .92, 0]); bk.rotation.z = .08;
      box(sc, .12, 1.9, .5, COL.frame, [-.35, .95, 0]); const r = [rod(sc, .03, COL.pad), rod(sc, .03, COL.pad)];
      return (u, J) => { r[0].userData.place(J.L.hand.clone().add(V(0, -.12, 0)), J.L.hand.clone().add(V(0, .12, 0))); r[1].userData.place(J.R.hand.clone().add(V(0, -.12, 0)), J.R.hand.clone().add(V(0, .12, 0))); }; },
    pose: u => { const P = V(0, .56, 0), S = lean(P, -3);
      return { P, S, F: fwd(-3), hand: both(lerp(S.x + .08, S.x + .5, u), S.y - .06, lerp(.72, .09, u)), elbowPole: both(-.3, -1, .2),
        ankle: both(.42, .08, .17), toe: both(.58, .02, .19), kneePole: both(1, .3, .2) }; } },
  '0283': { cam: { t: [-.1, .45, 0], d: 4.2, az: 30, el: 14 },
    pose: u => plankBody(V(-.82, .12, 0), lerp(20, 6, u), () => ({ hand: both(.48, .05, .06), elbowPole: both(-1, .3, .3) })) },
  '0493': { cam: { t: [0, .55, 0], d: 4.4, az: 30, el: 12 },
    setup: sc => { box(sc, .4, .45, 1.0, COL.pad, [.66, .225, 0]); return null; },
    pose: u => plankBody(V(-.53, .1, 0), lerp(42, 30, u), () => ({ hand: both(.6, .47, .24), elbowPole: both(-.6, .4, 1) })) },
  '0279': { cam: { t: [-.1, .45, 0], d: 4.4, az: 30, el: 12 },
    setup: sc => { box(sc, .4, .45, 1.0, COL.pad, [-1.0, .225, 0]); return null; },
    pose: u => plankBody(V(-.93, .5, 0), lerp(6.4, -8, u), () => ({ hand: both(.48, .05, .25), elbowPole: both(-.6, .4, 1), toe: both(-.95, .47, .12) })) },
  // —— sırt ——
  '3381': { cam: { t: [-.2, .45, 0], d: 4.4, az: 35, el: 14 },
    setup: sc => { box(sc, 1.0, .05, 1.0, '#a3845f', [.55, .77, 0]); for (const x of [.1, 1.0]) for (const z of [-.45, .45]) box(sc, .05, .75, .05, '#8a6d4c', [x, .375, z]); return null; },
    pose: u => { const Sy = lerp(.24, .6, u), a = Math.asin((Sy - .1) / 1.45), A = V(.32 - 1.45 * Math.cos(a), .1, 0), dir = V(Math.cos(a), Math.sin(a), 0), P = A.clone().addScaledVector(dir, .9), S = A.clone().addScaledVector(dir, 1.45);
      return { P, S, F: V(0, 1, 0), hand: bothF(.32, .74, .3), elbowPole: bothF(-1, -.3, .5), ankle: bothF(A.x, A.y, .12), toe: bothF(A.x + .03, .2, .12), kneePole: V(0, 1, 0), headPitch: .1 }; } },
  '4837': { cam: { t: [0, .85, 0], d: 4.4, az: 40 },
    setup: sc => { box(sc, 1.2, .1, .32, COL.pad, [.05, .4, -.12]); for (const x of [-.4, .5]) box(sc, .06, .36, .22, COL.frame, [x, .18, -.12]); const d = dumbbell(sc); return (u, J) => d.userData.place(J.L.hand, V(1, 0, 0)); },
    pose: u => { const P = V(-.22, .96, 0), S = P.clone().add(V(.54, .1, 0));
      return { P, S, F: V(0, -1, 0), hand: { R: V(.45, .47, -.15), L: V(lerp(S.x - .02, S.x - .25, u), lerp(S.y - .6, S.y - .12, u), .2) }, elbowPole: { R: V(-1, 0, 0), L: V(-1, .5, .2) },
        ankle: { L: V(-.25, .08, .3), R: V(-.65, .5, -.1) }, toe: { L: V(-.08, .02, .32), R: V(-.8, .47, -.1) }, kneePole: { L: V(1, 0, .2), R: V(1, 0, 0) }, headPitch: .2 }; } },
  '0095': { setup: bb(), pose: u => { const P = V(0, .96, 0); return stand(P, 3, { S: lean(P, 3).add(V(0, .06 * u, 0)), hand: both(.1, lerp(.86, .92, u), .24), elbowPole: both(-1, 0, 0) }); } },
  '0406': { setup: sc => dbs(sc), pose: u => { const P = V(0, .96, 0); return stand(P, 2, { S: lean(P, 2).add(V(0, .06 * u, 0)), hand: both(.02, lerp(.86, .92, u), .27), elbowPole: both(-1, 0, 0) }); } },
  '0120': { setup: bb(), pose: u => stand(V(0, .96, 0), 3, { hand: both(lerp(.1, .14, u), lerp(.88, 1.42, u), .12), elbowPole: both(-.2, 1, 1) }) },
  '0044': { setup: bb(), pose: u => { const P = mix(V(0, .95, 0), V(-.18, .9, 0), u), deg = lerp(3, 75, u), S = lean(P, deg);
      return stand(P, deg, { ...WIDE, hand: both(S.x - .08, S.y - .02, .42), elbowPole: both(-.6, -1, .4), kneePole: both(1, 0, .2), headPitch: deg * D * .55 }); } },
  // —— omuz ——
  '2137': { setup: sc => dbs(sc, u => V(Math.sin(u * Math.PI / 2), 0, Math.cos(u * Math.PI / 2))),
    pose: u => stand(V(0, .96, 0), 2, { hand: both(lerp(.15, 0, u), lerp(1.45, 2.08, u), lerp(.13, .22, u)), elbowPole: both(lerp(1, -.2, u), -1, lerp(0, 1, u)) }) },
  '0178': { cam: { t: [0, 1.1, 0], d: 4.8, az: 50 },
    setup: sc => { box(sc, .09, 2.3, .26, '#8a95a3', [0, 1.15, -.72]); const c = cable(sc); return (u, J) => c.userData.place(V(0, .14, -.62), J.L.hand); },
    pose: u => stand(V(0, .96, 0), 3, { hand: { L: V(lerp(.14, .02, u), lerp(.92, 1.42, u), lerp(-.05, .74, u)), R: V(.02, 1.3, -.62) }, elbowPole: { L: V(-1, -.2, 0), R: V(0, -1, -.5) } }) },
  // —— kollar ——
  '0061': { cam: LYING_CAM, setup: sc => { bench(sc, { x: -.05, len: 1.25, h: .44 }); return bb(EZ)(sc); }, pose: u => benchBody({ hand: both(lerp(-.24, -.5, u), lerp(1.12, .8, u), .12), elbowPole: both(.3, 1, .2) }) },
  '2188': { setup: sc => { box(sc, .4, .45, .35, COL.pad, [-.05, .225, 0]); const d = dumbbell(sc); return (u, J) => d.userData.place(mid(J).add(V(0, .06, 0)), V(0, 1, 0)); },
    pose: u => { const P = V(0, .55, 0), S = lean(P, 2);
      return { P, S, F: fwd(2), hand: both(lerp(S.x, S.x - .22, u), lerp(S.y + .55, S.y + .16, u), .05), elbowPole: both(.3, 1, .4), ankle: both(.42, .08, .2), toe: both(.58, .02, .23), kneePole: both(1, .3, .2) }; } },
  '0297': { cam: { t: [.1, .75, 0], d: 4.2, az: 50 },
    setup: sc => { box(sc, .5, .45, .4, COL.pad, [-.08, .225, 0]); const d = dumbbell(sc); return (u, J) => d.userData.place(J.L.hand, V(0, 0, 1)); },
    pose: u => { const P = V(0, .54, 0), S = lean(P, 50), E = V(.4, .58, .12), a = lerp(-95, 75, u) * D;
      return { P, S, F: fwd(50), hand: { R: V(.42, .58, -.26), L: E.clone().add(V(Math.cos(a) * .28 * .4, Math.sin(a) * .28, 0)) }, elbowPole: { R: V(-.2, -1, -.5), L: V(.5, -1, 0) },
        ankle: both(.45, .08, .3), toe: both(.6, .02, .36), kneePole: both(1, .4, .4), headPitch: .4 }; } },
  '0868': { cam: { t: [.25, 1.0, 0], d: 4.8 },
    setup: sc => { box(sc, .09, 2.3, .26, '#8a95a3', [.95, 1.15, 0]); const h = rod(sc, .016, COL.metal, .6), c = cable(sc); return (u, J) => { held(h, J); c.userData.place(V(.88, .14, 0), mid(J)); }; },
    pose: u => { const th = lerp(12, 140, u) * D, E = V(.03, 1.17, 0); return stand(V(0, .96, 0), 2, { hand: both(E.x + .28 * Math.sin(th), E.y - .28 * Math.cos(th), .19), elbowPole: both(-.5, -1, .1) }); } },
  '0070': { cam: { t: [.1, .95, 0], d: 4.4, az: 50 },
    setup: sc => { box(sc, .4, .08, .4, COL.pad, [0, .58, 0]); box(sc, .1, .56, .1, COL.frame, [0, .28, 0]); const pad = box(sc, .42, .07, .5, COL.pad, [.33, .96, 0]); pad.rotation.z = -.75;
      box(sc, .08, .95, .1, COL.frame, [.4, .47, 0]); const b = barbell(sc, EZ); return (u, J) => heldBar(b, J); },
    pose: u => { const P = V(0, .66, 0), S = lean(P, 18), a = lerp(-55, 95, u) * D, E = V(.42, .92, 0);
      return { P, S, F: fwd(18), hand: both(E.x + .28 * Math.cos(a), E.y + .28 * Math.sin(a), .18), elbowPole: both(.6, -1, 0), ankle: both(.3, .08, .17), toe: both(.46, .02, .19), kneePole: both(1, .3, .2), headPitch: .2 }; } },
  '0318': { cam: LYING_CAM, setup: sc => { incline(sc, 60); return dbs(sc, V(0, 0, 1)); },
    pose: u => inclineBody(60, S => { const th = lerp(5, 130, u) * D, E = S.clone().add(V(.02, -.33, 0)); return { hand: both(E.x + .28 * Math.sin(th), E.y - .28 * Math.cos(th), .22), elbowPole: both(-1, -.3, 0) }; }) },
  '0200': { setup: sc => { station(sc, .55, 2.05); const c = cable(sc), r1 = rod(sc, .012, COL.cable), r2 = rod(sc, .012, COL.cable);
      return (u, J) => { const C = mid(J).add(V(.03, .14, 0)); c.userData.place(V(.55, 2.05, 0), C); r1.userData.place(C, J.L.hand); r2.userData.place(C, J.R.hand); }; },
    pose: u => stand(V(0, .95, 0), 12, { hand: both(lerp(.24, .2, u), lerp(1.2, .86, u), lerp(.05, .2, u)), elbowPole: both(-1, -.3, .2) }) },
  '0129': { cam: { t: [.1, .5, 0], d: 4.4, az: 40 },
    setup: sc => { box(sc, .45, .45, 1.1, COL.pad, [-.42, .225, 0]); return null; },
    pose: u => { const S = mix(V(-.2, 1.02, 0), V(-.16, .72, 0), u), P = S.clone().add(V(.04, -.55, 0));
      return { P, S, F: V(1, 0, 0), hand: both(-.34, .46, .2), elbowPole: both(-1, 0, .1), ankle: both(.6, .08, .13), toe: both(.7, .2, .14), kneePole: both(.3, 1, .1) }; } },
  '3387': { cam: { t: [.1, .55, 0], d: 4.6, az: 50 },
    setup: sc => { for (const s of [-1, 1]) { box(sc, .42, .05, .4, '#a3845f', [0, .45, s * .52]); box(sc, .05, .5, .4, '#8a6d4c', [-.2, .7, s * .52]); for (const x of [-.18, .18]) for (const z of [-.18, .18]) box(sc, .04, .43, .04, '#8a6d4c', [x, .215, s * .52 + z]); } return null; },
    pose: u => { const S = mix(V(-.02, 1.06, 0), V(.04, .76, 0), u), P = S.clone().add(V(-.06, -.55, 0));
      return { P, S, F: fwd(8), hand: both(0, .5, .34), elbowPole: both(-1, 0, .3), ankle: both(.6, .08, .13), toe: both(.7, .2, .14), kneePole: both(.3, 1, .1), headPitch: .1 }; } },
  // —— bacak ve kalça ——
  '0042': { setup: bb(), pose: u => { const P = V(lerp(0, -.2, u), lerp(.95, .53, u), 0), deg = lerp(4, 22, u), S = lean(P, deg);
      return stand(P, deg, { ...WIDE, hand: both(S.x + .17, S.y - .01, .22), kneePole: both(1, 0, .45), elbowPole: both(1, .1, .3), headPitch: deg * D * .7 }); } },
  '1760': { setup: sc => { const d = dumbbell(sc); return (u, J) => d.userData.place(mid(J).add(V(0, -.04, 0)), V(0, 1, 0)); },
    pose: u => { const P = V(lerp(0, -.2, u), lerp(.95, .53, u), 0), deg = lerp(4, 25, u), S = lean(P, deg);
      return stand(P, deg, { ...WIDE, hand: both(S.x + .2, S.y - .22, .05), kneePole: both(1, 0, .45), elbowPole: both(0, -1, .3), headPitch: deg * D * .6 }); } },
  '0117': { setup: bb(), pose: u => { const P = mix(V(-.1, .55, 0), V(0, .95, 0), u), deg = lerp(38, 3, Math.pow(u, .8));
      return stand(P, deg, { ankle: both(0, .08, .32), toe: both(.12, .02, .42), hand: both(.08, lerp(.235, .84, u), .16), kneePole: both(.6, 0, 1), headPitch: lerp(.5, 0, u) }); } },
  '0549': { setup: sc => { const k = kettlebell(sc); return (u, J) => { const h = mid(J), sh = J.L.sh.clone().add(J.R.sh).multiplyScalar(.5); k.userData.place(h, h.clone().sub(sh)); }; },
    pose: u => { const P = mix(V(-.2, .82, 0), V(0, .95, 0), u), deg = lerp(55, 0, u), S = lean(P, deg), f = lerp(-12, 88, u) * D, sh = S.clone().addScaledVector(V(Math.sin(deg * D), Math.cos(deg * D), 0), -.05);
      return stand(P, deg, { ...WIDE, hand: both(sh.x + .56 * Math.sin(f), sh.y - .56 * Math.cos(f), .04), kneePole: both(1, 0, .4), elbowPole: both(0, -1, 0), headPitch: deg * D * .5 }); } },
  '0431': { setup: sc => { box(sc, .45, .42, .6, COL.pad, [.38, .21, 0]); return dbs(sc); },
    pose: u => { const st = ss(u), P = V(lerp(-.05, .32, st), lerp(.92, 1.33, st), 0), lift = .14 * Math.sin(Math.PI * clamp01((u - .45) / .55));
      return stand(P, 3, { hand: hang(P), ankle: { L: V(.33, .5, .12), R: V(lerp(-.05, .33, ss((u - .45) / .55)), lerp(.08, .5, ss((u - .45) / .55)) + lift, -.12) },
        toe: { L: V(.5, .44, .14), R: V(lerp(.12, .5, ss((u - .45) / .55)), lerp(.02, .44, ss((u - .45) / .55)) + lift, -.14) } }); } },
  '2290': { setup: sc => { box(sc, .45, .45, .45, COL.pad, [-.75, .225, -.1]); return dbs(sc); },
    pose: u => { const P = mix(V(-.08, .9, 0), V(-.12, .56, 0), u);
      return stand(P, 8, { hand: hang(P), ankle: { L: V(.32, .08, .12), R: V(-.62, .52, -.1) }, toe: { L: V(.49, .02, .13), R: V(-.78, .47, -.1) }, kneePole: { L: V(1, 0, 0), R: V(.2, -1, 0) } }); } },
  '0336': { dur: 3.2, setup: sc => dbs(sc), pose: u => lungePose(u, 'L', P => ({ hand: hang(P), elbowPole: both(-1, 0, 0) })) },
  '1460': { dur: 4.8, still: .25, pose: (u, p) => { const q = (p * 2) % 1; return lungePose((1 - Math.cos(2 * Math.PI * q)) / 2, p < .5 ? 'L' : 'R', () => ({})); } },
  '1459': { setup: sc => dbs(sc), pose: u => { const P = mix(V(0, .95, 0), V(-.24, .87, 0), u), deg = lerp(3, 72, u), S = lean(P, deg);
      return stand(P, deg, { hand: both(S.x - .04, S.y - .62, .2), kneePole: both(1, 0, .15), headPitch: lerp(0, .7, u) }); } },
  '1409': { cam: FLOOR_CAM, setup: bb(),
    pose: u => { const S = V(-.38, .14, 0), a = lerp(0, 32, u) * D, P = S.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso)), ax = S.clone().sub(P).normalize(), F = V(0, 1, 0).sub(ax.clone().multiplyScalar(ax.y)).normalize(), B = P.clone().addScaledVector(F, .2).addScaledVector(ax, -.03);
      return { P, S, F: V(0, 1, 0), hand: both(B.x, B.y, .36), elbowPole: both(0, 1, .3), ankle: both(.55, .08, .16), toe: both(.71, .02, .18), kneePole: both(.2, 1, .1) }; } },
  '0739': { cam: { t: [.1, .75, 0], d: 4.6, az: 12, el: 12 },
    setup: sc => { box(sc, .42, .1, .42, COL.pad, [-.05, .4, 0]); const bk = box(sc, .75, .09, .4, COL.pad, [-.32, .7, 0]); bk.rotation.z = -50 * D;
      for (const z of [-.42, .42]) { const r = box(sc, 1.0, .05, .07, COL.frame, [.62, 1.0, z]); r.rotation.z = 45 * D; }
      box(sc, .1, .5, .1, COL.frame, [-.05, .2, 0]);
      const plat = box(sc, .06, .42, .62, COL.dark, [0, 0, 0]); plat.rotation.z = 45 * D;
      return (u, J) => { const a = J.L.ankle.clone().add(J.R.ankle).multiplyScalar(.5); plat.position.copy(a).add(V(.0, .09, 0)); }; },
    pose: u => { const P = V(0, .5, 0), S = P.clone().add(V(-.64, .77, 0).multiplyScalar(L.torso)), d = lerp(.8, .44, u), A = P.clone().add(V(.71, .71, 0).multiplyScalar(d));
      return { P, S, F: V(.77, .64, 0), hand: both(.05, .47, .3), elbowPole: both(0, -1, .5), ankle: both(A.x, A.y, .15), toe: both(A.x - .11, A.y + .11, .17), kneePole: both(-.5, 1, .25), headPitch: -.3 }; } },
  '0585': { cam: { t: [.15, .7, 0], d: 4.4, az: 50 },
    setup: sc => { box(sc, .5, .1, .42, COL.pad, [.15, .5, 0]); box(sc, .1, .45, .1, COL.frame, [.15, .23, 0]); const bk = box(sc, .09, .7, .4, COL.pad, [-.16, .9, 0]); bk.rotation.z = .15;
      const roll = cyl(sc, .055, .42, COL.pad, [0, 0, 0], [Math.PI / 2, 0, 0]), arm = rod(sc, .025, COL.frame, .3);
      return (u, J) => { const a = J.L.ankle.clone().add(J.R.ankle).multiplyScalar(.5), k = J.L.knee.clone().add(J.R.knee).multiplyScalar(.5), d = a.clone().sub(k).normalize();
        roll.position.copy(a).add(V(-d.y, d.x, 0).multiplyScalar(-.08)); arm.userData.place(k.clone().setZ(-.26), roll.position.clone().setZ(-.26)); }; },
    pose: u => { const P = V(0, .6, 0), K = V(.46, .58, 0), b = lerp(8, 82, u) * D, A = K.clone().add(V(Math.sin(b), -Math.cos(b), 0).multiplyScalar(L.shin)), t = V(Math.cos(b), Math.sin(b), 0).multiplyScalar(.15);
      return { P, S: lean(P, -10), F: fwd(-10), hand: both(.05, .52, .3), elbowPole: both(0, -1, .5), ankle: both(A.x, A.y, .1), toe: both(A.x + t.x, A.y + t.y, .11), kneePole: V(0, 1, 0) }; } },
  '0599': { cam: { t: [.15, .7, 0], d: 4.4, az: 50 },
    setup: sc => { box(sc, .5, .1, .42, COL.pad, [.15, .5, 0]); box(sc, .1, .45, .1, COL.frame, [.15, .23, 0]); const bk = box(sc, .09, .7, .4, COL.pad, [-.16, .9, 0]); bk.rotation.z = .15;
      cyl(sc, .06, .44, COL.pad, [.35, .72, 0], [Math.PI / 2, 0, 0]); const roll = cyl(sc, .055, .42, COL.pad, [0, 0, 0], [Math.PI / 2, 0, 0]);
      return (u, J) => { const a = J.L.ankle.clone().add(J.R.ankle).multiplyScalar(.5), k = J.L.knee.clone().add(J.R.knee).multiplyScalar(.5), d = a.clone().sub(k).normalize(); roll.position.copy(a).add(V(-d.y, d.x, 0).multiplyScalar(.08)); }; },
    pose: u => { const P = V(0, .6, 0), K = V(.46, .58, 0), b = lerp(82, -5, u) * D, A = K.clone().add(V(Math.sin(b), -Math.cos(b), 0).multiplyScalar(L.shin)), t = V(Math.cos(b), Math.sin(b), 0).multiplyScalar(.15);
      return { P, S: lean(P, -10), F: fwd(-10), hand: both(.05, .52, .3), elbowPole: both(0, -1, .5), ankle: both(A.x, A.y, .1), toe: both(A.x + t.x, A.y + t.y, .11), kneePole: V(0, 1, 0) }; } },
  '0594': { cam: { t: [.15, .6, 0], d: 4.2, az: 50 },
    setup: sc => { box(sc, .42, .1, .42, COL.pad, [0, .45, 0]); box(sc, .1, .42, .1, COL.frame, [0, .21, 0]); box(sc, .25, .1, .5, COL.dark, [.52, .05, 0]);
      const pad = box(sc, .22, .08, .5, COL.pad, [0, 0, 0]); return (u, J) => { const k = J.L.knee.clone().add(J.R.knee).multiplyScalar(.5); pad.position.copy(k).add(V(-.08, .11, 0)); }; },
    pose: u => { const P = V(0, .55, 0);
      return { P, S: lean(P, 6), F: fwd(6), hand: both(.38, .74, .25), elbowPole: both(0, -1, .5), ankle: both(.44, lerp(.15, .26, u), .13), toe: both(.6, .12, .15), kneePole: V(1, .4, 0) }; } },
  // —— karın ve kondisyon ——
  '0472': { cam: { t: [.1, 1.45, 0], d: 5 }, setup: sc => { rack(sc, .14, 2.35); cyl(sc, .02, 1.6, COL.metal, [.14, 2.35, 0], [Math.PI / 2, 0, 0], .6); return null; },
    pose: u => { const S = V(-.04, 1.8, 0), P = S.clone().add(V(lerp(-.02, -.1, u), -.55, 0)), g = lerp(4, 88, u) * D, H = P.clone().add(V(0, -.03, 0)), A = H.clone().add(V(Math.sin(g), -Math.cos(g), 0).multiplyScalar(.85));
      return { P, S, F: V(1, 0, 0), hand: both(.14, 2.33, .38), elbowPole: both(0, -1, 1), ankle: both(A.x, A.y, .08), toe: both(A.x + .15 * Math.cos(g), A.y + .15 * Math.sin(g), .09), kneePole: V(1, 0, 0) }; } },
  '9819': { cam: { t: [.1, 1.45, 0], d: 5 }, setup: sc => { rack(sc, .14, 2.35); cyl(sc, .02, 1.6, COL.metal, [.14, 2.35, 0], [Math.PI / 2, 0, 0], .6); return null; },
    pose: u => { const S = V(-.04, 1.8, 0), P = S.clone().add(V(lerp(-.02, -.08, u), -.55, 0)), g = lerp(4, 100, u) * D, K = P.clone().add(V(Math.sin(g), -Math.cos(g), 0).multiplyScalar(L.thigh)), A = K.clone().add(V(lerp(.02, -.08, u), -L.shin, 0));
      return { P, S, F: V(1, 0, 0), hand: both(.14, 2.33, .38), elbowPole: both(0, -1, 1), ankle: both(A.x, A.y, .08), toe: both(A.x + .12, A.y - .1, .09), kneePole: V(1, 0, 0) }; } },
  '0620': { cam: LYING_CAM, setup: sc => { bench(sc, { x: -.17, len: 1.15, h: .44 }); return null; },
    pose: u => { const P = V(.2, .58, 0), S = V(-.35, .59, 0), g = lerp(3, 85, u) * D, A = P.clone().add(V(Math.cos(g), Math.sin(g), 0).multiplyScalar(.87));
      return { P, S, F: V(0, 1, 0), hand: both(-.66, .47, .12), elbowPole: V(0, 1, 0), ankle: both(A.x, A.y, .08), toe: both(A.x + .15 * Math.sin(g), A.y - .15 * Math.cos(g) + .3 * 0, .09), kneePole: V(0, 1, 0) }; } },
  '0274': { cam: FLOOR_CAM,
    pose: u => { const P = V(.2, .14, 0), a = lerp(0, 28, u) * D, S = P.clone().add(V(-Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso)), up = V(Math.sin(a), Math.cos(a), 0);
      return { P, S, F: up, hand: both(S.x - .1 * Math.cos(a) + .02, S.y + .14, .14), elbowPole: both(0, .3, 1), ankle: both(.6, .08, .13), toe: both(.76, .02, .15), kneePole: both(.2, 1, .1), headPitch: -.2 }; } },
  '6211': { dur: 3.2, still: .25, cam: FLOOR_CAM,
    pose: (u, p) => { const s = Math.sin(2 * Math.PI * p), e1 = Math.max(0, s), e2 = Math.max(0, -s), P = V(.2, .14, 0), a = 26 * D, S = P.clone().add(V(-Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso));
      const ax = S.clone().sub(P).normalize(), F = V(Math.sin(a), Math.cos(a), 0).applyAxisAngle(ax, .5 * s);
      const tuck = V(.32, .42, 0);
      const legL = mix(V(.75, .42, 0), tuck, e1), legR = mix(V(.75, .42, 0), tuck, e2);
      legL.add(V(.25 * e2, -.1 * e2, 0)); legR.add(V(.25 * e1, -.1 * e1, 0));
      return { P, S, F, hand: both(S.x - .07, S.y + .14, .14), elbowPole: both(0, .3, 1), ankle: { L: legL.clone().setZ(.12), R: legR.clone().setZ(-.12) }, toe: { L: legL.clone().add(V(.15, .03, .12)), R: legR.clone().add(V(.15, .03, -.12)) }, kneePole: V(.2, 1, 0), headPitch: -.2 }; } },
  '0687': { dur: 3, cam: FLOOR_CAM,
    pose: (u, p) => { const P = V(.05, .16, 0), S = P.clone().add(V(-.64, .77, 0).multiplyScalar(L.torso)), ax = S.clone().sub(P).normalize(), tw = .55 * Math.sin(2 * Math.PI * p);
      const F = V(.77, .64, 0).applyAxisAngle(ax, tw), C = S.clone().addScaledVector(F, .32).addScaledVector(ax, -.2);
      return { P, S, F, hand: { L: C.clone().addScaledVector(ax, .02).add(V(0, 0, .04)), R: C.clone().add(V(0, 0, -.04)) }, elbowPole: both(0, -1, .5), ankle: both(.5, .2, .12), toe: both(.64, .22, .14), kneePole: V(.3, 1, 0), headPitch: 0 }; } },
  '0630': { dur: 1.6, still: .25, cam: { t: [-.1, .45, 0], d: 4.2, az: 30, el: 14 },
    pose: (u, p) => { const s = Math.sin(2 * Math.PI * p), e1 = Math.max(0, s), e2 = Math.max(0, -s), base = plankBody(V(-.82, .12, 0), 20, () => ({ hand: both(.5, .05, .26), elbowPole: both(-.6, .4, 1) }));
      const drive = e => V(lerp(-.82, .05, e), lerp(.12, .2, e), 0);
      const aL = drive(e1).setZ(.12), aR = drive(e2).setZ(-.12);
      return { ...base, ankle: { L: aL, R: aR }, toe: { L: aL.clone().add(V(.06, -.1, 0)), R: aR.clone().add(V(.06, -.1, 0)) }, kneePole: V(.3, -1, 0) }; } },
  '1160': { dur: 3.6, still: .38, cam: { t: [0, .85, 0], d: 5 },
    pose: (u, p) => { const stand0 = { P: V(0, .95, 0), S: lean(V(0, .95, 0), 3), F: fwd(3), hand: both(.02, .9, .24), ankle: both(0, .08, .13), toe: both(.17, .02, .16), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: 0 };
      const squat = { P: V(-.2, .5, 0), S: lean(V(-.2, .5, 0), 40), F: fwd(40), hand: both(.45, .05, .2), ankle: both(0, .08, .13), toe: both(.17, .02, .16), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: .4 };
      const A = V(-.85, .12, 0), dir = V(Math.cos(20 * D), Math.sin(20 * D), 0);
      const plank = { P: A.clone().addScaledVector(dir, .9), S: A.clone().addScaledVector(dir, 1.45), F: V(.05, -1, 0), hand: both(.45, .05, .22), ankle: both(A.x, A.y, .13), toe: both(A.x + .04, .01, .13), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: .3 };
      const jump = { P: V(0, 1.12, 0), S: lean(V(0, 1.12, 0), 0), F: fwd(0), hand: both(.05, 2.25, .25), ankle: both(0, .22, .13), toe: both(.14, .12, .15), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: .1 };
      return keys([[0, stand0], [.18, squat], [.36, plank], [.5, plank], [.66, squat], [.83, jump], [1, stand0]], p); } },
  '3094': { dur: 1.6, cam: { t: [0, 1.1, 0], d: 5, az: 70 },
    pose: u => { const hop = .07 * Math.sin(Math.PI * u), P = V(0, .96 + hop, 0), S = lean(P, 1), f = lerp(12, 168, u) * D, w = lerp(.11, .38, u);
      return stand(P, 1, { hand: both(.03, S.y - .05 - .56 * Math.cos(f), .19 + .56 * Math.sin(f)), elbowPole: both(-1, 0, 0), ankle: both(0, .08 + hop, w), toe: both(.16, .02 + hop, w + .04), kneePole: both(1, 0, .3) }); } },
  '0175': { cam: { t: [0, .7, 0], d: 4.6, az: 45 },
    setup: sc => { box(sc, .09, 2.3, .26, '#8a95a3', [-.75, 1.15, 0]); const c = cable(sc), r1 = rod(sc, .012, COL.cable), r2 = rod(sc, .012, COL.cable);
      return (u, J) => { const C = mid(J).add(V(-.08, .05, 0)); c.userData.place(V(-.7, 2.2, 0), C); r1.userData.place(C, J.L.hand); r2.userData.place(C, J.R.hand); }; },
    pose: u => { const P = V(0, .53, 0), deg = lerp(18, 72, u), S = lean(P, deg), up = V(Math.sin(deg * D), Math.cos(deg * D), 0), f = fwd(deg);
      const h = S.clone().addScaledVector(up, .2).addScaledVector(f, -.06);
      return { P, S, F: f, hand: both(h.x, h.y, .12), elbowPole: both(.4, -.2, 1), ankle: both(-.42, .08, .13), toe: both(-.57, .03, .14), kneePole: V(0, -1, 0), headPitch: deg * D * .2 }; } },
  '3436': { cam: FLOOR_CAM,
    pose: u => { const P = V(-.1, .13, 0), a = lerp(0, 14, u) * D, ax = V(Math.cos(a), Math.sin(a), 0), S = P.clone().addScaledVector(ax, L.torso), H = S.clone().addScaledVector(ax, .58).add(V(0, .08 * u, 0)), A = V(-.95, lerp(.1, .3, u), 0);
      return { P, S, F: V(0, -1, 0), hand: both(H.x, H.y, .2), elbowPole: V(0, 1, 0), ankle: both(A.x, A.y, .1), toe: both(A.x - .15, A.y - .04, .1), kneePole: V(0, -1, 0), headPitch: .3 * u }; } },
  '0872': { cam: FLOOR_CAM,
    pose: u => { const P = V(.2, lerp(.14, .22, u), 0), S = V(-.35, .14, 0), A = mix(V(.62, .55, 0), V(.08, .78, 0), u);
      return { P, S, F: V(0, 1, 0), hand: both(-.05, .05, .3), elbowPole: V(0, 1, 0), ankle: both(A.x, A.y, .12), toe: both(A.x + .15, A.y + .02, .13), kneePole: V(-.2, 1, 0) }; } },
};

// Yardımcılar sonraki partiler için (exercises-100.js).
export { bothF, mid, dbs, bb, EZ, incline, kettlebell, keys, benchBody, LYING_CAM, FLOOR_CAM, inclineBody, plankBody, lungePose, hang }
