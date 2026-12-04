// İdman hareket animasyonları: maskot, iki kemikli ters kinematik (IK) ve ekipman.
// Birimler metre, y yukarı, vücudun önü +x (ayakta). Bir poz: pelvis P, omuz merkezi S, gövdenin ön yönü F,
// el ve ayak bileği hedefleri (sol/sağ), parmak ucu hedefleri, dirsek ve diz kutup yönleri.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const L = { shin: .42, thigh: .44, torso: .55, upper: .30, fore: .28, neck: .045, hipW: .095, shW: .19 };
export const COL = { shirt: '#f2c14e', shorts: '#2b3442', skin: '#e8c4a6', hair: '#4a3a30', shoe: '#2b3442', sock: '#f4f1ea', eye: '#22303f', metal: '#b9c0c9', dark: '#2f3742', plate: '#3a4452', pad: '#4d5e72', frame: '#5d6876', cable: '#22262c' };
const mat = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

// —— iki kemikli IK: kök A, hedef T, uzunluklar, kutup yönü P (dirsek/diz bu yöne bükülür) ——
export function ik2(A, T, l1, l2, pole) {
  const d0 = T.clone().sub(A); let d = d0.length(); const dir = d0.clone().normalize();
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), (l1 + l2) * .9995);
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const n = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))); if (n.lengthSq() < 1e-8) n.set(0, 1, 0); n.normalize();
  const J = A.clone().add(dir.clone().multiplyScalar(l1 * Math.cos(a))).add(n.multiplyScalar(l1 * Math.sin(a)));
  const E = J.clone().add(T.clone().sub(J).normalize().multiplyScalar(l2));   // hedefe ulaşamazsa kol/bacak uzanır
  return { J, E };
}

// —— bir parçayı iki nokta arasına yerleştir (Y ekseni boyunca modellenmiş) ——
const UP = V(0, 1, 0);
function span(o, a, b) { const d = b.clone().sub(a); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(UP, d.clone().normalize()); o.scale.set(1, d.length(), 1); }

export function mascot(scene) {
  const g = new THREE.Group(); scene.add(g);
  const m = { shirt: mat(COL.shirt, .7), shorts: mat(COL.shorts, .8), skin: mat(COL.skin, .65), hair: mat(COL.hair, .8), shoe: mat(COL.shoe, .6), sock: mat(COL.sock, .8), eye: mat(COL.eye, .3) };
  const cap = (r, matl) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1, 8, 20), matl); o.castShadow = true; o.geometry.scale(1, 1 / (1 + 2 * r), 1); g.add(o); return o; };
  const ball = (r, matl) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), matl); o.castShadow = true; g.add(o); return o; };
  const parts = {
    torso: new THREE.Mesh(new RoundedBoxGeometry(.24, 1, .36, 5, .1), m.shirt), shorts: new THREE.Mesh(new RoundedBoxGeometry(.25, .22, .36, 5, .08), m.shorts),
    head: ball(.135, m.skin), hair: new THREE.Mesh(new THREE.SphereGeometry(.142, 24, 12, 0, Math.PI * 2, 0, Math.PI * .55), m.hair), neck: cap(.05, m.skin),
    eyes: [ball(.021, m.eye), ball(.021, m.eye)], shine: [ball(.0065, mat('#ffffff', .2)), ball(.0065, mat('#ffffff', .2))], ears: [ball(.034, m.skin), ball(.034, m.skin)], cheeks: [ball(.022, mat('#eaa58f', .8)), ball(.022, mat('#eaa58f', .8))], smile: new THREE.Mesh(new THREE.TorusGeometry(.032, .0065, 6, 14, Math.PI), m.eye),
  };
  for (const k of ['torso', 'shorts', 'hair']) { parts[k].castShadow = true; g.add(parts[k]); }
  g.add(parts.smile);
  const side = s => ({
    upper: cap(.058, m.skin), sleeve: cap(.068, m.shirt), fore: cap(.05, m.skin), hand: new THREE.Mesh(new RoundedBoxGeometry(.085, .12, .1, 4, .04), m.skin),
    thigh: cap(.085, m.skin), short: cap(.095, m.shorts), shin: cap(.065, m.skin), sock: cap(.068, m.sock),
    foot: new THREE.Mesh(new RoundedBoxGeometry(1, .08, .11, 4, .035), m.shoe), s,
  });
  const sides = [side(1), side(-1)]; for (const sd of sides) { sd.foot.castShadow = true; g.add(sd.foot); sd.hand.castShadow = true; g.add(sd.hand); }
  const out = { g, joints: {} };
  out.set = (pose) => {
    const P = pose.P, S = pose.S, axis = S.clone().sub(P).normalize();
    let F = pose.F.clone().sub(axis.clone().multiplyScalar(pose.F.dot(axis))).normalize();
    const R = V().crossVectors(axis, F).normalize();   // sağ yan (ayakta +x'e bakarken +z sol, -z sağ değil: işaret önemsiz, simetrik)
    // gövde ve şort (eksen takımı sağ el kuralına uymalı: z = F × eksen; ayna matris dönüşe çevrilemez)
    const tq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, axis, R.clone().negate()));
    const tl = P.distanceTo(S);
    parts.torso.position.copy(P).addScaledVector(axis, tl * .55); parts.torso.quaternion.copy(tq); parts.torso.scale.set(1, tl * .82, 1);
    parts.shorts.position.copy(P).addScaledVector(axis, .02); parts.shorts.quaternion.copy(tq);
    // boyun ve baş
    const neckTop = S.clone().addScaledVector(axis, L.neck + .02);
    span(parts.neck, S.clone().addScaledVector(axis, -.03), neckTop);
    const hd = axis.clone().applyAxisAngle(R, -(pose.headPitch || 0)), hF = F.clone().applyAxisAngle(R, -(pose.headPitch || 0));
    const hc = neckTop.clone().addScaledVector(hd, .115);
    parts.head.position.copy(hc);
    parts.hair.position.copy(hc).addScaledVector(hF, -.012).addScaledVector(hd, .012); parts.hair.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hF, hd, R.clone().negate())); parts.hair.rotateX(0); parts.hair.rotateZ(.35);
    parts.eyes.forEach((e, i) => e.position.copy(hc).addScaledVector(hF, .118).addScaledVector(hd, .02).addScaledVector(R, (i ? 1 : -1) * .046));
    // yüz: iri, hafif yassı gözler ve parıltı, kulaklar, yanaklar (burun yok: yandan bakışta gözlük gibi duruyordu)
    const hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hF, hd, R.clone().negate()));
    parts.eyes.forEach((e, i) => { e.quaternion.copy(hq); e.scale.set(.55, 1.2, 1); });
    parts.shine.forEach((e, i) => e.position.copy(parts.eyes[i].position).addScaledVector(hF, .011).addScaledVector(hd, .009).addScaledVector(R, -.006));
    parts.ears.forEach((e, i) => { e.position.copy(hc).addScaledVector(R, (i ? 1 : -1) * .13).addScaledVector(hF, -.01); e.quaternion.copy(hq); e.scale.set(.8, 1, .55); });
    parts.cheeks.forEach((e, i) => { e.position.copy(hc).addScaledVector(hF, .108).addScaledVector(hd, -.03).addScaledVector(R, (i ? 1 : -1) * .072); e.quaternion.copy(hq); e.scale.set(.4, .8, 1); });
    parts.smile.position.copy(hc).addScaledVector(hF, .112).addScaledVector(hd, -.042); parts.smile.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R.clone().negate(), hd.clone().negate(), hF));
    // kollar ve bacaklar
    sides.forEach((sd, i) => {
      const s = i ? 1 : -1, k = i ? 'R' : 'L';
      const sh = S.clone().addScaledVector(R, s * L.shW).addScaledVector(axis, -.05);
      const hand = pose.hand[k], arm = ik2(sh, hand, L.upper, L.fore, pose.elbowPole?.[k] || pose.elbowPole || F.clone().negate().add(V(0, -.6, 0)));
      span(sd.upper, sh, arm.J); span(sd.sleeve, sh, sh.clone().lerp(arm.J, .45)); span(sd.fore, arm.J, arm.E); { const fd = arm.E.clone().sub(arm.J).normalize(); sd.hand.position.copy(arm.E).addScaledVector(fd, .035); sd.hand.quaternion.setFromUnitVectors(UP, fd); }
      const hip = P.clone().addScaledVector(R, s * L.hipW).addScaledVector(axis, -.03);
      const ank = pose.ankle[k], leg = ik2(hip, ank, L.thigh, L.shin, pose.kneePole?.[k] || pose.kneePole || F);
      span(sd.thigh, hip, leg.J); span(sd.short, hip, hip.clone().lerp(leg.J, .42)); span(sd.shin, leg.J, leg.E); span(sd.sock, leg.E.clone().lerp(leg.J, .18), leg.E);
      const toe = pose.toe?.[k] || leg.E.clone().add(V(.17, -.06, 0));
      const fd = toe.clone().sub(leg.E), fl = fd.length(); sd.foot.position.copy(leg.E).add(toe).multiplyScalar(.5);
      sd.foot.quaternion.setFromUnitVectors(V(1, 0, 0), fd.normalize()); sd.foot.scale.set(fl + .08, 1, 1);
      out.joints[k] = { sh, elbow: arm.J, hand: arm.E, hip, knee: leg.J, ankle: leg.E };
    });
    out.joints.axis = axis; out.joints.F = F; out.joints.side = R; out.joints.S = S; out.joints.P = P;
  };
  return out;
}

// —— ekipman ——
export function barbell(scene, { len = 1.9, plate = .225 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, len, 16), mat(COL.metal, .3, .6)); bar.rotation.x = Math.PI / 2; g.add(bar);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(plate, plate, .06, 36), mat(COL.plate, .55)); p.rotation.x = Math.PI / 2; p.position.z = s * (len / 2 - .2); g.add(p);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(plate * .7, plate * .7, .04, 30), mat('#f2c14e', .5)); p2.rotation.x = Math.PI / 2; p2.position.z = s * (len / 2 - .15); g.add(p2);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .05, 16), mat(COL.metal, .3, .6)); c.rotation.x = Math.PI / 2; c.position.z = s * (len / 2 - .27); g.add(c);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.place = (a, b) => { g.position.copy(a).add(b).multiplyScalar(.5); g.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize()); };
  return g;
}
export function dumbbell(scene, { r = .08 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .16, 12), mat(COL.metal, .3, .6)); h.rotation.x = Math.PI / 2; g.add(h);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new RoundedBoxGeometry(r * 1.6, r * 1.6, .07, 4, .025), mat(s > 0 ? COL.plate : COL.plate, .55)); p.position.z = s * .115; g.add(p);
    const p2 = new THREE.Mesh(new RoundedBoxGeometry(r * 1.0, r * 1.0, .03, 3, .012), mat('#f2c14e', .5)); p2.position.z = s * .16; g.add(p2); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.place = (at, axis) => { g.position.copy(at); g.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); };
  return g;
}
export function box(scene, w, h, d, c, p, r = .03) { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat(c, .7)); o.position.set(...p); o.castShadow = true; o.receiveShadow = true; scene.add(o); return o; }
export function cyl(scene, r, h, c, p, rot = [0, 0, 0], metal = 0) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat(c, metal ? .3 : .6, metal)); o.position.set(...p); o.rotation.set(...rot); o.castShadow = true; scene.add(o); return o; }
export function bench(scene, { x = 0, len = 1.2, h = .45, w = .3, incline = 0 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(len, .1, w, 4, .04), mat(COL.pad, .7)); pad.position.y = h - .05; g.add(pad);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, h - .1, w * .8), mat(COL.frame, .5, .3)); leg.position.set(s * (len / 2 - .12), (h - .1) / 2, 0); g.add(leg);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(.08, .04, w + .14), mat(COL.dark, .5, .2)); ft.position.set(s * (len / 2 - .12), .02, 0); g.add(ft); }
  g.position.x = x; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
/** Kablo: makara noktasından tutamağa ince silindir. */
export function cable(scene) { const o = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 8), mat(COL.cable, .4)); scene.add(o); o.userData.place = (a, b) => span(o, a, b); return o; }
