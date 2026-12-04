// İdman uygulama ikonu: yeşil zemin üstünde 3D, yuvarlak hatlı sarı dambıl (logo işaretinin 3D hâli).
// ?mode=full  zeminli kare ikon (iOS, web, Android eski tip)
// ?mode=fg    yalnızca dambıl, saydam zemin; Android uyarlanabilir ikonun ön katmanı (güvenli alan: ortadaki %66)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const mode = new URLSearchParams(location.search).get('mode') || 'full';
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(1024, 1024, false); document.body.appendChild(R.domElement);
R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0x000000, 0);
const s = new THREE.Scene();
s.add(new THREE.HemisphereLight('#ffffff', '#b9c2cc', 1.6));
const d = new THREE.DirectionalLight('#fff4e6', 2.3); d.position.set(-1.1, 2.4, 6.5); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.radius = 8; d.shadow.camera.left = d.shadow.camera.bottom = -3; d.shadow.camera.right = d.shadow.camera.top = 3; s.add(d);
const mat = (c, r = .55, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
if (mode === 'full') {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  const g = x.createRadialGradient(400, 320, 40, 512, 512, 760); g.addColorStop(0, '#3f8f78'); g.addColorStop(1, '#245848'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); back.position.z = -1.2; back.receiveShadow = true; s.add(back);
} else {
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: .28 })); sh.position.z = -1.2; sh.receiveShadow = true; s.add(sh);
}
const db = new THREE.Group(); s.add(db);
const box = (w, h, dd, r, m, p) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, dd, 5, r), m); o.position.set(...p); o.castShadow = true; db.add(o); };
const bar = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.55, 32), mat('#c9ced6', .3, .4)); bar.rotation.z = Math.PI / 2; bar.castShadow = true; db.add(bar);
for (const sd of [-1, 1]) { box(.34, .98, .98, .15, mat('#f2c14e', .5), [sd * .6, 0, 0]); box(.22, .7, .7, .1, mat('#2b3442', .45), [sd * .86, 0, 0]); }
db.rotation.set(.35, -.5, .25);
db.scale.setScalar(mode === 'full' ? 1.02 : .8); db.position.set(mode === 'full' ? .1 : .08, mode === 'full' ? -.06 : -.02, 0);
const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, .05, 6.2); cam.lookAt(0, 0, 0);
R.render(s, cam); window.READY = true;
