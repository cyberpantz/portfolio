// Sparks and steam: one pooled point cloud.
import * as THREE from 'three';
const N = 420;
export class Fx {
  constructor(scene) {
    this.p = Array.from({ length: N }, () => ({ life: 0 })); this.i = 0;
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.size = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.size, 1));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 600 } },
      vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uH; varying vec4 c; void main(){ c=aC; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(aS*uH/max(.2,-v.z),0.,uH*.6); }',
      fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(c.rgb*c.a*pow(1.-r,1.6),1.); }' });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
  }
  add(x, y, z, vx, vy, vz, c, life, size, o = {}) { const p = this.p[this.i = (this.i + 1) % N]; Object.assign(p, { x, y, z, vx, vy, vz, c, life, max: life, size, g: o.g ?? 9, grow: o.grow || 0, drag: o.drag ?? .6, k: o.k ?? 1.6 }); }
  sparks(x, y, z, c, n, sp = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - .6, s = sp * (.3 + Math.random()); this.add(x, y, z, Math.cos(a) * s, u * s * .8, Math.sin(a) * s, Math.random() < .3 ? [1, .9, .7] : c, .4 + Math.random() * .9, .05 + Math.random() * .06); } }
  steam(x, y, z, vx, vy, vz, c, n) { for (let i = 0; i < n; i++) { const j = () => (Math.random() - .5) * .9; this.add(x, y, z, vx + j(), vy + j(), vz + j(), c, .7 + Math.random() * .8, .35, { g: -.6, grow: 1.7, drag: 1.8, k: .055 }); } }
  update(dt, h) {
    this.m.uniforms.uH.value = h;
    this.p.forEach((p, i) => { if (p.life <= 0) { this.size[i] = 0; return; } p.life -= dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .04 && p.g > 0) { p.y = .04; p.vy *= -.45; } p.size += p.grow * dt; const a = Math.max(0, p.life / p.max) * p.k; this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([p.c[0], p.c[1], p.c[2], a], i * 4); this.size[i] = p.size; });
    for (const k of ['position', 'aC', 'aS']) this.g.attributes[k].needsUpdate = true;
  }
}
