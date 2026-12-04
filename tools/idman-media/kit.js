// İdman hareket pozları için ortak yardımcılar (exercises.js ve exercises-50.js).
import * as THREE from 'three';
import { V, L, barbell, dumbbell, box, cyl, bench, cable, COL } from './rig.js';
export { V, L, barbell, dumbbell, box, cyl, bench, cable, COL };

export const D = Math.PI / 180, lerp = (a, b, u) => a + (b - a) * u, mix = (a, b, u) => a.clone().lerp(b, u);
export const clamp01 = x => Math.min(1, Math.max(0, x)), ss = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** Sol/sağ çift: sol +z, sağ -z. */
export const both = (x, y, z) => ({ L: V(x, y, z), R: V(x, y, -z) });
/** Gövde: pelvis P'den öne doğru deg derece eğik, uzunluğu L.torso. */
export const lean = (P, deg) => P.clone().add(V(Math.sin(deg * D), Math.cos(deg * D), 0).multiplyScalar(L.torso));
export const fwd = deg => V(Math.cos(deg * D), -Math.sin(deg * D), 0);
export const FEET = (x = 0, w = .13, out = .03) => ({ ankle: both(x, .08, w), toe: both(x + .17, .02, w + out) });
export const WIDE = { ankle: both(0, .08, .17), toe: both(.15, .02, .24) };
/** Ayakta duran gövde: P, eğim, ayaklar; o ile her alan değişebilir. */
export const stand = (P, deg, o = {}) => ({ P, S: lean(P, deg), F: fwd(deg), ...FEET(), kneePole: V(1, 0, 0), ...o });

// —— ekipman yardımcıları ——
export const mat = (c, r = .5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
/** İki nokta arasında çubuk (kol, tutamak, ip). */
export function rod(sc, r, c, metal = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat(c, metal ? .3 : .6, metal)); o.castShadow = true; sc.add(o);
  o.userData.place = (a, b) => { const d = b.clone().sub(a); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); };
  return o;
}
export const held = (bar, J) => bar.userData.place(J.L.hand, J.R.hand);
/** Barı ellerin ortasından eksen boyunca tam boy yerleştirir. */
export const heldBar = (bar, J) => { const c = J.L.hand.clone().add(J.R.hand).multiplyScalar(.5), ax = J.L.hand.clone().sub(J.R.hand).normalize(); bar.userData.place(c.clone().addScaledVector(ax, -.01), c.clone().addScaledVector(ax, .01)); };
export const pair = (sc, o) => [dumbbell(sc, o), dumbbell(sc, o)];
/** Kablo makinesi: kolon + makara + ağırlık yığını. */
export function station(sc, x, top, side = 1) {
  box(sc, .09, 2.3, .26, '#8a95a3', [x + side * .1, 1.15, 0]);
  cyl(sc, .05, .06, COL.dark, [x, top, 0], [Math.PI / 2, 0, 0]);
}
/** Barfiks ya da paralel bar iskeleti. */
export function rack(sc, x, h, w = .75) { for (const s of [-1, 1]) box(sc, .08, h + .05, .08, COL.frame, [x, (h + .05) / 2, s * w]); }

