import * as THREE from 'three';
import { ANGRY_CHEEK, BLUSH_TINT, GLINT, type LevPalette } from './colors';
import type { LevState } from './lev-state';
import type { MouthShape } from './moods';

const EYE_X = 0.27;
const BLINK_OPEN = 0.12;

/** Sinks a face feature into the curved surface so it doesn't float off the edges. */
function onSurface(x: number, y: number, lift = 0) {
  return new THREE.Vector3(x, y, -(x * x + y * y) * 0.62 + 0.018 + lift);
}

const cheekColor = (p: LevPalette) =>
  new THREE.Color(p.warn).lerp(new THREE.Color(BLUSH_TINT), 0.5);

export type LevFace = {
  group: THREE.Group;
  update(state: LevState): void;
  setPalette(p: LevPalette): void;
  dispose(): void;
};

export function createFace(palette: LevPalette): LevFace {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const track = <G extends THREE.BufferGeometry>(g: G) => {
    geometries.push(g);
    return g;
  };

  // Face features draw over the body: the face never turns far enough to be hidden,
  // and this keeps the painted-on features from sinking into the curved dough.
  const featureMat = new THREE.MeshStandardMaterial({
    color: palette.eye,
    roughness: 0.35,
    transparent: true,
    depthTest: false,
  });
  materials.push(featureMat);
  const onTop = <T extends THREE.Object3D>(o: T, order = 2) => {
    o.renderOrder = order;
    return o;
  };
  const tube = (points: [number, number][], radius: number) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => onSurface(x, y, 0.012)));
    return onTop(
      new THREE.Mesh(track(new THREE.TubeGeometry(curve, 24, radius, 8, false)), featureMat)
    );
  };

  const spiralPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 4.5;
    const r = 0.006 + (i / 60) * 0.07;
    spiralPoints.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.035));
  }
  const spiralGeo = track(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPoints), 120, 0.009, 6, false)
  );
  const eyeGeo = track(new THREE.SphereGeometry(1, 24, 16));
  const glintGeo = track(new THREE.SphereGeometry(0.016, 10, 8));
  const glintMat = new THREE.MeshBasicMaterial({ color: GLINT, depthTest: false });
  materials.push(glintMat);

  const eyes = [-EYE_X, EYE_X].map((x) => {
    const holder = new THREE.Group();
    holder.position.copy(onSurface(x, 0.13));
    holder.rotation.y = x * 0.9;
    const eye = onTop(new THREE.Mesh(eyeGeo, featureMat));
    const glint = onTop(new THREE.Mesh(glintGeo, glintMat), 3);
    const spiral = onTop(new THREE.Mesh(spiralGeo, featureMat));
    holder.add(eye, glint, spiral);
    group.add(holder);
    return { eye, glint, spiral };
  });

  const brows = [-EYE_X, EYE_X].map((x) => {
    const pivot = onSurface(x, 0.285, 0.012);
    const curve = new THREE.CatmullRomCurve3(
      [
        [x - 0.08, 0.27],
        [x, 0.3],
        [x + 0.08, 0.27],
      ].map(([px, py]) => onSurface(px, py, 0.012).sub(pivot))
    );
    const mat = featureMat.clone();
    materials.push(mat);
    const mesh = onTop(
      new THREE.Mesh(track(new THREE.TubeGeometry(curve, 16, 0.011, 8, false)), mat)
    );
    const pivotGroup = new THREE.Group();
    pivotGroup.position.copy(pivot);
    pivotGroup.add(mesh);
    group.add(pivotGroup);
    return { group: pivotGroup, mat, side: Math.sign(x), y: pivot.y };
  });

  const mouths: Record<MouthShape, THREE.Mesh> = {
    smile: tube(
      [
        [-0.2, -0.08],
        [-0.1, -0.16],
        [0, -0.185],
        [0.1, -0.16],
        [0.2, -0.08],
      ],
      0.02
    ),
    grin: tube(
      [
        [-0.25, -0.05],
        [-0.13, -0.19],
        [0, -0.23],
        [0.13, -0.19],
        [0.25, -0.05],
      ],
      0.024
    ),
    flat: tube(
      [
        [-0.12, -0.152],
        [0, -0.15],
        [0.12, -0.152],
      ],
      0.019
    ),
    oh: onTop(new THREE.Mesh(track(new THREE.TorusGeometry(0.042, 0.016, 8, 24)), featureMat)),
  };
  mouths.oh.position.copy(onSurface(0, -0.15, 0.012));
  for (const m of [mouths.smile, mouths.grin, mouths.flat]) {
    m.geometry.computeBoundingBox();
    const c = (m.geometry.boundingBox as THREE.Box3).getCenter(new THREE.Vector3());
    m.geometry.translate(-c.x, -c.y, -c.z);
    m.position.copy(c);
  }
  group.add(mouths.smile, mouths.grin, mouths.flat, mouths.oh);

  let blush = cheekColor(palette);
  const angry = new THREE.Color(ANGRY_CHEEK);
  const cheekGeo = track(new THREE.CircleGeometry(1, 32));
  const cheekMats = [-0.5, 0.5].map((x) => {
    const mat = new THREE.MeshBasicMaterial({
      color: blush.clone(),
      transparent: true,
      opacity: 0.35,
      depthTest: false,
      depthWrite: false,
    });
    materials.push(mat);
    const cheek = onTop(new THREE.Mesh(cheekGeo, mat), 1);
    cheek.scale.set(0.11, 0.06, 1);
    cheek.position.copy(onSurface(x, -0.02, 0.01));
    cheek.rotation.y = x * 1.05;
    group.add(cheek);
    return mat;
  });

  return {
    group,
    update(s) {
      const ex = s.expr;
      const gx = s.gaze.x;
      const gy = s.gaze.y;
      const open = s.blink > 0 ? Math.min(BLINK_OPEN, ex.eyeOpen) : ex.eyeOpen;
      const size = Math.max(0.001, ex.eyeSize);
      for (const { eye, glint, spiral } of eyes) {
        eye.scale.set(0.068 * size, 0.095 * size * Math.max(0.04, open), 0.05);
        eye.position.set(gx * 0.03, gy * 0.025, 0);
        eye.rotation.set(-gy * 0.5, gx * 0.6, 0);
        eye.visible = ex.eyeSize > 0.03;
        glint.visible = open > 0.5 && ex.eyeSize > 0.5;
        glint.scale.setScalar(size);
        glint.position.set((-0.02 + gx * 0.05) * size, (0.035 + gy * 0.04) * size, 0.045);
        spiral.scale.setScalar(Math.max(0.001, ex.spiral));
        spiral.visible = ex.spiral > 0.03;
        spiral.rotation.z = -s.now * 7;
      }
      for (const b of brows) {
        const raise = Math.max(0, Math.min(1, b.side * gx * 4));
        b.group.position.y = b.y + ex.browY + ex.browArch * raise;
        b.group.rotation.z = b.side * ex.browTilt;
        b.mat.opacity = Math.min(1, 0.55 + 0.4 * Math.max(0, ex.browTilt));
      }
      for (const [name, m] of Object.entries(mouths)) {
        m.visible = name === s.mouth;
        m.scale.set(s.mouthPop, s.mouthPop * (name === 'oh' ? 1.25 : 1), 1);
      }
      for (const m of cheekMats) {
        m.opacity = ex.cheek;
        m.color.copy(blush).lerp(angry, Math.min(1, ex.puff * 10));
      }
    },
    setPalette(p) {
      featureMat.color.set(p.eye);
      for (const b of brows) b.mat.color.set(p.eye);
      blush = cheekColor(p);
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
