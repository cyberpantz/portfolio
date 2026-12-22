import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import { readAudioLevels } from './audioLevels';

// The viewer's head. Drag (mouse or finger) or the arrow keys / WASD turn it
// all the way round and tilt it up and down; a released drag or key coasts to
// a stop. The mouse merely hovering still nudges the view a few degrees, which
// is all a casual visitor ever sees.
//
// This hook only reads input and keeps the state. CameraRig applies it last,
// on top of whatever sway the environment gave the camera this frame, because
// several environments assign the camera's rotation outright every frame.
//
// Scroll moves the viewer along the way they are facing, at most DOLLY_MAX
// from where they started.

const HOVER_DEG     = 4;      // hover parallax, edge to edge
const HOVER_SMOOTH  = 0.05;
const DRAG_RAD_PX   = 0.0045; // a full turn is ~1400px of drag
const KEY_RATE      = 1.5;    // rad/s at full turn speed
const KEY_ACCEL     = 6;      // how fast a held key reaches full speed (1/s)
const COAST         = 3.5;    // momentum decay (1/s) once let go
export const PITCH_UP   = (60 * Math.PI) / 180;
export const PITCH_DOWN = (-35 * Math.PI) / 180;
const DOLLY_SMOOTH  = 0.04;
const DOLLY_MAX     = 15;

// Audio breath: the low end widens the lens by at most a degree. Below the
// threshold where you would call it an effect; past ~1.5° it reads as a zoom.
const FOV_BREATH = 1.3;
const FOV_SMOOTH = 0.06;

export interface Viewer {
  yaw: number;
  pitch: number;
  /** Hover parallax, radians, added on top of yaw and pitch. */
  hoverYaw: number;
  hoverPitch: number;
  /** Offset from the environment's own camera position, world units. */
  dollyX: number;
  dollyZ: number;
}

export function usePan() {
  const { gl } = useThree();
  const viewer = useRef<Viewer>({ yaw: 0, pitch: 0, hoverYaw: 0, hoverPitch: 0, dollyX: 0, dollyZ: 0 });
  const vel = useRef({ yaw: 0, pitch: 0 });
  const hoverTarget = useRef({ x: 0, y: 0 });
  const keys = useRef<Set<string>>(new Set());
  const drag = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  const dollyTarget = useRef(0);   // distance along the street of travel, signed
  const dollyNow = useRef(0);
  const dollyDir = useRef({ x: 0, z: -1 });
  const baseFov = useRef<number | null>(null);
  const still = useRef(false);

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = gl.domElement;
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';

    const typing = (e: Event) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        hoverTarget.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
        hoverTarget.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
      }
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      const dt = Math.max(1, now - d.t) / 1000;
      const v = viewer.current;
      v.yaw += dx * DRAG_RAD_PX;
      v.pitch = clampPitch(v.pitch + dy * DRAG_RAD_PX);
      // Remember how fast the hand was going, for the coast after release.
      vel.current.yaw = (dx * DRAG_RAD_PX) / dt;
      vel.current.pitch = (dy * DRAG_RAD_PX) / dt;
      drag.current = { id: d.id, x: e.clientX, y: e.clientY, t: now };
    };
    const onDown = (e: PointerEvent) => {
      if (e.target !== canvas || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      vel.current.yaw = vel.current.pitch = 0;
      canvas.style.cursor = 'grabbing';
    };
    const onUp = (e: PointerEvent) => {
      if (drag.current?.id !== e.pointerId) return;
      // A hand held still before letting go should not fling the view.
      if (performance.now() - drag.current.t > 80 || still.current) vel.current.yaw = vel.current.pitch = 0;
      drag.current = null;
      canvas.style.cursor = 'grab';
    };
    const onKeyDown = (e: KeyboardEvent) => { if (!typing(e)) keys.current.add(e.key.toLowerCase()); };
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const onBlur = () => keys.current.clear();
    const onWheel = (e: WheelEvent) => {
      if (e.target !== canvas) return;
      // The street of travel is whichever way the viewer faces when they start.
      if (Math.abs(dollyTarget.current - dollyNow.current) < 0.01) {
        const yaw = viewer.current.yaw;
        const x = viewer.current.dollyX, z = viewer.current.dollyZ;
        dollyDir.current = { x: -Math.sin(yaw), z: -Math.cos(yaw) };
        // Re-base so the walk continues from where the viewer stands.
        dollyNow.current = dollyTarget.current = 0;
        base.current = { x, z };
      }
      dollyTarget.current -= e.deltaY * 0.03;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  const base = useRef({ x: 0, z: 0 });

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    const v = viewer.current;
    const k = keys.current;

    // ── Keys: turn with a little acceleration, coast when released ──────────
    const kx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    const ky = (k.has('arrowup') || k.has('w') ? 1 : 0) - (k.has('arrowdown') || k.has('s') ? 1 : 0);
    if (!drag.current) {
      if (kx || ky) {
        const ease = still.current ? 1 : 1 - Math.exp(-KEY_ACCEL * dt);
        // Right turns right: yaw grows to the left in three.js, so it is negated.
        vel.current.yaw += (-kx * KEY_RATE - vel.current.yaw) * ease;
        vel.current.pitch += (ky * KEY_RATE * 0.6 - vel.current.pitch) * ease;
      } else if (still.current) {
        vel.current.yaw = vel.current.pitch = 0;
      } else {
        const decay = Math.exp(-COAST * dt);
        vel.current.yaw *= decay;
        vel.current.pitch *= decay;
      }
      v.yaw += vel.current.yaw * dt;
      v.pitch = clampPitch(v.pitch + vel.current.pitch * dt);
      if (v.pitch === PITCH_UP || v.pitch === PITCH_DOWN) vel.current.pitch = 0;
    }
    // Keep yaw small for float hygiene; the camera only cares about the angle.
    if (v.yaw > Math.PI) v.yaw -= Math.PI * 2;
    else if (v.yaw < -Math.PI) v.yaw += Math.PI * 2;

    // ── Hover parallax ──────────────────────────────────────────────────────
    const h = drag.current ? { x: 0, y: 0 } : hoverTarget.current;
    const rad = (HOVER_DEG * Math.PI) / 180;
    v.hoverYaw += (-h.x * rad - v.hoverYaw) * HOVER_SMOOTH;
    v.hoverPitch += (h.y * rad - v.hoverPitch) * HOVER_SMOOTH;

    // ── Dolly along the way the viewer faced when they started scrolling ────
    dollyNow.current += (dollyTarget.current - dollyNow.current) * DOLLY_SMOOTH;
    let x = base.current.x + dollyDir.current.x * dollyNow.current;
    let z = base.current.z + dollyDir.current.z * dollyNow.current;
    const r = Math.hypot(x, z);
    if (r > DOLLY_MAX) {
      x *= DOLLY_MAX / r;
      z *= DOLLY_MAX / r;
    }
    v.dollyX = x;
    v.dollyZ = z;

    // ── Audio breath ────────────────────────────────────────────────────────
    const cam = camera as PerspectiveCamera;
    if (!still.current && cam.isPerspectiveCamera) {
      if (baseFov.current === null) baseFov.current = cam.fov;
      const { bass } = readAudioLevels();
      cam.fov += (baseFov.current + bass * FOV_BREATH - cam.fov) * FOV_SMOOTH;
      cam.updateProjectionMatrix();
    }
  });

  return viewer;
}

function clampPitch(p: number) {
  return Math.max(PITCH_DOWN, Math.min(PITCH_UP, p));
}
