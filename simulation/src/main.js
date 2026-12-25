import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import NARRATION from './narration.json';
import { createVisitors } from './visitors.js';

/* ---------- content ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const STOPS = [
  {
    id: 'start', tag: 'Start', native: '', country: 'Entrance',
    stop: V(0, 0, 6.8), dwell: 3,
  },
  {
    id: 'daruma', tag: '1', native: 'だるま', country: 'Japan',
    stop: V(-5.2, 0, -1.4), pos: V(-8.2, 0, -2.6), dwell: 7,
  },
  {
    id: 'matryoshka', tag: '2', native: 'Матрёшка', country: 'Russia',
    stop: V(0, 0, -3.5), pos: V(0, 0, -6.4), dwell: 7,
  },
  {
    id: 'kantha', tag: '3', native: 'নকশি কাঁথা', country: 'Bangladesh',
    stop: V(5.2, 0, -1.4), pos: V(8.4, 0, -2.6), dwell: 7,
  },
];
for (const st of STOPS) Object.assign(st, NARRATION[st.id].en);

const ROUTE = [
  STOPS[0].stop, V(-3.4, 0, 4.4), STOPS[1].stop, V(-2.8, 0, -3.7),
  STOPS[2].stop, V(2.8, 0, -3.7), STOPS[3].stop, V(3.4, 0, 4.4),
];

const ACCENT = 0xf08a24;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- seeded random ---------- */
let seed = 7;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- renderer ---------- */
const host = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.className = 'labels';
host.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x15130f);
scene.fog = new THREE.Fog(0x15130f, 34, 70);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 15, 20.5);
const controls = new OrbitControls(camera, labelRenderer.domElement);
controls.target.set(0, 0.6, 1.2);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495; // down to eye level with the floor
controls.minDistance = 0.6;
controls.maxDistance = 60;
camera.rotation.order = 'YXZ'; // yaw then pitch, for free fly
const HOME = { pos: camera.position.clone(), target: controls.target.clone() };

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight(0xfff3e4, 0x3b3128, 1.1));
const sun = new THREE.DirectionalLight(0xfff0dc, 1.4);
sun.position.set(6, 14, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 40 });
sun.shadow.bias = -0.0004;
scene.add(sun);

function spot(target, height = 5.6) {
  const s = new THREE.SpotLight(0xffe9cc, 70, 0, 0.48, 0.7, 2);
  s.position.set(target.x * 0.85, height, target.z + 1.2);
  s.target.position.copy(target).setY(1);
  s.castShadow = true;
  s.shadow.mapSize.set(1024, 1024);
  s.shadow.bias = -0.0005;
  scene.add(s, s.target);
}

/* ---------- room ---------- */
const ROOM = { w: 24, d: 16, h: 4.5 };
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const pw = 128;
  for (let x = 0; x < w; x += pw) {
    let y = -rand() * 256;
    while (y < h) {
      const len = 256 + rand() * 384;
      g.fillStyle = `hsl(28 34% ${34 + rand() * 9}%)`;
      g.fillRect(x, y, pw, len);
      for (let k = 0; k < 7; k++) {
        g.strokeStyle = `rgba(55,32,14,${0.05 + rand() * 0.09})`;
        g.lineWidth = 1 + rand() * 2;
        const gx = x + 8 + rand() * (pw - 16);
        g.beginPath(); g.moveTo(gx, y);
        g.bezierCurveTo(gx + rand() * 12 - 6, y + len * 0.3, gx + rand() * 12 - 6, y + len * 0.7, gx, y + len);
        g.stroke();
      }
      g.strokeStyle = 'rgba(20,10,4,0.45)'; g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, pw - 2, len - 2);
      y += len;
    }
  }
}, [5, 3.4]);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.92 });
function wall(w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true;
  scene.add(m);
}
wall(ROOM.w + 0.4, ROOM.h, 0.2, 0, ROOM.h / 2, -ROOM.d / 2 - 0.1);            // north
wall(0.2, ROOM.h, ROOM.d, -ROOM.w / 2 - 0.1, ROOM.h / 2, 0);                   // west
wall(0.2, ROOM.h, ROOM.d, ROOM.w / 2 + 0.1, ROOM.h / 2, 0);                    // east
const cut = 0.9; // south wall cut away so the room can be seen
wall(ROOM.w / 2 - 1.6, cut, 0.2, -(ROOM.w / 2 + 1.6) / 2, cut / 2, ROOM.d / 2 + 0.1);
wall(ROOM.w / 2 - 1.6, cut, 0.2, (ROOM.w / 2 + 1.6) / 2, cut / 2, ROOM.d / 2 + 0.1);
// skirting
const skirt = new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.7 });
for (const [w, x, z, ry] of [[ROOM.w, 0, -ROOM.d / 2 + 0.02, 0], [ROOM.d, -ROOM.w / 2 + 0.02, 0, Math.PI / 2], [ROOM.d, ROOM.w / 2 - 0.02, 0, Math.PI / 2]]) {
  const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.04), skirt);
  s.position.set(x, 0.07, z); s.rotation.y = ry; scene.add(s);
}

// entrance mat
const mat = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.3), new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: 1 }));
mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.004, 7.25); mat.receiveShadow = true; scene.add(mat);

// wall banners
function banner(en, native, color, x, y, z, ry) {
  const t = canvasTex(1024, 384, (g, w, h) => {
    g.fillStyle = '#f4eee4'; g.fillRect(0, 0, w, h);
    g.fillStyle = color; g.fillRect(0, 0, 18, h);
    g.fillStyle = '#231e19';
    g.font = '500 120px "Segoe UI", "Yu Gothic", "Nirmala UI", sans-serif';
    g.textBaseline = 'alphabetic';
    g.fillText(en, 70, 170);
    g.fillStyle = color;
    g.font = '400 92px "Segoe UI", "Yu Gothic", "Nirmala UI", sans-serif';
    g.fillText(native, 72, 300);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.975), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
}
banner('Japan', '日本', '#b3121b', -ROOM.w / 2 + 0.02, 3.2, -2.6, Math.PI / 2);
banner('Russia', 'Россия', '#1f4f9a', 0, 3.3, -ROOM.d / 2 + 0.02, 0);
banner('Bangladesh', 'বাংলাদেশ', '#1f6b45', ROOM.w / 2 - 0.02, 3.75, -2.6, -Math.PI / 2);

// bench
const wood = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.6 });
const bench = new THREE.Group();
const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.55), wood); seat.position.y = 0.46; bench.add(seat);
for (const x of [-1.05, 1.05]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.5), skirt); l.position.set(x, 0.22, 0); bench.add(l); }
bench.position.set(0, 0, 1.6); shadowAll(bench); scene.add(bench);

/* ---------- display furniture ---------- */
const plinthMat = new THREE.MeshStandardMaterial({ color: 0xf2eee7, roughness: 0.6 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false });
const edgeMat = new THREE.LineBasicMaterial({ color: 0xd9d1c2, transparent: true, opacity: 0.55 });
function plinth(w, h, d, caseH) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.02), plinthMat);
  p.position.y = h / 2; g.add(p);
  if (caseH) {
    const box = new THREE.BoxGeometry(w - 0.04, caseH, d - 0.04);
    const glass = new THREE.Mesh(box, glassMat); glass.position.y = h + caseH / 2; glass.renderOrder = 2;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), edgeMat); edges.position.copy(glass.position);
    g.add(glass, edges);
  }
  shadowAll(p);
  return g;
}

/* ---------- Daruma ---------- */
function makeDaruma() {
  const tex = canvasTex(2048, 1024, (g, W, H) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#cf2430'); grad.addColorStop(0.7, '#b0141d'); grad.addColorStop(1, '#7c0b12');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    const fx = W * 0.25, fy = H * 0.37;
    g.lineCap = 'round'; g.lineJoin = 'round';
    // gold swirls on the flanks and back
    g.strokeStyle = '#e4b84a'; g.lineWidth = 11;
    for (const cx of [W * 0.07, W * 0.43, W * 0.75]) {
      for (let i = 0; i < 3; i++) {
        const cy = H * (0.44 + i * 0.13);
        g.beginPath();
        for (let a = 0; a < Math.PI * 3.4; a += 0.08) {
          const r = 6 + a * 8.5;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.85;
          a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    // face
    g.fillStyle = '#f6efe1';
    g.beginPath(); g.ellipse(fx, fy, W * 0.1, H * 0.2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e4b84a'; g.lineWidth = 16; g.stroke();
    // crane eyebrows
    g.strokeStyle = '#141414'; g.lineWidth = 24;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(fx + s * W * 0.078, fy - H * 0.085);
      g.quadraticCurveTo(fx + s * W * 0.05, fy - H * 0.19, fx + s * W * 0.012, fy - H * 0.115);
      g.stroke();
    }
    // eyes: blank, with the right one (the doll's left) painted in
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffffff'; g.strokeStyle = '#141414'; g.lineWidth = 7;
      g.beginPath(); g.arc(fx + s * W * 0.042, fy - H * 0.025, H * 0.056, 0, Math.PI * 2); g.fill(); g.stroke();
      if (s === 1) { g.fillStyle = '#0d0d0d'; g.beginPath(); g.arc(fx + s * W * 0.042, fy - H * 0.025, H * 0.036, 0, Math.PI * 2); g.fill(); }
    }
    // nose
    g.strokeStyle = '#3a2a22'; g.lineWidth = 7;
    g.beginPath(); g.arc(fx, fy + H * 0.035, H * 0.016, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    // tortoise beard
    g.strokeStyle = '#262626'; g.lineWidth = 13;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(fx + s * W * 0.008, fy + H * 0.065);
      g.quadraticCurveTo(fx + s * W * 0.05, fy + H * 0.045, fx + s * W * 0.082, fy + H * 0.12); g.stroke();
    }
    g.lineWidth = 9;
    for (let k = -3; k <= 3; k++) {
      g.beginPath(); g.moveTo(fx + k * W * 0.017, fy + H * 0.1); g.lineTo(fx + k * W * 0.021, fy + H * 0.175); g.stroke();
    }
    g.fillStyle = '#b3121b';
    g.beginPath(); g.ellipse(fx, fy + H * 0.085, W * 0.012, H * 0.012, 0, 0, Math.PI * 2); g.fill();
    // belly character: fortune
    g.fillStyle = '#efc65a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.round(H * 0.17)}px "Yu Mincho", "MS Mincho", "Yu Gothic", serif`;
    g.fillText('福', fx, H * 0.725);
  });
  const geo = new THREE.SphereGeometry(0.5, 96, 64);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.36) p.setY(i, -0.36);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.05 }));
  m.scale.set(1, 1.12, 0.96);
  m.position.y = 0.36 * 1.12;
  const g = new THREE.Group(); g.add(m); shadowAll(g);
  return g;
}

/* ---------- Matryoshka ---------- */
const PROFILE = [[0, 0], [0.006, 0.34], [0.04, 0.41], [0.14, 0.455], [0.28, 0.47], [0.44, 0.43], [0.56, 0.34], [0.62, 0.305], [0.7, 0.33], [0.82, 0.3], [0.92, 0.2], [0.98, 0.08], [1, 0]];
function rAt(t) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [t1, r1] = PROFILE[i], [t0, r0] = PROFILE[i - 1];
    if (t <= t1) return r0 + ((t - t0) / (t1 - t0)) * (r1 - r0);
  }
  return 0;
}
let dollGeo;
function dollGeometry() {
  if (dollGeo) return dollGeo;
  const curve = new THREE.SplineCurve(PROFILE.map(([t, r]) => new THREE.Vector2(r, t)));
  const pts = curve.getSpacedPoints(140).map((v) => new THREE.Vector2(Math.max(0, v.x), THREE.MathUtils.clamp(v.y, 0, 1)));
  pts[0].set(0, 0); pts[pts.length - 1].set(0, 1);
  const geo = new THREE.LatheGeometry(pts, 96, Math.PI, Math.PI * 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, pos.getY(i));
  geo.computeVertexNormals();
  return (dollGeo = geo);
}
function flower(g, x, y, rx, ry, petal, centre, n = 6) {
  g.fillStyle = petal;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * rx * 0.55, y + Math.sin(a) * ry * 0.55, rx * 0.42, ry * 0.3, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = centre; g.beginPath(); g.ellipse(x, y, rx * 0.28, ry * 0.28, 0, 0, Math.PI * 2); g.fill();
}
function dollTexture(c) {
  return canvasTex(2048, 1024, (g, W, H) => {
    const Y = (t) => (1 - t) * H;
    const px = (t, m) => (m * W) / (2 * Math.PI * Math.max(rAt(t), 0.05));
    const py = (m) => m * H;
    const cx = W * 0.5;
    g.fillStyle = c.body; g.fillRect(0, 0, W, H);
    g.fillStyle = c.scarf; g.fillRect(0, 0, W, Y(0.6));
    // scarf dots
    g.fillStyle = c.dots;
    for (let x = 30; x < W; x += 90) for (let t = 0.66; t < 0.97; t += 0.07) {
      g.beginPath(); g.arc(x + ((t * 100) % 2 ? 0 : 45), Y(t), 9, 0, Math.PI * 2); g.fill();
    }
    // trims
    g.fillStyle = c.trim; g.fillRect(0, Y(0.605), W, 14);
    g.fillStyle = c.dark; g.fillRect(0, Y(0.04), W, H - Y(0.04));
    // apron with a bouquet
    g.fillStyle = c.apron;
    g.beginPath(); g.ellipse(cx, Y(0.31), px(0.31, 0.27), py(0.25), 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c.trim; g.lineWidth = 10; g.stroke();
    g.strokeStyle = '#2f6b2f'; g.lineWidth = 8;
    for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(cx, Y(0.12)); g.quadraticCurveTo(cx + s * px(0.25, 0.06), Y(0.25), cx + s * px(0.32, 0.12), Y(0.32 - Math.abs(s) * 0.06)); g.stroke(); }
    g.fillStyle = '#3d8a3a';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * px(0.2, 0.07), Y(0.2), px(0.2, 0.05), py(0.025), s * 0.6, 0, Math.PI * 2); g.fill(); }
    flower(g, cx, Y(0.35), px(0.35, 0.1), py(0.1), c.flower, c.flowerMid, 7);
    flower(g, cx - px(0.27, 0.13), Y(0.27), px(0.27, 0.07), py(0.07), c.flower2, c.flowerMid, 6);
    flower(g, cx + px(0.27, 0.13), Y(0.27), px(0.27, 0.07), py(0.07), c.flower2, c.flowerMid, 6);
    // face
    const ft = 0.775;
    g.fillStyle = '#6b3b1f';
    g.beginPath(); g.ellipse(cx, Y(ft + 0.03), px(ft, 0.155), py(0.12), 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f9e3cf';
    g.beginPath(); g.ellipse(cx, Y(ft), px(ft, 0.14), py(0.115), 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c.trim; g.lineWidth = 10;
    g.beginPath(); g.ellipse(cx, Y(ft + 0.01), px(ft, 0.17), py(0.14), 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#6b3b1f';
    g.beginPath(); g.ellipse(cx, Y(ft + 0.085), px(ft, 0.12), py(0.045), 0, 0, Math.PI); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#1d2a4a';
      g.beginPath(); g.ellipse(cx + s * px(ft, 0.048), Y(ft + 0.012), px(ft, 0.016), py(0.02), 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(226,92,92,0.55)';
      g.beginPath(); g.arc(cx + s * px(ft, 0.078), Y(ft - 0.03), py(0.024), 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#c8202c';
    g.beginPath(); g.ellipse(cx, Y(ft - 0.055), px(ft, 0.022), py(0.011), 0, 0, Math.PI * 2); g.fill();
    // scarf knot
    g.fillStyle = c.knot;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(cx, Y(0.61)); g.lineTo(cx + s * px(0.6, 0.09), Y(0.55)); g.lineTo(cx + s * px(0.6, 0.04), Y(0.52)); g.closePath(); g.fill();
    }
  });
}
const DOLL_COLOURS = [
  { body: '#c41e2a', scarf: '#f0b429', dots: '#c41e2a', trim: '#e9c46a', dark: '#5a1015', apron: '#fbf3e2', flower: '#d62839', flower2: '#2a5caa', flowerMid: '#f6c445', knot: '#d99a1e' },
  { body: '#2a5caa', scarf: '#c41e2a', dots: '#f6c445', trim: '#f6c445', dark: '#152d55', apron: '#fbf3e2', flower: '#c41e2a', flower2: '#f0b429', flowerMid: '#2a5caa', knot: '#9e1620' },
  { body: '#2f7d46', scarf: '#f0b429', dots: '#c41e2a', trim: '#e9c46a', dark: '#173f23', apron: '#fbf3e2', flower: '#c41e2a', flower2: '#2a5caa', flowerMid: '#f6c445', knot: '#d99a1e' },
  { body: '#e0a21b', scarf: '#c41e2a', dots: '#fbf3e2', trim: '#7a1a14', dark: '#6b4a0b', apron: '#fbf3e2', flower: '#c41e2a', flower2: '#2f7d46', flowerMid: '#2a5caa', knot: '#9e1620' },
  { body: '#c41e2a', scarf: '#2f7d46', dots: '#f6c445', trim: '#f6c445', dark: '#5a1015', apron: '#fbf3e2', flower: '#2a5caa', flower2: '#f0b429', flowerMid: '#c41e2a', knot: '#1d5530' },
];
function makeMatryoshkaSet() {
  const g = new THREE.Group();
  const sizes = [0.85, 0.7, 0.56, 0.44, 0.33];
  const d = sizes.map((s) => s * 0.94);
  let x = -(d.reduce((a, b) => a + b, 0) + 0.08 * (sizes.length - 1)) / 2;
  sizes.forEach((s, i) => {
    const m = new THREE.Mesh(dollGeometry(), new THREE.MeshStandardMaterial({ map: dollTexture(DOLL_COLOURS[i]), roughness: 0.3 }));
    m.scale.setScalar(s);
    m.position.x = x + d[i] / 2;
    x += d[i] + 0.08;
    g.add(m);
  });
  shadowAll(g);
  return g;
}

/* ---------- Nakshi Kantha ---------- */
function kanthaTexture() {
  return canvasTex(2048, 1408, (g, W, H) => {
    g.fillStyle = '#efe4cc'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(110,85,55,${rand() * 0.06})`; g.fillRect(rand() * W, rand() * H, 1 + rand() * 3, 1); }
    g.lineCap = 'round';
    // background quilting rows
    g.strokeStyle = 'rgba(160,138,105,0.4)'; g.lineWidth = 2; g.setLineDash([9, 9]);
    for (let y = 14; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const RED = '#b0242a', BLUE = '#233f78', GREEN = '#2e6a3b', YEL = '#cf962e', BLK = '#2a2520';
    const st = (col, w = 5, dash = [14, 8]) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); };
    // borders
    for (const [i, col] of [[36, RED], [52, RED], [140, BLUE], [156, BLUE]]) { st(col); g.strokeRect(i, i, W - 2 * i, H - 2 * i); }
    st(GREEN, 5, [12, 7]);
    const wave = (horizontal, fixed) => {
      g.beginPath();
      const len = horizontal ? W : H;
      for (let a = 96; a <= len - 96; a += 4) {
        const o = fixed + Math.sin(a / 24) * 22;
        const [x, y] = horizontal ? [a, o] : [o, a];
        a === 96 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    };
    wave(true, 96); wave(true, H - 96); wave(false, 96); wave(false, W - 96);
    const cx = W / 2, cy = H / 2;
    // petal helper with nested fill rows
    const petals = (n, rIn, len, wid, cols, rot = 0) => {
      for (let i = 0; i < n; i++) {
        g.save(); g.translate(cx, cy); g.rotate(rot + (i / n) * Math.PI * 2);
        cols.forEach((col, k) => {
          const s = 1 - k * 0.26;
          st(col, 5);
          g.beginPath();
          g.moveTo(rIn + len * (1 - s) * 0.5, 0);
          g.quadraticCurveTo(rIn + len * 0.5, -wid * s, rIn + len - len * (1 - s) * 0.3, 0);
          g.quadraticCurveTo(rIn + len * 0.5, wid * s, rIn + len * (1 - s) * 0.5, 0);
          g.stroke();
        });
        g.restore();
      }
    };
    // lotus
    st(GREEN, 5, [6, 10]); g.beginPath(); g.arc(cx, cy, 480, 0, Math.PI * 2); g.stroke();
    st(GREEN, 4, [12, 8]);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * 450, cy + Math.sin(a) * 450, 22, 9, a + Math.PI / 2, 0, Math.PI * 2); g.stroke(); }
    petals(16, 250, 170, 62, [RED, RED, YEL]);
    petals(8, 120, 150, 70, [BLUE, BLUE, RED], Math.PI / 8);
    for (let r = 18, k = 0; r <= 112; r += 13, k++) { st(k % 2 ? RED : YEL, 5, [10, 7]); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
    // paisleys in the corners
    const paisley = (x, y, rot) => {
      [[BLUE, 1], [RED, 0.72], [YEL, 0.45], [GREEN, 0.22]].forEach(([col, s]) => {
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); st(col, 5 / s, [14 / s, 8 / s]);
        g.beginPath(); g.moveTo(0, 80);
        g.bezierCurveTo(-110, 80, -110, -80, 0, -80);
        g.bezierCurveTo(80, -80, 110, -140, 70, -190);
        g.bezierCurveTo(150, -130, 130, 50, 0, 80);
        g.stroke(); g.restore();
      });
    };
    paisley(380, 330, -0.5); paisley(W - 380, 330, 0.5 + Math.PI / 2); paisley(380, H - 330, -Math.PI / 2 - 0.4); paisley(W - 380, H - 330, Math.PI + 0.5);
    // trees of life
    const tree = (x) => {
      const y0 = cy + 230, y1 = cy - 230;
      st(BLK, 6); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
      for (let k = 0; k < 5; k++) {
        const y = y0 - 70 - k * 75, sp = 120 - k * 18;
        for (const s of [-1, 1]) {
          st(BLK, 5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * sp * 0.5, y - 10, x + s * sp, y - 55); g.stroke();
          st(GREEN, 5, [10, 6]); g.beginPath(); g.ellipse(x + s * sp, y - 65, 18, 34, s * 0.5, 0, Math.PI * 2); g.stroke();
          st(RED, 4, [8, 6]); g.beginPath(); g.arc(x + s * sp * 0.55, y - 30, 10, 0, Math.PI * 2); g.stroke();
        }
      }
      st(RED, 6);
      g.beginPath(); g.moveTo(x - 70, y0); g.lineTo(x + 70, y0); g.lineTo(x + 48, y0 + 90); g.lineTo(x - 48, y0 + 90); g.closePath(); g.stroke();
      st(YEL, 5); g.beginPath(); g.moveTo(x - 55, y0 + 30); g.lineTo(x + 55, y0 + 30); g.stroke();
    };
    tree(370); tree(W - 370);
    // fish pairs
    const fish = (x, y, dir, col) => {
      st(col, 6);
      g.beginPath(); g.ellipse(x, y, 95, 40, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(x - dir * 95, y); g.lineTo(x - dir * 150, y - 40); g.lineTo(x - dir * 150, y + 40); g.closePath(); g.stroke();
      st(BLK, 5, [6, 5]); g.beginPath(); g.arc(x + dir * 55, y - 8, 8, 0, Math.PI * 2); g.stroke();
      st(col, 4, [8, 8]); for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(x + k * 30, y, 22, -0.9, 0.9); g.stroke(); }
    };
    fish(cx - 160, 270, 1, BLUE); fish(cx + 160, 270, -1, RED);
    fish(cx - 160, H - 270, 1, RED); fish(cx + 160, H - 270, -1, BLUE);
    // suns
    const sunM = (x, y) => {
      st(YEL, 6); g.beginPath(); g.arc(x, y, 48, 0, Math.PI * 2); g.stroke();
      st(RED, 5, [10, 6]); g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.stroke();
      st(YEL, 5, [10, 6]);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * 62, y + Math.sin(a) * 62); g.lineTo(x + Math.cos(a) * 96, y + Math.sin(a) * 96); g.stroke(); }
    };
    sunM(cx - 560, 300); sunM(cx + 560, 300); sunM(cx - 560, H - 300); sunM(cx + 560, H - 300);
    // small flowers
    for (const [x, y] of [[640, 640], [W - 640, 640], [640, H - 620], [W - 640, H - 620], [cx, 560], [cx, H - 560], [560, cy], [W - 560, cy]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2; st(i % 2 ? RED : BLUE, 4, [8, 6]);
        g.beginPath(); g.ellipse(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 16, 8, a, 0, Math.PI * 2); g.stroke();
      }
    }
    g.setLineDash([]);
  });
}
function makeKantha() {
  const g = new THREE.Group();
  const w = 3.4, h = 2.34;
  const geo = new THREE.PlaneGeometry(w, h, 80, 50);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const sag = (1 - (y + h / 2) / h) * 0.6 + 0.4;
    p.setZ(i, Math.sin(x * 3.2) * 0.028 * sag + Math.sin(x * 9 + y * 2) * 0.006);
  }
  geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: kanthaTexture(), roughness: 0.95, side: THREE.DoubleSide }));
  cloth.position.y = 3.12 - h / 2;
  g.add(cloth);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.55 });
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 3.35, 16), frameMat); post.position.set(s * 1.9, 3.35 / 2, -0.05); g.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.7), frameMat); foot.position.set(s * 1.9, 0.03, -0.05); g.add(foot);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.95, 16), frameMat); rod.rotation.z = Math.PI / 2; rod.position.set(0, 3.16, 0); g.add(rod);
  shadowAll(g);
  return g;
}

/* ---------- place exhibits ---------- */
const pickables = [];
const exhibitGroups = {};
function place(stopIndex, object, plinthObj, labelY) {
  const s = STOPS[stopIndex];
  const g = new THREE.Group();
  if (plinthObj) g.add(plinthObj);
  g.add(object);
  g.position.copy(s.pos);
  g.lookAt(V(s.stop.x, 0, s.stop.z));
  g.userData.stop = stopIndex;
  scene.add(g);
  exhibitGroups[s.id] = g;
  pickables.push(g);
  spot(s.pos);
  const el = document.createElement('button');
  el.className = 'lbl';
  el.type = 'button';
  el.innerHTML = `<span class="lbl-country">${s.country}</span><span class="lbl-name">${s.name}</span>`;
  el.addEventListener('click', () => focusExhibit(stopIndex));
  const lbl = new CSS2DObject(el);
  lbl.position.set(s.pos.x, labelY, s.pos.z);
  scene.add(lbl);
}
{
  const d = makeDaruma(); d.position.y = 1.0;
  place(1, d, plinth(1.4, 1.0, 1.4, 1.3), 2.75);
  const m = makeMatryoshkaSet(); m.position.y = 0.9;
  place(2, m, plinth(3.4, 0.9, 1.3, 1.2), 2.55);
  place(3, makeKantha(), null, 3.75);
}

/* ---------- route ---------- */
const curve = new THREE.CatmullRomCurve3(ROUTE, true, 'centripetal');
const L = curve.getLength();
const routeMat = new THREE.MeshBasicMaterial({ color: ACCENT });
const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 700, 0.028, 8, true), routeMat);
tube.position.y = 0.012;
scene.add(tube);
const chevGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.17), new THREE.Vector2(-0.13, -0.08), new THREE.Vector2(0, -0.01), new THREE.Vector2(0.13, -0.08)]));
const chevMat = new THREE.MeshBasicMaterial({ color: ACCENT, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
const chevrons = [];
for (let d = 0.6; d < L; d += 1.1) {
  const u = d / L, p = curve.getPointAt(u), t = curve.getTangentAt(u);
  const holder = new THREE.Group();
  const c = new THREE.Mesh(chevGeo, chevMat); c.rotation.x = Math.PI / 2; holder.add(c);
  holder.position.set(p.x, 0.016, p.z);
  holder.rotation.y = Math.atan2(t.x, t.z);
  scene.add(holder); chevrons.push(holder);
}
// arc length of each stop along the route
const stopS = STOPS.map((s, i) => {
  if (i === 0) return 0;
  let best = 0, bd = Infinity;
  for (let k = 0; k <= 4000; k++) { const d = curve.getPointAt(k / 4000).distanceToSquared(s.stop); if (d < bd) { bd = d; best = k / 4000; } }
  return best * L;
});
const rings = STOPS.map((s, i) => {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.37, 56), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  r.rotation.x = -Math.PI / 2; r.position.set(s.stop.x, 0.018, s.stop.z);
  scene.add(r);
  const el = document.createElement('span');
  el.className = 'stop-tag';
  el.textContent = s.tag;
  const tag = new CSS2DObject(el); tag.position.set(s.stop.x + 0.55, 0.05, s.stop.z + 0.3); scene.add(tag);
  return r;
});

/* ---------- visitors following MuseBot ---------- */
const obstacles = [];
function solidAt(g, x, z, r) { g.updateMatrixWorld(true); const p = g.localToWorld(V(x, 0, z)); obstacles.push({ x: p.x, z: p.z, r }); }
solidAt(exhibitGroups.daruma, 0, 0, 0.92);
for (const x of [-1.15, 0, 1.15]) solidAt(exhibitGroups.matryoshka, x, 0, 0.72);
for (const x of [-1.9, 1.9]) solidAt(exhibitGroups.kantha, x, -0.05, 0.4);
for (const x of [-0.85, 0, 0.85]) solidAt(bench, x, 0, 0.4);
const visitors = createVisitors({
  scene, curve, L, stops: STOPS, stopS, obstacles,
  bounds: { x: ROOM.w / 2, z0: -ROOM.d / 2, z1: ROOM.d / 2 - 0.2, h: ROOM.h },
  hud: { root: document.getElementById('motion'), list: document.getElementById('motion-list'), bot: document.getElementById('motion-bot') },
});

/* ---------- MuseBot ---------- */
function makeRobot() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf3f2ee, roughness: 0.32, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24272d, roughness: 0.55 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x0b2a33, emissive: 0x3fd8ff, emissiveIntensity: 2.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.24, 48), dark); base.position.y = 0.17; g.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.018, 8, 64), glow); ring.rotation.x = Math.PI / 2; ring.position.y = 0.29; g.add(ring);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 24), dark); w.rotation.z = Math.PI / 2; w.position.set(s * 0.39, 0.12, 0); g.add(w);
  }
  const bodyPts = [[0, 0.29], [0.37, 0.29], [0.37, 0.36], [0.33, 0.7], [0.27, 1.02], [0.2, 1.08], [0, 1.08]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 48), white); g.add(body);
  const screenTex = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#0e1418'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3fd8ff'; c.font = '600 64px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('MuseBot', w / 2, h / 2 - 20);
    c.fillStyle = '#9fb4bd'; c.font = '400 34px "Segoe UI", sans-serif'; c.fillText('museum guide', w / 2, h / 2 + 50);
  });
  const screen = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.23, 0.03, 3, 0.012), [dark, dark, dark, dark, new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.7 }), dark]);
  screen.position.set(0, 0.72, 0.31); screen.rotation.x = -0.2; g.add(screen);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.3, 6, 12), white);
    arm.position.set(s * 0.34, 0.78, 0.02); arm.rotation.z = s * 0.25; g.add(arm);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.1, 20), dark); neck.position.y = 1.12; g.add(neck);
  const head = new THREE.Group(); head.position.y = 1.33; g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 40, 28), white); skull.scale.set(1.15, 0.92, 1); head.add(skull);
  const visor = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.2, 0.06, 3, 0.05), dark); visor.position.set(0, 0, 0.2); head.add(visor);
  const eyes = new THREE.Group(); eyes.position.set(0, 0.01, 0.235); head.add(eyes);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.04, 4, 10), glow); e.position.x = s * 0.075; eyes.add(e);
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), dark); ant.position.set(0, 0.28, 0); head.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshStandardMaterial({ color: 0x331a05, emissive: ACCENT, emissiveIntensity: 2 })); tip.position.set(0, 0.37, 0); head.add(tip);
  shadowAll(g);
  const el = document.createElement('span'); el.className = 'bot-tag'; el.textContent = 'MuseBot';
  const tag = new CSS2DObject(el); tag.position.y = 1.95; g.add(tag);
  return { g, head, eyes, tip, ring };
}
/* ---------- MuseBot: the real model (assets/MuseBot.glb, embedded in musebot-model.js) ---------- */
const bot = { g: new THREE.Group(), real: false, height: 1.7, radius: 0.45, wheels: [], screenLocal: V(0, 0, 1) };
scene.add(bot.g);
const botTagEl = document.createElement('span'); botTagEl.className = 'bot-tag'; botTagEl.textContent = 'MuseBot';
const botLabel = new CSS2DObject(botTagEl); bot.g.add(botLabel);

// the tablet display, drawn live
const screenCanvas = document.createElement('canvas');
screenCanvas.width = 1024; screenCanvas.height = 764;
const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
// this model's screen UVs expect the default flipY
screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
function drawScreen(kind, i) {
  const g = screenCanvas.getContext('2d'), W = screenCanvas.width, H = screenCanvas.height, st = STOPS[i];
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f1d26'); bg.addColorStop(1, '#060d12');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const F = (w, px) => `${w} ${px}px "Segoe UI", "Yu Gothic", "Nirmala UI", sans-serif`;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = '#3fd8ff'; g.font = F(600, 44); g.fillText('MuseBot', 56, 90);
  g.textAlign = 'right'; g.fillStyle = '#8ea3ad'; g.font = F(400, 36);
  g.fillText(i === 0 && kind === 'at' ? 'Museum guide' : `Stop ${i} of ${STOPS.length - 1}`, W - 56, 90);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(56, 120, W - 112, 3);
  g.textAlign = 'left';
  if (kind === 'to') {
    g.fillStyle = '#8ea3ad'; g.font = F(400, 46); g.fillText('On my way to', 56, 250);
    g.fillStyle = '#ffffff'; g.font = F(600, 96); g.fillText(st.name, 56, 360);
    g.fillStyle = '#f08a24'; g.font = F(500, 50); g.fillText(st.country, 56, 440);
  } else if (i === 0) {
    g.fillStyle = '#ffffff'; g.font = F(600, 110); g.fillText('Welcome', 56, 300);
    g.fillStyle = '#c9d6dc'; g.font = F(400, 48); g.fillText('Three folk crafts:', 56, 400);
    g.fillText('Japan, Russia, Bangladesh', 56, 462);
  } else {
    g.fillStyle = '#f08a24'; g.font = F(500, 50); g.fillText(st.country, 56, 220);
    g.fillStyle = '#ffffff'; g.font = F(600, 96); g.fillText(st.name, 56, 330);
    g.fillStyle = '#c9d6dc'; g.font = F(400, 70); g.fillText(st.native, 56, 430);
  }
  // progress along the tour
  const n = STOPS.length - 1, gap = 16, bw = (W - 112 - gap * (n - 1)) / n;
  const done = kind === 'to' ? i - 1 : i;
  for (let k = 0; k < n; k++) {
    g.fillStyle = k < done ? '#f08a24' : k === done && kind === 'to' ? 'rgba(240,138,36,0.45)' : 'rgba(255,255,255,0.14)';
    g.fillRect(56 + k * (bw + gap), H - 150, bw, 12);
  }
  g.fillStyle = '#8ea3ad'; g.font = F(400, 38);
  g.fillText(kind === 'to' ? 'Please follow me' : 'Ask me a question', 56, H - 70);
  screenTex.needsUpdate = true;
}

function useFallback() {
  const f = makeRobot();
  bot.g.add(f.g);
  Object.assign(bot, { head: f.head, eyes: f.eyes, tip: f.tip, real: false });
  botLabel.visible = false;
}
function loadRealModel() {
  const b64 = window.MUSEBOT_GLB_B64;
  if (!b64) { useFallback(); return; }
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new GLTFLoader().parse(bytes.buffer, '', (gltf) => {
    const m = gltf.scene;
    // the file's root node already scales millimetres to metres
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3());
    // forward = towards the line-following IR sensors
    const sb = m.getObjectByName('sensor_bracket');
    const f = sb ? sb.getWorldPosition(new THREE.Vector3()).sub(c).setY(0) : V(0, 0, 1);
    if (f.lengthSq() < 1e-10) f.set(0, 0, 1);
    f.normalize();
    // wheels: re-pivot each on its centre so it can roll about the axle
    const axisW = V(f.z, 0, -f.x).normalize();
    (m.getObjectByName('wheels')?.children ?? []).slice().forEach((w) => {
      const wb = new THREE.Box3().setFromObject(w), wc = wb.getCenter(new THREE.Vector3()), size = wb.getSize(new THREE.Vector3());
      const pivot = new THREE.Group();
      w.parent.add(pivot);
      pivot.position.copy(w.parent.worldToLocal(wc.clone()));
      pivot.updateMatrixWorld(true);
      pivot.attach(w);
      const qInv = pivot.getWorldQuaternion(new THREE.Quaternion()).invert();
      bot.wheels.push({ pivot, axis: axisW.clone().applyQuaternion(qInv).normalize(), r: Math.max(size.y / 2, 0.01) });
    });
    // the tablet display shows the live tour screen
    const screen = m.getObjectByName('tablet_screen');
    let screenDir = f.clone();
    if (screen) {
      screen.material = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
      screenDir = V(0, 0, 1).transformDirection(screen.matrixWorld).setY(0).normalize();
    }
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const inner = new THREE.Group();
    m.position.set(-c.x, -box.min.y, -c.z);
    inner.add(m);
    inner.rotation.y = -Math.atan2(f.x, f.z); // model forward -> +z
    bot.g.add(inner);
    bot.screenLocal = screenDir.applyAxisAngle(V(0, 1, 0), inner.rotation.y);
    bot.real = true;
    bot.height = box.max.y - box.min.y;
    bot.radius = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    BASE_SPEED = 0.6;
    botLabel.position.y = bot.height + 0.12;
    console.info('MuseBot model loaded', { heightM: +bot.height.toFixed(3), radiusM: +bot.radius.toFixed(3), screenFacesForward: +bot.screenLocal.z.toFixed(2), wheels: bot.wheels.length });
  }, (err) => { console.error('MuseBot model failed to load, using the simple robot', err); useFallback(); });
}
loadRealModel();

/* ---------- UI ---------- */
const ui = {
  where: document.getElementById('where'), name: document.getElementById('name'), native: document.getElementById('native'),
  text: document.getElementById('text'), play: document.getElementById('play'), view: document.getElementById('view'),
  hint: document.getElementById('hint'), speed: document.getElementById('speed'), fx: document.getElementById('fx'), voice: document.getElementById('voice'), lang: document.getElementById('lang'), stops: [...document.querySelectorAll('[data-stop]')],
};
let lang = 'en';
function showInfo(i) {
  const s = STOPS[i], line = NARRATION[s.id][lang];
  ui.where.textContent = i === 0 ? 'Entrance' : `Stop ${i} of ${STOPS.length - 1}, ${s.country}`;
  ui.name.textContent = line.name;
  ui.native.textContent = s.native;
  ui.native.hidden = !s.native || lang === 'bn';
  ui.text.textContent = line.text;
  ui.name.lang = ui.text.lang = lang;
}
// clips are pre-rendered with the robot's own Piper voices (tools/voice.py)
const voice = new Audio();
let voiceOn = false;
const speaking = () => voiceOn && !voice.paused && !voice.ended;
function speak(i) {
  if (!voiceOn) return;
  voice.src = `assets/voice/${STOPS[i].id}.${lang}.mp3`;
  voice.play().catch(() => {});
}
// MuseBot waits at a stop until it has finished talking, then moves on shortly after
voice.addEventListener('ended', () => { timer = Math.min(timer, 1.5); });

/* ---------- tour state ---------- */
let s = 0, cur = 0, next = 1, state = 'paused', timer = STOPS[0].dwell, target = 0;
let playing = !reducedMotion, speedMul = 1, mode = 'overview';
let BASE_SPEED = 1.15;
// motion feedback from the visitors: MuseBot slows down, or waits, when they fall behind
let crowd = { lag: 0, ready: true }, botPace = 1, holdT = 0;
function arrive(i) {
  cur = i; state = 'paused'; timer = STOPS[i].dwell;
  showInfo(i);
  drawScreen('at', i);
  ui.stops.forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.stop) === i)));
  speak(i);
}
function jumpTo(i) { s = stopS[i]; arrive(i); }
arrive(0);

ui.play.addEventListener('click', () => {
  playing = !playing;
  if (!playing) voice.pause(); else if (voiceOn && state === 'paused' && voice.src && !voice.ended) voice.play().catch(() => {});
  ui.play.textContent = playing ? 'Pause' : 'Play'; ui.play.setAttribute('aria-pressed', String(!playing));
});
ui.play.textContent = playing ? 'Pause' : 'Play';
/* camera views: orbit the room, follow MuseBot (drag to orbit it), or fly freely */
const VIEWS = {
  overview: { label: 'Orbit', hint: 'Drag to orbit, right-drag to pan, scroll to zoom, click an exhibit for its story. R resets.' },
  follow: { label: 'Follow MuseBot', hint: 'Drag to orbit MuseBot as it drives, scroll to zoom. R returns to the automatic camera.' },
  free: { label: 'Free fly', hint: 'Click the scene for mouse look (Esc frees the cursor), or drag to look. W A S D or arrows to walk, Q and E for down and up, Shift to go faster.' },
};
const fly = { yaw: 0, pitch: 0, vel: V(0, 0, 0) };
const FLY_START = { pos: V(0, 1.6, 9.4), look: V(0, 1.2, 0) }; // eye level at the entrance
const flypad = document.getElementById('flypad');
const keys = new Set();
let followManual = false;
function setMode(m) {
  mode = m;
  ui.view.textContent = `View: ${VIEWS[m].label}`;
  ui.hint.textContent = VIEWS[m].hint;
  controls.enabled = m !== 'free';
  flyGoal = null; followManual = false; keys.clear(); fly.vel.set(0, 0, 0);
  controls.target.copy(lookTarget);
  flypad.hidden = m !== 'free';
  if (m !== 'free' && document.pointerLockElement) document.exitPointerLock();
  if (m === 'free') {
    // from the far overview, drop in at eye level so moving is visible straight away
    if (camera.position.y > 4.5 || Math.abs(camera.position.z) > 10 || Math.abs(camera.position.x) > 13) { camera.position.copy(FLY_START.pos); lookTarget.copy(FLY_START.look); }
    const d = lookTarget.clone().sub(camera.position).normalize();
    fly.yaw = Math.atan2(-d.x, -d.z); fly.pitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
  }
}
ui.view.addEventListener('click', () => setMode(mode === 'overview' ? 'follow' : mode === 'follow' ? 'free' : 'overview'));
ui.speed.addEventListener('click', () => { speedMul = speedMul === 1 ? 2 : speedMul === 2 ? 0.5 : 1; ui.speed.textContent = `Speed ${speedMul}x`; });
ui.fx.addEventListener('click', () => {
  const on = ui.fx.getAttribute('aria-pressed') !== 'true';
  ui.fx.setAttribute('aria-pressed', String(on));
  visitors.setFeedback(on);
});
ui.voice.addEventListener('click', () => {
  voiceOn = !voiceOn; ui.voice.setAttribute('aria-pressed', String(voiceOn)); ui.voice.textContent = voiceOn ? 'Voice on' : 'Voice off';
  if (voiceOn && state === 'paused') speak(cur); else voice.pause();
});
ui.lang.addEventListener('click', () => {
  lang = lang === 'en' ? 'bn' : 'en';
  ui.lang.textContent = lang === 'en' ? 'English' : 'বাংলা';
  showInfo(cur);
  if (state === 'paused') speak(cur);
});
ui.stops.forEach((b) => b.addEventListener('click', () => jumpTo(Number(b.dataset.stop))));

/* ---------- camera helpers ---------- */
const lookTarget = controls.target.clone();
let flyGoal = null;
controls.addEventListener('start', () => { flyGoal = null; if (mode === 'follow' && !followManual) { followManual = true; controls.target.copy(lookTarget); } });
setMode('overview');

// free fly input: drag to look, keys to move, wheel to glide forward
const FLY_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
// by character too, for keyboard layouts that report no physical key code
const KEY_CHARS = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', q: 'KeyQ', e: 'KeyE', r: 'KeyR', shift: 'ShiftLeft', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight' };
const keyOf = (e) => (FLY_KEYS.has(e.code) || e.code === 'KeyR' ? e.code : KEY_CHARS[(e.key || '').toLowerCase()]);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.pointerLockElement) { document.exitPointerLock(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = keyOf(e);
  if (k === 'KeyR') {
    if (mode === 'follow') followManual = false;
    else if (mode === 'overview') flyGoal = { pos: HOME.pos.clone(), target: HOME.target.clone() };
    else { camera.position.copy(FLY_START.pos); lookTarget.copy(FLY_START.look); setMode('free'); }
    return;
  }
  if (mode === 'free' && FLY_KEYS.has(k)) { keys.add(k); e.preventDefault(); }
});
addEventListener('keyup', (e) => { keys.delete(e.code); keys.delete(keyOf(e)); if (!e.shiftKey) { keys.delete('ShiftLeft'); keys.delete('ShiftRight'); } });
// on-screen fly buttons: hold to move
for (const btn of flypad.querySelectorAll('[data-key]')) {
  const k = btn.dataset.key;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); keys.add(k); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, () => keys.delete(k));
}
addEventListener('blur', () => keys.clear());
// mouse look: in free fly a click captures the cursor, so moving the mouse turns the camera; Esc gives it back
const crosshair = document.getElementById('crosshair');
const mouseLook = () => document.pointerLockElement === labelRenderer.domElement;
function lockCursor() {
  try { const r = labelRenderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* not supported here: dragging still works */ }
}
document.addEventListener('pointerlockchange', () => {
  const on = mouseLook();
  crosshair.hidden = !on;
  keys.clear();
  if (mode === 'free') ui.hint.textContent = on ? 'Mouse look on: move the mouse to look, click to read the exhibit under the crosshair. Esc frees the cursor.' : VIEWS.free.hint;
});
document.addEventListener('mousemove', (e) => {
  if (!mouseLook()) return;
  fly.yaw -= e.movementX * 0.0024;
  fly.pitch = THREE.MathUtils.clamp(fly.pitch - e.movementY * 0.0024, -1.55, 1.55);
});
let lookDrag = null;
labelRenderer.domElement.addEventListener('pointerdown', (e) => {
  if (mode !== 'free' || mouseLook()) return;
  lookDrag = [e.clientX, e.clientY];
  labelRenderer.domElement.setPointerCapture(e.pointerId);
});
labelRenderer.domElement.addEventListener('pointermove', (e) => {
  if (mode !== 'free' || !lookDrag) return;
  fly.yaw -= (e.clientX - lookDrag[0]) * 0.0042;
  fly.pitch = THREE.MathUtils.clamp(fly.pitch - (e.clientY - lookDrag[1]) * 0.0042, -1.55, 1.55);
  lookDrag = [e.clientX, e.clientY];
});
addEventListener('pointerup', () => { lookDrag = null; });
labelRenderer.domElement.addEventListener('wheel', (e) => {
  if (mode !== 'free') return;
  fly.vel.addScaledVector(V(-Math.sin(fly.yaw) * Math.cos(fly.pitch), Math.sin(fly.pitch), -Math.cos(fly.yaw) * Math.cos(fly.pitch)), -Math.sign(e.deltaY) * 2.2);
}, { passive: true });
function focusExhibit(i) {
  showInfo(i);
  if (mode !== 'overview') return;
  const s2 = STOPS[i];
  const dir = s2.stop.clone().sub(s2.pos).setY(0).normalize();
  flyGoal = { pos: s2.pos.clone().addScaledVector(dir, 6.2).setY(3.4), target: s2.pos.clone().setY(1.4) };
}
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
labelRenderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
labelRenderer.domElement.addEventListener('pointerup', (e) => {
  if (mode === 'free' && !mouseLook()) {
    // a click (not a drag) in free fly turns mouse look on
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) <= 5 && e.pointerType === 'mouse') lockCursor();
    return;
  }
  if (mouseLook()) ptr.set(0, 0); // pick under the crosshair
  else if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  else ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables, true)[0];
  if (!hit) return;
  let o = hit.object; while (o && o.userData.stop === undefined) o = o.parent;
  if (o) focusExhibit(o.userData.stop);
});

/* ---------- loop ---------- */
const dampAngle = (a, b, k, dt) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); };
const clock = new THREE.Timer();
let yaw = 0, blinkT = 2;
function tick(now) {
  clock.update(now);
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.getElapsed();
  if (playing) {
    if (state === 'paused') {
      if (!speaking()) timer -= dt * speedMul;
      if (timer <= 0 && (crowd.ready || (holdT += dt * speedMul) > 8)) { holdT = 0; state = 'moving'; next = (cur + 1) % STOPS.length; target = next === 0 ? L : stopS[next]; drawScreen(next === 0 ? 'at' : 'to', next); }
    } else {
      botPace += (THREE.MathUtils.clamp(1 - (crowd.lag - 1.1) / 2.4, 0, 1) - botPace) * (1 - Math.exp(-3 * dt));
      const step = BASE_SPEED * speedMul * dt * botPace;
      s += step;
      for (const w of bot.wheels) w.pivot.rotateOnAxis(w.axis, step / w.r);
      if (s >= target) { s = target % L; arrive(next); }
    }
  }
  const u = (((s / L) % 1) + 1) % 1;
  const p = curve.getPointAt(u), tan = curve.getTangentAt(u);
  bot.g.position.set(p.x, 0, p.z);
  let wantYaw = Math.atan2(tan.x, tan.z);
  // the real MuseBot follows the tape, so it keeps the route heading at a stop
  if (!bot.real && state === 'paused' && STOPS[cur].pos) { const e = STOPS[cur].pos; wantYaw = Math.atan2(e.x - p.x, e.z - p.z); }
  yaw = dampAngle(yaw, wantYaw, 4, dt);
  bot.g.rotation.y = yaw;
  const botMsg = !playing ? 'paused'
    : state === 'moving' ? (botPace < 0.12 ? 'waiting for the visitors to catch up' : botPace < 0.9 ? `slowing down, visitors ${crowd.lag.toFixed(1)} m behind` : `guiding at ${(BASE_SPEED * speedMul * botPace).toFixed(2)} m/s`)
    : timer <= 0 && !crowd.ready ? 'waiting for the visitors to gather' : cur ? `presenting ${STOPS[cur].name}` : 'welcoming the visitors';
  crowd = visitors.update(dt * speedMul, dt, { s, state, cur, time, botPos: bot.g.position, botRadius: bot.radius, botHeight: bot.height, botMsg });
  if (!reducedMotion) {
    const nextRing = rings[(cur + 1) % rings.length];
    rings.forEach((r) => r.scale.setScalar(1));
    nextRing.scale.setScalar(1 + Math.sin(time * 3) * 0.08);
  }
  if (!reducedMotion && bot.head) {
    bot.head.position.y = 1.33 + Math.sin(time * 2.2) * 0.012;
    bot.head.rotation.z = state === 'paused' ? Math.sin(time * 1.3) * 0.06 : 0;
    blinkT -= dt;
    bot.eyes.scale.y = blinkT < 0.12 ? 0.15 : 1;
    if (blinkT < 0) blinkT = 2 + rand() * 3;
    bot.tip.material.emissiveIntensity = 1 + (Math.sin(time * 4) > 0 ? 1.6 : 0);
  }
  if (mode === 'free') {
    const f = V(-Math.sin(fly.yaw) * Math.cos(fly.pitch), Math.sin(fly.pitch), -Math.cos(fly.yaw) * Math.cos(fly.pitch));
    const r = V(Math.cos(fly.yaw), 0, -Math.sin(fly.yaw));
    const ahead = V(-Math.sin(fly.yaw), 0, -Math.cos(fly.yaw)); // walk level, whatever the pitch
    const want = V(0, 0, 0), k = (c) => keys.has(c);
    if (k('KeyW') || k('ArrowUp')) want.add(ahead);
    if (k('KeyS') || k('ArrowDown')) want.sub(ahead);
    if (k('KeyD') || k('ArrowRight')) want.add(r);
    if (k('KeyA') || k('ArrowLeft')) want.sub(r);
    if (k('KeyE')) want.y += 1;
    if (k('KeyQ')) want.y -= 1;
    if (want.lengthSq() > 0) want.normalize().multiplyScalar(k('ShiftLeft') || k('ShiftRight') ? 12 : 4);
    // a little inertia so starts and stops ease in and out
    fly.vel.lerp(want, 1 - Math.exp(-(want.lengthSq() > 0 ? 6 : 4) * dt));
    camera.position.addScaledVector(fly.vel, dt);
    camera.position.set(THREE.MathUtils.clamp(camera.position.x, -40, 40), THREE.MathUtils.clamp(camera.position.y, 0.15, 30), THREE.MathUtils.clamp(camera.position.z, -40, 40));
    camera.rotation.set(fly.pitch, fly.yaw, 0);
    lookTarget.copy(camera.position).addScaledVector(f, 4);
  } else if (mode === 'follow' && followManual) {
    // the user sets the angle and distance; the pivot rides along with MuseBot
    const anchor = bot.g.position.clone().add(V(0, bot.real ? bot.height * 0.9 : 1.1, 0));
    const delta = anchor.sub(controls.target).multiplyScalar(1 - Math.exp(-5 * dt));
    controls.target.add(delta); camera.position.add(delta);
    controls.update();
    lookTarget.copy(controls.target);
  } else if (mode === 'follow') {
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    let desired, look;
    if (bot.real) {
      // small robot: chase low behind it while driving; at a stop, swing round to read its display
      if (state === 'paused') {
        const scr = bot.screenLocal.clone().applyAxisAngle(V(0, 1, 0), yaw);
        const side = V(scr.z, 0, -scr.x).multiplyScalar(0.35);
        desired = bot.g.position.clone().addScaledVector(scr, 1.25).add(side).add(V(0, 0.72, 0));
        look = bot.g.position.clone().add(V(0, bot.height * 0.75, 0));
      } else {
        // pulled back and to one side so the two visitors walking behind stay in shot
        const right = V(-fwd.z, 0, fwd.x);
        desired = bot.g.position.clone().addScaledVector(fwd, -4.3).addScaledVector(right, 1.5).add(V(0, 2.1, 0));
        look = bot.g.position.clone().addScaledVector(fwd, -0.9).add(V(0, 0.55, 0));
      }
    } else {
      desired = bot.g.position.clone().addScaledVector(fwd, -4.4).add(V(0, 2.7, 0));
      look = bot.g.position.clone().addScaledVector(fwd, 2.6).add(V(0, 1.1, 0));
    }
    camera.position.lerp(desired, 1 - Math.exp(-3 * dt));
    lookTarget.lerp(look, 1 - Math.exp(-4 * dt));
    camera.lookAt(lookTarget);
    controls.target.copy(lookTarget);
  } else {
    if (flyGoal) {
      const k = 1 - Math.exp(-2.5 * dt);
      camera.position.lerp(flyGoal.pos, k); controls.target.lerp(flyGoal.target, k);
      if (camera.position.distanceTo(flyGoal.pos) < 0.05) flyGoal = null;
    }
    controls.update();
    lookTarget.copy(controls.target);
  }
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(tick);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
});
document.documentElement.classList.add('ready');
requestAnimationFrame(tick);
