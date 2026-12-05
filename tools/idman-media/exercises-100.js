// İdman: üçüncü parti, 100 hareket. Biçim exercises.js ile aynı; çoğu, önceki partilerin pozlarını
// yeniden kullanır (like / tweak). makeEX100(EX) birleştirilmiş EX'i alır ve yeni girdileri döndürür.
import * as THREE from 'three';
import { D, lerp, mix, ss, clamp01, FEET, WIDE, both, fwd, held, heldBar, lean, mat, pair, rack, rod, stand, station, V, L, barbell, dumbbell, box, cyl, bench, cable, COL } from './kit.js';
import { bothF, mid, dbs, bb, EZ, incline, kettlebell, keys, benchBody, LYING_CAM, FLOOR_CAM, inclineBody, plankBody, lungePose, hang } from './exercises-50.js';

const BAND = '#e0533d';
const avg = (a, b) => a.clone().add(b).multiplyScalar(.5);
/** Bant: her elden bir sabitleme noktasına (J'ye göre) giden kırmızı lastik. */
const bandTo = anchor => sc => { const r = [rod(sc, .011, BAND), rod(sc, .011, BAND)]; return (u, J) => { r[0].userData.place(anchor(J, 'L'), J.L.hand); r[1].userData.place(anchor(J, 'R'), J.R.hand); }; };
const underFoot = (J, k) => J[k].ankle.clone().add(V(.05, -.06, 0));
/** Tek dambıl iki elde (goblet, pullover, extension). */
const oneDb = (axis = V(0, 1, 0), off = V(0, 0, 0)) => sc => { const d = dumbbell(sc); return (u, J) => d.userData.place(mid(J).add(off), axis); };
const kbAt = (side) => sc => { const k = kettlebell(sc); return (u, J) => { const h = side ? J[side].hand : mid(J); k.userData.place(h, h.clone().sub(side ? J[side].elbow : avg(J.L.elbow, J.R.elbow)).setY(-1)); }; };
const oneDbAt = (side, axis = V(1, 0, 0)) => sc => { const d = dumbbell(sc); return (u, J) => d.userData.place(J[side].hand, typeof axis === 'function' ? axis(u) : axis); };
const seatBox = (sc, h = .45) => box(sc, .42, h, .4, COL.pad, [-.05, h / 2, 0]);
const STAND_CAM = undefined;
/** Hareket sırasında el yayı: dirsek E'nin çevresinde, a derece (0 aşağı, 90 öne). */
const arc = (E, a, r = L.fore) => E.clone().add(V(Math.sin(a * D) * r, -Math.cos(a * D) * r, 0));
/** Omuz çevresinde düz kol, a derece (0 aşağı, 90 öne, 180 yukarı). */
const armArc = (S, a, z, r = .56) => V(S.x + Math.sin(a * D) * r, S.y - .05 - Math.cos(a * D) * r, z);

export function makeEX100(EX) {
  const like = (id, o = {}) => ({ ...EX[id], ...o });
  const tweak = (id, f, o = {}) => ({ ...EX[id], ...o, pose: (u, p) => f(EX[id].pose(u, p), u, p) });
  const pistol = (support) => u => {
    const P = V(lerp(0, -.22, u), lerp(.95, .48, u), 0), deg = lerp(5, 40, u), S = lean(P, deg), up = lerp(.12, .32, u);
    return stand(P, deg, { ankle: { L: V(0, .08, .1), R: V(lerp(.2, .62, u), up, -.1) }, toe: { L: V(.17, .02, .12), R: V(lerp(.36, .78, u), up + .05, -.1) },
      kneePole: { L: V(1, 0, .2), R: V(1, .5, 0) }, hand: support ? both(.48, lerp(1.05, .7, u), .2) : both(S.x + .5, S.y - .06, .14), elbowPole: both(0, -1, .2), headPitch: deg * D * .5 });
  };
  const dipPose = (d0, d1) => u => { const S = mix(V(-.02, 1.8, 0), V(.02, 1.46, 0), u), deg = lerp(d0, d1, u), P = S.clone().sub(V(Math.sin(deg * D), Math.cos(deg * D), 0).multiplyScalar(L.torso));
    return { P, S, F: fwd(deg), hand: both(.02, 1.25, .3), elbowPole: both(-1, 0, .15), ankle: both(P.x - .32, P.y - .62, .06), toe: both(P.x - .22, P.y - .74, .07), kneePole: both(1, 0, .1), headPitch: deg * D * .4 }; };
  const dipBars = sc => { for (const s of [-1, 1]) { cyl(sc, .025, 1.0, COL.metal, [.02, 1.22, s * .3], [0, 0, Math.PI / 2], .6); for (const x of [-.4, .44]) box(sc, .06, 1.22, .06, COL.frame, [x, .61, s * .3]); } return null; };
  const pullBar = sc => { rack(sc, .14, 2.35); cyl(sc, .02, 1.6, COL.metal, [.14, 2.35, 0], [Math.PI / 2, 0, 0], .6); };
  const pullPose = (grip, side = 0) => u => { const S = V(lerp(-.03, -.1, u), lerp(1.8, 2.27, u), side * .18 * u), P = S.clone().add(V(-.04, -.55, -side * .05 * u));
    return { P, S, F: V(1, 0, 0), hand: both(.14, 2.33, grip), elbowPole: both(0, -1, 1), ankle: both(P.x - .12, P.y - .82, .08), toe: both(P.x, P.y - .9, .09), kneePole: V(1, 0, 0), headPitch: .2 }; };
  const supine = (o) => ({ P: V(.2, .14, 0), S: V(-.35, .14, 0), F: V(0, 1, 0), ankle: both(.6, .08, .13), toe: both(.76, .02, .15), kneePole: both(.2, 1, .1), hand: both(-.05, .05, .3), elbowPole: V(0, 1, 0), ...o });
  const quad = (o = {}) => ({ P: V(-.25, .56, 0), S: V(.3, .62, 0), F: V(0, -1, 0), hand: both(.3, .05, .2), elbowPole: V(-1, 0, 0), ankle: both(-.68, .09, .12), toe: both(-.82, .03, .12), kneePole: V(0, -1, 0), headPitch: .3, ...o });
  const seated = (deg = 0, o = {}) => { const P = V(0, .55, 0); return { P, S: lean(P, deg), F: fwd(deg), ankle: both(.42, .08, .17), toe: both(.58, .02, .19), kneePole: both(1, .3, .2), ...o }; };
  const benchSeat = sc => { box(sc, .42, .08, .42, COL.pad, [0, .46, 0]); box(sc, .1, .44, .1, COL.frame, [0, .22, 0]); };
  const backPad = (sc, x = -.2, h = .95, tilt = .08) => { const b = box(sc, .09, .75, .36, COL.pad, [x, h, 0]); b.rotation.z = tilt; };
  const decline = sc => { const b = box(sc, 1.2, .1, .32, COL.pad, [.0, .55, 0]); b.rotation.z = -.22; box(sc, .1, .5, .1, COL.frame, [0, .25, 0]); box(sc, .14, .14, .5, COL.pad, [.72, .58, 0]); };
  const declineBody = o => { const P = V(.3, .66, 0), S = P.clone().add(V(-.54, -.12, 0)); return { P, S, F: V(.22, 1, 0), ankle: both(.75, .52, .15), toe: both(.9, .55, .17), kneePole: V(.5, -1, 0), ...o(S) }; };
  const wall = (x) => sc => { box(sc, .08, 2.4, 1.2, '#d9d4c8', [x, 1.2, 0]); return null; };

  return {
    // —— rutinler ve merdivenler ——
    '0348': { cam: { t: [0, .65, 0], d: 4.4, az: 35, el: 16 }, setup: sc => { bench(sc, { x: .05, len: 1.25, h: .45 }); return dbs(sc, V(1, 0, 0)); },
      pose: u => ({ P: V(-.12, .62, 0), S: V(.43, .63, 0), F: V(0, -1, 0), hand: both(.4, lerp(.12, .6, u), lerp(.22, .76, u)), elbowPole: both(-.2, .4, 1), ankle: both(-.98, .34, .1), toe: both(-1.08, .22, .1), kneePole: V(0, -1, 0), headPitch: .2 }) },
    '0814': { cam: { t: [.15, .5, 0], d: 4.4, az: 40 }, setup: sc => { box(sc, .45, .45, 1.1, COL.pad, [-.42, .225, 0]); return null; },
      pose: u => { const S = mix(V(-.2, 1.02, 0), V(-.16, .72, 0), u), P = S.clone().add(V(.04, -.55, 0));
        return { P, S, F: V(1, 0, 0), hand: both(-.34, .46, .2), elbowPole: both(-1, 0, .1), ankle: both(.86, .1, .12), toe: both(.92, .25, .13), kneePole: V(0, 1, 0) }; } },
    '0294': like('0313', { setup: sc => { const d = pair(sc); return (u, J) => { d[0].userData.place(J.L.hand, V(0, 0, 1)); d[1].userData.place(J.R.hand, V(0, 0, 1)); }; } }),
    '1762': { setup: sc => { cyl(sc, .025, 1.5, COL.metal, [.5, .75, 0], [0, 0, 0], .6); return null; }, pose: pistol(true) },
    '3419': { cam: FLOOR_CAM, pose: u => { const P = V(0, lerp(.16, .2, u), 0), S = P.clone().add(V(-.02, .55, 0));
      return { P, S, F: V(1, 0, 0), hand: both(-.02, .05, .26), elbowPole: V(-1, 0, 0), ankle: both(.86, P.y + .02, .09), toe: both(.97, P.y + .12, .09), kneePole: V(0, 1, 0), headPitch: 0 }; } },
    '0499': tweak('3381', p => p, { setup: sc => { for (const s of [-1, 1]) box(sc, .06, .8, .06, COL.frame, [.32, .4, s * .6]); cyl(sc, .02, 1.3, COL.metal, [.32, .76, 0], [Math.PI / 2, 0, 0], .6); return null; } }),
    '1246': { dur: 3, cam: FLOOR_CAM, pose: u => ({ P: V(.2, .14, 0), S: V(-.33, lerp(.22, .25, u), 0), F: V(0, 1, 0), hand: both(-.86, lerp(.34, .38, u), .14), elbowPole: V(0, 1, 0), ankle: both(1.04, lerp(.3, .33, u), .07), toe: both(1.17, .4, .07), kneePole: V(0, 1, 0), headPitch: -.3 }) },
    '1061': tweak('1060', (p) => ({ ...p, ankle: { ...p.ankle, R: p.P.clone().add(V(.78, .22, -.16)) }, toe: { ...p.toe, R: p.P.clone().add(V(.88, .36, -.17)) }, kneePole: { L: V(.2, 1, .1), R: V(0, 1, 0) } })),
    '0703': tweak('0715', (p, u) => ({ ...p, ankle: { ...p.ankle, L: V(-.93, lerp(.2, .62, u), 0) }, toe: { ...p.toe, L: V(-.93, lerp(.17, .6, u), .17) }, hand: { ...p.hand, L: p.S.clone().add(V(-.05, .75, 0)) }, elbowPole: { ...p.elbowPole, L: V(0, 0, -1) } })),
    '0534': like('1760', { setup: kbAt(null) }),
    '0540': { setup: kbAt('L'), pose: u => { const P = V(0, lerp(.9, .97, ss(u * 1.4)), 0); return stand(P, 2, { hand: { L: V(lerp(.12, 0, u), lerp(1.45, 2.06, u), lerp(.2, .2, u)), R: P.clone().add(V(.04, .1, -.23)) }, elbowPole: { L: V(.3, -1, .6), R: V(-1, -.2, -1) }, kneePole: both(1, 0, .2) }); } },
    '0541': like('4837', { setup: sc => { box(sc, 1.2, .1, .32, COL.pad, [.05, .4, -.12]); for (const x of [-.4, .5]) box(sc, .06, .36, .22, COL.frame, [x, .18, -.12]); return kbAt('L')(sc); } }),
    '4057': { dur: 4, cam: { t: [0, .5, 0], d: 4.4, az: 30, el: 16 }, setup: kbAt('R'),
      pose: u => { const P = V(.2, .14, 0), a = lerp(0, 55, ss(u)) * D, S = P.clone().add(V(-Math.cos(a) * .52, Math.sin(a) * .5, Math.sin(a) * .16)), sh = S.clone().add(V(0, 0, -.19));
        return { P, S, F: V(Math.sin(a), Math.cos(a), -.2), hand: { R: sh.clone().add(V(.02, .6, 0)), L: V(lerp(-.35, -.05, u), .05, .45) }, elbowPole: { R: V(0, 0, -1), L: V(-1, 1, 0) },
          ankle: { L: V(.95, .1, .14), R: V(.55, .08, -.15) }, toe: { L: V(1.0, .25, .14), R: V(.72, .02, -.17) }, kneePole: { L: V(0, 1, 0), R: V(.2, 1, 0) }, headPitch: -.2 }; } },
    '3322': tweak('0032', p => ({ ...p, hand: both(p.hand.L.x - .02, p.hand.L.y + .05, .07), ankle: both(0, .08, .2), toe: both(.16, .02, .25), kneePole: both(1, 0, .4) }), { setup: kbAt(null) }),
    '3732': { dur: 3, setup: oneDb(V(0, 1, 0), V(0, -.04, 0)), pose: u => { const P = V(lerp(0, -.08, u), lerp(.95, .55, ss(u)), lerp(0, -.05, u)), S = lean(P, lerp(4, 18, u));
      return stand(P, lerp(4, 18, u), { ...WIDE, ankle: { L: V(.05, .08, .13), R: V(lerp(0, -.45, ss(u * 1.5)), lerp(.08, .14, u), lerp(-.13, .22, ss(u * 1.5))) }, toe: { L: V(.22, .02, .15), R: V(lerp(.15, -.3, ss(u * 1.5)), .02, lerp(-.15, .24, ss(u * 1.5))) },
        hand: both(S.x + .2, S.y - .22, .05), elbowPole: both(0, -1, .3), kneePole: { L: V(1, 0, 0), R: V(.3, -1, 0) } }); } },
    '0554': { dur: 3.2, cam: { t: [0, 1.0, 0], d: 5, az: 60 }, setup: kbAt('L'),
      pose: u => { const P = V(lerp(0, -.12, u), lerp(.95, .88, u), lerp(0, .12, u)), t = lerp(3, 60, ss(u)) * D, ax = V(Math.sin(t) * .55, Math.cos(t), -Math.sin(t) * .75).normalize(), S = P.clone().addScaledVector(ax, L.torso);
        return { P, S, F: V(1, 0, .35), ...WIDE, ankle: both(0, .08, .22), toe: { L: V(.15, .02, .3), R: V(.14, .02, -.38) }, hand: { L: V(S.x, S.y + .62, S.z + .12), R: V(lerp(.05, .2, u), lerp(.88, .18, ss(u)), lerp(-.25, -.24, u)) }, elbowPole: { L: V(0, 0, 1), R: V(-1, 0, 0) }, kneePole: both(1, 0, .3), headPitch: .4 * u }; } },
    '1568': tweak('0549', (p, u) => ({ ...p, hand: { L: p.hand.L.clone().setZ(.02), R: p.S.clone().add(V(-.1, -.4, -.45)) } }), { setup: kbAt('L') }),
    '10182': like('1160', { setup: sc => { const d = dumbbell(sc); d.userData.place(V(.1, .08, .42), V(1, 0, 0)); return null; } }),
    '1053': { dur: 3, cam: { t: [0, .6, 0], d: 4.4 }, pose: u => { const P = V(lerp(-.08, .1, u), lerp(.55, .5, u), 0);
      return { P, S: lean(P, -4), F: fwd(-4), hand: both(.42, .58, .12), elbowPole: both(-.3, -1, .4), ankle: { L: V(.45, .08, .12), R: V(-.45, .08, -.12) }, toe: { L: V(.62, .02, .14), R: V(-.6, .03, -.12) }, kneePole: { L: V(1, 0, 0), R: V(0, -1, 0) } }; } },
    '1241': { dur: 4.4, still: .25, cam: { t: [0, .5, 0], d: 4.4, az: 35, el: 14 }, pose: (u, p) => { const e1 = Math.max(0, Math.sin(2 * Math.PI * p)), e2 = Math.max(0, -Math.sin(2 * Math.PI * p)), q = quad();
      return { ...q, hand: { L: mix(V(.3, .05, .2), V(.95, .64, .16), e1), R: mix(V(.3, .05, -.2), V(.95, .64, -.16), e2) }, ankle: { L: mix(V(-.68, .09, .12), V(-1.2, .58, .12), e2), R: mix(V(-.68, .09, -.12), V(-1.2, .58, -.12), e1) },
        toe: { L: mix(V(-.82, .03, .12), V(-1.34, .52, .12), e2), R: mix(V(-.82, .03, -.12), V(-1.34, .52, -.12), e1) } }; } },
    '4553': { dur: 3.2, cam: FLOOR_CAM, pose: u => { const P = V(lerp(.05, .12, u), lerp(.2, .5, ss(u)), 0), a = lerp(70, 20, u) * D, S = P.clone().add(V(-Math.cos(a) * .55, Math.sin(a) * .55, lerp(0, .1, u)));
      return { P, S, F: V(.3, 1, 0), hand: { R: V(-.4, .05, -.3), L: mix(V(.2, .3, .35), V(-.9, .7, .05), ss(u)) }, elbowPole: { R: V(-1, 0, 0), L: V(0, 1, 0) }, ankle: both(.6, .08, .16), toe: both(.75, .02, .18), kneePole: both(.2, 1, .1), headPitch: -.2 }; } },
    '3743': tweak('2290', (p) => ({ ...p, hand: both(p.P.x + .04, p.P.y + .1, .23), elbowPole: both(-1, -.2, 1) }), { setup: sc => { box(sc, .42, .05, .4, '#a3845f', [-.75, .45, -.1]); box(sc, .05, .5, .4, '#8a6d4c', [-.95, .7, -.1]); for (const x of [-.93, -.57]) for (const z of [-.28, .08]) box(sc, .04, .43, .04, '#8a6d4c', [x, .215, z]); return null; } }),
    '0815': { cam: FLOOR_CAM, pose: u => { const S = V(lerp(-.18, -.16, u), lerp(.66, .54, u), 0), P = S.clone().add(V(.05, -.5, 0));
      return { P, S, F: V(1, -.1, 0), hand: both(-.32, .05, .2), elbowPole: both(-1, 0, .1), ankle: both(.55, .08, .13), toe: both(.7, .02, .15), kneePole: both(.2, 1, .1) }; } },
    '0726': { cam: FLOOR_CAM, pose: u => { const S = V(-.38, .14, 0), a = lerp(0, 34, u) * D, P = S.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso));
      return supine({ P, S, ankle: { L: V(.55, .08, .14), R: P.clone().add(V(.82, .2 + .05 * u, -.14)) }, toe: { L: V(.71, .02, .15), R: P.clone().add(V(.93, .32, -.15)) }, kneePole: { L: V(.2, 1, .1), R: V(0, 1, 0) }, hand: both(-.08, .05, .32) }); } },
    '2982': { dur: 3.6, still: .25, cam: FLOOR_CAM, setup: sc => dbs(sc, V(0, 0, 1)), pose: (u, p) => { const e1 = Math.max(0, Math.sin(2 * Math.PI * p)), e2 = Math.max(0, -Math.sin(2 * Math.PI * p));
      const h = e => V(-.3, lerp(.32, .72, e), 0);
      return supine({ hand: { L: h(e1).setZ(lerp(.36, .2, e1)), R: h(e2).setZ(-lerp(.36, .2, e2)) }, elbowPole: both(0, -1, 1) }); } },
    '2960': like('0781', { setup: sc => dbs(sc), pose: u => { const p = EX['0781'].pose(u); return { ...p, hand: hang(p.P), elbowPole: both(-1, 0, 0) }; } }),
    '4742': tweak('1060', p => p, { setup: sc => { box(sc, .4, .42, 1.2, COL.pad, [-.62, .21, 0]); return oneDb(V(0, 0, 1))(sc); } }),
    // bantlar
    '1004': like('1197', { setup: sc => { const r = rod(sc, .02, BAND); return (u, J) => r.userData.place(J.L.knee.clone().add(V(0, .05, 0)), J.R.knee.clone().add(V(0, .05, 0))); } }),
    '0915': tweak('0662', p => p, { setup: sc => { const r = [rod(sc, .011, BAND), rod(sc, .011, BAND), rod(sc, .011, BAND)]; return (u, J) => { const a = J.L.sh.clone().add(V(0, .1, 0)), b = J.R.sh.clone().add(V(0, .1, 0)); r[0].userData.place(J.L.hand, a); r[1].userData.place(a, b); r[2].userData.place(b, J.R.hand); }; } }),
    '3896': { cam: FLOOR_CAM, setup: bandTo((J, k) => J[k].ankle.clone().add(V(.14, .06, 0))), pose: u => { const P = V(0, .13, 0), deg = lerp(8, -10, u), S = lean(P, deg);
      return { P, S, F: fwd(deg), ankle: both(.86, .1, .12), toe: both(.95, .22, .12), kneePole: V(0, 1, 0), hand: both(lerp(.58, .12, u), lerp(.42, .55, u), lerp(.12, .18, u)), elbowPole: both(-1, 0, .3) }; } },
    '0997': tweak('0426', p => p, { setup: bandTo(underFoot) }),
    '4063': tweak('0031', p => p, { setup: bandTo(underFoot) }),
    '4618': tweak('0085', p => ({ ...p, hand: both(p.hand.L.x, p.hand.L.y, .16) }), { setup: bandTo(underFoot) }),
    '0909': tweak('0781', p => ({ ...p, hand: both(p.S.x + .12, p.S.y - .02, .2), elbowPole: both(.5, -1, .5) }), { setup: bandTo((J) => J.L.ankle.clone().add(V(.05, -.06, 0))) }),
    '0905': { cam: { t: [0, .95, 0], d: 4.6, az: 8 }, setup: sc => { box(sc, .1, 2.4, .9, '#d9d4c8', [.75, 1.2, 0]); return bandTo(() => V(.7, 2.1, 0))(sc); },
      pose: u => { const P = V(0, .53, 0), deg = lerp(10, 18, u), S = lean(P, deg);
        return { P, S, F: fwd(deg), hand: both(lerp(.3, .18, u), lerp(1.75, 1.2, u), lerp(.3, .26, u)), elbowPole: both(-.3, -1, .8), ankle: both(-.42, .08, .13), toe: both(-.57, .03, .14), kneePole: V(0, -1, 0) }; } },
    '1503': { cam: { t: [0, 1.1, 0], d: 4.8, az: 55 }, setup: sc => { const r = rod(sc, .011, BAND); return (u, J) => r.userData.place(J.L.hand, J.R.hand); },
      pose: u => stand(V(0, .96, 0), 2, { hand: both(lerp(.55, .2, u), 1.4, lerp(.16, .7, u)), elbowPole: both(-1, -.2, 0) }) },
    '4143': { setup: bandTo((J) => J.L.ankle.clone().add(V(.05, -.06, 0))), pose: u => { const P = V(-.1, .86, 0), deg = 55, S = lean(P, deg), sh = S.clone().addScaledVector(V(Math.sin(deg * D), Math.cos(deg * D), 0), -.05), E = sh.clone().add(V(-.26, -.15, 0)), a = lerp(0, 100, u) * D;
      return stand(P, deg, { ankle: { L: V(.3, .08, .12), R: V(-.3, .08, -.12) }, toe: { L: V(.47, .02, .13), R: V(-.13, .02, -.13) }, hand: both(E.x - Math.sin(a) * .28, E.y - Math.cos(a) * .28, .2), elbowPole: both(0, 1, 0), kneePole: both(1, 0, .1), headPitch: .5 }); } },
    // şınav ve barfiks çeşitleri
    '0659': { cam: { t: [.1, .95, 0], d: 4.8, az: 4 }, setup: wall(.8), pose: u => { const A = V(-.25, .1, 0), a = lerp(68, 58, u) * D, dir = V(Math.cos(a), Math.sin(a), 0), P = A.clone().addScaledVector(dir, .9), S = P.clone().addScaledVector(dir, .55);
      return { P, S, F: V(1, -.3, 0), hand: both(.72, 1.32, .25), elbowPole: both(-.4, -.6, 1), ankle: both(A.x, A.y, .12), toe: both(A.x + .12, .02, .12), kneePole: V(1, 0, 0), headPitch: 0 }; } },
    '3211': { cam: { t: [-.1, .4, 0], d: 4.2, az: 30, el: 14 }, pose: u => { const K = V(-.36, .08, 0), a = lerp(28, 9, u) * D, dir = V(Math.cos(a), Math.sin(a), 0), P = K.clone().addScaledVector(dir, .47), S = P.clone().addScaledVector(dir, .55);
      return { P, S, F: V(0, -1, 0), hand: both(S.x - .03, .05, .26), elbowPole: both(-.6, .4, 1), ankle: both(-.72, .3, .12), toe: both(-.8, .4, .12), kneePole: V(0, -1, 0), headPitch: .3 }; } },
    '3294': { cam: { t: [-.1, .45, 0], d: 4.4, az: 20, el: 18 }, pose: u => { const b = plankBody(V(-.82, .12, 0), lerp(20, 8, u), () => ({})), sh = V(0, 0, .2 * u);
      return { ...b, P: b.P.clone().add(sh.clone().multiplyScalar(.5)), S: b.S.clone().add(sh), hand: both(.5, .05, .58), elbowPole: { L: V(-.4, .5, 1), R: V(0, 1, 0) } }; } },
    '0970': { cam: { t: [0, 1.4, 0], d: 5 }, setup: sc => { pullBar(sc); const r = [rod(sc, .011, BAND), rod(sc, .011, BAND)]; return (u, J) => { const f = avg(J.L.ankle, J.R.ankle); r[0].userData.place(V(.14, 2.33, .06), f.clone().add(V(.04, -.02, .05))); r[1].userData.place(V(.14, 2.33, -.06), f.clone().add(V(.04, -.02, -.05))); }; }, pose: pullPose(.4) },
    '3293': { cam: { t: [0, 1.45, 0], d: 5, az: 20 }, setup: sc => { pullBar(sc); return null; }, pose: u => { const p = pullPose(.62, 1)(u); return { ...p, elbowPole: { L: V(0, -1, 1), R: V(0, 0, -1) } }; } },
    '0677': { cam: { t: [0, 1.2, 0], d: 5 }, setup: sc => { box(sc, 1.2, .06, .1, COL.frame, [0, 2.6, 0]); const st = [rod(sc, .008, '#c9a76a'), rod(sc, .008, '#c9a76a')], rg = [0, 1].map(() => { const t = new THREE.Mesh(new THREE.TorusGeometry(.075, .015, 8, 24), mat('#8a6d4c', .5)); sc.add(t); return t; });
      return (u, J) => { [J.L.hand, J.R.hand].forEach((h, i) => { st[i].userData.place(V(h.x, 2.6, h.z), h.clone().add(V(0, .08, 0))); rg[i].position.copy(h); rg[i].rotation.set(0, Math.PI / 2, 0); }); }; }, pose: dipPose(4, 14) },
    '3288': { cam: { t: [0, 1.15, 0], d: 5 }, setup: sc => { cyl(sc, .025, 1.2, COL.metal, [-.14, 1.22, 0], [Math.PI / 2, 0, 0], .6); for (const s of [-1, 1]) box(sc, .06, 1.22, .06, COL.frame, [-.14, .61, s * .55]); return null; },
      pose: u => { const S = mix(V(.02, 1.78, 0), V(.2, 1.4, 0), u), deg = lerp(5, 30, u), P = S.clone().sub(V(Math.sin(deg * D), Math.cos(deg * D), 0).multiplyScalar(L.torso));
        return { P, S, F: fwd(deg), hand: both(-.14, 1.24, .22), elbowPole: both(-1, .4, .2), ankle: both(P.x + .25, P.y - .72, .08), toe: both(P.x + .4, P.y - .74, .09), kneePole: both(1, 0, .1), headPitch: .2 }; } },
    '2984': { setup: sc => { box(sc, .45, .45, .45, COL.pad, [-.42, .225, 0]); return null; }, pose: pistol(false) },
    '1759': { pose: pistol(false) },
    '2475': { cam: FLOOR_CAM, pose: u => { const S = V(-.38, .14, 0), a = lerp(0, 32, u) * D, P = S.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso));
      return supine({ P, S, ankle: { L: V(.55, .08, .14), R: P.clone().add(V(.25, .45, -.14)) }, toe: { L: V(.71, .02, .15), R: P.clone().add(V(.4, .48, -.15)) }, kneePole: { L: V(.2, 1, .1), R: V(-.2, 1, 0) }, hand: both(-.08, .05, .32) }); } },
    '2072': tweak('1060', p => ({ ...p, hand: both(-.55, .44, .42), elbowPole: both(0, 1, .5) }), { setup: sc => { box(sc, .4, .42, 1.2, COL.pad, [-.62, .21, 0]); return null; } }),
    '2071': tweak('1060', p => ({ ...p, hand: both(-.55, .44, .42), elbowPole: both(0, 1, .5), ankle: { ...p.ankle, R: p.P.clone().add(V(.78, .22, -.16)) }, toe: { ...p.toe, R: p.P.clone().add(V(.88, .36, -.17)) }, kneePole: { L: V(.2, 1, .1), R: V(0, 1, 0) } }), { setup: sc => { box(sc, .4, .42, 1.2, COL.pad, [-.62, .21, 0]); return null; } }),
    '7746': { dur: 3, cam: { t: [0, .55, 0], d: 4.4 }, setup: sc => { box(sc, .25, .08, .6, COL.pad, [-.62, .26, 0]); box(sc, .5, .06, .7, COL.pad, [-.3, .03, 0]); return null; },
      pose: u => { const K = V(0, .1, 0), a = lerp(0, 62, ss(u)) * D, dir = V(Math.sin(a), Math.cos(a), 0), P = K.clone().addScaledVector(dir, .47), S = P.clone().addScaledVector(dir, L.torso);
        return { P, S, F: V(Math.cos(a), -Math.sin(a), 0), hand: both(S.x + .12 + .3 * u, S.y - .25 - .1 * u, .15), elbowPole: both(0, -1, .3), ankle: both(-.45, .1, .12), toe: both(-.58, .03, .12), kneePole: V(0, -1, 0), headPitch: .3 * u }; } },
    '2831': { cam: { t: [0, .55, 0], d: 4.4, az: 30, el: 12 }, setup: sc => { box(sc, .4, .45, 1.0, COL.pad, [-.75, .225, 0]); return null; },
      pose: u => { const P = mix(V(-.18, 1.02, 0), V(-.08, .92, 0), u), dir = V(lerp(.5, .3, u), lerp(-.86, -.95, u), 0).normalize(), S = P.clone().addScaledVector(dir, L.torso);
        return { P, S, F: V(-.5, -1, 0), hand: both(.32, .05, .24), elbowPole: both(-.4, .6, .8), ankle: both(-.72, .5, .12), toe: both(-.62, .46, .12), kneePole: V(1, 0, 0), headPitch: .4 }; } },
    '5234': { dur: 4.4, cam: { t: [-.2, .85, 0], d: 5.2, az: 30 }, setup: wall(-1.2),
      pose: u => { const e = ss(u), A = mix(V(-.82, .12, 0), V(-1.08, 1.45, 0), e), H = mix(V(.5, .05, 0), V(-.45, .05, 0), e), a = Math.atan2(.62 - A.y + .0, H.x - A.x), dir = V(Math.cos(a), Math.sin(a), 0);
        const S = H.clone().add(V(0, mix(V(.6, 0, 0), V(.62, 0, 0), e).x, 0)), P = S.clone().sub(S.clone().sub(A).normalize().multiplyScalar(L.torso));
        return { P, S, F: V(lerp(0, -1, e), lerp(-1, 0, e), 0), hand: both(H.x, H.y, .22), elbowPole: both(-1, .3, .5), ankle: both(A.x, A.y, .12), toe: both(A.x + lerp(.04, -.06, e), A.y + lerp(-.11, .12, e), .12), kneePole: V(0, -1, 0), headPitch: .4 }; } },
    '3302': { dur: 3, cam: { t: [0, 1.0, 0], d: 5.4 }, pose: u => { const sw = .03 * Math.sin(Math.PI * u), S = V(sw, .66, 0), P = V(sw * 2, 1.22, 0);
      return { P, S, F: V(1, 0, 0), hand: both(0, .05, .2), elbowPole: V(-1, 0, 0), ankle: both(sw * 3, 2.08, .07), toe: both(sw * 3 + .12, 2.16, .07), kneePole: V(1, 0, 0), headPitch: .4 }; } },
    '0471': { cam: { t: [0, 1.0, 0], d: 5.4 }, setup: wall(-.35), pose: u => { const S = V(.02, lerp(.66, .34, u), 0), P = S.clone().add(V(-.12, .55, 0));
      return { P, S, F: V(1, 0, 0), hand: both(.05, .05, .27), elbowPole: both(-.3, 0, 1), ankle: both(-.25, P.y + .84, .07), toe: both(-.27, P.y + .97, .07), kneePole: V(1, 0, 0), headPitch: .5 }; } },
    // —— salonun en yaygınları ——
    '0030': { cam: LYING_CAM, setup: sc => { bench(sc, { x: -.05, len: 1.25, h: .44 }); rack(sc, -.62, 1.15, .55); return bb()(sc); }, pose: u => benchBody({ hand: both(lerp(-.2, -.08, u), lerp(1.12, .76, u), .2), elbowPole: both(.6, -1, .3) }) },
    '0033': { cam: LYING_CAM, setup: sc => { decline(sc); return bb()(sc); }, pose: u => declineBody(S => ({ hand: both(lerp(S.x + .05, S.x + .12, u), lerp(S.y + .56, S.y + .17, u), .4), elbowPole: both(0, -1, 1) })) },
    '0041': { setup: bb(), pose: u => { const S = lean(V(0, .96, 0), 2); return stand(V(0, .96, 0), 2, { hand: both(...armArc(S, lerp(12, 92, u), .22).toArray().slice(0, 2), .22), elbowPole: both(-1, -.3, 0) }); } },
    '0080': like('0031'),
    '0054': { dur: 3.2, setup: bb(), pose: u => lungePose(u, 'L', P => { const S = lean(P, 4); return { hand: both(S.x - .08, S.y - .02, .42), elbowPole: both(-.6, -1, .4) }; }) },
    '3017': { setup: bb(), pose: u => { const P = V(-.2, .8, 0), S = lean(P, 82); return stand(P, 82, { ...WIDE, hand: both(lerp(S.x - .02, S.x - .14, ss(u)), lerp(.25, S.y - .2, ss(u)), .26), elbowPole: both(-1, .4, .4), kneePole: both(1, 0, .3), headPitch: .6 }); } },
    '0091': { setup: sc => { seatBox(sc); backPad(sc, -.22, 1.0, 0); return bb()(sc); }, pose: u => seated(0, { hand: both(lerp(.15, .01, u), lerp(1.06, 1.65, u), .28), elbowPole: both(.5, -1, .6), headPitch: lerp(.3, 0, u) }) },
    '0076': { setup: bb(), pose: u => { const P = V(-.12, .86, 0), S = lean(P, 55); return stand(P, 55, { hand: both(lerp(S.x - .02, S.x - .05, u), lerp(S.y - .58, S.y - .24, u), .42), elbowPole: both(-.4, .3, 1), kneePole: both(1, 0, .1), headPitch: .5 }); } },
    '0038': { setup: bb(), pose: u => stand(V(0, .96, 0), 2, { hand: both(lerp(.1, .06, u), lerp(.86, 1.24, u), .2), elbowPole: both(-1, -.2, 0) }) },
    '0310': { setup: sc => dbs(sc, V(0, 0, 1)), pose: u => { const S = lean(V(0, .96, 0), 2); return stand(V(0, .96, 0), 2, { hand: both(...armArc(S, lerp(12, 92, u), .24).toArray().slice(0, 2), .24), elbowPole: both(-1, -.3, 0) }); } },
    '0375': { cam: LYING_CAM, setup: sc => { bench(sc, { x: -.05, len: 1.25, h: .44 }); return oneDb(V(0, 1, 0).normalize())(sc); }, pose: u => { const a = lerp(5, 105, u) * D, sh = V(-.2, .6, 0), h = sh.clone().add(V(-Math.sin(a) * .56, Math.cos(a) * .56, 0));
      return benchBody({ hand: both(h.x, h.y, .06), elbowPole: both(.2, -.5, 1) }); } },
    '0333': { setup: sc => dbs(sc, V(1, 0, 0)), pose: u => { const P = V(-.1, .86, 0), deg = 62, S = lean(P, deg), sh = S.clone().addScaledVector(V(Math.sin(deg * D), Math.cos(deg * D), 0), -.05), E = sh.clone().add(V(-.27, -.13, 0)), a = lerp(0, 105, u) * D;
      return stand(P, deg, { hand: both(E.x - Math.sin(a) * .28, E.y - Math.cos(a) * .28 + Math.sin(a) * .06, .2), elbowPole: both(0, 1, 0), kneePole: both(1, 0, .1), headPitch: .5 }); } },
    '0319': { cam: LYING_CAM, setup: sc => { incline(sc, 30); return dbs(sc, V(1, 0, 0)); }, pose: u => inclineBody(30, S => ({ hand: both(S.x + .1, lerp(S.y + .52, S.y + .12, u), lerp(.14, .72, u)), elbowPole: both(0, -1, .6) })) },
    '0301': { cam: LYING_CAM, setup: sc => { decline(sc); return dbs(sc, V(0, 0, 1)); }, pose: u => declineBody(S => ({ hand: both(lerp(S.x + .05, S.x + .1, u), lerp(S.y + .56, S.y + .2, u), lerp(.24, .4, u)), elbowPole: both(0, -1, 1) })) },
    '0383': { setup: sc => dbs(sc, V(1, 0, 0)), pose: u => { const P = V(-.14, .84, 0), S = lean(P, 75); return stand(P, 75, { hand: both(S.x - .02, lerp(S.y - .6, S.y - .12, u), lerp(.15, .76, u)), elbowPole: both(-.2, 1, .3), kneePole: both(1, 0, .1), headPitch: .6 }); } },
    '0432': like('1459'),
    '0417': { dur: 2, setup: sc => dbs(sc, V(1, 0, 0)), pose: u => { const P = V(-.02, lerp(.96, 1.08, u), 0); return stand(P, 2, { hand: hang(P), ankle: both(.02, lerp(.09, .21, u), .13), toe: both(.18, .02, .15), elbowPole: both(-1, 0, 0) }); } },
    '0407': { setup: oneDbAt('L'), pose: u => { const P = V(0, .96, 0), b = lerp(-6, 24, u) * D, ax = V(0, Math.cos(b), Math.sin(b)), S = P.clone().addScaledVector(ax, L.torso);
      return { P, S, F: V(1, 0, 0), ...FEET(), kneePole: V(1, 0, 0), hand: { L: S.clone().add(V(.02, -.62, .2)), R: S.clone().add(V(-.05, .2, -.15)) }, elbowPole: { L: V(-1, 0, 0), R: V(0, 1, -1) } }; } },
    '0439': like('0313', { setup: sc => { const d = pair(sc); return (u, J) => { const ax = u < .5 ? V(0, 0, 1) : V(1, 0, 0); d[0].userData.place(J.L.hand, ax); d[1].userData.place(J.R.hand, ax); }; } }),
    '0327': { cam: { t: [0, .75, 0], d: 4.4, az: 40 }, setup: sc => { const pad = box(sc, .9, .09, .32, COL.pad, [.02, .78, 0]); pad.rotation.z = 35 * D; box(sc, .4, .08, .32, COL.pad, [-.4, .46, 0]); box(sc, .08, .5, .2, COL.frame, [-.2, .25, 0]); return dbs(sc, V(1, 0, 0)); },
      pose: u => { const P = V(-.3, .6, 0), S = P.clone().add(V(Math.cos(35 * D), Math.sin(35 * D), 0).multiplyScalar(L.torso));
        return { P, S, F: V(Math.sin(35 * D), -Math.cos(35 * D), 0), hand: both(lerp(S.x + .08, S.x - .16, u), lerp(S.y - .6, S.y - .3, u), .22), elbowPole: both(-1, .3, .2), ankle: both(-.62, .08, .14), toe: both(-.47, .02, .16), kneePole: V(1, 0, 0), headPitch: .3 }; } },
    '0194': { cam: { t: [0, 1.2, 0], d: 5 }, setup: sc => { box(sc, .09, 2.3, .26, '#8a95a3', [-.75, 1.15, 0]); const c = cable(sc), r1 = rod(sc, .012, COL.cable), r2 = rod(sc, .012, COL.cable);
      return (u, J) => { const C = mid(J).add(V(-.1, 0, 0)); c.userData.place(V(-.7, 1.9, 0), C); r1.userData.place(C, J.L.hand); r2.userData.place(C, J.R.hand); }; },
      pose: u => { const P = V(0, .93, 0), S = lean(P, 22); return stand(P, 22, { ankle: { L: V(.3, .08, .12), R: V(-.25, .08, -.12) }, toe: { L: V(.47, .02, .13), R: V(-.08, .02, -.13) }, hand: both(lerp(S.x - .04, S.x + .5, u), lerp(S.y + .18, S.y + .36, u), .06), elbowPole: both(.4, 1, .2), kneePole: both(1, 0, 0) }); } },
    '1206': like('1459', { setup: sc => { box(sc, .09, 2.3, .26, '#8a95a3', [-1.05, 1.15, 0]); const c = cable(sc); return (u, J) => c.userData.place(V(-1.0, .15, 0), mid(J)); },
      pose: u => { const p = EX['1459'].pose(u); return { ...p, ...WIDE, hand: both(p.hand.L.x - .1, p.hand.L.y + .05, .04) }; } }),
    '0238': { setup: sc => { station(sc, .7, 2.05); const h = rod(sc, .016, COL.metal, .6), c = cable(sc); return (u, J) => { held(h, J); c.userData.place(V(.7, 2.05, 0), mid(J)); }; },
      pose: u => { const P = V(0, .93, 0), S = lean(P, 18); return stand(P, 18, { hand: both(...armArc(S, lerp(150, 25, u), .2).toArray().slice(0, 2), .2), elbowPole: both(-1, .2, 0), kneePole: both(1, 0, .1) }); } },
    '1204': like('2330', { setup: sc => { box(sc, .42, .08, .42, COL.pad, [0, .45, 0]); cyl(sc, .07, .42, COL.pad, [.32, .72, 0], [Math.PI / 2, 0, 0]); box(sc, .15, 2.6, .5, COL.frame, [-.4, 1.3, 0]); const c = cable(sc); return (u, J) => c.userData.place(V(.08, 2.55, .1), J.L.hand); },
      pose: u => { const p = EX['2330'].pose(u); return { ...p, hand: { L: V(lerp(.1, .12, u), lerp(2.05, 1.4, u), lerp(.2, .3, u)), R: V(.3, .76, -.22) } }; } }),
    '0860': { cam: { t: [.1, .95, 0], d: 4.8, az: 30 }, setup: sc => { station(sc, .75, .15); const c = cable(sc); return (u, J) => c.userData.place(V(.75, .15, .1), J.L.hand); },
      pose: u => { const P = V(-.05, .86, 0), deg = 55, S = lean(P, deg), sh = S.clone().addScaledVector(V(Math.sin(deg * D), Math.cos(deg * D), 0), -.05), E = sh.clone().add(V(-.27, -.13, .02)), a = lerp(0, 105, u) * D;
        return stand(P, deg, { ankle: { L: V(.15, .08, .12), R: V(-.2, .08, -.12) }, toe: { L: V(.32, .02, .13), R: V(-.03, .02, -.13) }, hand: { L: V(E.x - Math.sin(a) * .28, E.y - Math.cos(a) * .28 + Math.sin(a) * .06, .21), R: V(.38, .5, -.14) }, elbowPole: { L: V(0, 1, 0), R: V(-1, 0, -.3) }, kneePole: both(1, 0, .1), headPitch: .5 }); } },
    '0188': { cam: { t: [.1, 1.2, 0], d: 5.2, az: 55 },
      setup: sc => { for (const s of [-1, 1]) { box(sc, .09, 2.3, .26, '#8a95a3', [.05, 1.15, s * 1.0]); cyl(sc, .05, .06, COL.dark, [.05, 1.35, s * .92], [0, 0, Math.PI / 2]); }
        const c = [cable(sc), cable(sc)]; return (u, J) => { c[0].userData.place(V(.05, 1.35, .92), J.L.hand); c[1].userData.place(V(.05, 1.35, -.92), J.R.hand); }; },
      pose: u => stand(V(0, .95, 0), 10, { ankle: { L: V(.15, .08, .13), R: V(-.15, .08, -.13) }, toe: { L: V(.32, .02, .15), R: V(.02, .02, -.15) }, hand: both(lerp(.12, .52, u), 1.32, lerp(.75, .07, u)), elbowPole: both(-.3, -.5, 1) }) },
    '0861': like('1323', { setup: sc => { box(sc, 1.1, .36, .34, COL.pad, [-.05, .18, 0]); const plate = box(sc, .06, .3, .5, COL.dark, [.84, .26, 0]); plate.rotation.z = -.35; box(sc, .18, .7, .5, COL.frame, [1.12, .35, 0]);
      const c = cable(sc), h = rod(sc, .016, COL.metal, .6); return (u, J) => { held(h, J); c.userData.place(V(1.05, .42, 0), mid(J)); }; },
      pose: u => { const p = EX['1323'].pose(u); return { ...p, hand: both(p.hand.L.x, p.hand.L.y, .07) }; } }),
    '0577': { setup: sc => { benchSeat(sc); backPad(sc); box(sc, .12, 1.9, .5, COL.frame, [-.35, .95, 0]); const r = [rod(sc, .03, COL.dark), rod(sc, .03, COL.dark)]; return (u, J) => { r[0].userData.place(J.L.hand.clone().add(V(0, -.1, 0)), J.L.hand.clone().add(V(0, .1, 0))); r[1].userData.place(J.R.hand.clone().add(V(0, -.1, 0)), J.R.hand.clone().add(V(0, .1, 0))); }; },
      pose: u => { const p = seated(-4); return { ...p, hand: both(lerp(p.S.x + .08, p.S.x + .52, u), p.S.y - .16, lerp(.3, .24, u)), elbowPole: both(-.3, -1, .6) }; } },
    '0603': { setup: sc => { benchSeat(sc); backPad(sc); box(sc, .12, 2.1, .5, COL.frame, [-.35, 1.05, 0]); return null; },
      pose: u => seated(-3, { hand: both(lerp(.06, .0, u), lerp(1.08, 1.66, u), lerp(.3, .24, u)), elbowPole: both(-.2, -1, 1) }) },
    '0597': { cam: { t: [.15, .65, 0], d: 4.2, az: 70 }, setup: sc => { benchSeat(sc); backPad(sc); return null; },
      pose: u => seated(-6, { ankle: both(.4, .1, lerp(.12, .3, u)), toe: both(.56, .04, lerp(.14, .34, u)), kneePole: both(.6, 1, lerp(.1, 1, u)), hand: both(.05, .5, .28), elbowPole: both(0, -1, .5) }) },
    '0598': { cam: { t: [.15, .65, 0], d: 4.2, az: 70 }, setup: sc => { benchSeat(sc); backPad(sc); return null; },
      pose: u => seated(-6, { ankle: both(.4, .1, lerp(.3, .12, u)), toe: both(.56, .04, lerp(.34, .14, u)), kneePole: both(.6, 1, lerp(1, .1, u)), hand: both(.05, .5, .28), elbowPole: both(0, -1, .5) }) },
    '0770': like('0043', { setup: sc => { for (const s of [-1, 1]) box(sc, .05, 2.2, .05, COL.frame, [-.08, 1.1, s * .75]); const b = barbell(sc); return (u, J) => heldBar(b, J); } }),
    '0743': { cam: { t: [0, .9, 0], d: 4.8, az: 25 }, setup: sc => { const pad = box(sc, .09, 1.1, .4, COL.pad, [0, 0, 0]); const plat = box(sc, .5, .06, .6, COL.dark, [.25, .05, 0]); plat.rotation.z = .25;
      return (u, J) => { pad.position.copy(avg(J.P, J.S).add(V(-.18, 0, 0))); pad.rotation.z = Math.atan2(J.S.x - J.P.x, J.S.y - J.P.y) * -1; }; },
      pose: u => { const P = mix(V(-.08, .95, 0), V(-.38, .55, 0), ss(u)), deg = lerp(-12, 8, u), S = lean(P, deg);
        return stand(P, deg, { ...WIDE, ankle: both(.25, .14, .16), toe: both(.4, .1, .2), hand: both(S.x - .02, S.y + .02, .3), elbowPole: both(0, -1, .5), kneePole: both(1, 0, .3) }); } },
    '0017': { cam: { t: [0, 1.4, 0], d: 5 }, setup: sc => { pullBar(sc); const pad = box(sc, .3, .06, .5, COL.pad, [0, 0, 0]); return (u, J) => { const k = avg(J.L.knee, J.R.knee); pad.position.copy(k).add(V(0, -.08, 0)); }; },
      pose: u => { const p = pullPose(.38)(u); return { ...p, ankle: both(p.P.x - .4, p.P.y - .5, .09), toe: both(p.P.x - .55, p.P.y - .55, .09), kneePole: V(.3, -1, 0) }; } },
    '1350': { setup: sc => { benchSeat(sc); box(sc, .1, .5, .4, COL.pad, [.42, 1.0, 0]); box(sc, .12, 1.8, .5, COL.frame, [.9, .9, 0]); return null; },
      pose: u => seated(4, { hand: both(lerp(.66, .18, u), lerp(1.05, 1.0, u), lerp(.18, .2, u)), elbowPole: both(-1, 0, .4) }) },
    '0514': { dur: 2, still: .62, pose: (u, p) => {
      const stand0 = { P: V(0, .95, 0), deg: 4, h: 0 }, low = { P: V(-.2, .58, 0), deg: 32, h: 0 }, air = { P: V(0, 1.18, 0), deg: 2, h: .24 };
      const k = p < .4 ? [stand0, low, ss(p / .4)] : p < .7 ? [low, air, ss((p - .4) / .3)] : [air, stand0, ss((p - .7) / .3)];
      const P = mix(k[0].P, k[1].P, k[2]), deg = lerp(k[0].deg, k[1].deg, k[2]), h = lerp(k[0].h, k[1].h, k[2]), S = lean(P, deg);
      return stand(P, deg, { ...WIDE, ankle: both(0, .08 + h, .17), toe: both(.15, .02 + h * .8, .24), hand: both(S.x + lerp(-.1, .4, deg / 32), S.y - .4 + deg / 100, .25), elbowPole: both(0, -1, 0), kneePole: both(1, 0, .4) }); } },
    '3556': { dur: 1.2, still: .25, pose: (u, p) => { const s = Math.sin(2 * Math.PI * p), e1 = Math.max(0, s), e2 = Math.max(0, -s), hop = .04 * Math.abs(s), P = V(0, .96 + hop, 0), S = lean(P, 4);
      const kneeUp = e => V(lerp(0, .3, e), lerp(.08, .52, e), 0);
      return stand(P, 4, { ankle: { L: kneeUp(e1).setZ(.12), R: kneeUp(e2).setZ(-.12) }, toe: { L: kneeUp(e1).add(V(.15, -.06, .13)), R: kneeUp(e2).add(V(.15, -.06, -.13)) },
        hand: { L: S.clone().add(V(lerp(-.15, .3, e2), -.45 + .2 * e2, .25)), R: S.clone().add(V(lerp(-.15, .3, e1), -.45 + .2 * e1, -.25)) }, elbowPole: both(-1, -.3, 0), kneePole: V(1, 0, 0) }); } },
    '3037': { dur: 1.2, still: .25, pose: (u, p) => { const s = Math.sin(2 * Math.PI * p), e1 = Math.max(0, s), e2 = Math.max(0, -s), P = V(0, .96 + .03 * Math.abs(s), 0), S = lean(P, 6);
      const heel = e => V(lerp(0, -.3, e), lerp(.08, .62, e), 0);
      return stand(P, 6, { ankle: { L: heel(e1).setZ(.12), R: heel(e2).setZ(-.12) }, toe: { L: heel(e1).add(V(lerp(.17, .02, e1), lerp(-.06, -.17, e1), .13)), R: heel(e2).add(V(lerp(.17, .02, e2), lerp(-.06, -.17, e2), -.13)) },
        hand: { L: S.clone().add(V(lerp(-.1, .25, e2), -.42, .25)), R: S.clone().add(V(lerp(-.1, .25, e1), -.42, -.25)) }, elbowPole: both(-1, -.3, 0), kneePole: V(0, -1, 0) }); } },
    '0459': { dur: 1.4, cam: FLOOR_CAM, pose: (u, p) => { const s = Math.sin(2 * Math.PI * p);
      return supine({ hand: both(-.02, .05, .25), ankle: { L: V(1.0, .3 + .1 * s, .08), R: V(1.0, .3 - .1 * s, -.08) }, toe: { L: V(1.12, .38 + .1 * s, .08), R: V(1.12, .38 - .1 * s, -.08) }, kneePole: V(0, 1, 0), S: V(-.34, .17, 0), headPitch: -.3 }); } },
    '0001': { cam: FLOOR_CAM, pose: u => { const P = V(.2, .14, 0), a = lerp(0, 62, u) * D, S = P.clone().add(V(-Math.cos(a), Math.sin(a), 0).multiplyScalar(L.torso));
      return supine({ P, S, F: V(Math.sin(a), Math.cos(a), 0), hand: both(S.x + .25 * Math.sin(a) + .05, S.y + .05, .12), elbowPole: both(.3, -.5, .5), headPitch: -.2 }); } },
    '0734': { dur: 3, setup: wall(-.32), pose: u => { const P = V(-.1, .52 + .01 * u, 0); return stand(P, 0, { S: P.clone().add(V(0, .55, 0)), ankle: both(.36, .08, .14), toe: both(.53, .02, .16), hand: both(.25, .62, .16), elbowPole: both(-1, 0, .3), kneePole: both(1, .2, .2) }); } },
    '1373': { dur: 2, pose: u => { const P = V(-.02, lerp(.96, 1.08, u), 0); return stand(P, 2, { ankle: both(.02, lerp(.09, .21, u), .13), toe: both(.18, .02, .15), hand: both(.02, P.y - .06, .25), elbowPole: both(-1, 0, 0) }); } },
    '1471': { dur: 4.4, still: .5, cam: { t: [.55, .6, 0], d: 5.4 }, pose: (u, p) => {
      const st = { P: V(0, .95, 0), S: lean(V(0, .95, 0), 3), F: fwd(3), hand: both(.02, .9, .24), ankle: both(0, .08, .13), toe: both(.17, .02, .16), kneePole: V(1, 0, 0), elbowPole: V(-1, -.3, 0), headPitch: 0 };
      const fold = { P: V(-.1, .95, 0), S: lean(V(-.1, .95, 0), 110), F: fwd(110), hand: both(.3, .05, .2), ankle: both(0, .08, .13), toe: both(.17, .02, .16), kneePole: V(1, 0, 0), elbowPole: V(-1, -.3, 0), headPitch: .6 };
      const A = V(0, .12, 0), dir = V(Math.cos(18 * D), Math.sin(18 * D), 0);
      const plank = { P: A.clone().addScaledVector(dir, .9), S: A.clone().addScaledVector(dir, 1.45), F: V(0, -1, 0), hand: both(1.4, .05, .24), ankle: both(A.x, A.y, .13), toe: both(A.x + .04, .01, .13), kneePole: V(0, -1, 0), elbowPole: V(-1, .3, 0), headPitch: .3 };
      return keys([[0, st], [.25, fold], [.5, plank], [.75, fold], [1, st]], p); } },
    '3360': { dur: 2.4, still: .25, cam: { t: [0, .5, 0], d: 4.4, az: 35, el: 14 }, pose: (u, p) => { const s = Math.sin(2 * Math.PI * p), e1 = Math.max(0, s), e2 = Math.max(0, -s), q = quad({ P: V(-.25, .5, 0), S: V(.3, .6, 0) });
      return { ...q, hand: { L: V(.3 + .2 * e1, .05 + .06 * e1, .2), R: V(.3 + .2 * e2, .05 + .06 * e2, -.2) }, ankle: { L: V(-.55 + .2 * e2, .12 + .06 * e2, .12), R: V(-.55 + .2 * e1, .12 + .06 * e1, -.12) }, toe: { L: V(-.45 + .2 * e2, .02, .12), R: V(-.45 + .2 * e1, .02, -.12) }, kneePole: V(.3, -1, 0) }; } },
    '3361': { dur: 2, still: .25, cam: { t: [0, 1.0, 0], d: 5, az: 75 }, pose: (u, p) => { const s = Math.sin(2 * Math.PI * p), side = .38 * s, hop = .12 * Math.abs(Math.cos(Math.PI * p * 2)), P = V(-.1, .82 + hop * .5, side), S = lean(P, 25);
      const land = s >= 0 ? 'L' : 'R', swing = s >= 0 ? 'R' : 'L', zs = s >= 0 ? 1 : -1;
      return stand(P, 25, { ankle: { [land]: V(0, .08 + hop * .3, side + .05 * zs), [swing]: V(-.35, .25, side - .25 * zs) }, toe: { [land]: V(.17, .02 + hop * .3, side + .07 * zs), [swing]: V(-.3, .15, side - .27 * zs) },
        hand: { L: S.clone().add(V(.25 * -s, -.4, .3)), R: S.clone().add(V(.25 * s, -.4, -.3)) }, elbowPole: both(-1, -.3, 0), kneePole: both(1, 0, 0) }); } },
    '3705': { dur: 3, still: .5, cam: { t: [0, .7, 0], d: 5 }, pose: (u, p) => {
      const st = { P: V(0, .95, 0), S: lean(V(0, .95, 0), 3), F: fwd(3), hand: both(.02, .9, .24), ankle: both(0, .08, .13), toe: both(.17, .02, .16), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: 0 };
      const sq = { P: V(-.2, .5, 0), S: lean(V(-.2, .5, 0), 40), F: fwd(40), hand: both(.45, .05, .2), ankle: both(0, .08, .13), toe: both(.17, .02, .16), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: .4 };
      const A = V(-.85, .12, 0), dir = V(Math.cos(20 * D), Math.sin(20 * D), 0);
      const pl = { P: A.clone().addScaledVector(dir, .9), S: A.clone().addScaledVector(dir, 1.45), F: V(.05, -1, 0), hand: both(.45, .05, .22), ankle: both(A.x, A.y, .13), toe: both(A.x + .04, .01, .13), elbowPole: V(-1, -.5, 0), kneePole: V(1, 0, 0), headPitch: .3 };
      return keys([[0, st], [.25, sq], [.5, pl], [.75, sq], [1, st]], p); } },
    // son üçü
    '0405': { setup: sc => { seatBox(sc); backPad(sc, -.22, 1.0, 0); return dbs(sc, V(0, 0, 1)); }, pose: u => seated(0, { hand: both(lerp(.06, 0, u), lerp(1.1, 1.67, u), lerp(.32, .22, u)), elbowPole: both(-.2, -1, 1) }) },
    '0124': like('0043', { pose: u => { const p = EX['0043'].pose(u); return { ...p, ankle: both(0, .08, .26), toe: both(.14, .02, .34), kneePole: both(.8, 0, .8) }; } }),
    '1757': { dur: 3, setup: sc => dbs(sc, V(1, 0, 0)), pose: u => { const P = mix(V(0, .95, 0), V(-.1, .9, 0), u), deg = lerp(3, 80, ss(u)), S = lean(P, deg), back = mix(V(0, .08, -.12), V(-.82, .78, -.12), ss(u));
      return stand(P, deg, { ankle: { L: V(0, .08, .1), R: back }, toe: { L: V(.17, .02, .12), R: back.clone().add(V(lerp(.17, -.04, u), lerp(-.06, -.15, u), 0)) }, hand: both(S.x - .02, S.y - .62, .2), kneePole: { L: V(1, 0, .1), R: V(0, -1, 0) }, headPitch: lerp(0, .6, u) }); } },
  };
}
