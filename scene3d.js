// ReadBright: 3D scene. "Sam" (Mixamo character Remy), who has dyslexia, tries to read the chalkboard.
// Realistic rigged model + motion capture from Mixamo; the chalkboard text is a live canvas texture.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const stage = document.getElementById('stage3d');
const host = stage.querySelector('.stage-canvas');
const helpBtn = document.getElementById('helpBtn');
const caption = document.getElementById('stageCaption');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- renderer ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (e) {
  stage.classList.add('no3d');
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const BG = new THREE.Color('#f3e8d3');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 10, 18);

const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 60);
const CAM = new THREE.Vector3(0.2, 1.7, 6.1);
const TARGET = new THREE.Vector3(-0.3, 1.15, 0);

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight('#fff7ea', '#bfa98a', 1.15));
const key = new THREE.DirectionalLight('#fff0d9', 2.6);
key.position.set(3.5, 6, 4.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -2, near: 1, far: 20 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.DirectionalLight('#d4e6ff', 1.3);
rim.position.set(-4, 3.5, -3);
scene.add(rim);

/* ---------- helpers ---------- */
const mat = (color, roughness = 0.6, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });
function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 4, r);

/* ---------- room ---------- */
const floor = add(scene, new THREE.PlaneGeometry(40, 40), mat('#e9d8b9', 0.95));
floor.rotation.x = -Math.PI / 2;
floor.castShadow = false;
const wall = add(scene, new THREE.PlaneGeometry(40, 12), mat('#f2e5cd', 0.95), 0, 6, -2.6);
wall.castShadow = false;
const rug = add(scene, new THREE.CylinderGeometry(1.25, 1.25, 0.015, 72), mat('#9cc3d5', 0.9), 0.85, 0.008, 1.0);
rug.castShadow = false;

// plant
const plant = new THREE.Group();
plant.position.set(-3.2, 0, -1.6);
scene.add(plant);
add(plant, new THREE.CylinderGeometry(0.22, 0.17, 0.42, 32), mat('#d9774f', 0.7), 0, 0.21, 0);
const leaf = mat('#4f8f5b', 0.7);
[[0, 0.62, 0, 0.26], [0.15, 0.8, 0.05, 0.2], [-0.13, 0.78, -0.04, 0.2], [0.02, 0.98, 0, 0.16]].forEach(([x, y, z, r]) =>
  add(plant, new THREE.IcosahedronGeometry(r, 2), leaf, x, y, z));

// stack of books by Sam's feet
const books = new THREE.Group();
books.position.set(1.75, 0, 1.45);
books.rotation.y = 0.4;
scene.add(books);
[['#2f6f8f', 0.42, 0.09, 0.3, 0], ['#f2b544', 0.38, 0.08, 0.28, 0.15], ['#d0452f', 0.4, 0.09, 0.29, -0.1]].forEach(([c, w, h, d, r], i) => {
  const b = add(books, rbox(w, h, d, 0.015), mat(c, 0.6), 0, 0.045 + i * 0.09, 0);
  b.rotation.y = r;
});

/* ---------- chalkboard ---------- */
const BW = 1024, BH = 576;
const boardCanvas = document.createElement('canvas');
boardCanvas.width = BW;
boardCanvas.height = BH;
const bctx = boardCanvas.getContext('2d');

// chalk-dust background, drawn once
const bgCanvas = document.createElement('canvas');
bgCanvas.width = BW;
bgCanvas.height = BH;
(() => {
  const g = bgCanvas.getContext('2d');
  g.fillStyle = '#2e4a3f';
  g.fillRect(0, 0, BW, BH);
  const v = g.createRadialGradient(BW / 2, BH / 2, 100, BW / 2, BH / 2, 650);
  v.addColorStop(0, 'rgba(255,255,255,0.05)');
  v.addColorStop(1, 'rgba(0,0,0,0.25)');
  g.fillStyle = v;
  g.fillRect(0, 0, BW, BH);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.filter = 'blur(18px)';
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(255,255,255,${0.025 + rnd() * 0.04})`;
    g.beginPath();
    g.ellipse(rnd() * BW, rnd() * BH, 60 + rnd() * 160, 20 + rnd() * 50, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.filter = 'none';
  g.strokeStyle = 'rgba(255,255,255,0.05)';
  g.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    const x = rnd() * BW, y = rnd() * BH;
    g.moveTo(x, y);
    g.bezierCurveTo(x + 40, y - 20, x + 80, y + 20, x + 120 + rnd() * 80, y);
    g.stroke();
  }
})();

const FONT = '"Atkinson Hyperlegible Next", "Plus Jakarta Sans", Verdana, sans-serif';
const LINES = [
  { text: 'What is', y: 228, size: 124 },
  { text: 'dyslexia?', y: 392, size: 150 },
];
const FLIPPY = 'dbpqsy';

function drawBoard(t, help) {
  const j = 1 - help; // how jumbled the letters are
  bctx.drawImage(bgCanvas, 0, 0);
  bctx.textBaseline = 'alphabetic';

  LINES.forEach((line, li) => {
    bctx.font = `700 ${line.size}px ${FONT}`;
    const chars = [...line.text];
    const spacing = help * 12;
    const widths = chars.map((c) => bctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let x = (BW - total) / 2;

    if (li === 1 && help > 0.01) {
      bctx.fillStyle = `rgba(242,181,68,${0.28 * help})`;
      bctx.fillRect(x - 18, line.y - line.size * 0.78, total + 36, line.size * 1.02);
    }

    chars.forEach((c, i) => {
      const k = i + li * 11;
      const dx = Math.sin(t * 1.9 + k * 1.3) * 11 * j;
      const dy = Math.cos(t * 2.3 + k * 0.9) * 13 * j;
      const rot = Math.sin(t * 1.4 + k * 2.1) * 0.22 * j;
      const sx = FLIPPY.includes(c) ? 1 + (Math.cos(t * 1.7 + k * 1.7) - 1) * j : 1;
      const w = widths[i];
      bctx.save();
      bctx.translate(x + w / 2 + dx, line.y + dy);
      bctx.rotate(rot);
      bctx.scale(Math.abs(sx) < 0.12 ? 0.12 * Math.sign(sx || 1) : sx, 1);
      if (j > 0.02) { // ghost copy: the "shimmer" many readers describe
        bctx.globalAlpha = 0.22 * j;
        bctx.fillStyle = '#f7f3e8';
        bctx.fillText(c, -w / 2 + 12 * j * Math.sin(t * 3 + k), -7 * j);
      }
      bctx.globalAlpha = 1;
      bctx.fillStyle = '#f7f3e8';
      bctx.shadowColor = 'rgba(255,255,255,0.35)';
      bctx.shadowBlur = 5;
      bctx.fillText(c, -w / 2, 0);
      bctx.restore();
      x += w + spacing;
    });
  });

  // chalk underline: wavy when jumbled, straight when helped
  bctx.strokeStyle = 'rgba(247,243,232,0.8)';
  bctx.lineWidth = 6;
  bctx.lineCap = 'round';
  bctx.beginPath();
  for (let x = 250; x <= 774; x += 8) {
    const y = 440 + Math.sin(x * 0.05 + t * 4) * 9 * j;
    x === 250 ? bctx.moveTo(x, y) : bctx.lineTo(x, y);
  }
  bctx.stroke();

  // corner doodles
  bctx.font = `700 40px ${FONT}`;
  bctx.fillStyle = 'rgba(247,243,232,0.45)';
  bctx.fillText('b  d  p  q', 48, 530);
  bctx.fillText('a b c', BW - 160, 530);
}

const boardTex = new THREE.CanvasTexture(boardCanvas);
boardTex.colorSpace = THREE.SRGBColorSpace;
boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

const board = new THREE.Group();
board.position.set(-1.75, 1.9, -0.85);
board.rotation.y = 0.5;
scene.add(board);
const wood = mat('#8b5a36', 0.65);
add(board, rbox(2.78, 1.66, 0.09, 0.035), wood);
add(board, new THREE.PlaneGeometry(2.56, 1.44), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.92 }), 0, 0, 0.047);
add(board, rbox(2.6, 0.05, 0.16, 0.015), wood, 0, -0.8, 0.09);
const chalk = mat('#fbf8ef', 0.8);
[[-0.6, '#fbf8ef'], [-0.45, '#ffd98a'], [0.75, '#fbf8ef']].forEach(([x, c]) => {
  const m = add(board, new THREE.CylinderGeometry(0.014, 0.014, 0.11, 12), c === '#fbf8ef' ? chalk : mat(c, 0.8), x, -0.76, 0.12);
  m.rotation.z = Math.PI / 2;
});
add(board, rbox(0.2, 0.06, 0.07, 0.015), mat('#4a3b33', 0.8), 0.45, -0.75, 0.12);
// easel legs
[-1.15, 1.15].forEach((x) => {
  const leg = add(board, new THREE.CylinderGeometry(0.035, 0.04, 2.05, 16), wood, x, -0.95, -0.12);
  leg.rotation.x = 0.05;
});
add(board, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 12), wood, 0, -1.5, -0.42).rotation.x = -0.7;

/* ---------- Sam (realistic Mixamo character "Remy") ---------- */
// models/sam.glb : rigged, textured character with two motions, "think" and "happy"
// (converted from Mixamo's FBX files and compressed: 29 MB down to about 4 MB)

const sam = new THREE.Group();
sam.position.set(0.8, 0, 0.95);
const FACE_BOARD = -0.95;   // body turned toward the board
const FACE_VIEWER = -0.35;  // turned toward us when he can read it
sam.rotation.y = FACE_BOARD;
scene.add(sam);

let mixer = null;
let thinkAction = null;
let happyAction = null;
let headBone = null;
let neckBone = null;

// glasses, built in metres, fitted to his head bone once the model loads
const frameMat = mat('#141416', 0.3, { metalness: 0.5 });
const lensMat = new THREE.MeshPhysicalMaterial({
  color: '#eef6ff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1,
});
const glasses = new THREE.Group();
[-1, 1].forEach((s) => {
  const rim = add(glasses, new THREE.TorusGeometry(0.027, 0.0023, 12, 48), frameMat, s * 0.032, 0, 0);
  rim.scale.set(1.12, 0.88, 1);
  const lens = add(glasses, new THREE.CircleGeometry(0.026, 40), lensMat, s * 0.032, 0, -0.001);
  lens.scale.set(1.12, 0.88, 1);
  lens.castShadow = false;
  const temple = add(glasses, new THREE.CylinderGeometry(0.0022, 0.0022, 0.1, 8), frameMat, s * 0.064, 0.004, -0.05);
  temple.rotation.x = Math.PI / 2;
});
add(glasses, new THREE.TorusGeometry(0.008, 0.0024, 8, 16, Math.PI), frameMat, 0, 0.004, 0.001);
// where the glasses sit, measured from the head bone in his neutral pose (metres): up to eye level, forward onto the nose
const GLASSES_UP = 0.002;      // from the eyeball centres, metres
const GLASSES_FORWARD = 0.024;
// The glasses are placed every frame from points on his animated face (eye centres + nose tip),
// so they stay glued to the face whatever the skeleton does.
const face = { eyes: null, body: null, left: [], right: [], nose: -1, relPos: new THREE.Vector3(), relQ: new THREE.Quaternion() };
const _v = new THREE.Vector3(), _L = new THREE.Vector3(), _R = new THREE.Vector3(), _N = new THREE.Vector3();
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
function skinnedAverage(mesh, indices, out) {
  out.set(0, 0, 0);
  for (const i of indices) out.add(mesh.getVertexPosition(i, _v).applyMatrix4(mesh.matrixWorld));
  return out.divideScalar(indices.length);
}
// frame built from the eyes (x: across) and the nose (z: forward); returns the eye midpoint in "mid"
function faceFrame(mid, q) {
  skinnedAverage(face.eyes, face.left, _L);
  skinnedAverage(face.eyes, face.right, _R);
  face.body.getVertexPosition(face.nose, _N).applyMatrix4(face.body.matrixWorld);
  mid.copy(_L).add(_R).multiplyScalar(0.5);
  _x.copy(_R).sub(_L).normalize();
  _z.copy(_N).sub(mid);
  _z.addScaledVector(_x, -_z.dot(_x)).normalize();
  _y.crossVectors(_z, _x).normalize();
  q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  return _L.distanceTo(_R);
}
const tmpQ = new THREE.Quaternion();
scene.add(glasses);
glasses.visible = false;

function toStandard(m) {
  if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    name: m.name,
    map: m.map || null,
    normalMap: m.normalMap || null,
    color: m.map ? 0xffffff : m.color,
    roughness: 0.78,
    metalness: 0,
    transparent: m.transparent,
    alphaTest: m.alphaTest || 0,
    side: m.side,
  });
}

async function loadSam() {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync('models/sam.glb');
  const remy = gltf.scene;
  const clip = (name) => gltf.animations.find((a) => a.name === name) || null;
  const thinkClip = clip('think') || gltf.animations[0];
  const happyClip = clip('happy');

  remy.scale.setScalar(0.01); // Mixamo works in centimetres
  remy.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      o.material = Array.isArray(o.material) ? o.material.map(toStandard) : toStandard(o.material);
    }
    if (o.isBone && /Head$/.test(o.name) && !/HeadTop/.test(o.name)) headBone = o;
    if (o.isBone && /Neck$/.test(o.name)) neckBone = o;
  });
  sam.add(remy);

  // scale him to a real height (1.78 m), whatever units the file used
  remy.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(remy).getSize(new THREE.Vector3());
  remy.scale.multiplyScalar(1.78 / size.y);
  remy.updateMatrixWorld(true);

  mixer = new THREE.AnimationMixer(remy);
  const stripRoot = (clip) => { // keep him on his spot: drop hip travel on X/Z
    clip.tracks = clip.tracks.filter((t) => !/Hips\.position/.test(t.name));
    return clip;
  };
  thinkAction = mixer.clipAction(stripRoot(thinkClip));
  thinkAction.play();
  if (happyClip) {
    happyAction = mixer.clipAction(stripRoot(happyClip));
    happyAction.setEffectiveWeight(0);
    happyAction.play();
  }

  // fit the glasses to his real eyes and nose
  let eyesMesh = null, bodyMesh = null;
  remy.traverse((o) => {
    if (o.isSkinnedMesh && o.name === "Eyes") eyesMesh = o;
    if (o.isSkinnedMesh && o.name === "Body") bodyMesh = o;
  });
  if (headBone && neckBone && eyesMesh && bodyMesh) {
    mixer.update(0);
    scene.updateMatrixWorld(true);
    // split the eyeballs left/right; a sample of each is enough to find its centre
    const geo = eyesMesh.geometry;
    geo.computeBoundingBox();
    const cx = (geo.boundingBox.min.x + geo.boundingBox.max.x) / 2;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 12) (pos.getX(i) < cx ? face.left : face.right).push(i);
    face.eyes = eyesMesh;
    face.body = bodyMesh;
    const L = skinnedAverage(eyesMesh, face.left, new THREE.Vector3());
    const R = skinnedAverage(eyesMesh, face.right, new THREE.Vector3());
    const mid = L.clone().add(R).multiplyScalar(0.5);
    // a first guess at "forward" from the head and neck, used to find the nose tip
    const headPos = headBone.getWorldPosition(new THREE.Vector3());
    const across = R.clone().sub(L).normalize();
    const up = headPos.clone().sub(neckBone.getWorldPosition(new THREE.Vector3()));
    up.addScaledVector(across, -up.dot(across)).normalize();
    const fwd = new THREE.Vector3().crossVectors(across, up).normalize();
    if (fwd.dot(mid.clone().sub(headPos)) < 0) fwd.negate();
    // nose tip: the body vertex near the eyes that sticks out furthest forward
    const bpos = bodyMesh.geometry.attributes.position;
    let best = -Infinity;
    for (let i = 0; i < bpos.count; i++) {
      bodyMesh.getVertexPosition(i, _v).applyMatrix4(bodyMesh.matrixWorld);
      if (_v.distanceTo(mid) > 0.07) continue;
      const d = _v.sub(mid).dot(fwd);
      if (d > best) { best = d; face.nose = i; }
    }
    // where the glasses go, relative to the eyes+nose frame
    const qFace = new THREE.Quaternion();
    const mid0 = new THREE.Vector3();
    const eyeGap = faceFrame(mid0, qFace);
    // upright glasses frame: across the eyes, head "up", and straight out of the face
    const upright = new THREE.Vector3().crossVectors(fwd, across).normalize();
    const qUpright = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, upright, fwd));
    const center = mid0.clone().addScaledVector(fwd, GLASSES_FORWARD).addScaledVector(upright, GLASSES_UP);
    const qInv = qFace.clone().invert();
    face.relPos.copy(center).sub(mid0).applyQuaternion(qInv);
    face.relQ.copy(qInv).multiply(qUpright);
    glasses.scale.x = (eyeGap / 2) / 0.032; // lens spacing matches his eyes
    glasses.visible = true;
  }
}

// thought bubble
function bubbleTexture(symbol, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(128, 128, 116, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = color;
  g.font = `800 150px "Plus Jakarta Sans", ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(symbol, 128, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const bubble = new THREE.Group();
scene.add(bubble);
const qTex = bubbleTexture('?', '#2f6f8f');
const bulbTex = bubbleTexture('!', '#e09a1b');
const bubbleMat = new THREE.SpriteMaterial({ map: qTex, depthWrite: false });
const bubbleSprite = new THREE.Sprite(bubbleMat);
bubbleSprite.scale.setScalar(0.34);
bubble.add(bubbleSprite);
const dotMat = new THREE.SpriteMaterial({ map: bubbleTexture('', '#fff'), depthWrite: false });
[0.055, 0.035].forEach((r, i) => {
  const d = new THREE.Sprite(dotMat);
  d.scale.setScalar(r * 2);
  d.position.set(0.12 + i * 0.08, -0.24 - i * 0.1, 0);
  bubble.add(d);
});
bubble.visible = false;

/* ---------- interaction ---------- */
let helped = false;
let help = 0;
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
stage.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect();
  pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
});
stage.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; });

helpBtn.addEventListener('click', () => {
  helped = !helped;
  helpBtn.setAttribute('aria-pressed', helped);
  helpBtn.textContent = helped ? '↺ Show it again' : '✨ Help Sam read';
  caption.textContent = helped
    ? 'With calm letters, more space and a highlight, the words finally sit still.'
    : 'Sam has dyslexia. To him, the letters on the board won’t sit still.';
  if (reduceMotion) { help = helped ? 1 : 0; renderFrame(2, 0); }
});

/* ---------- sizing ---------- */
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // pull back on narrow screens so Sam and the board both fit
  const fit = Math.max(1, 1.85 / camera.aspect);
  camera.userData.fit = fit;
  scene.fog.near = CAM.z * fit + 3;
  scene.fog.far = CAM.z * fit + 12;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);

/* ---------- animation ---------- */
const lerp = (a, b, k) => a + (b - a) * k;
const headWorld = new THREE.Vector3();
let last = performance.now();
let time = 0;

function renderFrame(t, dt) {
  const ease = help * help * (3 - 2 * help);

  if (mixer) {
    if (happyAction) {
      thinkAction.setEffectiveWeight(1 - ease);
      happyAction.setEffectiveWeight(ease);
    }
    mixer.update(dt);
    // on top of the motion capture: look up at the board, then at us when helped
    if (neckBone) neckBone.rotation.x += lerp(-0.12, 0, ease);
    if (headBone) headBone.rotation.y += lerp(-0.25, 0.25, ease);
  }
  sam.rotation.y = lerp(FACE_BOARD, FACE_VIEWER, ease);
  sam.updateMatrixWorld(true);

  // glasses follow his head
  if (face.eyes && glasses.visible) {
    faceFrame(glasses.position, tmpQ);
    glasses.position.add(headWorld.copy(face.relPos).applyQuaternion(tmpQ));
    glasses.quaternion.copy(tmpQ).multiply(face.relQ);
  }

  // thought bubble floats over his head
  if (headBone) {
    headBone.getWorldPosition(headWorld);
    bubble.visible = true;
    bubble.position.set(headWorld.x - 0.25, headWorld.y + 0.5 + Math.sin(t * 2) * 0.03, headWorld.z);
  }
  bubbleSprite.material.rotation = Math.sin(t * 1.5) * 0.08 * (1 - help);
  const wantTex = help > 0.5 ? bulbTex : qTex;
  if (bubbleMat.map !== wantTex) { bubbleMat.map = wantTex; bubbleMat.needsUpdate = true; }

  drawBoard(t, ease);
  boardTex.needsUpdate = true;

  // camera follows the pointer a little
  pointer.x = lerp(pointer.x, pointer.tx, 0.05);
  pointer.y = lerp(pointer.y, pointer.ty, 0.05);
  const fit = camera.userData.fit || 1;
  camera.position.set(
    CAM.x + pointer.x * 0.55,
    CAM.y - pointer.y * 0.25 + (fit - 1) * 0.6,
    CAM.z * fit
  );
  camera.lookAt(TARGET);
  renderer.render(scene, camera);
}

let visible = true;
new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '100px' }).observe(stage);

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (visible && !document.hidden) {
    time += dt;
    help += ((helped ? 1 : 0) - help) * Math.min(1, dt * 2.2);
    renderFrame(time, dt);
  }
  requestAnimationFrame(loop);
}

(async () => {
  try { await document.fonts.load(`700 120px "Atkinson Hyperlegible Next"`); } catch {}
  try { await loadSam(); } catch (e) { console.error('Could not load the 3D character', e); }
  resize();
  stage.classList.add('ready');
  if (reduceMotion) renderFrame(2, 1);
  else requestAnimationFrame(loop);
})();
