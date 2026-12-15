// İdman: hareket pozlarını ve ekipmanı Blender için JSON'a döker (gerçekçi insan sürümü, tools/idman-media/blender/).
//   node export-poses.mjs <çıktı klasörü> [id ...]   (three, Lemo-Opuscar node_modules'tan: render-real.sh bağlar)
// Her hareket için <id>.json: süre, duruk an, kamera, kare başına eklemler (three.js koordinatları, y yukarı)
// ve ekipman parçalarının geometrisi (bir kez) ile kare başına dünya matrisleri.
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import { mascot } from './rig.js';
import { EX } from './exercises.js';

const [out, ...want] = process.argv.slice(2);
if (!out) { console.error('kullanım: node export-poses.mjs <klasör> [id ...]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const FPS = 30, r4 = x => Math.round(x * 1e4) / 1e4, vec = v => [r4(v.x), r4(v.y), r4(v.z)];

for (const id of want.length ? want : Object.keys(EX)) {
  const ex = EX[id]; if (!ex) { console.error('bilinmeyen hareket', id); process.exit(1); }
  const sc = new THREE.Scene(), m = mascot(sc), props = ex.setup ? ex.setup(sc) : null;
  const dur = ex.dur || 2.4, n = Math.round(dur * FPS), frames = [];
  // ekipman: mascot grubu dışındaki her mesh
  const meshes = []; sc.traverse(o => { if (o.isMesh && !isIn(o, m.g)) meshes.push(o); });
  for (let i = 0; i < n; i++) {
    const p = i / n, u = (1 - Math.cos(2 * Math.PI * p)) / 2, pose = ex.pose(u, p);
    m.set(pose); if (props) props(u, m.joints, p); sc.updateMatrixWorld(true);
    const J = m.joints, side = k => ({ sh: vec(J[k].sh), elbow: vec(J[k].elbow), hand: vec(J[k].hand), hip: vec(J[k].hip), knee: vec(J[k].knee), ankle: vec(J[k].ankle),
      toe: vec(pose.toe?.[k] || J[k].ankle.clone().add(new THREE.Vector3(.17, -.06, 0))) });
    frames.push({ P: vec(J.P), S: vec(J.S), axis: vec(J.axis), F: vec(J.F), side: vec(J.side), headPitch: r4(pose.headPitch || 0), L: side('L'), R: side('R'),
      props: meshes.map(o => [visible(o) ? 1 : 0, ...o.matrixWorld.elements.map(r4)]) });
  }
  const geo = meshes.map(o => {
    const g = o.geometry.index ? o.geometry : o.geometry, pos = g.attributes.position.array, nor = g.attributes.normal?.array;
    const idx = g.index ? Array.from(g.index.array) : [...Array(pos.length / 3).keys()];
    const mt = o.material; return { pos: Array.from(pos, r4), nor: nor ? Array.from(nor, r4) : null, idx, color: '#' + mt.color.getHexString(), rough: mt.roughness ?? .6, metal: mt.metalness ?? 0, kind: o.geometry.type };
  });
  fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify({ id, fps: FPS, dur, still: ex.still ?? .5, cam: ex.cam || {}, frames, meshes: geo }));
  console.log(id, n, 'kare', meshes.length, 'parça');
}
function isIn(o, g) { for (let x = o; x; x = x.parent) if (x === g) return true; return false; }
function visible(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }
