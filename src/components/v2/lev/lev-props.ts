import * as THREE from 'three';
import { MIN_Y } from './body';
import { type LevPalette, SHADOW } from './colors';
import {
  BASKET,
  CRUMB_EAT_SECONDS,
  CRUMB_Z,
  type Crumb,
  FULLNESS_SCALE,
  type LevState,
} from './lev-state';

const SHADOW_OPACITY = 0.5;
const BOWL_R0 = 0.62;
const BOWL_R1 = 0.88;
const BOWL_H = 0.5;
const COILS = 9;

export function toonRamp(tones = [90, 175, 255]): THREE.DataTexture {
  const data = new Uint8Array(tones.flatMap((v) => [v, v, v, 255]));
  const tex = new THREE.DataTexture(data, tones.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function contactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, SHADOW.centre);
    grad.addColorStop(1, SHADOW.edge);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

function crumbGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.075, 1);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 127.1 + v.y * 311.7 + v.z * 74.7) * 43758.5453;
    v.multiplyScalar(0.75 + 0.4 * (n - Math.floor(n)));
    p.setXYZ(i, v.x, v.y * 0.8, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const caneColor = (p: LevPalette) => new THREE.Color(p.wheat).lerp(new THREE.Color(p.crust), 0.25);
const crumbColor = (p: LevPalette) => new THREE.Color(p.crust).lerp(new THREE.Color(p.wheat), 0.45);

export type LevProps = {
  update(state: LevState): void;
  setPalette(p: LevPalette): void;
  dispose(): void;
};

export function createProps(scene: THREE.Scene, palette: LevPalette, opts: { basket?: boolean } = {}): LevProps {
  const ramp = toonRamp([120, 170, 215, 255]);
  const shadowTex = contactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });
  const basketShadowMat = shadowMat.clone();
  basketShadowMat.opacity = SHADOW_OPACITY;
  const shadowGeo = new THREE.PlaneGeometry(3.2, 1.6);
  const basketShadowGeo = new THREE.PlaneGeometry(2.6, 1.6);

  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  const caneMat = new THREE.MeshToonMaterial({
    color: caneColor(palette),
    gradientMap: ramp,
    side: THREE.DoubleSide,
  });
  const coilMat = new THREE.MeshToonMaterial({
    color: caneColor(palette).multiplyScalar(0.82),
    gradientMap: ramp,
  });
  const basket = new THREE.Group();
  const bowlGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(BOWL_R0, 0),
      new THREE.Vector2(BOWL_R1, BOWL_H),
      new THREE.Vector2(BOWL_R1 - 0.05, BOWL_H),
      new THREE.Vector2(BOWL_R0 - 0.05, BASKET.floor),
      new THREE.Vector2(0, BASKET.floor),
    ],
    64
  );
  basket.add(new THREE.Mesh(bowlGeo, caneMat));
  const geometries: THREE.BufferGeometry[] = [shadowGeo, basketShadowGeo, bowlGeo];
  for (let i = 0; i < COILS; i++) {
    const h = 0.03 + (i / (COILS - 1)) * (BOWL_H - 0.04);
    const ringGeo = new THREE.TorusGeometry(
      BOWL_R0 + (BOWL_R1 - BOWL_R0) * (h / BOWL_H) + 0.004,
      0.017,
      6,
      64
    );
    geometries.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, coilMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = h;
    basket.add(ring);
  }
  basket.position.set(BASKET.x, MIN_Y, BASKET.z);
  scene.add(basket);
  const basketShadow = new THREE.Mesh(basketShadowGeo, basketShadowMat);
  basketShadow.rotation.x = -Math.PI / 2;
  basketShadow.position.set(BASKET.x, MIN_Y + 0.005, BASKET.z);
  scene.add(basketShadow);
  basket.visible = basketShadow.visible = opts.basket !== false;

  const crumbGeo = crumbGeometry();
  geometries.push(crumbGeo);
  const crumbMat = new THREE.MeshStandardMaterial({
    color: crumbColor(palette),
    roughness: 0.85,
    flatShading: true,
  });
  const crumbs = new Map<Crumb, THREE.Mesh>();
  const mouth = new THREE.Vector3();

  return {
    update(s) {
      const lift = s.hop.y;
      const puff = 1 + s.expr.puff + s.fullness * FULLNESS_SCALE;
      shadow.position.set(s.hop.x, MIN_Y + 0.01, s.hop.z);
      shadow.visible = s.basketAmt < 0.5;
      shadow.scale.setScalar(puff / (1 + lift * 1.2));
      shadowMat.opacity = SHADOW_OPACITY / (1 + lift * 1.5);

      const live = new Set(s.crumbs);
      for (const [c, mesh] of crumbs) {
        if (live.has(c)) continue;
        scene.remove(mesh);
        crumbs.delete(c);
      }
      mouth.set(s.hop.x, MIN_Y + 0.55, s.hop.z + 0.7);
      for (const c of s.crumbs) {
        let mesh = crumbs.get(c);
        if (!mesh) {
          mesh = new THREE.Mesh(crumbGeo, crumbMat);
          mesh.rotation.set(c.x * 7, c.y * 5, c.x * 3);
          crumbs.set(c, mesh);
          scene.add(mesh);
        }
        mesh.position.set(c.x, c.y, CRUMB_Z);
        if (!c.landed) {
          mesh.rotation.x = s.now * 6;
          mesh.rotation.z = s.now * 4;
        }
        if (c.eaten > 0) {
          const k = Math.min(1, c.eaten / CRUMB_EAT_SECONDS);
          mesh.scale.setScalar(1 - k);
          mesh.position.lerp(mouth, k * 0.5);
        }
      }
    },
    setPalette(p) {
      caneMat.color.copy(caneColor(p));
      coilMat.color.copy(caneColor(p)).multiplyScalar(0.82);
      crumbMat.color.copy(crumbColor(p));
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of [shadowMat, basketShadowMat, caneMat, coilMat, crumbMat]) m.dispose();
      shadowTex.dispose();
      ramp.dispose();
    },
  };
}
