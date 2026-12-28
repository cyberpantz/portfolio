// The tower: real rigid bodies (Rapier), plus the bookkeeping that knows which block sits where.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GRAVITY } from './config.js';

export const DT = 1 / 120;
const V = THREE.Vector3, UP = new V(0, 1, 0), TRUE_TURN = 0.06, TRUE_SHIFT = 0.08; // how much each new row is squared up: radians, and distance
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const yawQuat = (a) => new THREE.Quaternion().setFromAxisAngle(UP, a);

export class Tower {
  constructor(R, scene, onHit) {
    this.R = R; this.scene = scene; this.onHit = onHit; this.blocks = []; this.world = null;
    this.drag = null; this.pusher = null; this.time = 0;
  }

  build(level, mats) {
    const { R } = this;
    this.blocks.forEach((b) => this.scene.remove(b.mesh)); this.geo?.dispose(); this.world?.free(); this.events?.free();
    this.level = level; this.mats = mats; [this.L, this.H, this.W] = level.block; this.pitch = this.W + 0.02;
    this.world = new R.World({ x: 0, y: -GRAVITY, z: 0 }); this.world.timestep = DT; this.world.numSolverIterations = 8;
    this.events = new R.EventQueue(true); this.blocks = []; this.byHandle = new Map(); this.drag = this.pusher = null; this.time = 0;
    const fix = (d, y) => this.world.createCollider(d.setTranslation(0, y, 0).setFriction(0.7));
    fix(R.ColliderDesc.cylinder(0.5, 6.6), -0.5); fix(R.ColliderDesc.cuboid(80, 0.5, 80), -0.8);

    // Long axis on x. Box faces 0-1 are the ends, 2-5 the long sides, so two materials cover a block.
    const g = (this.geo = new RoundedBoxGeometry(this.L, this.H, this.W, 2, 0.055)), n = g.getAttribute('position').count / 6;
    g.clearGroups(); g.addGroup(0, n * 2, 0); g.addGroup(n * 2, n * 4, 1);

    const foods = Object.values(mats.food).slice(0, level.foods); let last = null, fi = 0;
    for (let l = 0; l < level.layers; l++) for (let s = 0; s < 3; s++) {
      let m; const r = Math.random();
      if (l > 0 && r < 0.2) m = foods[fi++ % foods.length]; else if (r < 0.36 && mats.letters.length) m = pickOne(mats.letters);
      else do m = pickOne(mats.plain); while (m.color === last);
      last = m.color;
      const yaw = l % 2 ? Math.PI / 2 : 0, off = (s - 1) * this.pitch;
      this.add(m, new V(l % 2 ? off : 0, this.H * (l + 0.5) + 0.002 * l, l % 2 ? 0 : off), yaw, l, s);
    }
    // Take a few blocks out so the tower starts with gaps. Middles only: always safe.
    for (let i = 0, tries = 0; i < level.missing && tries < 60; tries++) {
      const b = this.at(1 + Math.floor(Math.random() * (level.layers - 3)), 1); if (b) { this.remove(b); i++; }
    }
    for (let i = 0; i < 90; i++) this.world.step(this.events);
    this.events.drainCollisionEvents(() => {}); this.blocks.forEach((b) => b.body.setLinvel({ x: 0, y: 0, z: 0 }, false));
    this.remember(); this.sync(1);
  }
  add(m, p, yaw, layer, slot) {
    const { R } = this, len = this.L * (this.level.lengths ? pickOne(this.level.lengths) : 1);
    // A hair of height difference between blocks decides which carry load and which slide free, just like real ones.
    const h = this.H - (Math.random() < 0.45 ? rnd(0.004, 0.012) : rnd(0, 0.002));
    const q = yawQuat(yaw), body = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(0.12).setAngularDamping(0.35));
    const col = this.world.createCollider(R.ColliderDesc.cuboid(len / 2, h / 2, this.W / 2).setDensity(1).setFriction(this.level.friction).setRestitution(0.02).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), body);
    const mesh = new THREE.Mesh(this.geo, m.mats); mesh.scale.x = len / this.L; mesh.castShadow = mesh.receiveShadow = true;
    const b = { mesh, body, col, layer, slot, len, food: m.food, color: m.color, standing: true, y0: p.y, prev: p.clone(), intro: 0, id: this.blocks.length };
    mesh.userData.block = b; this.byHandle.set(col.handle, b); this.scene.add(mesh); this.blocks.push(b); return b;
  }
  remove(b) { this.scene.remove(b.mesh); this.byHandle.delete(b.col.handle); this.world.removeRigidBody(b.body); this.blocks.splice(this.blocks.indexOf(b), 1); }

  // ---- who sits where ----
  at(l, s) { return this.blocks.find((b) => b.standing && b.layer === l && b.slot === s); }
  row(l) { return [0, 1, 2].map((s) => this.at(l, s)); }
  get top() { return this.blocks.reduce((m, b) => (b.standing ? Math.max(m, b.layer) : m), 0); }
  get height() { return this.blocks.reduce((m, b) => (b.standing ? Math.max(m, b.body.translation().y) : m), 0); }
  /** House rule: leave the top full layer alone, and the one under an unfinished top. */
  eligible() { const t = this.top, lim = t - (this.row(t).every(Boolean) ? 1 : 2); return this.blocks.filter((b) => b.standing && b.layer <= lim); }
  /** Would the layer still stand on its own without this block? */
  safe(b) { const r = this.row(b.layer).map((x) => x && x !== b); return Boolean(r[1] || (r[0] && r[2])); }
  /** How much weight rests on a block: 0 slides free, 1 carries its fair share or more. */
  load(b) {
    if (b.weighed != null && b.body.isSleeping()) return b.weighed;
    let sum = 0; const above = this.blocks.filter((o) => o.standing && o.layer > b.layer).length;
    for (const o of this.row(b.layer + 1)) if (o) this.world.contactPair(b.col, o.col, (m) => { for (let i = 0; i < m.numContacts(); i++) sum += m.contactImpulse(i); });
    return sum / Math.max(0.001, (above * b.body.mass() * GRAVITY * DT) / 2);
  }
  grip(b) { const l = this.load(b); return l < 0.1 ? 0 : l < 0.62 ? 1 : 2; }
  axis(b) { return new V(1, 0, 0).applyQuaternion(b.body.rotation()).setY(0).normalize(); }
  pos(b) { const t = b.body.translation(); return new V(t.x, t.y, t.z); }

  /** Free places on top of the tower, measured from where the blocks really are now. */
  slots() {
    const t = this.top, full = this.row(t).every(Boolean), ref = this.row(full ? t : t - 1).filter(Boolean), layer = full ? t + 1 : t;
    // A new row is lined up with the one beneath, but trued up a little on the way, as any careful player would, so a twist does not grow with the tower.
    const odd = layer % 2, line = (list) => list.reduce((v, b) => { const a = this.axis(b); return v.add(a.dot(v) < 0 ? a.negate() : a); }, new V()).normalize(), mates = full ? [] : this.row(t).filter(Boolean);
    let n = mates.length ? line(mates) : line(ref).cross(UP); if ((odd ? n.z : n.x) < 0) n.negate();
    if (!mates.length) { const off = odd ? Math.atan2(n.x, n.z) : Math.atan2(-n.z, n.x); n.applyAxisAngle(UP, -THREE.MathUtils.clamp(off, -TRUE_TURN, TRUE_TURN)); }
    const side = new V(-n.z, 0, n.x).multiplyScalar(odd ? -1 : 1), c = ref.reduce((v, b) => v.add(this.pos(b)), new V()).divideScalar(ref.length).setY(0); c.addScaledVector(c, -Math.min(1, TRUE_SHIFT / (c.length() || 1)));
    // Beside a block that is already there, keep to its line and its gap.
    if (mates.length) { const k = mates.reduce((v, b) => v + this.pos(b).dot(side) - (b.slot - 1) * this.pitch, 0) / mates.length; c.addScaledVector(side, k - c.dot(side)); }
    const y = Math.max(...ref.map((b) => b.body.translation().y)) + this.H + 0.01, yaw = Math.atan2(-n.z, n.x);
    const out = []; for (let s = 0; s < 3; s++) if (full || !this.at(t, s)) out.push({ layer, slot: s, yaw, pos: c.clone().setY(y).addScaledVector(side, (s - 1) * this.pitch), axis: n.clone() });
    return out;
  }

  // ---- moving a block ----
  grab(b, axis = this.axis(b)) {
    b.col.setFrictionCombineRule(this.R.CoefficientCombineRule.Multiply); // see step(): grip follows pull speed
    const p0 = this.pos(b), from = b.home ? p0.clone().sub(b.home).setY(0).dot(axis) : 0; // a second pull carries on from where the first one stopped
    this.drag = { b, axis, p0, from, want: 0, side: 0, at: 0, off: new V(), vmax: 12, rush: 0 }; return this.drag;
  }
  handsOff(b) { b.body.setLinearDamping(0.12); b.body.setAngularDamping(0.35); }
  regrip(b) { b.col.setFriction(this.level.friction); b.col.setFrictionCombineRule(this.R.CoefficientCombineRule.Average); }
  release() { if (!this.drag) return; const { b } = this.drag; this.regrip(b); b.body.setEnabledRotations(true, true, true, true); this.drag = null; }
  /** Make Don Bongó solid once the tower goes, so falling blocks bounce off him and lean on him. */
  guard(p) { this.world.createCollider(this.R.ColliderDesc.cylinder(1.6, 1.3).setTranslation(p.x, p.y + 1.6, p.z).setFriction(0.3).setRestitution(0.2)); }
  /** Lift a block out of the simulation while it is carried. */
  lift(b) {
    this.drag = null; this.regrip(b); b.standing = false; b.carried = true; b.col.setEnabled(false);
    b.body.setBodyType(this.R.RigidBodyType.KinematicPositionBased, true); b.body.setEnabledRotations(true, true, true, false); this.blocks.forEach((o) => o.body.wakeUp());
  }
  carry(b, p, q) { b.body.setTranslation(p, true); b.body.setRotation(q, true); b.prev.copy(p); }
  drop(b, slot) {
    b.body.setBodyType(this.R.RigidBodyType.Dynamic, true); b.col.setEnabled(true); b.body.setLinvel({ x: 0, y: -1.5, z: 0 }, true); b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    b.body.setLinearDamping(2.5); b.body.setAngularDamping(9); // a hand stays on it until it has settled
    b.carried = false; b.standing = true; b.layer = slot.layer; b.slot = slot.slot; b.y0 = slot.pos.y;
  }

  // ---- straightening up ----
  /** Where every standing block belongs, true and square. The blocks stop being pushed about until square() hands them back. */
  line() {
    // Blocks differ by a hair in height. Trim each layer so it is carried level, or everything above would lean again; a middle block between two edges may stay loose.
    for (let l = 0; l <= this.top; l++) {
      const row = this.row(l), here = row.filter(Boolean), tall = Math.max(...here.map((b) => b.col.halfExtents().y)), wide = row[0] && row[2];
      for (const b of here) if (!wide || b.slot !== 1) b.col.setHalfExtents({ x: b.len / 2, y: tall, z: this.W / 2 });
    }
    const deck = []; return this.blocks.filter((b) => b.standing).sort((a, b) => a.layer - b.layer).map((b) => {
      const odd = b.layer % 2, off = (b.slot - 1) * this.pitch, q0 = new THREE.Quaternion().copy(b.body.rotation()), q1 = yawQuat(odd ? Math.PI / 2 : 0); if (this.axis(b).dot(new V(1, 0, 0).applyQuaternion(q1)) < 0) q1.multiply(yawQuat(Math.PI)); // the short way round
      const half = b.col.halfExtents().y, floor = deck[b.layer - 1] ?? 0, p1 = new V(odd ? off : 0, floor + half - 0.004, odd ? 0 : off); deck[b.layer] = Math.max(deck[b.layer] ?? 0, p1.y + half);
      b.body.setBodyType(this.R.RigidBodyType.KinematicPositionBased, true); return { b, p0: this.pos(b), q0, p1, q1 };
    });
  }
  square(plan) {
    const still = { x: 0, y: 0, z: 0 }; for (const { b, p1, q1 } of plan) { this.carry(b, p1, q1); b.body.setBodyType(this.R.RigidBodyType.Dynamic, true); b.body.setLinvel(still, true); b.body.setAngvel(still, true); }
    this.remember();
  }
  /** Weigh every block, then leave the stack asleep, dead straight. The next pull wakes it. */
  rest(plan) {
    for (const m of plan) m.b.weighed = this.load(m.b); this.steady(false);
    for (const { b, p1, q1 } of plan) { this.carry(b, p1, q1); b.body.setLinvel({ x: 0, y: 0, z: 0 }, false); b.body.setAngvel({ x: 0, y: 0, z: 0 }, false); b.body.sleep(); }
  }
  /** Hands around the tower: blocks settle onto each other without sliding. */
  steady(on) { for (const b of this.blocks) { b.body.setLinearDamping(on ? 14 : 0.12); b.body.setAngularDamping(on ? 14 : 0.35); } }
  /** 0..1: how far the blocks have strayed from a neat stack. */
  crooked() {
    let far = 0; for (const b of this.blocks) if (b.standing && b !== this.drag?.b) { const p = b.body.translation(), odd = b.layer % 2, off = (b.slot - 1) * this.pitch; far = Math.max(far, Math.hypot(p.x - (odd ? off : 0), p.z - (odd ? 0 : off))); }
    return Math.min(1, far / this.W);
  }

  /** A solid body the animal pushes through the tower. As tall as the stack, so nothing is left standing. */
  startPush(p, yaw) {
    const { R } = this, tall = Math.max(1.7, this.height * 0.46), body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, tall, p.z).setRotation(yawQuat(yaw)));
    this.world.createCollider(R.ColliderDesc.cuboid(1.5, tall, 1.25).setFriction(0.3), body); this.pusher = { body, v: new V() }; this.blocks.forEach((b) => b.body.wakeUp());
  }

  step(gravity) {
    const w = this.world, d = this.drag; this.time += DT;
    if (gravity) w.gravity = gravity;
    if (d) {
      const t = this.pos(d.b).sub(d.p0), v = d.b.body.linvel(); d.at = t.dot(d.axis);
      const side = t.addScaledVector(d.axis, -d.at), go = THREE.MathUtils.clamp((d.want - d.at) * 13, -d.vmax, d.vmax);
      // Eased out slowly, a block slips past its neighbours. Yanked, it takes them along.
      d.rush += (Math.min(1, Math.max(0, Math.abs(go) - 2.4) / 5) - d.rush) * 0.2; d.v = go;
      d.b.col.setFriction(0.5 + d.rush * this.level.yank); side.add(d.off.copy(d.axis).cross(UP).multiplyScalar(-d.side));
      d.b.body.setLinvel({ x: d.axis.x * go - side.x * 9, y: v.y, z: d.axis.z * go - side.z * 9 }, true);
    }
    if (this.pusher) { const p = this.pusher.body.translation(), k = this.pusher.v; this.pusher.body.setNextKinematicTranslation({ x: p.x + k.x * DT, y: p.y, z: p.z + k.z * DT }); }
    for (const b of this.blocks) { const t = b.body.translation(); b.prev.set(t.x, t.y, t.z); }
    w.step(this.events);
    this.events.drainCollisionEvents((h1, h2, on) => {
      if (!on) return; const a = this.byHandle.get(h1), b = this.byHandle.get(h2); if (!a && !b) return;
      const va = a?.body.linvel(), vb = b?.body.linvel(), rel = Math.hypot((va?.x || 0) - (vb?.x || 0), (va?.y || 0) - (vb?.y || 0), (va?.z || 0) - (vb?.z || 0));
      if (rel > 1.3) this.onHit(rel, (a || b).id);
    });
  }
  sync(alpha) {
    for (const b of this.blocks) { const t = b.body.translation(), r = b.body.rotation(); b.mesh.position.set(t.x, t.y, t.z).lerp(b.prev, 1 - alpha); b.mesh.position.y += b.intro; b.mesh.quaternion.set(r.x, r.y, r.z, r.w); }
  }

  // ---- is it still up? ----
  remember() { for (const b of this.blocks) if (b.standing) { b.home = this.pos(b); b.y0 = b.home.y; } }
  /** Has it dropped out of the place it was in? */
  dropped(b) { return b.standing && b.body.translation().y < b.y0 - this.H * 0.72; }
  fallen() { return this.blocks.filter((b) => b !== this.drag?.b && this.dropped(b)); }
  speed() { let m = 0; for (const b of this.blocks) if (!b.carried) { const v = b.body.linvel(), a = b.body.angvel(); m = Math.max(m, Math.hypot(v.x, v.y, v.z), Math.hypot(a.x, a.y, a.z) * 0.6); } return m; }
  /** 0..1: how far the top has wandered from upright, and how gappy the stack is. */
  shakiness() {
    const t = this.row(this.top).filter(Boolean); if (!t.length) return 1;
    let lean = 0; for (const b of t) { const u = new V(0, 1, 0).applyQuaternion(b.body.rotation()); lean = Math.max(lean, Math.acos(Math.max(-1, Math.min(1, u.y)))); }
    const gaps = 1 - this.blocks.filter((b) => b.standing).length / ((this.top + 1) * 3); return Math.min(1, lean * 6 + gaps * 1.7);
  }
}
