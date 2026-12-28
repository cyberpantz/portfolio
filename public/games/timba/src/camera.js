// A camera operator: the game asks for a shot, this eases to it and keeps the subject framed on any screen.
import * as THREE from 'three';
const { clamp } = THREE.MathUtils;

export class Rig {
  constructor(cam) { this.cam = cam; this.now = { az: 0.8, el: 0.3, dist: 30, x: 0, y: 3, z: 0 }; this.goal = { ...this.now }; this.shot = null; this.user = { az: 0, el: 0, zoom: 1 }; this.ease = 2.6; this.shake = 0; this.aspect = 1; }
  /** Frame a box w by h centred on (x, y, z), seen from azimuth az and elevation el. */
  frame(shot) { this.shot = { x: 0, z: 0, ease: 2.6, ...shot }; this.user = { az: 0, el: 0, zoom: 1 }; this.ease = this.shot.ease; this.solve(); }
  solve() {
    const s = this.shot; if (!s) return; const v = Math.tan((this.cam.fov * Math.PI) / 360), pad = this.padding || 0.3;
    const dist = Math.max(s.h / (2 * v * (1 - pad)), s.w / (2 * v * this.aspect * 0.92)) + (s.depth || 1.5);
    let az = s.az; while (az - this.now.az > Math.PI) az -= Math.PI * 2; while (az - this.now.az < -Math.PI) az += Math.PI * 2;
    this.goal = { az, el: s.el, dist, x: s.x, y: s.y, z: s.z };
  }
  orbit(dx, dy) { this.user.az -= dx * 0.007; this.user.el = clamp(this.user.el + dy * 0.005, -0.5, 1.1); this.ease = 9; }
  zoom(f) { this.user.zoom = clamp(this.user.zoom * f, 0.45, 1.9); this.ease = 9; }
  recenter() { this.user = { az: 0, el: 0, zoom: 1 }; this.ease = 3; }
  /** The diagonal nearest to where we already are: every block end shows from any diagonal. */
  diagonal() { return Math.PI / 4 + Math.round((this.now.az - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2); }
  tick(dt, drift = 0) {
    const n = this.now, g = this.goal, k = 1 - Math.exp(-dt * this.ease), to = { ...g, az: g.az + this.user.az + drift, el: clamp(g.el + this.user.el, 0.04, 1.45), dist: g.dist * this.user.zoom };
    for (const p in to) n[p] += (to[p] - n[p]) * k;
    const c = this.cam, r = n.dist * Math.cos(n.el), s = (this.shake *= Math.exp(-dt * 5)), j = () => (Math.random() - 0.5) * s;
    c.position.set(n.x + Math.sin(n.az) * r + j(), n.y + n.dist * Math.sin(n.el) + j(), n.z + Math.cos(n.az) * r + j()); c.lookAt(n.x, n.y, n.z);
  }
}
