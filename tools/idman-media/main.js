// İdman hareket animasyonu sayfası: ?ex=<katalog id>. Sözleşme: window.DUR, window.render(t), window.READY.
// Döngü: u(t) = (1 - cos 2πt/DUR) / 2, t=0 başlangıç pozu, t=DUR/2 hareketin öbür ucu; son kare ilk kareye kusursuz bağlanır.
import * as THREE from 'three';
import { mascot, V } from './rig.js';
import { EX } from './exercises.js';
const q = new URLSearchParams(location.search), id = q.get('ex') || '0043', ex = EX[id];
if (!ex) throw new Error('bilinmeyen hareket ' + id);
const W = innerWidth, H = innerHeight, PR = 2;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(PR); R.setSize(W, H, false); document.body.appendChild(R.domElement);
R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.setClearColor(0xffffff, 1);
const sc = new THREE.Scene();
sc.add(new THREE.HemisphereLight('#ffffff', '#cfd6de', 1.55));
const sun = new THREE.DirectionalLight('#fff6ea', 2.1); sun.position.set(1.8, 5, 3.2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: .5, far: 15 }); sun.shadow.bias = -.0005;
sc.add(sun); sc.add(sun.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
const mat = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 1 }));
mat.rotation.x = -Math.PI / 2; mat.position.y = .001; mat.receiveShadow = true; sc.add(mat);
const m = mascot(sc);
const props = ex.setup ? ex.setup(sc) : null;
const c = q.has('cam') ? (([x, y, z, dd, a, e]) => ({ t: [+x, +y, +z], d: +dd, az: +(a ?? 35), el: +(e ?? 10) }))(q.get('cam').split(',')) : ex.cam || {}, t0 = V(...(c.t || [0, 1.05, 0])), d = c.d || 4.6, az = (c.az ?? 45) * Math.PI / 180, el = (c.el ?? 10) * Math.PI / 180;
const cam = new THREE.PerspectiveCamera(30, W / H, .1, 60);
cam.position.copy(t0).add(V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d)); cam.lookAt(t0);
mat.position.x = t0.x; mat.position.z = t0.z;
window.DUR = ex.dur || 2.4;
window.render = t => {
  const p = (t / window.DUR) % 1, u = (1 - Math.cos(2 * Math.PI * p)) / 2;
  m.set(ex.pose(u, p)); if (props) props(u, m.joints, p);
  R.render(sc, cam);
};
window.render(q.has('t') ? +q.get('t') : 0);
window.READY = true;
