// Known-answer check for ../index.html (three.js r170 from ./vendor/).
// 1. The page is lit by the studio HDR, not RoomEnvironment, and its texture files exist.
// 2. VIEW_YAW, run through three.js's own background-rotation convention, puts photo column 0.78 at the
//    centre of the screen, and the key light, turned the same way, points back at the HDR's brightest lamp.
// 3. The page's own layout(): Roaming tori touch, never cross, the screen edge; Fixed tori fit and never overlap.
// Run: node checks/td-check.mjs   Control (must fail): add --control (drops the renderer's sign flip).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as THREE from './vendor/three.module.js';
import { RGBELoader } from './vendor/RGBELoader.js';

const page = fileURLToPath(new URL('../index.html', import.meta.url));
const CONTROL = process.argv.includes('--control');
const html = readFileSync(page, 'utf8');
const dir = dirname(page);

// 1. light and files
assert.ok(!/RoomEnvironment/.test(html), 'RoomEnvironment is still in the page');
assert.ok(html.includes('three@0.170.0') && !/three@0\.1[0-6]\d\./.test(html), 'not pinned to three r170');
assert.ok(!/makeField|CanvasTexture\(c\);\s*t\.colorSpace/.test(html), 'the canvas-painted colour field is still there');
for (const f of ['textures/studio_small_09_1k.hdr.b64.txt', 'textures/studio_small_09_4k.jpg']) {
  assert.ok(html.includes(f), `page does not load ${f}`);
  assert.ok(existsSync(join(dir, f)), `${f} is missing next to the page`);
}
console.log('lit by studio_small_09 HDR, r170, no RoomEnvironment, no painted field, texture files present: ok');

// 2. view and key light
const yawDeg = Number(html.match(/VIEW_YAW = THREE\.MathUtils\.degToRad\(([-\d.]+)\)/)[1]);
const lamp = new THREE.Vector3(...html.match(/LAMP = new THREE\.Vector3\(([^)]+)\)/)[1].split(',').map(Number)).normalize();
const yaw = THREE.MathUtils.degToRad(yawDeg);
// WebGLBackground / WebGLMaterials (r170): sample direction = R(-euler) * world direction.
const e = new THREE.Euler(0, yaw, 0);
if (!CONTROL) { e.x *= -1; e.y *= -1; e.z *= -1; }
const toPhoto = new THREE.Matrix4().makeRotationFromEuler(e);
const fwd = new THREE.Vector3(0, 0, -1).applyMatrix4(toPhoto);
const u = Math.atan2(fwd.z, fwd.x) / (2 * Math.PI) + 0.5;
assert.ok(Math.abs(u - 0.78) < 0.002, `screen centre shows photo column ${u.toFixed(4)}, expected 0.78`);
const keyWorld = lamp.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);   // as the page places the key light
const keyInPhoto = keyWorld.clone().applyMatrix4(toPhoto);
assert.ok(keyInPhoto.dot(lamp) > 0.9999, `key light points at ${keyInPhoto.toArray()} in the photo, lamp is at ${lamp.toArray()}`);
// The lamp constant must be the HDR's real brightest 0.05%.
const b64 = readFileSync(join(dir, 'textures/studio_small_09_1k.hdr.b64.txt'), 'utf8');
const bytes = Buffer.from(b64, 'base64');
const tex = new RGBELoader().setDataType(THREE.FloatType).parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const { width: W, height: H, data } = tex;
const lum = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) lum[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
const cut = Float32Array.from(lum).sort()[Math.floor(W * H * 0.9995)];
const s = new THREE.Vector3();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (lum[y * W + x] < cut) continue;
  const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI, lat = (0.5 - (y + 0.5) / H) * Math.PI;
  s.x += Math.cos(lat) * Math.cos(phi); s.y += Math.sin(lat); s.z += Math.cos(lat) * Math.sin(phi);
}
s.normalize();
assert.ok(s.dot(lamp) > Math.cos(THREE.MathUtils.degToRad(0.5)), `LAMP is ${THREE.MathUtils.radToDeg(Math.acos(s.dot(lamp))).toFixed(2)}° off the HDR's brightest lamp`);
console.log(`centre shows photo column ${u.toFixed(4)} (want 0.78); key light maps back to the HDR lamp, within ${THREE.MathUtils.radToDeg(Math.acos(Math.min(1, s.dot(lamp)))).toFixed(3)}°: ok`);

// 3. the page's own layout(), run as written
const grab = (name) => {
  const i = html.indexOf(`function ${name}(`);
  let depth = 0, j = html.indexOf('{', i);
  for (; j < html.length; j++) { if (html[j] === '{') depth++; else if (html[j] === '}' && --depth === 0) break; }
  return html.slice(i, j + 1);
};
const OUTER = 2 * (1 + 0.4);
const run = new Function('THREE', 'OUTER', 'cam', 'front', 'rings', `
  const bounds = new THREE.Vector2(), sizes = { fixed: 1, roam: 1 }, fixedSpots = [];
  ${grab('viewSize')}
  ${grab('layout')}
  layout();
  return { bounds, sizes, fixedSpots };`);
const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
// A ring sits at z=0 and spins about x, so it sweeps +/- its outer radius in z. If that reaches
// past TEXT_Z the ring cuts through the words, which is what it used to do at TEXT_Z=-1.
const TEXT_Z = Number(/TEXT_Z\s*=\s*(-?[\d.]+)/.exec(html)[1]);
assert.ok(Number.isFinite(TEXT_Z) && TEXT_Z < 0, `could not read TEXT_Z from the page, got ${TEXT_Z}`);
let cases = 0, deepest = 0;
for (const aspect of [16 / 9, 9 / 16, 1, 21 / 9, 9 / 19.5]) {
  cam.aspect = aspect;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 5;
  const front = { w: h * aspect, h };
  for (let n = 1; n <= 8; n++) {
    const { bounds, sizes, fixedSpots } = run(THREE, OUTER, cam, front, new Array(n));
    const rr = 1.4 * sizes.roam, rf = 1.4 * sizes.fixed;   // outer radius of a torus at that scale
    assert.ok(Math.abs(bounds.x + rr - front.w / 2) < 1e-9 && Math.abs(bounds.y + rr - front.h / 2) < 1e-9, `roam edge, aspect ${aspect}, n ${n}`);
    assert.equal(fixedSpots.length, n);
    for (const p of fixedSpots) assert.ok(Math.abs(p.x) + rf <= front.w / 2 + 1e-9 && Math.abs(p.y) + rf <= front.h / 2 + 1e-9, `fixed off screen, aspect ${aspect}, n ${n}`);
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) assert.ok(fixedSpots[a].distanceTo(fixedSpots[b]) >= 2 * rf - 1e-9, `fixed overlap, aspect ${aspect}, n ${n}`);
    assert.ok(rf <= -TEXT_Z, `fixed ring reaches z=${(-rf).toFixed(3)}, behind the text at z=${TEXT_Z}, aspect ${aspect}, n ${n}`);
    assert.ok(rr <= -TEXT_Z, `roaming ring reaches z=${(-rr).toFixed(3)}, behind the text at z=${TEXT_Z}, aspect ${aspect}, n ${n}`);
    deepest = Math.max(deepest, rf, rr);
    cases++;
  }
}
console.log(`layout(): ${cases} cases (5 aspects x 1..8 tori): roaming tori touch the edge, fixed tori on screen with no overlap: ok`);
console.log(`ring depth: deepest ring reaches z=${(-deepest).toFixed(3)}, text sits at z=${TEXT_Z}, clearance ${(-TEXT_Z - deepest).toFixed(3)}: ok`);
