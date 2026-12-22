import * as THREE from 'three';
import {
  type BodyMotion,
  basePivotOffset,
  baseShape,
  deform,
  MIN_Y,
  type Vec3,
} from './body';
import { type LevPalette, LIGHTS } from './colors';
import { BASKET, CRUMB_Z, FULLNESS_SCALE, type LevState, TOY_FLOOR } from './lev-state';
import { createFace } from './lev-face';
import { createProps, toonRamp } from './lev-props';

const SEG_W = 96;
const SEG_H = 72;
const OUTLINE_SCALE = 1.035;
const HEIGHT_RATIO = 132 / 150;

export type LevHit = { kind: 'lev' } | { kind: 'floor'; x: number; y: number };

export type LevScene = {
  render(state: LevState): void;
  hitTest(clientX: number, clientY: number): LevHit;
  /** Where on the floor a pointer is, in Lev's x and z. */
  hitFloor(clientX: number, clientY: number): { x: number; z: number } | null;
  resize(): void;
  setPalette(p: LevPalette): void;
  dispose(): void;
};

// Stage: the toy page, where the host is the whole stage and the camera
// stands back far enough to see his floor and basket.
export function createLevScene(host: HTMLElement, palette: LevPalette, opts: { stage?: boolean } = {}): LevScene {
  const size = () => {
    const w = host.clientWidth;
    return [w, opts.stage ? host.clientHeight : Math.round(w * HEIGHT_RATIO)] as const;
  };
  const [width, height] = size();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 50);
  const frame = () => {
    if (!opts.stage) {
      camera.position.set(0, 1.75, 8);
      camera.lookAt(0.2, -0.12, -0.5);
      return;
    }
    // Narrow screens stand further back so the floor's width still fits.
    const back = Math.max(15, 15 * (1.7 / camera.aspect));
    camera.position.set(0, back * 0.42, back);
    camera.lookAt(0, -0.4, -0.8);
  };
  frame();

  const key = new THREE.DirectionalLight(LIGHTS.key, 2.2);
  key.position.set(-2.5, 4, 4);
  const rim = new THREE.DirectionalLight(LIGHTS.rim, 1.2);
  rim.position.set(3, 2, -3);
  scene.add(new THREE.HemisphereLight(LIGHTS.hemiSky, LIGHTS.hemiGround, 1.1), key, rim);

  const geo = new THREE.SphereGeometry(1, SEG_W, SEG_H);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const base = new Float32Array(pos.count * 3);
  const v: Vec3 = { x: 0, y: 0, z: 0 };
  const dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    baseShape(dir, v);
    base.set([v.x, v.y, v.z], i * 3);
  }

  const ramp = toonRamp();
  const bodyMat = new THREE.MeshToonMaterial({ color: palette.dough, gradientMap: ramp });
  const outlineMat = new THREE.MeshBasicMaterial({ color: palette.outline, side: THREE.BackSide });
  const body = new THREE.Mesh(geo, bodyMat);
  const outline = new THREE.Mesh(geo, outlineMat);
  outline.scale.setScalar(OUTLINE_SCALE);
  const lev = new THREE.Group();
  lev.add(body, outline);
  scene.add(lev);

  // Drawn first and writing no depth: when he tilts, his flat base dips below
  // the floor's plane, and a floor that hid it would cut his outline away there.
  const floorMat = new THREE.MeshBasicMaterial({ color: '#efe4cf', depthWrite: false });
  const floorGeo = new THREE.PlaneGeometry(TOY_FLOOR.x[1] - TOY_FLOOR.x[0] + 2.6, TOY_FLOOR.z[1] - TOY_FLOOR.z[0] + 2.2);
  if (opts.stage) {
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, MIN_Y - 0.002, (TOY_FLOOR.z[0] + TOY_FLOOR.z[1]) / 2);
    floor.renderOrder = -1;
    scene.add(floor);
  }

  const face = createFace(palette);
  lev.add(face.group);
  const props = createProps(scene, palette, { basket: !opts.stage });

  const motion: BodyMotion = {
    t: 0,
    breath: 0,
    squash: 0,
    stretch: 0,
    leanX: 0,
    leanZ: 0,
    jiggle: 0,
    basket: 0,
  };
  const anchor = new THREE.Vector3();
  const ax = new THREE.Vector3();
  const ay = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const surfacePoint = (yaw: number, pitch: number, out: THREE.Vector3) => {
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    deform(baseShape(dir, v), motion, out);
    return out;
  };

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  return {
    render(s) {
      const ex = s.expr;
      motion.t = s.now;
      motion.breath = s.breath;
      motion.squash = s.squash;
      motion.stretch = s.stretch;
      motion.leanX = s.lean.x;
      motion.leanZ = s.lean.z;
      motion.jiggle = s.jiggle;
      motion.basket = s.basketAmt;

      const full = s.fullness * FULLNESS_SCALE;
      const puff = 1 + ex.puff + full;
      const sy = 1 + ex.puff * 0.6 + full * 0.5;
      lev.scale.set(puff, sy, puff);
      lev.rotation.y = s.gaze.x * 0.12;
      const side = Math.max(-1, Math.min(1, s.gaze.x * 4));
      lev.rotation.z =
        -s.hop.vx * s.hop.vy * 0.004 - ex.tilt * side + Math.sin(s.now * 5.5) * 0.13 * ex.wobble;
      lev.rotation.x = Math.cos(s.now * 5.5) * 0.08 * ex.wobble;
      const pivot = basePivotOffset(lev.rotation.z, lev.rotation.x, sy);
      lev.position.set(
        s.hop.x + pivot.x,
        s.hop.y + MIN_Y * (1 - sy) + BASKET.floor * s.basketAmt + pivot.y,
        s.hop.z + pivot.z
      );

      for (let i = 0; i < pos.count; i++) {
        v.x = base[i * 3];
        v.y = base[i * 3 + 1];
        v.z = base[i * 3 + 2];
        deform(v, motion, v);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();

      const yaw = s.gaze.x * 0.22;
      const pitch = 0.2 + s.gaze.y * 0.2;
      surfacePoint(yaw, pitch, anchor);
      surfacePoint(yaw + 0.02, pitch, ax).sub(anchor);
      surfacePoint(yaw, pitch + 0.02, ay).sub(anchor);
      normal.crossVectors(ax, ay).normalize();
      face.group.position.copy(anchor).addScaledVector(normal, 0.004);
      lev.updateMatrixWorld();
      face.group.lookAt(lev.localToWorld(tmp.copy(face.group.position).add(normal)));
      face.update(s);
      props.update(s);

      renderer.render(scene, camera);
    },
    hitTest(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      geo.computeBoundingSphere();
      if (raycaster.intersectObject(body, false).length > 0) return { kind: 'lev' };
      const ray = raycaster.ray;
      const along = (CRUMB_Z - ray.origin.z) / ray.direction.z;
      ray.at(along, tmp);
      return { kind: 'floor', x: tmp.x, y: tmp.y };
    },
    hitFloor(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const ray = raycaster.ray;
      if (ray.direction.y >= -1e-6) return null;
      ray.at((MIN_Y - ray.origin.y) / ray.direction.y, tmp);
      return { x: tmp.x, z: tmp.z };
    },
    resize() {
      const [w, h] = size();
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      frame();
    },
    setPalette(p) {
      bodyMat.color.set(p.dough);
      outlineMat.color.set(p.outline);
      face.setPalette(p);
      props.setPalette(p);
    },
    dispose() {
      face.dispose();
      props.dispose();
      geo.dispose();
      bodyMat.dispose();
      outlineMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ramp.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
