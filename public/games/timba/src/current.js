// The baobabs have grown circuits. Tap one and a current runs up it: out of the roots, along the carved lines,
// through the bark of every limb, and off the ends of the twigs as sparks.
import * as THREE from 'three';
import { toyMat, tinted } from './textures.js';

const RISE = 17, LASTS = 1.9, ASLEEP = 99, TEAL = '#3df2dc';
/** What the shaders share: how bright a point this high up the tree is, `clock` seconds after the tap. */
const WAVE = `uniform float clock, warm, calm; varying vec3 spot;
  float surge(float y) { float s = 0.0; for (int i = 0; i < 3; i++) { float d = y - (clock - float(i) * 0.27) * ${RISE.toFixed(1)}; s += exp(-d * d * (d > 0.0 ? 5.0 : 0.16)) * (1.0 - float(i) * 0.2); } return s * (1.0 - calm); }
  float after(float y) { return mix(step(y, clock * ${RISE.toFixed(1)}), smoothstep(0.0, 0.5, clock), calm) * (1.0 - smoothstep(0.85, ${LASTS.toFixed(1)}, clock)) * (1.0 + 0.16 * (1.0 - calm) * sin(clock * 34.0 + y * 1.7)); }`;
/** Bark that already has glowing lines: they flare as the current goes by, and threads show between them. */
const CARVED = 'float hit = surge(spot.y), rest = after(spot.y); totalEmissiveRadiance = totalEmissiveRadiance * (1.0 + warm * 1.1 + rest * 1.8 + hit * 6.0) + vec3(0.9, 1.0, 0.97) * totalEmissiveRadiance.g * hit * 3.0; if (hit + rest > 0.003) totalEmissiveRadiance += vec3(0.05, 0.89, 0.72) * thread(spot * 1.3) * (hit * 1.1 + rest * 0.3 * smoothstep(6.0, 9.0, spot.y)) + vec3(0.02, 0.2, 0.17) * hit;';
/** Plain bark: fine forking threads that only show while there is a charge in them. */
const THREADS = `float hash3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mist(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float thread(vec3 p) { float a = abs(mist(p * vec3(1.9, 1.1, 1.9)) - 0.5), b = abs(mist(p * vec3(3.7, 2.3, 3.7) + 9.0) - 0.5); return max(smoothstep(0.045, 0.012, a), 0.75 * smoothstep(0.04, 0.01, b)) + 0.35 * smoothstep(0.17, 0.0, a); }`;
const LIMBS = 'float hit = surge(spot.y), rest = after(spot.y), live = (hit * 1.7 + rest * 1.1 + warm * 0.3) * smoothstep(7.4, 8.6, spot.y); if (live > 0.003) totalEmissiveRadiance += (vec3(0.05, 0.89, 0.72) * thread(spot) + vec3(0.02, 0.18, 0.15) * hit) * live;';

let halo; const soft = () => { if (!halo) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.35, 'rgba(255,255,255,.42)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); halo = new THREE.CanvasTexture(c); } return halo; };

/** Wires up one baked tree. userData.zap() sets it off, userData.warm hints that it can be. */
export function wire(tree, calm = false) {
  const u = { clock: { value: ASLEEP }, warm: { value: 0 }, calm: { value: calm ? 1 : 0 } }, carved = [toyMat('baobab:'), toyMat('cells:')], bark = [tinted(), toyMat('#a27558'), toyMat('#9a7058')]; let limbs = null;
  for (const m of tree.children) {
    const lines = carved.includes(m.material); if (!lines && !bark.includes(m.material)) continue; if (m.material === bark[0]) limbs = m.geometry.attributes.position;
    m.material = m.material.clone(); m.material.customProgramCacheKey = () => (lines ? 'carved' : 'limbs');
    m.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = `varying vec3 spot;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n spot = position;');
      s.fragmentShader = `${WAVE}\n${THREADS}\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n ${lines ? CARVED : LIMBS}`);
    };
  }
  // Light thrown on the air and the earth around it, and sparks off the twigs.
  const lamp = (y, size) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: TEAL, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.y = y; m.scale.setScalar(size); m.visible = false; tree.add(m); return m; };
  const crown = lamp(11.4, 21), pool = new THREE.Mesh(new THREE.PlaneGeometry(22, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft(), color: TEAL, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); pool.position.y = 0.09; pool.visible = false; tree.add(pool);
  let sparks = null; if (limbs && !calm) {
    const twigs = []; for (let i = 0; i < limbs.count; i += 7) if (limbs.getY(i) > 10.2) twigs.push(i); const N = Math.min(110, twigs.length), from = new Float32Array(N * 3), fling = new Float32Array(N * 3), due = new Float32Array(N);
    for (let i = 0; i < N; i++) { const v = twigs[Math.floor(((i + Math.random()) / N) * twigs.length)], x = limbs.getX(v), y = limbs.getY(v), z = limbs.getZ(v), a = Math.random() * 6.3; from.set([x, y, z], i * 3); fling.set([x * 0.22 + Math.cos(a) * 1.5, 1.2 + Math.random() * 3.4, z * 0.22 + Math.sin(a) * 1.5], i * 3); due[i] = y / RISE + (i % 3) * 0.27 + Math.random() * 0.16; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(from, 3)); g.setAttribute('fling', new THREE.BufferAttribute(fling, 3)); g.setAttribute('due', new THREE.BufferAttribute(due, 1));
    sparks = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { clock: u.clock, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float clock, px; attribute vec3 fling; attribute float due; varying float left; void main() { float t = clock - due; left = t < 0.0 ? 0.0 : 1.0 - smoothstep(0.1, 0.95, t); vec4 p = modelViewMatrix * vec4(position + fling * t - vec3(0.0, 4.2 * t * t, 0.0), 1.0); gl_Position = projectionMatrix * p; gl_PointSize = left > 0.0 ? px * (0.2 + 0.24 * left) / -p.z : 0.0; }',
      fragmentShader: 'varying float left; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.0, d); if (left <= 0.0) discard; gl_FragColor = vec4(mix(vec3(0.24, 0.95, 0.86), vec3(1.0), smoothstep(0.55, 0.0, d)) * 1.5, a * left); }' }));
    const size = new THREE.Vector2(); sparks.frustumCulled = false; sparks.visible = false; sparks.onBeforeRender = (r, s, cam) => { sparks.material.uniforms.px.value = r.getDrawingBufferSize(size).y / Math.tan((cam.fov * Math.PI) / 360) / 2 * 1.4; sparks.material.uniformsNeedUpdate = true; }; tree.add(sparks);
  }
  Object.assign(tree.userData, { warm: false,
    zap() { if (u.clock.value < 0.9) return false; u.clock.value = 0; return true; },
    tick(dt) {
      u.warm.value += ((tree.userData.warm ? 1 : 0) - u.warm.value) * (1 - Math.exp(-dt * 9)); const t = (u.clock.value = Math.min(ASLEEP, u.clock.value + dt)), on = t < LASTS; crown.visible = pool.visible = on; if (sparks) sparks.visible = on; if (!on) return;
      const swell = (a, b) => Math.max(0, Math.min(1, t / a)) * (1 - THREE.MathUtils.smoothstep(t, b, LASTS)); crown.material.opacity = 0.3 * swell(0.5, 0.6); pool.material.opacity = 0.42 * swell(0.12, 0.3);
    } });
  return tree;
}
